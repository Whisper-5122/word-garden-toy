// Browser-only adapter. Records never leave this browser through this module.
import { TOPICS, FLOW_VERSION } from './catalog.js';
import { createClientId } from './id.js';
import { ApiError, fail, requireKeys, validId, iso, topicForId, levelForId, sessionWithTopic,
  DEFAULT_CONFIG, newSession, summarize, eligibility, eligibilityByTopic, levelProgressByTopic,
  applyEvent, qualifiesForLevelCompletion, TYPES, OBSERVATION_STATUSES } from './game-core.js';

export const LOCAL_DB_NAME = 'word-garden-toy-v1';
const STORE = 'state', KEY = 'current', SCHEMA = 1;
const PARENT_TTL = 15 * 60 * 1000, LOCK_MS = 15 * 60 * 1000;
const PIN_ITERATIONS = 120000;
const BACKUP_FORMAT = 'word-garden-browser-1', MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const emptyState = () => ({ schemaVersion: SCHEMA, revision: 0, family: null,
  config: structuredClone(DEFAULT_CONFIG), sessions: [], events: [], observations: [] });
const orderedSessions = state => [...state.sessions].reverse().sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt)).map(sessionWithTopic);
const requireFamily = state => state.family || fail(401, 'family_required', '请先由家长完成本浏览器的开始设置。');
const requireTopic = id => topicForId(id) || fail(400, 'invalid_topic', '请选择一个已有主题。');
const requireLevel = (topic, id) => levelForId(topic.id, id) || fail(400, 'invalid_level', '请选择当前主题已有的关卡。');
const findSession = (state, id) => state.sessions.find(session => session.id === id) || fail(404, 'session_not_found', '找不到这次活动，请回到首页。');
const hex = bytes => [...bytes].map(value => value.toString(16).padStart(2, '0')).join('');
const unhex = value => Uint8Array.from(value.match(/.{2}/g), value => parseInt(value, 16));
function storageError(error) {
  if (error instanceof ApiError) return error;
  if (error?.name === 'VersionError') return new ApiError(503, 'storage_version', '本地记录由较新的页面版本建立。请刷新到最新版，不要清空浏览器数据。');
  const code = error?.name === 'QuotaExceededError' ? 'storage_full' : 'storage_unavailable';
  return new ApiError(code === 'storage_full' ? 507 : 503, code, code === 'storage_full'
    ? '本浏览器存储空间不足，这一步尚未保存。请先导出已有记录，腾出空间后重试。'
    : '本浏览器暂时无法保存记录。这一步尚未保存，请检查浏览器存储设置，或使用普通模式重新打开。');
}
function readBody(options, limit = 16384) {
  if (typeof options.body !== 'string' || new TextEncoder().encode(options.body).length > limit) fail(400, 'invalid_request', '提交内容格式不正确或过大。');
  let data; try { data = JSON.parse(options.body); } catch { fail(400, 'invalid_json', '提交内容无法读取，请重试。'); }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) fail(400, 'invalid_json', '提交内容无法读取，请重试。');
  return data;
}
function parentHeader(headers) {
  if (typeof headers?.get === 'function') return headers.get('x-parent-token') || '';
  return Object.entries(headers || {}).find(([name]) => name.toLowerCase() === 'x-parent-token')?.[1] || '';
}

// Compare only against a bounded, trusted shape; arbitrary nested input is never traversed alone.
function sameShape(value, expected) {
  if (value === expected) return true;
  if (!value || !expected || typeof value !== 'object' || typeof expected !== 'object' || Array.isArray(value) !== Array.isArray(expected)) return false;
  const keys = Object.keys(expected);
  return Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key) && sameShape(value[key], expected[key]));
}
function timestamp(value) {
  if (typeof value !== 'string' || value.length !== 24) fail(400, 'backup_invalid', '备份包含无效时间。');
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed) || iso(parsed) !== value) fail(400, 'backup_invalid', '备份包含无效时间。');
  return parsed;
}
function restoreRecords(backup) {
  if (!backup || typeof backup !== 'object' || Array.isArray(backup)) fail(400, 'backup_invalid', '请选择本玩具导出的 JSON 备份。');
  if (backup.backupFormat !== BACKUP_FORMAT || backup.formatVersion !== 1) fail(400, 'backup_version', '这个备份版本不受支持，请使用本浏览器版导出的备份。');
  requireKeys(backup, ['formatVersion', 'backupFormat', 'exportedAt', 'family', 'sessions', 'events', 'observations'], ['formatVersion', 'backupFormat', 'exportedAt', 'family', 'sessions', 'events', 'observations']);
  if (new TextEncoder().encode(JSON.stringify(backup)).length > MAX_BACKUP_BYTES) fail(413, 'backup_too_large', '备份超过 5 MiB，请联系维护者处理。');
  timestamp(backup.exportedAt); requireKeys(backup.family, ['createdAt', 'consentVersion'], ['createdAt', 'consentVersion']);
  timestamp(backup.family.createdAt);
  if (backup.family.consentVersion !== 'browser-local-1') fail(400, 'backup_version', '这个备份的记录格式不受支持。');
  for (const [key, maximum] of [['sessions', 200], ['events', 20000], ['observations', 1000]]) {
    if (!Array.isArray(backup[key]) || backup[key].length > maximum) fail(400, 'backup_invalid', '备份的记录数量或结构不符合要求。');
  }
  const sessions = [], byId = new Map();
  for (const raw of backup.sessions) {
    if (!raw || typeof raw !== 'object' || !validId(raw.id) || byId.has(raw.id)) fail(400, 'backup_invalid', '备份包含重复或无效活动。');
    const topic = requireTopic(raw.topicId), level = requireLevel(topic, raw.levelId), start = timestamp(raw.startedAt);
    if (!['practice', 'delayed'].includes(raw.requestedMode) || (raw.requestedMode === 'practice' ? raw.mode !== 'practice' : !['delayed', 'review'].includes(raw.mode))) fail(400, 'backup_invalid', '备份的活动类型不一致。');
    const clean = newSession(DEFAULT_CONFIG, raw.requestedMode, raw.mode, start, topic, level);
    clean.id = raw.id;
    if (!Array.isArray(raw.trials) || raw.trials.length !== clean.trials.length || !sameShape(raw.contentSnapshot, clean.contentSnapshot) || !sameShape(raw.sections, clean.sections)) fail(400, 'backup_invalid', '备份的关卡内容或题目数量不符合当前版本。');
    for (let i = 0; i < raw.trials.length; i++) {
      const item = raw.trials[i], expected = clean.trials[i];
      if (!item || item.id !== `t${i + 1}` || !level.words.some(word => word.id === item.target)) fail(400, 'backup_invalid', '备份的题目标识不正确。');
      const section = clean.sections.find(section => section.wordIds.includes(item.target));
      if (item.phase !== expected.phase || item.sectionIndex !== section.index || !sameShape(item.sectionWordIds, section.wordIds) ||
        !Array.isArray(item.choices) || item.choices.length !== 3 || new Set(item.choices).size !== 3 || !item.choices.includes(item.target) || item.choices.some(choice => !section.wordIds.includes(choice))) fail(400, 'backup_invalid', '备份的题目选项或阶段不正确。');
      if (raw.mode === 'practice' && (item.sectionIndex !== expected.sectionIndex || (item.phase !== 'check' && item.target !== expected.target))) fail(400, 'backup_invalid', '备份的活动顺序不正确。');
      Object.assign(expected, { target: item.target, choices: [...item.choices], sectionIndex: section.index, sectionWordIds: [...section.wordIds] });
    }
    if (raw.mode === 'practice') {
      for (const section of clean.sections) {
        const targets = clean.trials.filter(item => item.phase === 'check' && item.sectionIndex === section.index).map(item => item.target).sort();
        if (!sameShape(targets, [...section.wordIds].sort())) fail(400, 'backup_invalid', '备份的检查项目不完整。');
      }
    } else if (new Set(clean.trials.map(item => item.target)).size !== 10) fail(400, 'backup_invalid', '备份的复习项目不完整。');
    byId.set(raw.id, clean); sessions.push(clean);
  }
  const events = [], eventIds = new Set();
  for (const event of backup.events) {
    requireKeys(event, ['id', 'sessionId', 'trialId', 'type', 'choice', 'receivedAt'], ['id', 'sessionId', 'trialId', 'type', 'receivedAt']);
    if (!validId(event.id) || eventIds.has(event.id) || !byId.has(event.sessionId) || !/^t\d{1,2}$/.test(event.trialId) || !TYPES.includes(event.type) || (event.type === 'answer' ? typeof event.choice !== 'string' || event.choice.length > 80 : 'choice' in event)) fail(400, 'backup_invalid', '备份的操作记录不正确。');
    const data = { trialId: event.trialId, type: event.type, ...(event.type === 'answer' ? { choice: event.choice } : {}) };
    applyEvent(byId.get(event.sessionId), data, timestamp(event.receivedAt));
    eventIds.add(event.id); events.push({ id: event.id, sessionId: event.sessionId, payload: JSON.stringify(data), receivedAt: event.receivedAt });
  }
  for (const raw of backup.sessions) {
    const clean = byId.get(raw.id);
    if (!sameShape(raw, sessionWithTopic(clean))) fail(400, 'backup_invalid', '备份的进度与原始操作不一致，无法恢复。');
    const topic = requireTopic(clean.topicId), levelIndex = topic.levels.findIndex(level => level.id === clean.levelId);
    if (levelIndex > 0 && !sessions.some(other => other.topicId === topic.id && other.levelId === topic.levels[levelIndex - 1].id && qualifiesForLevelCompletion(other))) fail(400, 'backup_invalid', '备份缺少解锁前一关所需的记录。');
    if (clean.mode === 'delayed') {
      const start = timestamp(clean.startedAt), previous = sessions.slice(sessions.indexOf(clean) + 1).filter(other => other.completedAt && timestamp(other.completedAt) <= start);
      if (!eligibility(previous, clean.topicId, clean.levelId, start).delayedEligible) fail(400, 'backup_invalid', '备份缺少延迟检查所需的记录。');
    }
  }
  const observationIds = new Set(), observations = [];
  for (const raw of backup.observations) {
    requireKeys(raw, ['id', 'source', 'topicId', 'topicTitle', 'levelId', 'levelNumber', 'levelTitle', 'createdAt', 'items', 'voluntaryExpression'], ['id', 'source', 'topicId', 'topicTitle', 'levelId', 'levelNumber', 'levelTitle', 'createdAt', 'items', 'voluntaryExpression']);
    const topic = requireTopic(raw.topicId), level = requireLevel(topic, raw.levelId);
    if (!validId(raw.id) || observationIds.has(raw.id) || raw.source !== 'parent_report' || raw.topicTitle !== topic.title || raw.levelNumber !== level.number || raw.levelTitle !== level.title || typeof raw.voluntaryExpression !== 'boolean') fail(400, 'backup_invalid', '备份的家长观察记录不正确。');
    timestamp(raw.createdAt);
    if (!Array.isArray(raw.items) || raw.items.length !== 10) fail(400, 'backup_invalid', '备份的观察项目不完整。');
    const targets = new Set();
    for (const item of raw.items) {
      requireKeys(item, ['target', 'status'], ['target', 'status']);
      if (!level.words.some(word => word.id === item.target) || targets.has(item.target) || !OBSERVATION_STATUSES.includes(item.status)) fail(400, 'backup_invalid', '备份的观察项目不正确。');
      targets.add(item.target);
    }
    observationIds.add(raw.id); observations.push(structuredClone(raw));
  }
  // Exports list newest sessions first; storage insertion order is oldest first.
  return { sessions: sessions.reverse(), events, observations };
}

export function createLocalApi({ indexedDB = globalThis.indexedDB, crypto = globalThis.crypto,
  dbName = LOCAL_DB_NAME, now = () => Date.now(),
  BroadcastChannel: Channel = typeof window !== 'undefined' ? globalThis.BroadcastChannel : undefined } = {}) {
  let connection = null, opening = null, channel = null;
  const grants = new Map(), listeners = new Set();
  const uid = () => createClientId(crypto);
  function connectChannel() {
    if (!channel && Channel) {
      try {
        channel = new Channel(`${dbName}:changes`);
        channel.onmessage = event => {
          if (event.data?.type !== 'changed' && event.data?.type !== 'deleted') return;
          if (event.data.type === 'deleted') grants.clear();
          for (const callback of listeners) { try { callback(); } catch {} }
        };
      } catch { channel = null; }
    }
  }
  function changed(deleted = false) {
    if (deleted) grants.clear();
    connectChannel();
    try { channel?.postMessage({ type: deleted ? 'deleted' : 'changed' }); } catch { /* Notifications must never change a committed save result. */ }
  }
  function open() {
    if (connection) return Promise.resolve(connection);
    if (opening) return opening;
    opening = new Promise((resolve, reject) => {
      if (!indexedDB?.open) { reject(storageError()); return; }
      let request, settled = false;
      const timer = setTimeout(() => finish(new ApiError(503, 'storage_blocked', '本地记录正在等待浏览器响应。请关闭这个玩具的其他标签页后重试。')), 8000);
      function finish(error, db) {
        if (settled) { db?.close(); return; }
        settled = true; clearTimeout(timer);
        if (error) reject(storageError(error));
        else { connection = db; db.onversionchange = () => { db.close(); connection = null; for (const callback of listeners) { try { callback(); } catch {} } }; resolve(db); }
      }
      try { request = indexedDB.open(dbName, SCHEMA); } catch (error) { finish(error); return; }
      request.onupgradeneeded = () => {
        if (settled) { request.transaction.abort(); return; }
        if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
      };
      request.onblocked = () => finish(new ApiError(503, 'storage_blocked', '本地记录需要更新。请关闭这个玩具的其他标签页后重试。'));
      request.onerror = () => finish(request.error);
      request.onsuccess = () => finish(null, request.result);
    }).finally(() => { opening = null; });
    return opening;
  }
  async function withState(mode, action) {
    const db = await open();
    return new Promise((resolve, reject) => {
      let transaction, result, expectedError;
      try { transaction = db.transaction(STORE, mode); } catch (error) { reject(storageError(error)); return; }
      transaction.oncomplete = () => {
        if (result?.commitError) reject(result.commitError);
        else resolve(result);
      };
      transaction.onabort = () => reject(storageError(expectedError || transaction.error));
      transaction.onerror = () => { /* The abort handler reports the final transaction result. */ };
      const store = transaction.objectStore(STORE), request = store.get(KEY);
      request.onsuccess = () => {
        try {
          const state = request.result || emptyState();
          if (state.schemaVersion !== SCHEMA || !Array.isArray(state.sessions) || !Array.isArray(state.events) || !Array.isArray(state.observations)) {
            fail(503, 'storage_invalid', '本地记录格式无法识别。请保留浏览器数据并联系维护者，不要清空后重试。');
          }
          result = action(state);
          if (result && typeof result.then === 'function') throw new Error('Transaction actions must be synchronous.');
          if (mode === 'readwrite') { state.revision++; store.put(state, KEY); }
        } catch (error) { expectedError = error; transaction.abort(); }
      };
    });
  }
  function requireParent(state, options) {
    const family = requireFamily(state), token = parentHeader(options.headers), grant = grants.get(token);
    if (!grant || grant.familyId !== family.id || grant.expiresAt <= now()) {
      grants.delete(token); fail(401, 'parent_required', '家长验证已过期，请重新输入家长 PIN。');
    }
    return family;
  }
  async function pinHash(pin, salt, iterations = PIN_ITERATIONS) {
    if (!crypto?.subtle || !crypto?.getRandomValues) fail(503, 'crypto_unavailable', '当前浏览器无法安全设置家长 PIN，请使用较新的普通浏览器通过 HTTPS 打开。');
    try {
      const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
      return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: unhex(salt), iterations, hash: 'SHA-256' }, key, 256)));
    } catch { fail(503, 'crypto_unavailable', '当前浏览器无法处理家长 PIN，请使用较新的普通浏览器通过 HTTPS 打开。'); }
  }
  async function api(path, options = {}) {
    connectChannel();
    const method = (options.method || 'GET').toUpperCase();
    if (method === 'GET' && ['/api/me', '/api/bootstrap'].includes(path)) {
      return withState('readonly', state => {
        const sessions = orderedSessions(state), progress = levelProgressByTopic(sessions, now());
        const byTopic = eligibilityByTopic(sessions, now());
        const activeSessions = Object.fromEntries(TOPICS.map(topic => [topic.id, progress[topic.id][0].activeSession]));
        return { hasFamily: !!state.family, config: state.config, topics: TOPICS, activeSessions,
          activeSession: activeSessions.toys, levelProgressByTopic: progress, eligibilityByTopic: byTopic, ...byTopic.toys };
      });
    }
    if (method === 'POST' && path === '/api/families/restore') {
      const data = readBody(options, MAX_BACKUP_BYTES + 1024); requireKeys(data, ['backup', 'pin', 'consent'], ['backup', 'pin', 'consent']);
      if (data.consent !== true || typeof data.pin !== 'string' || !/^\d{4,6}$/.test(data.pin)) fail(400, 'invalid_setup', '请确认家长同意，并设置新的 4 至 6 位数字 PIN。');
      const requireEmpty = state => { if (state.family || state.sessions.length || state.events.length || state.observations.length) fail(409, 'restore_not_empty', '本浏览器已有记录，不能直接覆盖。请先导出并明确删除现有记录，再恢复备份。'); };
      await withState('readonly', requireEmpty);
      let records;
      try { records = restoreRecords(data.backup); }
      catch (error) {
        if (['backup_version', 'backup_too_large'].includes(error.code)) throw error;
        fail(400, 'backup_invalid', '备份内容不完整或与当前版本不一致，未恢复任何记录。');
      }
      if (!crypto?.getRandomValues) fail(503, 'crypto_unavailable', '当前浏览器无法安全设置本地记录，请使用较新的浏览器。');
      const salt = hex(crypto.getRandomValues(new Uint8Array(16))), hash = await pinHash(data.pin, salt), id = uid();
      const result = await withState('readwrite', state => {
        requireEmpty(state);
        state.family = { id, pin_hash: hash, pin_salt: salt, pin_iterations: PIN_ITERATIONS, created_at: now(), consent_version: 'browser-local-1', pin_failures: 0, locked_until: 0 };
        Object.assign(state, records);
        return { hasFamily: true, restored: true, sessionCount: records.sessions.length, eventCount: records.events.length };
      });
      grants.clear(); changed(); return result;
    }
    if (method === 'POST' && path === '/api/families') {
      const data = readBody(options); requireKeys(data, ['consent', 'pin'], ['consent', 'pin']);
      if (data.consent !== true || typeof data.pin !== 'string' || !/^\d{4,6}$/.test(data.pin)) fail(400, 'invalid_setup', '请确认家长同意，并设置 4 至 6 位数字 PIN。');
      if (!crypto?.getRandomValues) fail(503, 'crypto_unavailable', '当前浏览器无法安全设置本地记录，请使用较新的浏览器。');
      const salt = hex(crypto.getRandomValues(new Uint8Array(16))), hash = await pinHash(data.pin, salt), id = uid();
      const result = await withState('readwrite', state => {
        if (state.family) fail(409, 'family_exists', '当前浏览器已经建立家庭，请直接继续。');
        state.family = { id, pin_hash: hash, pin_salt: salt, pin_iterations: PIN_ITERATIONS, created_at: now(), consent_version: 'browser-local-1', pin_failures: 0, locked_until: 0 };
        return { hasFamily: true };
      }); changed(); return result;
    }
    if (method === 'POST' && path === '/api/parent/unlock') {
      const data = readBody(options); requireKeys(data, ['pin'], ['pin']);
      if (typeof data.pin !== 'string' || !/^\d{4,6}$/.test(data.pin)) fail(400, 'invalid_pin', '请输入 4 至 6 位数字 PIN。');
      const before = await withState('readonly', state => {
        const family = requireFamily(state);
        if (family.locked_until > now()) fail(429, 'pin_locked', 'PIN 尝试过多，请 15 分钟后再试。', { retryAt: iso(family.locked_until) });
        return { ...family };
      });
      const hash = await pinHash(data.pin, before.pin_salt, before.pin_iterations);
      const token = uid(), result = await withState('readwrite', state => {
        const family = requireFamily(state), timestamp = now();
        if (family.id !== before.id || family.pin_hash !== before.pin_hash) fail(401, 'family_changed', '本地家庭记录已改变，请重新打开家长入口。');
        if (family.locked_until > timestamp) fail(429, 'pin_locked', 'PIN 尝试过多，请 15 分钟后再试。', { retryAt: iso(family.locked_until) });
        if (hash !== family.pin_hash) {
          family.pin_failures = (family.locked_until && family.locked_until <= timestamp ? 0 : family.pin_failures) + 1;
          family.locked_until = family.pin_failures >= 5 ? timestamp + LOCK_MS : 0;
          return { commitError: new ApiError(family.locked_until ? 429 : 401, family.locked_until ? 'pin_locked' : 'wrong_pin',
            family.locked_until ? 'PIN 尝试过多，请 15 分钟后再试。' : 'PIN 不正确，请重新输入。', family.locked_until ? { retryAt: iso(family.locked_until) } : undefined) };
        }
        family.pin_failures = 0; family.locked_until = 0;
        return { parentToken: token, expiresAt: timestamp + PARENT_TTL };
      });
      for (const [key, grant] of grants) if (grant.expiresAt <= now()) grants.delete(key);
      grants.set(token, { familyId: before.id, expiresAt: result.expiresAt }); return result;
    }
    if (method === 'POST' && path === '/api/sessions') {
      const data = readBody(options); requireKeys(data, ['mode', 'restart', 'topicId', 'levelId'], ['mode']);
      if (!['practice', 'delayed'].includes(data.mode)) fail(400, 'invalid_mode', '活动类型不正确。');
      if (('restart' in data && typeof data.restart !== 'boolean') || (data.restart && data.mode !== 'practice')) fail(400, 'invalid_restart', '只有新版活动可以主动重新开始。');
      const topic = requireTopic(data.topicId === undefined ? 'toys' : data.topicId);
      const level = requireLevel(topic, data.levelId === undefined ? 'level-1' : data.levelId);
      const result = await withState('readwrite', state => {
        requireFamily(state);
        const sessions = orderedSessions(state), progress = levelProgressByTopic(sessions, now())[topic.id].find(item => item.levelId === level.id);
        if (!progress.unlocked) fail(403, 'level_locked', '请先完成上一关活动，并确认听过全部 10 张图卡。');
        const active = progress.activeSession, replaceOldFlow = active && data.restart === true && active.flowVersion < FLOW_VERSION;
        if (active && !replaceOldFlow) return active;
        if (!state.config.enabled) fail(409, 'course_closed', '活动暂未开放，请稍后再来。');
        const mode = data.mode === 'practice' ? 'practice' : progress.delayedEligible ? 'delayed' : 'review', timestamp = now();
        const session = newSession(state.config, data.mode, mode, timestamp, topic, level);
        if (replaceOldFlow) Object.assign(findSession(state, active.id), { status: 'abandoned', abandonedAt: iso(timestamp), abandonReason: `replaced_by_flow_v${FLOW_VERSION}`, completedAt: null });
        state.sessions.push(session); return session;
      }); changed(); return result;
    }
    const match = path.match(/^\/api\/sessions\/([A-Za-z0-9_-]{8,80})(\/events)?$/);
    if (match && method === 'GET' && !match[2]) return withState('readonly', state => { requireFamily(state); return sessionWithTopic(findSession(state, match[1])); });
    if (match && method === 'POST' && match[2]) {
      const data = readBody(options); requireKeys(data, ['eventId', 'trialId', 'type', 'choice'], ['eventId', 'trialId', 'type']);
      if (!validId(data.eventId) || !/^t\d{1,2}$/.test(data.trialId) || !TYPES.includes(data.type) || (data.type === 'answer' ? typeof data.choice !== 'string' || data.choice.length > 80 : 'choice' in data)) fail(400, 'invalid_event', '活动记录格式不正确。');
      const normalized = JSON.stringify({ trialId: data.trialId, type: data.type, ...(data.type === 'answer' ? { choice: data.choice } : {}) });
      const result = await withState('readwrite', state => {
        requireFamily(state); const session = findSession(state, match[1]);
        const old = state.events.find(event => event.id === data.eventId);
        if (old) {
          if (old.sessionId !== session.id || old.payload !== normalized) fail(409, 'event_id_conflict', '这条记录编号已经被使用，请刷新活动。');
          return { session: sessionWithTopic(session), duplicate: true };
        }
        const timestamp = now(); applyEvent(session, data, timestamp);
        state.events.push({ id: data.eventId, sessionId: session.id, payload: normalized, receivedAt: iso(timestamp) });
        return { session: sessionWithTopic(session), duplicate: false };
      }); changed(); return result;
    }
    if (method === 'GET' && path === '/api/parent/report') return withState('readonly', state => {
      requireParent(state, options); const sessions = orderedSessions(state), timestamp = now();
      return { generatedAt: iso(timestamp), ...eligibility(sessions, 'toys', 'level-1', timestamp), eligibilityByTopic: eligibilityByTopic(sessions, timestamp),
        levelProgressByTopic: levelProgressByTopic(sessions, timestamp), sessions: sessions.map(summarize), observations: [...state.observations].reverse(),
        interpretation: '首次独立作答、提示后作答与重试分别记录；生活活动是家长报告，不是独立自动测评。' };
    });
    if (method === 'POST' && path === '/api/parent/observations') {
      const data = readBody(options); requireKeys(data, ['items', 'voluntaryExpression', 'topicId', 'levelId'], ['items']);
      const topic = requireTopic(data.topicId === undefined ? 'toys' : data.topicId), level = requireLevel(topic, data.levelId === undefined ? 'level-1' : data.levelId);
      const targets = level.words.map(word => word.id);
      if ('voluntaryExpression' in data && typeof data.voluntaryExpression !== 'boolean') fail(400, 'invalid_observation', '自愿表达记录需要为是或否。');
      if (!Array.isArray(data.items) || data.items.length !== targets.length) fail(400, 'invalid_observation', '请分别记录当前关卡的 10 个项目；没有观察的项目可选择“没有观察”。');
      for (const item of data.items) { requireKeys(item, ['target', 'status'], ['target', 'status']); if (!targets.includes(item.target) || !OBSERVATION_STATUSES.includes(item.status)) fail(400, 'invalid_observation', '生活活动记录格式不正确。'); }
      if (new Set(data.items.map(item => item.target)).size !== targets.length) fail(400, 'invalid_observation', '每个项目只能记录一次。');
      const result = await withState('readwrite', state => {
        requireParent(state, options);
        const observation = { id: uid(), source: 'parent_report', topicId: topic.id, topicTitle: topic.title, levelId: level.id, levelNumber: level.number,
          levelTitle: level.title, createdAt: iso(now()), items: data.items, voluntaryExpression: data.voluntaryExpression ?? false };
        state.observations.push(observation); return observation;
      }); changed(); return result;
    }
    if (method === 'GET' && path === '/api/parent/export') return withState('readonly', state => {
      const family = requireParent(state, options);
      return { formatVersion: 1, backupFormat: BACKUP_FORMAT, exportedAt: iso(now()), family: { createdAt: iso(family.created_at), consentVersion: family.consent_version },
        sessions: orderedSessions(state), events: state.events.map(event => ({ id: event.id, sessionId: event.sessionId, ...JSON.parse(event.payload), receivedAt: event.receivedAt })),
        observations: state.observations };
    });
    if (method === 'DELETE' && path === '/api/parent/data') {
      const result = await withState('readwrite', state => { requireParent(state, options); Object.assign(state, emptyState()); return { deleted: true }; });
      changed(true); return result;
    }
    fail(404, 'not_found', '找不到这个本地操作。');
  }
  api.subscribe = callback => { connectChannel(); listeners.add(callback); return () => listeners.delete(callback); };
  api.close = () => { connection?.close(); connection = null; try { channel?.close(); } catch {} channel = null; grants.clear(); listeners.clear(); };
  return api;
}

export const localApi = createLocalApi();
export const subscribeLocalChanges = callback => localApi.subscribe(callback);
