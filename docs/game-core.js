// Rules copied from the existing local prototype; persistence and transport are separate.
import { TOPICS, FLOW_VERSION, CURRICULUM_VERSION, CONTENT_VERSION, AUDIO_VERSION, ASSET_VERSION } from './catalog.js';
import { createClientId as randomUUID } from './id.js';
export const DELAY_MS = 20 * 60 * 60 * 1000;
const TARGETS = ['ball', 'car', 'duck'];
const SECTION_SIZES = [3, 3, 4];
function randomInt(max) {
  const values = new Uint32Array(1), ceiling = Math.floor(0x100000000 / max) * max;
  do { globalThis.crypto.getRandomValues(values); } while (values[0] >= ceiling);
  return values[0] % max;
}
const flowVersionFor = session => session.flowVersion ?? session.contentSnapshot?.flowVersion ?? 1;
const topicIdFor = session => session.topicId ?? session.contentSnapshot?.topic?.id ?? 'toys';
const topicForId = id => TOPICS.find(topic => topic.id === id);
const levelIdFor = session => session.levelId ?? session.contentSnapshot?.topic?.levelId ?? session.contentSnapshot?.level?.id ?? 'level-1';
const levelForId = (topicId, levelId) => topicForId(topicId)?.levels.find(level => level.id === levelId);
function qualifiesForLevelCompletion(session) {
  const teaching = session.trials.filter(trial => trial.phase === 'teach');
  return session.mode === 'practice' && session.status === 'completed' && !!session.completedAt &&
    flowVersionFor(session) === FLOW_VERSION && session.trials.length === 50 && teaching.length === 10 &&
    session.currentTrialIndex === 50 && session.trials.every(trial => trial.outcome && trial.completedAt) &&
    new Set(teaching.map(trial => trial.target)).size === 10 && teaching.every(trial => trial.outcome === 'demonstrated');
}
const sessionWithTopic = session => ({ ...session, topicId: topicIdFor(session),
  topicTitle: session.topicTitle ?? session.contentSnapshot?.topic?.title ?? topicForId(topicIdFor(session))?.title ?? topicIdFor(session),
  levelId: levelIdFor(session),
  levelNumber: session.levelNumber ?? session.contentSnapshot?.topic?.levelNumber ?? levelForId(topicIdFor(session), levelIdFor(session))?.number ?? 1,
  levelTitle: session.levelTitle ?? session.contentSnapshot?.topic?.levelTitle ?? levelForId(topicIdFor(session), levelIdFor(session))?.title ?? '第一关',
  qualifiesForLevelCompletion: qualifiesForLevelCompletion(session) });
const targetsFor = session => (session.contentSnapshot?.topic?.words ?? session.contentSnapshot?.words ?? topicForId('toys').words).map(word => word.id);
const OBSERVATION_STATUSES = ['independent', 'prompted', 'not_yet', 'not_observed'];
const TYPES = ['answer', 'help', 'parent_help', 'replay', 'skip', 'audio_error', 'device_error', 'demonstrated'];
const TEST_PHASES = new Set(['baseline', 'check', 'delayed', 'review']);
const iso = timestamp => new Date(timestamp).toISOString();
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export const DEFAULT_CONFIG = Object.freeze({
  version: 1,
  flowVersion: FLOW_VERSION,
  curriculumVersion: CURRICULUM_VERSION,
  contentVersion: CONTENT_VERSION,
  audioVersion: AUDIO_VERSION,
  assetVersion: ASSET_VERSION,
  title: '玩具野餐',
  description: '听一听，找一找，把小玩具送到野餐垫上。',
  enabled: true,
  practiceOrder: ['ball', 'car', 'duck', 'duck', 'ball', 'car'],
  practiceOrderMode: 'legacy-only',
  practiceOrderNote: '旧版顺序仅作兼容保留；新版按 3、3、4 词小站分别练习，每词两次。',
  words: TARGETS.map(id => ({ id, label: id, prompt: `Give me the ${id}.` })),
});

class ApiError extends Error {
  constructor(status, code, message, details) { super(message); Object.assign(this, { status, code, details }); }
}
const fail = (status, code, message, details) => { throw new ApiError(status, code, message, details); };
function requireKeys(data, allowed, required = []) {
  if (!object(data) || Object.keys(data).some(key => !allowed.includes(key)) || required.some(key => !(key in data))) {
    fail(400, 'invalid_request', '请求格式不正确，请刷新后重试。');
  }
}
function validId(id) { return typeof id === 'string' && /^[A-Za-z0-9_-]{8,80}$/.test(id); }
function shuffled(values) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) { const j = randomInt(i + 1); [result[i], result[j]] = [result[j], result[i]]; }
  return result;
}
function trial(phase, target, index, targetPosition, sectionWordIds, sectionIndex) {
  const choices = shuffled(sectionWordIds.filter(value => value !== target)).slice(0, 2); choices.splice(targetPosition, 0, target);
  return { id: `t${index + 1}`, phase, target, choices, sectionIndex, sectionWordIds: [...sectionWordIds], firstAnswer: null,
    helpCount: 0, parentHelpCount: 0, replayCount: 0, attempts: 0, audioErrors: 0, deviceErrors: 0,
    outcome: null, completedAt: null };
}
function newSession(config, requestedMode, mode, timestamp, topic, level) {
  const { levels, ...topicFields } = topic;
  topic = { ...topicFields, subtitle: level.subtitle, goal: level.goal, homeActivity: level.homeActivity, words: level.words,
    levelId: level.id, levelNumber: level.number, levelTitle: level.title };
  const targets = topic.words.map(word => word.id);
  if (targets.length !== 10 || new Set(targets).size !== 10) throw new Error('Each v3 topic must contain ten unique targets.');
  let offset = 0;
  const sections = SECTION_SIZES.map((size, index) => { const wordIds = targets.slice(offset, offset + size); offset += size; return { index, wordIds }; });
  const practiceOrder = sections.flatMap(section => [...section.wordIds, ...section.wordIds]);
  const phases = mode === 'practice'
    ? sections.flatMap(section => [...section.wordIds.map(target => ['teach', target, section]), ...section.wordIds.map(target => ['memory', target, section]),
      ...[...section.wordIds, ...section.wordIds].map(target => ['practice', target, section]), ...shuffled(section.wordIds).map(target => ['check', target, section])])
    : shuffled(targets).map(target => [mode, target, sections.find(section => section.wordIds.includes(target))]);
  const phasePositions = {};
  const trials = phases.map(([phase, target, section], i) => {
    const positions = phasePositions[`${section.index}:${phase}`] ??= [];
    if (!positions.length) positions.push(...shuffled([0, 1, 2]));
    return trial(phase, target, i, positions.shift(), section.wordIds, section.index);
  });
  return { id: randomUUID(), requestedMode, mode, status: 'active', startedAt: iso(timestamp), completedAt: null,
    configVersion: config.version, flowVersion: FLOW_VERSION, curriculumVersion: CURRICULUM_VERSION,
    topicId: topic.id, topicTitle: topic.title, levelId: level.id, levelNumber: level.number, levelTitle: level.title,
    qualifiesForLevelCompletion: false, currentTrialIndex: 0, trials, sections,
    contentSnapshot: structuredClone({ ...config, flowVersion: FLOW_VERSION, curriculumVersion: CURRICULUM_VERSION, contentVersion: CONTENT_VERSION, audioVersion: AUDIO_VERSION,
      assetVersion: ASSET_VERSION, legacyPracticeOrder: config.practiceOrder, practiceOrder, practiceOrderMode: 'section-cycles',
      practiceOrderNote: '每个小站按词表顺序练习两轮。', sections, words: topic.words, topic, level }) };
}
function summarize(session) {
  const context = sessionWithTopic(session);
  const phases = {};
  for (const t of session.trials) {
    const p = phases[t.phase] ??= { total: 0, completed: 0, pending: 0, firstIndependentCorrect: 0, firstCorrectWithHelp: 0,
      firstIncorrect: 0, noFirstAnswer: 0, retryCorrect: 0, technicalIssueTrials: 0, skips: 0, demonstrated: 0, audioErrors: 0, deviceErrors: 0,
      hints: 0, parentHelps: 0, replays: 0 };
    p.total++; if (t.outcome) p.completed++; else p.pending++;
    if (t.audioErrors || t.deviceErrors) p.technicalIssueTrials++;
    else if (!t.firstAnswer && t.outcome && t.phase !== 'teach') p.noFirstAnswer++;
    else if (!t.firstAnswer) { /* Unattempted and demonstration trials are not failed measurements. */ }
    else if (!t.firstAnswer.correct) p.firstIncorrect++;
    else if (t.firstAnswer.hadHelp) p.firstCorrectWithHelp++;
    else p.firstIndependentCorrect++;
    if (t.outcome === 'skipped') p.skips++;
    if (t.outcome === 'retry_correct' && !t.audioErrors && !t.deviceErrors) p.retryCorrect++;
    if (t.outcome === 'demonstrated') p.demonstrated++;
    p.audioErrors += t.audioErrors; p.deviceErrors += t.deviceErrors;
    p.hints += t.helpCount; p.parentHelps += t.parentHelpCount; p.replays += t.replayCount;
  }
  return { id: session.id, requestedMode: session.requestedMode, mode: session.mode, status: session.status,
    topicId: context.topicId, topicTitle: context.topicTitle, levelId: context.levelId, levelNumber: context.levelNumber,
    levelTitle: context.levelTitle, qualifiesForLevelCompletion: context.qualifiesForLevelCompletion,
    startedAt: session.startedAt, completedAt: session.completedAt, configVersion: session.configVersion,
    flowVersion: flowVersionFor(session), curriculumVersion: session.curriculumVersion ?? session.contentSnapshot?.curriculumVersion ?? null, phases };

}

function eligibility(sessions, topicId = 'toys', levelId = 'level-1', timestamp = Date.now()) {
  const completed = sessions.filter(session => topicIdFor(session) === topicId && levelIdFor(session) === levelId && session.status === 'completed' && session.completedAt)
    .sort((a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt));
  const firstCompletedAt = completed.find(qualifiesForLevelCompletion)?.completedAt || null;
  const lastCompletedAt = completed.at(-1)?.completedAt || null;
  const eligibleAt = firstCompletedAt && lastCompletedAt ? Date.parse(lastCompletedAt) + DELAY_MS : null;
  return { firstCompletedAt, lastCompletedAt, referenceCompletedAt: lastCompletedAt,
    delayedAvailableAt: eligibleAt !== null ? iso(eligibleAt) : null, delayedEligible: eligibleAt !== null && timestamp >= eligibleAt };
}
function eligibilityByTopic(sessions, timestamp) {
  return Object.fromEntries(TOPICS.map(topic => [topic.id, eligibility(sessions, topic.id, 'level-1', timestamp)]));
}
function levelProgressByTopic(sessions, timestamp) {
  return Object.fromEntries(TOPICS.map(topic => {
    const progress = [];
    for (const level of topic.levels) {
      const matching = sessions.filter(session => topicIdFor(session) === topic.id && levelIdFor(session) === level.id);
      const completed = matching.find(qualifiesForLevelCompletion);
      const previous = progress.at(-1);
      const unlocked = !previous || (previous.unlocked && previous.completed);
      progress.push({ levelId: level.id, number: level.number, title: level.title, unlocked, completed: !!completed,
        unlockSource: !previous ? 'initial' : unlocked ? 'previous_level' : null,
        unlockedBySessionId: previous && unlocked ? previous.completedSessionId : null,
        completedSessionId: completed?.id ?? null,
        activeSession: matching.find(session => session.status === 'active') ?? null,
        ...eligibility(sessions, topic.id, level.id, timestamp) });
    }
    return [topic.id, progress];
  }));
}
function applyEvent(session, data, timestamp) {
  if (data.type === 'answer' && !targetsFor(session).includes(data.choice)) fail(400, 'invalid_choice', '请选择当前主题里的项目。');
  if (session.status !== 'active') fail(409, 'session_complete', '这次活动已经完成。');
  const t = session.trials[session.currentTrialIndex];
  if (t.id !== data.trialId) fail(409, 'trial_out_of_order', '活动进度已经改变，请恢复当前进度。', { currentTrialId: t.id });
  if (data.type === 'answer' && !t.choices.includes(data.choice)) fail(400, 'invalid_choice', '请选择这道题显示的三个选项之一。');
  if (data.type === 'demonstrated' && t.phase !== 'teach') fail(400, 'invalid_phase_event', '当前环节不接受示范完成记录。');
  if (data.type === 'answer' && t.phase === 'teach') fail(400, 'invalid_phase_event', '示范环节不进行测评。');
  if (data.type === 'help') t.helpCount++;
  if (data.type === 'parent_help') t.parentHelpCount++;
  if (data.type === 'replay') t.replayCount++;
  if (data.type === 'audio_error') t.audioErrors++;
  if (data.type === 'device_error') t.deviceErrors++;
  if (data.type === 'skip') t.outcome = 'skipped';
  if (data.type === 'demonstrated') t.outcome = 'demonstrated';
  if (data.type === 'answer') {
    t.attempts++;
    const correct = data.choice === t.target; const hadHelp = t.helpCount > 0 || t.parentHelpCount > 0;
    t.firstAnswer ??= { choice: data.choice, correct, hadHelp, hadTechnicalError: t.audioErrors > 0 || t.deviceErrors > 0, at: iso(timestamp) };
    if (correct) t.outcome = t.audioErrors || t.deviceErrors ? 'technical_issue' : t.attempts > 1 ? 'retry_correct' : hadHelp ? 'assisted' : 'independent';
    else if (TEST_PHASES.has(t.phase) || t.attempts >= 2) t.outcome = t.audioErrors || t.deviceErrors ? 'technical_issue' : 'incorrect';
  }
  if (t.outcome) {
    t.completedAt = iso(timestamp); session.currentTrialIndex++;
    if (session.currentTrialIndex >= session.trials.length) { session.status = 'completed'; session.completedAt = iso(timestamp); }
  }
  session.qualifiesForLevelCompletion = qualifiesForLevelCompletion(session);
  return session;
}
export { ApiError, fail, requireKeys, validId, iso, topicForId, levelForId, sessionWithTopic,
  qualifiesForLevelCompletion, newSession, summarize, eligibility, eligibilityByTopic,
  levelProgressByTopic, applyEvent, TYPES, OBSERVATION_STATUSES };
