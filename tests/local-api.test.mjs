import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, webcrypto } from 'node:crypto';
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { createLocalApi, LOCAL_DB_NAME } from '../docs/local-api.js';
import { DELAY_MS } from '../docs/game-core.js';
import { TOPICS } from '../docs/catalog.js';

function fixture(t) {
  const indexedDB = new IDBFactory(), clock = { value: Date.parse('2026-12-11T01:00:00Z') };
  const options = { indexedDB, crypto: webcrypto, now: () => clock.value, BroadcastChannel: undefined };
  const api = createLocalApi(options); t.after(() => api.close());
  const call = (path, method = 'GET', body, token) => api(path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }), ...(token ? { headers: { 'X-Parent-Token': token } } : {}) });
  const family = () => call('/api/families', 'POST', { consent: true, pin: '2468' });
  const unlock = async () => (await call('/api/parent/unlock', 'POST', { pin: '2468' })).parentToken;
  const start = (topicId = 'toys', levelId = 'level-1', mode = 'practice') => call('/api/sessions', 'POST', { mode, topicId, levelId });
  const send = (s, type, choice, eventId = randomUUID(), trialId = s.trials[s.currentTrialIndex].id) => call(`/api/sessions/${s.id}/events`, 'POST', { eventId, trialId, type, ...(choice === undefined ? {} : { choice }) });
  const finish = async (s, skipTeaching = false) => {
    while (s.status === 'active') {
      const current = s.trials[s.currentTrialIndex], teach = current.phase === 'teach';
      s = (await send(s, teach ? (skipTeaching ? 'skip' : 'demonstrated') : 'answer', teach ? undefined : current.target)).session;
    }
    return s;
  };
  const reach = async (s, phase) => {
    while (s.trials[s.currentTrialIndex].phase !== phase) {
      const current = s.trials[s.currentTrialIndex];
      s = (await send(s, current.phase === 'teach' ? 'demonstrated' : 'answer', current.phase === 'teach' ? undefined : current.target)).session;
    }
    return s;
  };
  return { indexedDB, options, clock, api, call, family, unlock, start, send, finish, reach };
}
const rejectsCode = (promise, code, status) => assert.rejects(promise, error => error.code === code && (status === undefined || error.status === status));
async function rawState(factory, name = LOCAL_DB_NAME) {
  const db = await new Promise((resolve, reject) => { const request = factory.open(name, 1); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
  try { return await new Promise((resolve, reject) => { const tx = db.transaction('state'), request = tx.objectStore('state').get('current'); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); }); }
  finally { db.close(); }
}

test('local setup requires consent, hashes PIN, and bootstrap never exposes credentials', async t => {
  const f = fixture(t); assert.equal((await f.call('/api/bootstrap')).hasFamily, false);
  await rejectsCode(f.call('/api/families', 'POST', { consent: false, pin: '2468' }), 'invalid_setup', 400);
  await f.family();
  const bootstrap = await f.call('/api/bootstrap'); assert.equal(bootstrap.hasFamily, true);
  assert.doesNotMatch(JSON.stringify(bootstrap), /pin_hash|pin_salt|parentToken/);
  const raw = await rawState(f.indexedDB); assert.equal(raw.family.pin_hash.length, 64); assert.equal(raw.family.pin_salt.length, 32);
  assert.notEqual(raw.family.pin_hash, '2468'); assert.equal(raw.family.pin_iterations, 120000);
  await rejectsCode(f.family(), 'family_exists', 409);
});

test('all 12 levels keep 50-step practice, exact ten targets, unlock and delayed checks', async t => {
  const f = fixture(t); await f.family();
  for (const topic of TOPICS) {
    await rejectsCode(f.start(topic.id, 'level-2'), 'level_locked', 403);
    for (const level of topic.levels) {
      let s = await f.start(topic.id, level.id);
      assert.equal(s.trials.length, 50); assert.equal(s.contentSnapshot.topic.words.length, 10);
      assert.equal(new Set(s.trials.filter(x => x.phase === 'teach').map(x => x.target)).size, 10);
      assert.deepEqual(s.trials.map(x => x.phase), [3, 3, 4].flatMap(size => [...Array(size).fill('teach'), ...Array(size).fill('memory'), ...Array(size * 2).fill('practice'), ...Array(size).fill('check')]));
      for (const section of s.sections) for (const phase of ['teach', 'memory', 'practice', 'check']) {
        const trials = s.trials.filter(x => x.sectionIndex === section.index && x.phase === phase);
        for (let i = 0; i + 3 <= trials.length; i += 3) assert.deepEqual(trials.slice(i, i + 3).map(x => x.choices.indexOf(x.target)).sort(), [0, 1, 2]);
      }
      s = await f.finish(s); assert.equal(s.qualifiesForLevelCompletion, true);
      f.clock.value += DELAY_MS;
      const delayed = await f.start(topic.id, level.id, 'delayed');
      assert.equal(delayed.mode, 'delayed'); assert.equal(delayed.trials.length, 10);
      await f.finish(delayed);
    }
  }
  const bootstrap = await f.call('/api/bootstrap');
  assert.ok(Object.values(bootstrap.levelProgressByTopic).flat().every(x => x.completed && x.unlocked));
  const backup = await f.call('/api/parent/export', 'GET', undefined, await f.unlock());
  const restored = fixture(t);
  await restored.call('/api/families/restore', 'POST', { backup, consent: true, pin: '2468' });
  const copied = await restored.call('/api/parent/export', 'GET', undefined, await restored.unlock());
  assert.deepEqual(copied.sessions, backup.sessions); assert.deepEqual(copied.events, backup.events);
});

test('skipping a teaching card never unlocks; later full demonstration unlocks even with answer skips', async t => {
  const f = fixture(t); await f.family();
  let s = await f.start(); s = (await f.send(s, 'skip')).session; s = await f.finish(s);
  assert.equal(s.qualifiesForLevelCompletion, false); await rejectsCode(f.start('toys', 'level-2'), 'level_locked');
  s = await f.start();
  while (s.status === 'active') { const current = s.trials[s.currentTrialIndex]; s = (await f.send(s, current.phase === 'teach' ? 'demonstrated' : 'skip')).session; }
  assert.equal(s.qualifiesForLevelCompletion, true); assert.equal((await f.start('toys', 'level-2')).levelId, 'level-2');
});

test('event idempotency, conflicting payload and stale trial cannot overwrite first response', async t => {
  const f = fixture(t); await f.family(); const s = await f.reach(await f.start(), 'check');
  const current = s.trials[s.currentTrialIndex], wrong = current.choices.find(x => x !== current.target), id = randomUUID();
  const first = await f.send(s, 'answer', wrong, id), duplicate = await f.send(s, 'answer', wrong, id);
  assert.equal(duplicate.duplicate, true); assert.deepEqual(duplicate.session, first.session);
  await rejectsCode(f.send(s, 'answer', current.target, id), 'event_id_conflict', 409);
  await rejectsCode(f.send(s, 'answer', current.target), 'trial_out_of_order', 409);
  assert.equal(first.session.trials[s.currentTrialIndex].firstAnswer.choice, wrong);
});

test('separate connections serialize simultaneous creates and duplicate events like two browser tabs', async t => {
  const f = fixture(t); await f.family(); const other = createLocalApi(f.options); t.after(() => other.close());
  const body = JSON.stringify({ mode: 'practice', topicId: 'toys', levelId: 'level-1' });
  const [a, b] = await Promise.all([f.api('/api/sessions', { method: 'POST', body }), other('/api/sessions', { method: 'POST', body })]);
  assert.equal(a.id, b.id);
  const event = JSON.stringify({ eventId: randomUUID(), trialId: a.trials[0].id, type: 'demonstrated' });
  const results = await Promise.all([f.api(`/api/sessions/${a.id}/events`, { method: 'POST', body: event }), other(`/api/sessions/${a.id}/events`, { method: 'POST', body: event })]);
  assert.deepEqual(results.map(x => x.duplicate).sort(), [false, true]);
  assert.ok(results.every(x => x.session.currentTrialIndex === 1));
  const one = JSON.stringify({ eventId: randomUUID(), trialId: 't2', type: 'demonstrated' });
  const two = JSON.stringify({ eventId: randomUUID(), trialId: 't2', type: 'skip' });
  const conflicting = await Promise.allSettled([f.api(`/api/sessions/${a.id}/events`, { method: 'POST', body: one }), other(`/api/sessions/${a.id}/events`, { method: 'POST', body: two })]);
  assert.equal(conflicting.filter(x => x.status === 'fulfilled').length, 1);
  assert.equal(conflicting.find(x => x.status === 'rejected').reason.code, 'trial_out_of_order');
  assert.equal((await f.api(`/api/sessions/${a.id}`)).currentTrialIndex, 2);
});

test('data and event deduplication persist across connection close and reopen', async t => {
  const f = fixture(t); await f.family(); let s = await f.start(); const eventId = randomUUID();
  const first = await f.send(s, 'demonstrated', undefined, eventId); f.api.close();
  const reopened = createLocalApi(f.options); t.after(() => reopened.close());
  assert.equal((await reopened('/api/bootstrap')).activeSession.currentTrialIndex, 1);
  const duplicate = await reopened(`/api/sessions/${s.id}/events`, { method: 'POST', body: JSON.stringify({ eventId, trialId: 't1', type: 'demonstrated' }) });
  assert.equal(duplicate.duplicate, true); assert.deepEqual(duplicate.session, first.session);
});

test('failed persistent write aborts both event and progress, then retry commits once', async t => {
  const f = fixture(t); await f.family(); const s = await f.start(), eventId = randomUUID();
  const original = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function () { throw new DOMException('Synthetic disk quota failure', 'QuotaExceededError'); };
  try { await rejectsCode(f.send(s, 'demonstrated', undefined, eventId), 'storage_full', 507); }
  finally { IDBObjectStore.prototype.put = original; }
  assert.equal((await f.call(`/api/sessions/${s.id}`)).currentTrialIndex, 0);
  assert.equal((await rawState(f.indexedDB)).events.length, 0);
  assert.equal((await f.send(s, 'demonstrated', undefined, eventId)).session.currentTrialIndex, 1);
});

test('missing or failing IndexedDB fails explicitly without memory persistence fallback', async () => {
  for (const factory of [null, { open() { throw new DOMException('Blocked', 'SecurityError'); } }]) {
    const api = createLocalApi({ indexedDB: factory, crypto: webcrypto });
    await rejectsCode(api('/api/bootstrap'), 'storage_unavailable', 503); api.close();
  }
});

test('PIN errors are persisted across tabs and lock at five; parent grants are memory-only and expire', async t => {
  const f = fixture(t); await f.family(); const other = createLocalApi(f.options); t.after(() => other.close());
  for (let i = 0; i < 5; i++) {
    const api = i % 2 ? other : f.api;
    await rejectsCode(api('/api/parent/unlock', { method: 'POST', body: JSON.stringify({ pin: '0000' }) }), i < 4 ? 'wrong_pin' : 'pin_locked', i < 4 ? 401 : 429);
  }
  await rejectsCode(f.unlock(), 'pin_locked', 429);
  f.clock.value += 15 * 60 * 1000; const token = await f.unlock();
  assert.ok((await f.call('/api/parent/report', 'GET', undefined, token)).sessions);
  await rejectsCode(other('/api/parent/report', { headers: { 'x-parent-token': token } }), 'parent_required', 401);
  f.clock.value += 15 * 60 * 1000;
  await rejectsCode(f.call('/api/parent/report', 'GET', undefined, token), 'parent_required', 401);
});

test('parent headers accept lowercase and Headers objects; tokens never persist in export', async t => {
  const f = fixture(t); await f.family(); const token = await f.unlock();
  for (const headers of [{ 'x-parent-token': token }, new Headers({ 'X-Parent-Token': token })]) assert.ok(await f.api('/api/parent/report', { headers }));
  const data = await f.call('/api/parent/export', 'GET', undefined, token);
  assert.doesNotMatch(JSON.stringify(data), /pin_hash|pin_salt|pin_iterations|parentToken|cookie_hash/);
  assert.equal(JSON.stringify(await rawState(f.indexedDB)).includes(token), false);
});

test('delay uses the last completed activity and remains isolated by theme and level', async t => {
  const f = fixture(t); await f.family(); await f.finish(await f.start());
  f.clock.value += DELAY_MS - 1;
  let review = await f.start('toys', 'level-1', 'delayed'); assert.equal(review.mode, 'review');
  await f.finish(review); f.clock.value += DELAY_MS - 1;
  assert.equal((await f.call('/api/bootstrap')).eligibilityByTopic.toys.delayedEligible, false);
  f.clock.value += 1; assert.equal((await f.start('toys', 'level-1', 'delayed')).mode, 'delayed');
  assert.equal((await f.start('toys', 'level-2', 'delayed')).mode, 'review');
  assert.equal((await f.start('fruits', 'level-1', 'delayed')).mode, 'review');
});

test('first answer, help, retry and technical issue remain separate in reports', async t => {
  const f = fixture(t); await f.family(); let s = await f.reach(await f.start(), 'memory'), index = s.currentTrialIndex;
  s = (await f.send(s, 'parent_help')).session; const current = s.trials[index];
  s = (await f.send(s, 'answer', current.choices.find(x => x !== current.target))).session;
  s = (await f.send(s, 'answer', current.target)).session;
  assert.equal(s.trials[index].outcome, 'retry_correct'); assert.equal(s.trials[index].firstAnswer.correct, false); assert.equal(s.trials[index].firstAnswer.hadHelp, true);
  index = s.currentTrialIndex; s = (await f.send(s, 'audio_error')).session; s = (await f.send(s, 'answer', s.trials[index].target)).session;
  assert.equal(s.trials[index].outcome, 'technical_issue');
  const token = await f.unlock(), report = await f.call('/api/parent/report', 'GET', undefined, token);
  const memory = report.sessions[0].phases.memory; assert.equal(memory.retryCorrect, 1); assert.equal(memory.technicalIssueTrials, 1); assert.equal(memory.firstIndependentCorrect, 0);
});

test('parent observations retain level/source, reject wrong targets, and export the original record shape', async t => {
  const f = fixture(t); await f.family(); const token = await f.unlock(), level = TOPICS.find(x => x.id === 'toys').levels[1];
  const items = level.words.map(x => ({ target: x.id, status: 'not_observed' }));
  const observation = await f.call('/api/parent/observations', 'POST', { topicId: 'toys', levelId: level.id, items, voluntaryExpression: true }, token);
  assert.equal(observation.source, 'parent_report'); assert.equal(observation.levelId, 'level-2');
  await rejectsCode(f.call('/api/parent/observations', 'POST', { topicId: 'fruits', levelId: level.id, items }, token), 'invalid_observation');
  const data = await f.call('/api/parent/export', 'GET', undefined, token); assert.equal(data.formatVersion, 1); assert.deepEqual(data.observations[0], observation);
  assert.equal((await f.call('/api/bootstrap')).levelProgressByTopic.toys[1].unlocked, false);
});

test('delete clears only this app database and stale tab cannot revive records or use old grants', async t => {
  const f = fixture(t); await f.family(); const s = await f.start(), token = await f.unlock();
  const other = createLocalApi(f.options); t.after(() => other.close());
  const otherToken = (await other('/api/parent/unlock', { method: 'POST', body: JSON.stringify({ pin: '2468' }) })).parentToken;
  const unrelated = createLocalApi({ ...f.options, dbName: 'unrelated-app-test' }); t.after(() => unrelated.close());
  await unrelated('/api/families', { method: 'POST', body: JSON.stringify({ consent: true, pin: '9999' }) });
  await rejectsCode(f.call('/api/parent/data', 'DELETE'), 'parent_required', 401);
  assert.deepEqual(await f.call('/api/parent/data', 'DELETE', undefined, token), { deleted: true });
  const raw = await rawState(f.indexedDB); assert.equal(raw.family, null); assert.deepEqual(raw.sessions, []); assert.deepEqual(raw.events, []); assert.deepEqual(raw.observations, []);
  assert.equal((await unrelated('/api/bootstrap')).hasFamily, true);
  await f.family();
  await rejectsCode(other('/api/parent/report', { headers: { 'X-Parent-Token': otherToken } }), 'parent_required', 401);
  await rejectsCode(other(`/api/sessions/${s.id}/events`, { method: 'POST', body: JSON.stringify({ eventId: randomUUID(), trialId: 't1', type: 'demonstrated' }) }), 'session_not_found', 404);
  await rejectsCode(f.call('/api/parent/report', 'GET', undefined, token), 'parent_required', 401);
});

test('malformed routes and extra fields reject; static adapter has no administrator endpoint', async t => {
  const f = fixture(t); await f.family();
  await rejectsCode(f.call('/api/sessions', 'POST', { mode: 'practice', unknown: true }), 'invalid_request', 400);
  await rejectsCode(f.call('/api/sessions', 'POST', { mode: 'practice', levelId: 'level-3' }), 'invalid_level', 400);
  await rejectsCode(f.call('/api/admin/config'), 'not_found', 404);
  await rejectsCode(f.api('/api/families', { method: 'POST', body: '{' }), 'invalid_json', 400);
});

test('request success followed by transaction abort never resolves as a saved step', async t => {
  const f = fixture(t); await f.family(); const s = await f.start(), eventId = randomUUID();
  const original = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (...args) {
    const request = original.apply(this, args), transaction = this.transaction;
    request.addEventListener('success', () => transaction.abort(), { once: true });
    return request;
  };
  try { await rejectsCode(f.send(s, 'demonstrated', undefined, eventId), 'storage_unavailable', 503); }
  finally { IDBObjectStore.prototype.put = original; }
  const raw = await rawState(f.indexedDB);
  assert.equal(raw.sessions[0].currentTrialIndex, 0); assert.equal(raw.events.length, 0);
});

test('broadcast notifications reach other connections after commit without notifying the writer', async t => {
  const f = fixture(t), writer = createLocalApi({ ...f.options, BroadcastChannel: globalThis.BroadcastChannel });
  const reader = createLocalApi({ ...f.options, BroadcastChannel: globalThis.BroadcastChannel });
  t.after(() => { writer.close(); reader.close(); });
  let ownNotifications = 0; writer.subscribe(() => ownNotifications++);
  const notified = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('No broadcast within 2 seconds')), 2000);
    const unsubscribe = reader.subscribe(async () => {
      clearTimeout(timeout); unsubscribe();
      try { assert.equal((await reader('/api/bootstrap')).hasFamily, true); resolve(); } catch (error) { reject(error); }
    });
  });
  await writer('/api/families', { method: 'POST', body: JSON.stringify({ consent: true, pin: '2468' }) });
  await notified; assert.equal(ownNotifications, 0);
});

test('BroadcastChannel construction or posting failures never fail a successful local save', async t => {
  const factory = new IDBFactory();
  for (const Channel of [class { constructor() { throw new Error('denied'); } }, class { postMessage() { throw new Error('blocked'); } close() {} }]) {
    const api = createLocalApi({ indexedDB: factory, dbName: randomUUID(), crypto: webcrypto, BroadcastChannel: Channel }); t.after(() => api.close());
    assert.equal((await api('/api/bootstrap')).hasFamily, false);
    await api('/api/families', { method: 'POST', body: JSON.stringify({ consent: true, pin: '2468' }) });
    assert.equal((await api('/api/bootstrap')).hasFamily, true);
  }
});

test('backup restores with a new PIN, continues the same event history, reexports and deletes', async t => {
  const source = fixture(t); await source.family(); const s = await source.start(); const id = randomUUID();
  await source.send(s, 'demonstrated', undefined, id);
  const token = await source.unlock(), backup = await source.call('/api/parent/export', 'GET', undefined, token);
  assert.equal(backup.backupFormat, 'word-garden-browser-1');
  const target = fixture(t);
  const result = await target.call('/api/families/restore', 'POST', { backup, pin: '9753', consent: true });
  assert.equal(result.restored, true); assert.equal(result.eventCount, 1);
  await rejectsCode(target.unlock(), 'wrong_pin', 401);
  const newToken = (await target.call('/api/parent/unlock', 'POST', { pin: '9753' })).parentToken;
  const resumed = (await target.call('/api/bootstrap')).activeSession;
  assert.equal(resumed.id, s.id); assert.equal(resumed.currentTrialIndex, 1); assert.equal(resumed.trials[1].target, 'car');
  const duplicate = await target.send(s, 'demonstrated', undefined, id); assert.equal(duplicate.duplicate, true);
  await target.send(resumed, 'demonstrated');
  const after = await target.call('/api/parent/export', 'GET', undefined, newToken);
  assert.equal(after.events.length, 2); assert.equal(after.sessions[0].currentTrialIndex, 2);
  assert.doesNotMatch(JSON.stringify(after), /pin_hash|pin_salt|parentToken|9753/);
  await target.call('/api/parent/data', 'DELETE', undefined, newToken);
  assert.equal((await target.call('/api/bootstrap')).hasFamily, false);
});

test('restore rejects unknown versions, credentials, tampered progress/events and oversized counts without writing', async t => {
  const source = fixture(t); await source.family(); let s = await source.start(); s = (await source.send(s, 'demonstrated')).session;
  const original = await source.call('/api/parent/export', 'GET', undefined, await source.unlock());
  const variants = [
    data => { data.backupFormat = 'future-99'; },
    data => { data.formatVersion = 2; },
    data => { data.family.pin_hash = 'injected'; },
    data => { data.parentToken = 'injected'; },
    data => { data.sessions[0].currentTrialIndex = 25; },
    data => { data.sessions[0].trials[0].choices = ['ball', 'ball', 'ball']; },
    data => { data.sessions[0].contentSnapshot.topic.words[0].label = '<script>'; },
    data => { data.events.push(structuredClone(data.events[0])); },
    data => { data.events[0].sessionId = 'unknown-session'; },
    data => { data.events[0].type = 'administrator'; },
    data => { data.observations = Array(1001).fill(null); },
    data => { delete data.sessions; }
  ];
  for (const change of variants) {
    const target = fixture(t), backup = structuredClone(original); change(backup);
    await assert.rejects(target.call('/api/families/restore', 'POST', { backup, pin: '2468', consent: true }), error => ['backup_invalid', 'backup_version'].includes(error.code));
    assert.equal((await target.call('/api/bootstrap')).hasFamily, false);
  }
  const target = fixture(t);
  await rejectsCode(target.api('/api/families/restore', { method: 'POST', body: '{' }), 'invalid_json', 400);
  await rejectsCode(target.call('/api/families/restore', 'POST', { backup: original, pin: '2468', consent: false }), 'invalid_setup', 400);
  await assert.rejects(target.call('/api/families/restore', 'POST', { backup: { ...original, junk: 'x'.repeat(5 * 1024 * 1024) }, pin: '2468', consent: true }), error => ['invalid_request', 'backup_invalid'].includes(error.code));
  assert.equal((await target.call('/api/bootstrap')).hasFamily, false);
});

test('restore into existing records refuses before overwriting and imported credentials cannot become grants', async t => {
  const source = fixture(t); await source.family(); await source.send(await source.start(), 'demonstrated');
  const backup = await source.call('/api/parent/export', 'GET', undefined, await source.unlock());
  const target = fixture(t); await target.family(); const active = await target.start('fruits'); const token = await target.unlock();
  const before = await rawState(target.indexedDB);
  await rejectsCode(target.call('/api/families/restore', 'POST', { backup, pin: '9753', consent: true }), 'restore_not_empty', 409);
  assert.deepEqual(await rawState(target.indexedDB), before);
  assert.equal((await target.call(`/api/sessions/${active.id}`)).topicId, 'fruits');
  assert.ok(await target.call('/api/parent/report', 'GET', undefined, token));
});

test('restore persistence failure leaves blank state and a later retry succeeds atomically', async t => {
  const source = fixture(t); await source.family(); await source.send(await source.start(), 'demonstrated');
  const backup = await source.call('/api/parent/export', 'GET', undefined, await source.unlock());
  const target = fixture(t), original = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function () { throw new DOMException('Synthetic quota', 'QuotaExceededError'); };
  try { await rejectsCode(target.call('/api/families/restore', 'POST', { backup, pin: '2468', consent: true }), 'storage_full', 507); }
  finally { IDBObjectStore.prototype.put = original; }
  assert.equal((await target.call('/api/bootstrap')).hasFamily, false);
  assert.equal((await target.call('/api/families/restore', 'POST', { backup, pin: '2468', consent: true })).restored, true);
});
