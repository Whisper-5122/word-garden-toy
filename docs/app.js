import {icons,toy,bear,basket,landscape,heroScene} from './art.js';
import {TOPICS,FLOW_VERSION,ASSET_VERSION} from './catalog.js';
import {topicArt} from './topic-art.js';
import {createClientId} from './id.js';
import {localApi,subscribeLocalChanges} from './local-api.js';

const $ = (s,root=document)=>root.querySelector(s);
const $$ = (s,root=document)=>[...root.querySelectorAll(s)];
const esc = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=createClientId;
const allWords=topics=>topics.flatMap(t=>(t.levels?.length?t.levels:[t]).flatMap(level=>level.words));
const names=Object.fromEntries(allWords(TOPICS).map(w=>[w.id,w.cn]));
let selectedTopicId='toys',selectedLevelId='level-1',selectedLevels={};
try{selectedTopicId=localStorage.getItem('wg.toy.topic')||'toys';selectedLevels=JSON.parse(localStorage.getItem('wg.toy.selected-levels')||'{}')||{};selectedLevelId=selectedLevels[selectedTopicId]||'level-1';}catch{}
const availableTopics=()=>(bootstrap?.topics?.length?bootstrap.topics:TOPICS).map(t=>t.id==='toys'&&bootstrap?.config?{...t,title:bootstrap.config.title||t.title,description:bootstrap.config.description}:t);
const topicById=id=>availableTopics().find(t=>t.id===id)||TOPICS.find(t=>t.id===id)||TOPICS[0];
const selectedTopic=()=>topicById(selectedTopicId);
const levelsFor=id=>{const t=topicById(id);return t.levels?.length?t.levels:[{...t,id:'level-1',number:1}];};
const selectedLevel=()=>levelsFor(selectedTopicId).find(level=>level.id===selectedLevelId)||levelsFor(selectedTopicId)[0];
const selectedLesson=()=>({...selectedTopic(),...selectedLevel(),id:selectedTopicId,topicTitle:selectedTopic().title,levelId:selectedLevelId});
const lessonTopic=()=>{const t=session?.contentSnapshot?.topic||selectedLesson(),level=session?.contentSnapshot?.level;return {...t,...(level||{}),id:session?.topicId||t.id,topicTitle:topicById(session?.topicId||selectedTopicId).title,levelId:session?.levelId||'level-1',levelNumber:session?.levelNumber||level?.number||1};};
const wordFor=id=>lessonTopic()?.words?.find(w=>w.id===id)||allWords(availableTopics()).find(w=>w.id===id)||{id,label:id,cn:names[id]||id,prompt:id};
const visual=(id,variant=0)=>topicArt(id,variant)||(['ball','car','duck'].includes(id)?toy(id,variant):'<svg viewBox="0 0 240 220" class="toy-art" aria-hidden="true"><rect x="28" y="35" width="184" height="150" rx="30" fill="#f7e4ee"/><text x="120" y="118" text-anchor="middle" fill="#9b6b84" font-size="16">图画准备中</text></svg>');
function selectLevel(id){selectedLevelId=levelsFor(selectedTopicId).some(level=>level.id===id)?id:'level-1';selectedLevels[selectedTopicId]=selectedLevelId;try{localStorage.setItem('wg.toy.selected-levels',JSON.stringify(selectedLevels));}catch{}}
function selectTopic(id){selectedTopicId=TOPICS.some(t=>t.id===id)?id:'toys';selectLevel(selectedLevels[selectedTopicId]||'level-1');try{localStorage.setItem('wg.toy.topic',selectedTopicId);}catch{}}
function levelProgress(topicId=selectedTopicId,levelId=selectedLevelId,source=bootstrap){return source?.levelProgressByTopic?.[topicId]?.find(level=>level.levelId===levelId)||{levelId,unlocked:levelId==='level-1',completed:false};}
function activeFor(id=selectedTopicId,levelId=selectedLevelId){const progress=bootstrap?.levelProgressByTopic?.[id]?.find(level=>level.levelId===levelId);if(progress)return progress.activeSession;if(session?.status==='active'&&(session.topicId||'toys')===id&&(session.levelId||'level-1')===levelId)return session;if(levelId!=='level-1')return null;return bootstrap?.activeSessions?.[id]||(id==='toys'?bootstrap?.activeSession:null);}
function updateActive(value){const id=value.topicId||'toys',levelId=value.levelId||'level-1',progress=bootstrap?.levelProgressByTopic?.[id]?.find(level=>level.levelId===levelId);if(progress){progress.activeSession=value.status==='active'?value:null;if(value.qualifiesForLevelCompletion){progress.completed=true;progress.completedSessionId=value.id;}}if(levelId==='level-1'){bootstrap.activeSessions??={};bootstrap.activeSessions[id]=value.status==='active'?value:null;if(id==='toys')bootstrap.activeSession=bootstrap.activeSessions[id];}}
function topicEligibility(){return levelProgress(selectedTopicId,selectedLevelId,parentReport?.levelProgressByTopic?parentReport:bootstrap);}
const phaseNames={baseline:'先试试看',teach:'点一点，认识单词',memory:'听一听，记住单词',practice:'听一句，找一找',check:'换个样子找一找',review:'再来找一找',delayed:'隔一天，再试试看'};
const app=$('#app');
let bootstrap=null,session=null,view='home',parentToken='',parentReport=null,adultTab='report';
let muted=false,audio=null,audioPlaying=false,audioReady=false,audioError=false,busy=false,pending=null,feedback='',modalReturnFocus=null;
let shownTrial='',toastTimer,justCompletedSession=null;
let priorReviewNote='';
let lastRenderedView='',lastAnimatedPhase='';
const reduceMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOTION_ASSETS={welcome:'./motion/garden-welcome-v4.mp4',complete:'./motion/garden-complete-v4.mp4'};
const MOTION_POSTERS={welcome:'./motion/garden-welcome-v4-poster.png',complete:'./motion/garden-complete-v4-poster.png'};
const motionPlayed=new Set();
const OPENING_SEEN_KEY='wg.toy.opening.seen.v6';
const OPENING_MEDIA={landscape:'./motion/garden-opening-v6',portrait:'./motion/garden-opening-portrait-v6'};
let opening=null,openingSeen=false;
try{openingSeen=sessionStorage.getItem(OPENING_SEEN_KEY)==='1';}catch{}
const acknowledgedBreaks=new Set();
try{JSON.parse(localStorage.getItem('wg.toy.break-ack.v3')||'[]').forEach(key=>acknowledgedBreaks.add(key));}catch{}
function breakKey(){return `${session?.id}:${current()?.sectionIndex}`;}
function needsStationBreak(){const t=current();return session?.mode==='practice'&&session?.flowVersion===FLOW_VERSION&&session?.status==='active'&&t?.sectionIndex>0&&session.currentTrialIndex>0&&session.trials[session.currentTrialIndex-1]?.sectionIndex!==t.sectionIndex&&!acknowledgedBreaks.has(breakKey());}
function confirmStationBreak(){acknowledgedBreaks.add(breakKey());try{localStorage.setItem('wg.toy.break-ack.v3',JSON.stringify([...acknowledgedBreaks]));}catch{}}
try {muted=localStorage.getItem('wg.toy.muted')==='true';pending=JSON.parse(sessionStorage.getItem('wg.toy.pending')||'null');} catch{}

async function api(path,options={}){return localApi(path,options);}
function announce(text){$('#announcer').textContent=text;}
function toast(text){clearTimeout(toastTimer);$('#toast').textContent=text;$('#toast').hidden=false;toastTimer=setTimeout(()=>$('#toast').hidden=true,4200);}
function storePending(){try {pending?sessionStorage.setItem('wg.toy.pending',JSON.stringify(pending)):sessionStorage.removeItem('wg.toy.pending');}catch{}}
function stopAudio(){if(audio){audio.pause();audio.currentTime=0;audio=null;}audioPlaying=false;}
function soundButton(){return `<button class="round-button" data-action="sound" aria-label="${muted?'开启声音':'关闭声音'}" title="${muted?'开启声音':'关闭声音'}">${muted?icons.muted:icons.sound}</button>`;}
function header(adult=false){return `<header class="topbar"><button class="brand" data-action="home" aria-label="硬核萌趣小熊单词花园，回到首页"><span class="brand-mark">${bear({mini:true})}</span><span class="brand-letters"><span class="brand-cn"><span>硬核萌趣</span><span>小熊单词花园</span></span><span class="brand-en">WORD GARDEN</span></span></button><nav class="top-actions" aria-label="页面工具">${adult?'':soundButton()}<button class="quiet-button" aria-label="${adult?'回到小熊身边':'家长空间'}" data-action="${adult?'home':'parent'}">${adult?icons.home:icons.parent}<span class="parent-label">${adult?'回到小熊身边':'家长空间'}</span></button></nav></header>`;}
function render(){
  if(view==='game')renderGame();else if(view==='break')renderBreak();else if(view==='complete')renderComplete();else if(view==='parent')renderParent();else if(view==='levels')renderLevels();else renderHome();
  bindShared();renderPending();animateView();bindMotionMedia();
}
function renderHome(){
  const topics=['numbers','letters','colors','family','toys','fruits'].map(topicById);
  app.innerHTML=`<div class="app-shell garden-shell">${header()}${landscape()}<main class="garden-main"><section class="garden-intro"><div><div class="eyebrow">A LITTLE TOY FOR FAMILY TIME</div><h1>今天，想认识谁？</h1><p>和家人一起选个主题，开始一小段陪玩时光。<br class="mobile-break">每关 10 位单词朋友，想休息就停下。</p></div><div class="garden-bear">${bear()}${motionSlot('welcome')}<button class="garden-greeting" data-action="greeting" aria-label="听配音介绍单词花园">${icons.sound}<span>Hello!</span></button></div></section><div class="local-save-note"><span><strong>亲子互动玩具 · 免费体验</strong><br>进度只存在当前设备的浏览器中；换设备或清理站点数据不会自动找回。</span><a href="./about.html">家长说明</a></div><section class="topic-grid" aria-label="选择陪玩主题">${topics.map(t=>{const levels=levelsFor(t.id),progress=levels.map(level=>levelProgress(t.id,level.id)),completed=progress.filter(p=>p.completed).length,active=progress.some(p=>p.activeSession);return `<button class="topic-card topic-${t.id}" data-topic="${t.id}" aria-label="${esc(t.title)}：选择关卡"><span class="topic-word-count">${levels.length} 关 · 每关 10 词</span><span class="topic-card-art">${t.words.slice(0,3).map(w=>`<span>${visual(w.id)}</span>`).join('')}</span><span class="topic-card-copy"><strong>${esc(t.title)}</strong><span class="topic-subtitle">${esc(completed?`已完成 ${completed} / ${levels.length} 关`:t.subtitle||'从第一关慢慢认识')}</span></span><span class="topic-enter">${active?'继续喜欢的小冒险':'选一关，开始认识'}<span class="topic-play">${icons.play}</span></span></button>`;}).join('')}</section><div class="garden-bottom"><span>${icons.leaf}完成一关，打开 10 个新的单词朋友。</span><span>${icons.parent}可以和家长一起玩，想休息就停下。</span></div><button class="opening-replay" data-action="opening-replay">${icons.replay}重看欢迎动画</button></main></div>`;
  $$('[data-topic]').forEach(el=>el.addEventListener('click',()=>{stopAudio();selectTopic(el.dataset.topic);view='levels';render();}));
}
function renderLevels(){
  const topic=selectedTopic(),levels=levelsFor(topic.id);
  app.innerHTML=`<div class="app-shell garden-shell">${header()}${landscape()}<main class="levels-main"><button class="text-button levels-back" data-action="home">‹ 回到主题花园</button><div class="levels-heading"><div><div class="eyebrow">TEN LITTLE WORDS AT A TIME</div><h1>${esc(topic.title)}</h1><p>每关 10 个单词，分 3 小站认识。<br>完成这一关，再和下一关的新朋友见面。</p></div><div class="levels-character">${bear()}</div></div><section class="level-grid" aria-label="选择关卡">${levels.map(level=>{const progress=levelProgress(topic.id,level.id),active=activeFor(topic.id,level.id),legacy=active&&active.flowVersion!==FLOW_VERSION,closed=bootstrap?.config?.enabled===false&&(!active||legacy),locked=!progress.unlocked;const status=locked?'还未解锁':active?'正在进行':progress.completed?'已经完成':'已经解锁',action=locked?`完成第 ${level.number-1} 关后开启`:closed?'花园暂时休息中':legacy?'开始 10 词版':active?'继续这一关':progress.completed?'再认识一次':'开始这一关';return `<article class="level-card ${locked?'is-locked':''} ${progress.completed?'is-completed':''}"><div class="level-card-top"><span class="level-number">第 ${level.number} 关</span><span class="level-status">${progress.completed?icons.check:locked?icons.clock:icons.leaf}${status}</span></div><div class="level-card-art">${level.words.slice(0,3).map(w=>`<span>${visual(w.id)}</span>`).join('')}</div><h2>${esc(level.title)}</h2><p>${esc(level.subtitle)}</p><div class="level-meta"><span>10 个单词朋友</span><span>3 个小站 · 可以暂停</span></div><button class="${locked?'secondary-button':'primary-button'}" data-level="${level.id}" ${locked||closed?'disabled':''}>${locked?'':icons.play}${action}</button><span class="level-note">${locked?'上一关的 10 个认词卡都听过，并走完旅程就会开启。':progress.completed?'这一关已经完成，也可以再回来玩。':'提示和家长帮助都可以，不需要每题都答对。'}</span></article>`;}).join('')}</section><p class="levels-footer">不需要一次玩完一关。回到这里，可以从保存的位置继续。</p></main></div>`;
  $$('[data-level]').forEach(el=>el.addEventListener('click',()=>{selectLevel(el.dataset.level);startAdventure();}));
}
async function startAdventure(){
  if(busy)return;
  if(pending){toast('先保存上一步的尝试，再开始新的主题。');renderPending();return;}
  if(!levelProgress().unlocked){toast('先完成上一关，再认识这一关的新朋友。');return;}
  if(!bootstrap?.hasFamily){setupModal();return;}
  const active=activeFor();
  if(active){if(active.flowVersion!==FLOW_VERSION){await createSession('practice',true);return;}session=active;view='game';feedback='';shownTrial='';render();return;}
  await createSession('practice');
}
async function createSession(mode,restart=false){
  if(busy)return;busy=true;
  try{const result=await api('/api/sessions',{method:'POST',body:JSON.stringify({mode,topicId:selectedTopicId,levelId:selectedLevelId,...(restart?{restart:true}:{})})});session=result.session||result;selectTopic(session.topicId||selectedTopicId);selectLevel(session.levelId||'level-1');updateActive(session);priorReviewNote=(mode==='delayed'&&session.mode!=='delayed')?'本关尚未满足延迟检查条件，本次记作普通复习。':'';view='game';feedback='';shownTrial='';closeModal();render();if(priorReviewNote)toast(priorReviewNote);}catch(e){toast(e.message);}finally{busy=false;}
}
function current(){return session?.trials?.[session.currentTrialIndex];}
function renderBreak(){
  const t=current();if(!t){view='complete';renderComplete();return;}
  const completedSection=t.sectionIndex,previousIds=session.trials.find(x=>x.sectionIndex===completedSection-1)?.sectionWordIds||[];
  stopAudio();
  app.innerHTML=`<div class="app-shell">${header()}${landscape()}<main class="station-break"><div class="break-character">${bear()}</div><div class="eyebrow" style="justify-content:center">A LITTLE PAUSE</div><h1>这一小站，先到这里。</h1><p>第 ${completedSection} 小站的尝试已经保存。<br>可以休息，也可以再认识 ${t.sectionWordIds?.length||3} 位新朋友。</p><div class="station-word-keepsakes" aria-label="这一站认识过的单词">${previousIds.map(id=>`<div>${visual(id)}<span>${esc(wordFor(id).label)}</span></div>`).join('')}</div><div class="break-actions"><button class="primary-button" data-action="next-station">继续第 ${completedSection+1} 小站</button><button class="secondary-button" data-action="home">今天先到这里</button></div><p class="fine-print">不需要一次玩完整个单元。下次从本主题的这一关继续就好。</p></main></div>`;
  $('[data-action="next-station"]').addEventListener('click',()=>{confirmStationBreak();view='game';shownTrial='';render();});
}
function renderGame(){
  if(session?.status==='abandoned'){updateActive(session);view='levels';renderLevels();toast('旧旅程记录已保留，请选择关卡继续 10 词版。');return;}
  const t=current();if(!t||session.status==='completed'){justCompletedSession=session;view='complete';renderComplete();return;}
  if(needsStationBreak()){view='break';renderBreak();return;}
  if(shownTrial!==`${session.id}:${t.id}`){shownTrial=`${session.id}:${t.id}`;audioReady=false;audioError=false;feedback='';stopAudio();}
  const phase=t.phase||'practice',teach=phase==='teach',memory=phase==='memory',test=['baseline','check','delayed','review'].includes(phase);
  const staged=session.mode==='practice'&&session.flowVersion===FLOW_VERSION;
  const stationTrials=staged?session.trials.filter(x=>x.sectionIndex===t.sectionIndex):session.trials;
  const stationPosition=stationTrials.findIndex(x=>x.id===t.id);
  const phaseTrials=stationTrials.filter(x=>(x.phase||'practice')===phase),phaseIndex=phaseTrials.findIndex(x=>x.id===t.id);
  const stationPercent=Math.round(100*Math.max(0,stationPosition)/stationTrials.length);
  const hinted=!test&&!teach&&(t.helpCount||0)>0;
  const variant=['check','delayed','review'].includes(phase)?1:0;
  const displayTitle=teach?'点点图画，认识一个新朋友':memory?'听听名字，它躲在哪张图里？':phase==='baseline'?'先帮小熊试着找一找':phase==='check'?'换了样子，还能找到吗？':phase==='delayed'?'又见面啦，再来找一找！':'听听请求，该找哪一个？';
  app.innerHTML=`<div class="app-shell">${header()}${landscape()}<main class="learn-main" data-phase="${phase}"><div class="station-header"><span class="station-chip">${staged?`第 ${t.sectionIndex+1} 小站 / 共 3 站`:(session.mode==='delayed'?'隔日小检查':session.mode==='review'?'复习小旅程':'旧版小旅程')}</span><span>${staged?`本站认识 ${t.sectionWordIds.length} 个词，想休息随时停下`:`共 ${session.trials.length} 个小任务，可随时休息`}</span></div><div class="lesson-top"><span class="progress-label">${esc(phaseNames[phase])}</span><div class="progress-track continuous" role="progressbar" aria-label="${staged?'本站':'本次'}已完成的步骤" aria-valuemin="0" aria-valuemax="${stationTrials.length}" aria-valuenow="${Math.max(0,stationPosition)}"><span class="progress-fill" style="width:${stationPercent}%"></span></div><span class="progress-count">${phaseIndex+1} / ${phaseTrials.length}</span></div><div class="stage-head"><p class="stage-kicker">${esc(lessonTopic().topicTitle)} · 第 ${lessonTopic().levelNumber} 关 · ${teach?'HELLO, LITTLE WORD!':memory?'A LITTLE WORD GAME':test?'听一听，再选一个':'LISTEN · FIND · PLAY'}</p><h1>${displayTitle}</h1>${teach?'':`<button class="audio-task ${audioPlaying?'playing':''}" data-action="task-audio">${icons.sound}<span>${audioPlaying?'配音正在播放…':audioReady?'再听一遍':'点这里，听一听配音'}</span></button>`}<p class="stage-help ${feedback?'feedback':''}">${esc(feedback||(teach?'点一点，听听它的英文名字。':memory?'我们刚刚认识过它。听一听，想一想。':test?'不知道也没关系，可以暂时跳过。':'听完以后，点一下你找到的图画。'))}</p></div>${audioError?`<div class="audio-error" role="status"><span>声音没能播放，请重听或请家长代读。</span><button data-action="read-parent">家长代读</button></div>`:''}${teach?`<div class="teach-area word-explore"><button class="teach-illustration learn-toy learn-${t.target}" data-action="teach-toy" aria-label="点${wordFor(t.target).cn}，听英语单词 ${t.target}">${visual(t.target)}<span class="tap-invitation">${icons.sound}<span>点点我</span></span></button><div class="teach-copy"><span class="word-label">我的英文名字</span><div class="english-word">${esc(wordFor(t.target).label)}</div><p class="word-translation">${esc(wordFor(t.target).cn)}</p><button class="audio-task" data-action="teach-name">${icons.sound}再听听这个单词</button><button class="text-button" data-action="teach-request">听一句英语</button></div></div><div class="teach-next"><button class="primary-button green" data-action="demonstrated" ${!audioReady?'disabled':''}>${icons.check}${audioReady?'认识啦，继续':'先点图画听一听'}</button></div>`:`<div class="toy-grid" role="group" aria-label="选择配音说的那张图">${t.choices.map(id=>`<button class="toy-choice ${hinted&&id===t.target?'hinted':''}" data-choice="${id}" aria-label="${esc(wordFor(id).cn)}" ${!audioReady||busy?'disabled':''}>${visual(id,variant)}</button>`).join('')}</div>`}<div class="lesson-controls"><button class="secondary-button" data-action="how-to">${icons.sound}怎么玩</button>${!teach&&!test?`<button class="secondary-button" data-action="hint">${icons.leaf}给我一点提示</button>`:''}<button class="secondary-button" data-action="parent-help">${icons.parent}家长帮忙了</button><button class="text-button" data-action="skip">暂时跳过</button></div><p class="lesson-sidenote">${test?'这次先自己试一试，不着急告诉你答案。':'每次尝试都在认识新朋友。想休息，可以回到首页。'}</p><div class="lesson-bear">${bear()}</div></main></div>`;
  $('[data-action="task-audio"]')?.addEventListener('click',()=>playTask());
  $('[data-action="how-to"]')?.addEventListener('click',()=>playClip(phase==='baseline'?'baseline':['check','review'].includes(phase)?'check':phase==='delayed'?'delayed':teach?'learn-guide':memory?'memory':'listen'));
  $('[data-action="teach-name"]')?.addEventListener('click',playTeach);
  $('[data-action="teach-toy"]')?.addEventListener('click',playTeach);
  $('[data-action="teach-request"]')?.addEventListener('click',()=>playClip(`give-${t.target}`,true));
  $('[data-action="demonstrated"]')?.addEventListener('click',()=>submitEvent('demonstrated'));
  $$('[data-choice]').forEach(el=>el.addEventListener('click',()=>choose(el.dataset.choice)));
  $('[data-action="hint"]')?.addEventListener('click',()=>submitEvent('help'));
  $('[data-action="parent-help"]')?.addEventListener('click',()=>submitEvent('parent_help'));
  $('[data-action="skip"]')?.addEventListener('click',()=>submitEvent('skip'));
  $('[data-action="read-parent"]')?.addEventListener('click',parentRead);
}
async function playTask(){
  if(busy||audioPlaying)return;
  const t=current();if(!t)return;
  if(audioReady){const okay=await submitEvent('replay',{rerender:false});if(!okay)return;}
  await playClip(t.phase==='memory'?t.target:`give-${t.target}`,true);
}
async function playTeach(){
  if(busy||audioPlaying)return;const t=current();if(!t)return;
  if(audioReady){const okay=await submitEvent('replay',{rerender:false});if(!okay)return;}
  $('.learn-toy')?.classList.add('is-playing');
  animateWord($('.learn-toy'));
  await playClip(t.target,true);
}
async function playClip(name,forTask=false){
  if(audioPlaying)stopAudio();
  if(muted){muted=false;try{localStorage.setItem('wg.toy.muted','false');}catch{}}
  if(forTask){audioReady=false;$$('[data-choice],[data-action="demonstrated"]').forEach(el=>el.disabled=true);}
  audio=new Audio(`./audio/${name}.mp3?v=${encodeURIComponent(ASSET_VERSION)}`);const playing=audio;audioPlaying=true;
  const sameTrial=shownTrial;
  if(forTask)$$('[data-action="task-audio"]').forEach(el=>{el.classList.add('playing');el.querySelector('span').textContent='配音正在播放…';});
  playing.addEventListener('ended',()=>{if(audio!==playing)return;audioPlaying=false;audio=null;if(forTask&&sameTrial===shownTrial){audioReady=true;audioError=false;render();}else{$$('[data-action="task-audio"]').forEach(el=>{el.classList.remove('playing');el.querySelector('span').textContent=audioReady?'再听一遍':'点这里，听一听配音';});}}, {once:true});
  try{await playing.play();}catch(e){if(audio!==playing)return;audioPlaying=false;audio=null;if(forTask&&sameTrial===shownTrial){audioReady=false;audioError=true;await submitEvent('audio_error',{rerender:false});render();}else toast('声音没有播放，请再点一次。');}
  playing.addEventListener('error',async()=>{if(audio!==playing)return;audioPlaying=false;audio=null;if(forTask&&sameTrial===shownTrial){audioReady=false;audioError=true;await submitEvent('audio_error',{rerender:false});render();}},{once:true});
}
async function parentRead(){
  const t=current();const okay=await submitEvent('parent_help');if(!okay)return;
  openModal(`<div class="modal-icon">${icons.parent}</div><h2>请家长代读</h2><p>这次会记录为“家长帮助过”，声音问题也会单独保留。</p><div class="notice" style="font-size:22px;color:#4c765e">${esc(['teach','memory'].includes(t.phase)?(wordFor(t.target).audioWord||wordFor(t.target).label):wordFor(t.target).prompt)}</div><p>只念英文，不指向答案。念完后让孩子自己选择。</p><button class="primary-button green" id="parent-read-done">读完了，让孩子试试</button>`);
  $('#parent-read-done').addEventListener('click',()=>{audioReady=true;closeModal();render();});
}
async function choose(choice){
  if(!audioReady||busy)return;
  const old=current(),phase=old.phase,correct=choice===old.target,oldIndex=session.currentTrialIndex;
  const okay=await submitEvent('answer',{choice,rerender:false});if(!okay)return;
  if(['practice','memory'].includes(phase)&&!correct){
    if(session.currentTrialIndex===oldIndex){feedback=phase==='memory'?'还差一点点！再听听名字，也可以看看提示。':'再听听小熊的话，也可以请它提示。';render();const wrong=$(`[data-choice="${choice}"]`);wrong?.classList.add('wrong');}
    else {render();openModal(`<h2>一起看一看</h2><p>${phase==='memory'?'这个单词，说的就是它。再认识一次吧。':'刚刚听到的，说的就是它。我们一起认识它，再继续。'}</p><div style="width:170px;margin:0 auto">${visual(old.target)}</div><p class="demo-word">${esc(wordFor(old.target).label)}<span>${names[old.target]}</span></p><button class="audio-task" id="demo-audio" style="margin:0 auto 20px;display:flex">${icons.sound}再听一次</button><button class="primary-button green" id="demo-next">继续小冒险</button>`);$('#demo-audio').addEventListener('click',()=>playClip(phase==='memory'?old.target:`give-${old.target}`));$('#demo-next').addEventListener('click',()=>{closeModal();render();});}
  }else if(['practice','memory'].includes(phase)&&correct){busy=true;await showCorrectMoment(choice,wordFor(old.target).label);busy=false;render();announce(`${wordFor(old.target).label}，你找到它啦。`);}
  else render();
}
async function submitEvent(type,{choice,rerender=true}={}){
  if(busy||!session)return false;
  if(pending){renderPending();return false;}
  const t=current();if(!t)return false;
  pending={sessionId:session.id,event:{eventId:uid(),trialId:t.id,type,...(choice?{choice}:{})}};storePending();
  return sendPending(rerender);
}
async function sendPending(rerender=true){
  if(busy||!pending)return false;
  busy=true;const task=pending;
  $$('[data-choice],[data-action="demonstrated"],[data-action="skip"],[data-action="hint"],[data-action="parent-help"]').forEach(b=>b.disabled=true);
  try {
    const result=await api(`/api/sessions/${encodeURIComponent(task.sessionId)}/events`,{method:'POST',body:JSON.stringify(task.event)});
    session=result.session||result;selectTopic(session.topicId||selectedTopicId);selectLevel(session.levelId||'level-1');updateActive(session);
    pending=null;storePending();busy=false;
    if(task.event.type==='help')feedback='小熊给了一个小提示，再试试看。';
    if(task.event.type==='parent_help')feedback='谢谢家人的帮助，我们慢慢来。';
    if(session.status==='completed'){justCompletedSession=session;view='complete';try{bootstrap=await api('/api/bootstrap');}catch{toast('本次记录已保存到此浏览器。重新打开页面后，可查看下一关的开放状态。');}}
    if(rerender)render();else renderPending();return true;
  }catch(e){busy=false;if(e.status===409){try{const data=await api(`/api/sessions/${encodeURIComponent(task.sessionId)}`);session=data.session||data;selectTopic(session.topicId||'toys');selectLevel(session.levelId||'level-1');pending=null;storePending();if(session.status==='abandoned'){updateActive(session);try{bootstrap=await api('/api/bootstrap');}catch{}session=activeFor(selectedTopicId)||null;view='home';render();toast('旧旅程记录已保留，请从主题卡继续 10 词版。');}else{updateActive(session);render();toast('这一步已在另一个页面更新，已同步最新记录。');}return false;}catch{}}
    if(e.status===401||e.status===404||e.code==='SESSION_NOT_FOUND'){pending=null;storePending();session=null;parentToken='';parentReport=null;justCompletedSession=null;view='home';stopAudio();closeModal();try{bootstrap=await api('/api/bootstrap');}catch{bootstrap=null;}render();toast('这段本机记录已不可用，已回到首页。');return false;}else if(pending)pending.error=e.message;storePending();renderPending();return false;}
}
function renderPending(){
  if(pending&&opening)finishOpening({restoreFocus:false});
  $('.network-banner')?.remove();if(!pending)return;
  const box=document.createElement('div');box.className='network-banner';box.setAttribute('role','alert');box.innerHTML=`<span>${esc(pending.error||'这一步正在等待保存，请稍等。')}</span><button id="retry-save" ${busy?'disabled':''}>${busy?'保存中…':'重新保存'}</button>`;document.body.append(box);$('#retry-save').addEventListener('click',()=>sendPending());
}
function renderComplete(){
  const done=justCompletedSession||session,topic=lessonTopic(),review=done?.mode!=='practice',passed=done?.qualifiesForLevelCompletion===true;
  const levels=levelsFor(done?.topicId||selectedTopicId),levelId=done?.levelId||'level-1',levelIndex=levels.findIndex(level=>level.id===levelId),nextLevel=levels[levelIndex+1];
  const nextOpen=passed&&nextLevel&&levelProgress(done.topicId,nextLevel.id).unlocked;
  const missingTeach=done?.trials?.filter(t=>t.phase==='teach'&&t.outcome!=='demonstrated').length||0;
  const heading=review?'谢谢你，又陪小熊玩了一次！':passed?'这一关，完成啦！':'这次的小冒险，先到这里。';
  const message=review?'每一次尝试，都值得被认真看见。复习不会开启新的关卡。':passed?`${topic.words.length} 个单词都认真认识过啦。${nextOpen?'下一关还有新的朋友，也可以今天先休息。':'现在可以休息一下，以后再回来玩。'}`:`尝试已经保存。${missingTeach?`还有 ${missingTeach} 个认词卡没有听完确认。`:''}下次可以重新认识这一关，再开启新朋友。`;
  app.innerHTML=`<div class="app-shell">${header()}${landscape()}<main class="complete-main"><div class="completion-scene">${bear()}${motionSlot('complete')}<div class="completion-words">${topic.words.slice(0,3).map(w=>`<span>${visual(w.id)}</span>`).join('')}</div><span class="completion-star">${icons.star}</span><span class="completion-star">${icons.star}</span><span class="completion-star">${icons.star}</span></div><div class="eyebrow" style="justify-content:center">${esc(topic.topicTitle)} · 第 ${topic.levelNumber} 关</div><h1>${heading}</h1><p>${esc(message)}</p><div class="real-world-card"><div class="icon">${icons.home}</div><div><h3>把小游戏带回生活</h3><p>${esc(topic.homeActivity)}</p></div></div><div class="complete-actions">${nextOpen?`<button class="primary-button" data-next-level="${nextLevel.id}">${icons.play}下一关 · 10 个新词</button>`:!review&&!passed?'<button class="primary-button" data-action="relearn-level">再认识这一关</button>':'<button class="primary-button" data-action="parent">请家长看看</button>'}<button class="secondary-button" data-action="home">今天先休息</button></div><button class="text-button complete-level-link" data-action="levels">查看本主题的关卡</button><p class="fine-print" style="margin-top:12px">这次尝试已经保存。按自己的节奏来，不需要一次学完。</p></main></div>`;
  $('[data-next-level]')?.addEventListener('click',e=>{selectTopic(done.topicId||'toys');selectLevel(e.currentTarget.dataset.nextLevel);startAdventure();});
  $('[data-action="relearn-level"]')?.addEventListener('click',()=>{selectTopic(done.topicId||'toys');selectLevel(levelId);startAdventure();});
}
function motionSlot(kind){return `<div class="motion-slot motion-${kind}" data-motion-slot="${kind}" hidden aria-hidden="true"></div>`;}
function animateView(){
  const changed=view!==lastRenderedView,phaseKey=view==='game'&&current()?`${session.id}:${current().sectionIndex??0}:${current().phase}`:'';
  if(!reduceMotion()&&!audioPlaying&&typeof HTMLElement.prototype.animate==='function'){
    if(['home','levels'].includes(view)&&changed){$$('.topic-card,.level-card').forEach((el,i)=>el.animate([{opacity:0,transform:'translateY(16px) scale(.97)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:420,delay:i*48,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'}));}
    if(view==='game'&&phaseKey!==lastAnimatedPhase&&!['baseline','check','delayed','review'].includes(current()?.phase)){
      $$('.stage-head,.word-explore,.toy-grid').forEach((el,i)=>el.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'translateY(0)'}],{duration:280,delay:i*35,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'}));
    }
    if(view==='complete'&&changed){$('.completion-scene')?.animate([{opacity:0,transform:'translateY(12px) scale(.96)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:500,easing:'cubic-bezier(.2,.8,.2,1)'});}
  }
  lastRenderedView=view;lastAnimatedPhase=phaseKey;
}
function animateWord(el){
  if(!el||reduceMotion()||typeof el.animate!=='function')return;
  el.animate([{transform:'scale(1)'},{transform:'scale(.96)',offset:.22},{transform:'scale(1.025)',offset:.62},{transform:'scale(1)'}],{duration:430,easing:'cubic-bezier(.2,.8,.2,1)'});
  const halo=document.createElement('span');halo.className='word-halo';el.append(halo);
  const animation=halo.animate([{opacity:.65,transform:'scale(.92)'},{opacity:0,transform:'scale(1.16)'}],{duration:650,easing:'ease-out'});animation.finished.then(()=>halo.remove()).catch(()=>halo.remove());
}
async function showCorrectMoment(choice,label){
  const el=$(`[data-choice="${choice}"]`);if(!el)return;
  const marker=document.createElement('span');marker.className='answer-confirmation';marker.innerHTML=`${icons.check}<span>${esc(label)}，找到啦！</span>`;el.append(marker);el.classList.add('answer-found');
  if(!reduceMotion()&&typeof marker.animate==='function')marker.animate([{opacity:0,transform:'translate(-50%,8px) scale(.92)'},{opacity:1,transform:'translate(-50%,0) scale(1)'}],{duration:210,easing:'cubic-bezier(.2,.8,.2,1)'});
  await new Promise(resolve=>setTimeout(resolve,reduceMotion()?330:620));
}
function bindMotionMedia(){
  $$('[data-motion-slot]').forEach(slot=>{
    const kind=slot.dataset.motionSlot,src=MOTION_ASSETS[kind],poster=MOTION_POSTERS[kind];
    if(!src)return;
    const container=slot.parentElement;
    let media;
    const ownsMedia=()=>media?.parentElement===slot;
    const show=()=>{if(!ownsMedia())return;slot.hidden=false;container.classList.add('motion-active');};
    const fallback=()=>{if(!ownsMedia())return;slot.hidden=true;container.classList.remove('motion-active');slot.replaceChildren();};
    if(motionPlayed.has(kind)||reduceMotion()){
      const image=document.createElement('img');media=image;image.alt='';image.src=poster;image.addEventListener('load',show,{once:true});image.addEventListener('error',fallback,{once:true});slot.append(image);return;
    }
    const video=document.createElement('video');media=video;video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=false;video.preload='metadata';video.poster=poster;video.setAttribute('aria-hidden','true');video.setAttribute('muted','');video.setAttribute('playsinline','');video.src=src;slot.append(video);
    video.addEventListener('error',()=>{video.pause();fallback();},{once:true});
    video.addEventListener('playing',()=>{if(ownsMedia()){show();motionPlayed.add(kind);}},{once:true});
    video.play().catch(()=>{video.pause();fallback();});
  });
}
function openingIsCurrent(state){return opening===state&&!state.closed;}
function openingStatus(state,message){if(openingIsCurrent(state))$('.opening-status',state.element).textContent=message;}
function releaseOpeningMedia(media){if(!media)return;media.pause();media.removeAttribute('src');try{media.load();}catch{}}
function settleHomeWelcome(){
  const slot=$('[data-motion-slot="welcome"]');if(!slot)return;
  $$('video',slot).forEach(releaseOpeningMedia);slot.replaceChildren();slot.hidden=true;slot.parentElement.classList.remove('motion-active');
  const image=document.createElement('img');image.alt='';image.src=MOTION_POSTERS.welcome;
  image.addEventListener('load',()=>{if(image.parentElement===slot){slot.hidden=false;slot.parentElement.classList.add('motion-active');}},{once:true});
  image.addEventListener('error',()=>{if(image.parentElement===slot){slot.hidden=true;slot.parentElement.classList.remove('motion-active');}},{once:true});
  slot.append(image);motionPlayed.add('welcome');
}
function finishOpening({restoreFocus=true}={}){
  const state=opening;if(!state)return;
  state.closed=true;opening=null;clearTimeout(state.timer);
  releaseOpeningMedia(state.video);releaseOpeningMedia(state.voice);
  state.element.remove();app.inert=false;app.removeAttribute('aria-hidden');document.body.classList.remove('opening-visible');
  if(restoreFocus){const target=state.returnFocus?.isConnected?state.returnFocus:$('[data-action="opening-replay"]');target?.focus?.();}
}
async function playOpeningVoice(){
  const state=opening;if(!state||state.closed)return;
  const button=$('[data-opening="sound"]',state.element);
  if(state.voice){const voice=state.voice;state.voice=null;releaseOpeningMedia(voice);button.innerHTML=`${icons.sound}<span>打开声音</span>`;button.setAttribute('aria-pressed','false');return;}
  clearTimeout(state.timer);state.deadline=Date.now()+10000;state.timer=setTimeout(()=>{if(openingIsCurrent(state))finishOpening();},10000);
  if(state.video&&!reduceMotion()){
    state.video.currentTime=0;state.video.hidden=false;
    try{state.video.play()?.then(()=>{if(openingIsCurrent(state))state.element.classList.add('is-playing');}).catch(()=>{if(openingIsCurrent(state)){state.video.hidden=true;state.element.classList.remove('is-playing');}});}catch{state.video.hidden=true;}
  }
  const voice=new Audio('./audio/opening-welcome.mp3?v=opening-v6');state.voice=voice;
  const reset=(failed=false)=>{if(!openingIsCurrent(state)||state.voice!==voice)return;state.voice=null;releaseOpeningMedia(voice);button.innerHTML=`${icons.sound}<span>打开声音</span>`;button.setAttribute('aria-pressed','false');if(failed)openingStatus(state,'声音暂时未能播放，可以安静地欣赏或直接进入。');};
  voice.addEventListener('ended',()=>reset(),{once:true});voice.addEventListener('error',()=>reset(true),{once:true});
  button.innerHTML=`${icons.muted}<span>关闭声音</span>`;button.setAttribute('aria-pressed','true');
  try{await voice.play();}catch{reset(true);}
}
function showOpening({manual=false}={}){
  if(opening||pending||busy||view!=='home')return false;
  if(!manual&&openingSeen)return false;
  openingSeen=true;try{sessionStorage.setItem(OPENING_SEEN_KEY,'1');}catch{}
  stopAudio();$$('.motion-slot video').forEach(video=>video.pause());settleHomeWelcome();
  const portrait=window.matchMedia('(orientation: portrait)').matches,base=OPENING_MEDIA[portrait?'portrait':'landscape'],staticOnly=reduceMotion();
  const element=document.createElement('section');element.className=`opening-shell${staticOnly?' is-static':''}`;element.setAttribute('role','dialog');element.setAttribute('aria-modal','true');element.setAttribute('aria-labelledby','opening-heading');
  element.innerHTML=`<h1 id="opening-heading" class="sr-only">欢迎来到硬核萌趣小熊单词花园</h1><p class="sr-only">欢迎画面默认静音。可以打开声音、跳过欢迎或直接进入单词花园。</p><div class="opening-fallback" hidden>${bear()}<p>欢迎来到单词花园</p></div><img class="opening-poster" src="${base}-poster.png" alt="" aria-hidden="true"><button class="opening-skip" data-opening="skip">跳过欢迎 ${icons.close}</button><div class="opening-bottom"><p class="opening-status" role="status"></p><div class="opening-controls"><button class="opening-sound" data-opening="sound" aria-pressed="false">${icons.sound}<span>打开声音</span></button><button class="opening-enter" data-opening="enter">进入单词花园 ${icons.play}</button></div></div>`;
  const state={element,video:null,voice:null,timer:null,closed:false,returnFocus:document.activeElement,deadline:Date.now()+(staticOnly?6000:10000)};opening=state;
  document.body.append(element);document.body.classList.add('opening-visible');app.inert=true;app.setAttribute('aria-hidden','true');
  const close=()=>{if(openingIsCurrent(state))finishOpening();};
  state.timer=setTimeout(close,staticOnly?6000:10000);
  $('[data-opening="skip"]',element).addEventListener('click',close);$('[data-opening="enter"]',element).addEventListener('click',close);$('[data-opening="sound"]',element).addEventListener('click',playOpeningVoice);
  $('.opening-poster',element).addEventListener('error',()=>{if(openingIsCurrent(state))$('.opening-fallback',element).hidden=false;},{once:true});
  element.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();close();}if(event.key==='Tab'){const buttons=$$('button',element),first=buttons[0],last=buttons.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}});
  $('[data-opening="skip"]',element).focus();
  if(!staticOnly){
    const video=document.createElement('video');state.video=video;video.className='opening-video';video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=false;video.preload='auto';video.poster=`${base}-poster.png`;video.setAttribute('muted','');video.setAttribute('playsinline','');video.setAttribute('aria-hidden','true');video.src=`${base}.mp4`;element.prepend(video);
    const fallback=()=>{if(!openingIsCurrent(state))return;video.pause();video.hidden=true;element.classList.remove('is-playing');element.classList.add('is-static');openingStatus(state,'欢迎画面已准备好，可以直接进入花园。');};
    video.addEventListener('playing',()=>{if(openingIsCurrent(state)){element.classList.add('is-playing');$('.opening-fallback',element).hidden=true;}},{once:true});video.addEventListener('ended',close,{once:true});video.addEventListener('error',fallback,{once:true});
    try{const playing=video.play();playing?.catch(fallback);}catch{fallback();}
  }
  return true;
}
document.addEventListener('visibilitychange',()=>{
  const state=opening;if(!state)return;
  if(document.hidden){state.resumeVideo=!!state.video&&!state.video.paused;state.resumeVoice=!!state.voice&&!state.voice.paused;state.video?.pause();state.voice?.pause();return;}
  if(Date.now()>=state.deadline){finishOpening();return;}
  if(state.resumeVideo&&!reduceMotion()&&!state.video?.hidden){try{state.video.play()?.catch(()=>{if(openingIsCurrent(state)){state.video.hidden=true;state.element.classList.remove('is-playing');}});}catch{state.video.hidden=true;}}
  if(state.resumeVoice&&state.voice){const voice=state.voice;const reset=()=>{if(!openingIsCurrent(state)||state.voice!==voice)return;state.voice=null;releaseOpeningMedia(voice);const button=$('[data-opening="sound"]',state.element);button.innerHTML=`${icons.sound}<span>打开声音</span>`;button.setAttribute('aria-pressed','false');};try{voice.play()?.catch(reset);}catch{reset();}}
});
function bindShared(){
  $$('[data-action="opening-replay"]').forEach(el=>el.addEventListener('click',()=>showOpening({manual:true})));
  $$('[data-action="levels"]').forEach(el=>el.addEventListener('click',()=>{stopAudio();view='levels';render();}));
  $$('[data-action="greeting"]').forEach(el=>el.addEventListener('click',()=>playClip('welcome')));
  $$('[data-action="home"]').forEach(el=>el.addEventListener('click',()=>{stopAudio();if(view==='parent'){parentToken='';}view='home';render();}));
  $$('[data-action="parent"]').forEach(el=>el.addEventListener('click',openParent));
  $$('[data-action="sound"]').forEach(el=>el.addEventListener('click',()=>{muted=!muted;try{localStorage.setItem('wg.toy.muted',String(muted));}catch{}if(muted)stopAudio();render();toast(muted?'已关闭声音。点击听任务时会重新打开。':'声音已打开。');}));
}
function openModal(html){
  closeModal();modalReturnFocus=document.activeElement;
  const overlay=document.createElement('div');overlay.className='modal-backdrop';overlay.innerHTML=`<section class="modal" role="dialog" aria-modal="true" tabindex="-1"><button class="modal-close" aria-label="关闭">${icons.close}</button>${html}</section>`;document.body.append(overlay);$('.modal-close',overlay).addEventListener('click',closeModal);
  overlay.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();if(e.key==='Tab'){const elements=$$('button,input,select,textarea,a[href]',overlay).filter(x=>!x.disabled);const first=elements[0],last=elements.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}});
  $('.modal',overlay).focus();
}
function closeModal(){const old=$('.modal-backdrop');if(old){old.remove();modalReturnFocus?.focus?.();}modalReturnFocus=null;if(localRefreshQueued){localRefreshQueued=false;queueMicrotask(refreshLocalView);}}
function setupModal(){
  openModal(`<div class="modal-icon">${icons.parent}</div><h2>先请家长帮一个小忙</h2><p>这是供家长使用的亲子互动玩具。陪玩记录只保存在本设备浏览器，不上传给运营者。无需姓名，不使用麦克风。</p><button class="secondary-button" id="open-restore" style="margin-bottom:18px">已有备份？恢复本机记录</button><form id="family-form"><div class="field"><label for="new-pin">设置本机家长 PIN</label><input id="new-pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]{4,6}" minlength="4" maxlength="6" required autocomplete="new-password" placeholder="4—6 位数字"><p class="hint">用于本机防误触，不是登录账号或数据加密。请勿使用常用密码；换设备不能凭此找回。</p></div><label class="checkbox-row"><input name="consent" type="checkbox" required><span>我已阅读家长说明，同意在本机保存陪玩选择、提示和完成时间，并知道可以导出或删除。</span></label><div class="notice">请家长决定陪玩节奏，想休息就停下。清理站点数据、无痕使用或浏览器回收空间可能丢失记录。<br><a href="./about.html" target="_blank" rel="noopener">阅读家长说明与本机记录规则</a></div><p class="form-error" id="setup-error" role="alert"></p><button class="primary-button" type="submit">准备好了，开始冒险</button></form>`);
  $('#open-restore').addEventListener('click',restoreModal);
  $('#family-form').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget,button=$('button[type="submit"]',form);button.disabled=true;try{const data=await api('/api/families',{method:'POST',body:JSON.stringify({consent:form.consent.checked,pin:form.pin.value})});bootstrap={...bootstrap,...data,hasFamily:true};closeModal();await createSession('practice');}catch(err){$('#setup-error').textContent=err.message;button.disabled=false;}});
}
function restoreModal(){
  openModal(`<h2>从备份继续陪玩</h2><p>选择本浏览器版导出的 JSON 备份，最多 5 MiB（约 5.24 MB）。文件只在本机读取，不会上传；仅能恢复到没有现有记录的浏览器。</p><form id="restore-form"><div class="field"><label for="restore-file">选择记录备份</label><input id="restore-file" name="backup" type="file" accept=".json,application/json" required></div><div class="field"><label for="restore-pin">设置新的本机家长 PIN</label><input id="restore-pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]{4,6}" minlength="4" maxlength="6" required autocomplete="new-password" placeholder="4—6 位数字"><p class="hint">原来的 PIN 不在备份里。请勿使用常用密码。</p></div><label class="checkbox-row"><input name="consent" type="checkbox" required><span>我已阅读家长说明，同意将这份陪玩记录保存在本机。</span></label><p class="form-error" id="restore-error" role="alert"></p><button class="primary-button" type="submit">恢复记录</button></form>`);
  let restoring=false;
  $('#restore-form').addEventListener('submit',async e=>{e.preventDefault();if(restoring)return;restoring=true;const form=e.currentTarget,button=$('button[type="submit"]',form),error=$('#restore-error');button.disabled=true;error.textContent='';try{const file=form.backup.files[0];if(!file)throw new Error('请先选择 JSON 备份文件。');if(file.size>5*1024*1024)throw new Error('备份超过 5 MiB（约 5.24 MB），暂时无法导入。');let backup;try{backup=JSON.parse(await file.text());}catch{throw new Error('无法读取这份 JSON，请选择从本浏览器版导出的备份。');}await api('/api/families/restore',{method:'POST',body:JSON.stringify({backup,pin:form.pin.value,consent:form.consent.checked})});session=null;pending=null;storePending();parentToken='';parentReport=null;justCompletedSession=null;bootstrap={...bootstrap,hasFamily:true};view='home';closeModal();render();try{bootstrap=await api('/api/bootstrap');render();toast('记录已恢复，请选原来的主题和关卡继续。');}catch{toast('记录已恢复，请刷新页面后继续，无需再次导入。');}}catch(err){error.textContent=err.message;button.disabled=false;restoring=false;}});
}
function openParent(){
  stopAudio();if(!bootstrap?.hasFamily){setupModal();return;}
  if(parentToken){loadParent();return;}
  openModal(`<div class="modal-icon">${icons.parent}</div><h2>家长空间</h2><p>看看真实的尝试，也为下一次生活小游戏做准备。</p><form id="unlock-form"><div class="field"><label for="parent-pin">家长 PIN</label><input id="parent-pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]{4,6}" maxlength="6" required autocomplete="current-password" placeholder="请输入 4—6 位数字"></div><p class="form-error" id="unlock-error" role="alert"></p><button class="primary-button green" type="submit">进入家长空间</button></form>`);
  $('#unlock-form').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget,button=$('button[type="submit"]',form);button.disabled=true;try{const data=await api('/api/parent/unlock',{method:'POST',body:JSON.stringify({pin:form.pin.value})});parentToken=data.parentToken;closeModal();await loadParent();}catch(err){$('#unlock-error').textContent=err.message;button.disabled=false;}});
}
async function loadParent(){
  try{parentReport=await api('/api/parent/report',{headers:{'X-Parent-Token':parentToken}});if(parentReport.levelProgressByTopic)bootstrap.levelProgressByTopic=parentReport.levelProgressByTopic;view='parent';adultTab='report';render();}catch(e){if(e.status===401||e.status===403){parentToken='';openParent();}else toast(e.message);}
}
function reportSessions(){return (parentReport?.sessions||[]).filter(s=>(s.topicId||'toys')===selectedTopicId&&(s.levelId||'level-1')===selectedLevelId);}
function learningSessions(){return reportSessions().filter(s=>s.flowVersion===FLOW_VERSION);}
function phaseSummary(phase){
  const rows=learningSessions().map(s=>s.phases?.[phase]).filter(Boolean),sum=key=>rows.reduce((n,r)=>n+(r[key]||0),0);
  const evidenceFields=['completed','firstIndependentCorrect','firstCorrectWithHelp','firstIncorrect','noFirstAnswer','technicalIssueTrials','hints','parentHelps','replays','audioErrors','deviceErrors'];
  const hasEvidence=evidenceFields.some(key=>sum(key)>0);
  return {total:sum('completed'),hasEvidence,independent:sum('firstIndependentCorrect'),assisted:sum('firstCorrectWithHelp'),retry:sum('retryCorrect'),incorrect:sum('firstIncorrect'),technical:sum('technicalIssueTrials'),noAnswer:sum('noFirstAnswer'),helped:sum('parentHelps')+sum('hints')};
}
function renderParent(){
  app.innerHTML=`<div class="adult-shell">${header(true)}<main class="adult-main"><div class="adult-title"><div><div class="eyebrow" style="font-size:10px;margin-bottom:13px">FOR THE GROWN-UPS</div><h1>看见每一次尝试</h1><p>每个主题、每一关的尝试，都分开保存。</p></div><span class="label-pill">免费本机保存版</span></div><div class="parent-topic-picker"><label for="parent-topic">正在查看</label><select id="parent-topic">${availableTopics().map(t=>`<option value="${t.id}" ${t.id===selectedTopicId?'selected':''}>${esc(t.title)}</option>`).join('')}</select><label for="parent-level">关卡</label><select id="parent-level">${levelsFor(selectedTopicId).map(level=>{const progress=levelProgress(selectedTopicId,level.id,parentReport);return `<option value="${level.id}" ${level.id===selectedLevelId?'selected':''}>第 ${level.number} 关 · ${esc(level.title)}${!progress.unlocked?'（未解锁）':progress.completed?'（已完成）':''}</option>`;}).join('')}</select><span>记录与复习时间按主题和关卡独立保存</span></div><nav class="adult-tabs" aria-label="家长空间"><button data-tab="report" class="${adultTab==='report'?'active':''}">陪玩记录</button><button data-tab="activity" class="${adultTab==='activity'?'active':''}">生活小游戏</button><button data-tab="data" class="${adultTab==='data'?'active':''}">记录与隐私</button></nav><div id="adult-content"></div><p class="adult-footer">这些记录用于家长回顾陪玩过程，按本机时间计算间隔。<br><a href="./about.html">家长说明与本机记录</a></p></main></div>`;
  $('#parent-topic').addEventListener('change',e=>{selectTopic(e.target.value);render();});
  $('#parent-level').addEventListener('change',e=>{selectLevel(e.target.value);render();});
  $$('[data-tab]').forEach(el=>el.addEventListener('click',()=>{adultTab=el.dataset.tab;render();}));
  const content=$('#adult-content');
  if(adultTab==='activity')renderActivity(content);else if(adultTab==='data')renderData(content);else renderReport(content);
}
function renderReport(container){
  const sessions=learningSessions(),recentSessions=reportSessions(),eligibility=topicEligibility(),topic=selectedLesson(),active=activeFor(),legacyActive=active&&active.flowVersion!==FLOW_VERSION;
  const checks=['baseline','check','delayed','review'].map(phaseSummary);
  const independent=checks.reduce((n,r)=>n+r.independent,0);
  const helped=checks.reduce((n,r)=>n+r.helped,0);
  const completed=(parentReport?.levelProgressByTopic?.[selectedTopicId]||[]).filter(level=>level.completed).length;
  const phaseRows=['baseline','memory','practice','check','delayed','review'].filter(p=>p!=='baseline'||sessions.some(s=>s.phases?.baseline));
  container.innerHTML=`<div class="parent-grid"><div><section class="panel"><h2>${esc(topic.topicTitle)} · 第 ${topic.number} 关</h2><p>${esc(topic.goal)}</p><p>先看每个环节的表现。提示后答对和反复尝试，都会单独保留。</p>${sessions.length?`<div class="stat-row"><div class="stat"><strong>${completed} / ${levelsFor(selectedTopicId).length}</strong><span>本主题已完成关卡（去重）</span></div><div class="stat"><strong>${independent}</strong><span>检查中独立选对</span></div><div class="stat"><strong>${helped}</strong><span>检查中帮助次数</span></div></div><div style="overflow:auto"><table class="evidence-table"><thead><tr><th>陪玩环节</th><th>首次独立选对</th><th>首次提示后选对</th><th>重试选对</th><th>首次未选对</th></tr></thead><tbody>${phaseRows.map(p=>{const r=phaseSummary(p);return `<tr><td><strong>${phaseNames[p]}</strong>${r.technical?`<br><span style="font-size:11px;color:#a88050">${r.technical} 题有设备问题</span>`:''}${r.noAnswer?`<br><span style="font-size:11px;color:#8a9889">${r.noAnswer} 题未作答</span>`:''}</td><td>${r.hasEvidence?r.independent:'—'}</td><td>${r.hasEvidence?r.assisted:'—'}</td><td>${r.hasEvidence?r.retry:'—'}</td><td>${r.hasEvidence?r.incorrect:'—'}</td></tr>`;}).join('')}</tbody></table></div><p class="fine-print" style="margin-top:14px">表格只累计当前关卡的 10 词版题次，不混入另一关；同一关重复完成不增加已完成关卡数。旧三词版单独保留。“重试选对”可能同时包含在“首次未选对”里，不相加作总分。有设备问题的题单列，不纳入正误分类；正在进行中的首次作答也会保留；“—”表示该环节尚无已保存的尝试。</p>`:`<div class="empty-state">${basket()}<h3>小熊还在等你们</h3><p>开始这一关后，这里会出现真实尝试。<br>旧版记录仍保留在最近旅程和原始导出中。</p></div>`}</section><section class="panel"><h2>下一步，只做一件小事</h2><p>${esc(topic.homeActivity)}</p><button class="secondary-button" data-goto-activity>打开生活小游戏</button></section></div><aside><section class="panel"><h2>明天，再来找一找</h2><p>留出一些间隔，再看孩子还记得什么。使用换图环节的图片，听完再选择。</p><button class="primary-button green small-button" id="review-start" ${!eligibility.unlocked?'disabled':''}>${icons.replay}${!eligibility.unlocked?'先完成上一关':legacyActive?'开始 10 词版认词':active?'继续本关的小旅程':'复习这一关'}</button><p class="fine-print" style="margin-top:15px">${!eligibility.unlocked?'本关尚未解锁，完成上一关后再来。':eligibility.delayedEligible?'已达到延迟检查的间隔，可以开始。':eligibility.delayedAvailableAt?`延迟检查可开始时间：${formatDate(eligibility.delayedAvailableAt)}。`:'先分次完成本关的 10 个认词卡和旅程，再安排延迟检查。'}<br>距离本关最近一次活动满 20 小时才记作延迟检查；提前进行会标为普通复习。复习不解锁下一关。</p></section><section class="panel"><h2>本关最近的小旅程</h2>${recentSessions.length?`<ul class="session-list">${recentSessions.slice().sort((a,b)=>new Date(b.startedAt)-new Date(a.startedAt)).slice(0,5).map(s=>`<li><div><strong>${s.mode==='practice'?'单词冒险':s.mode==='delayed'?'延迟检查':'普通复习'}${s.flowVersion===FLOW_VERSION?' · 10 词版':' · 旧版'}</strong><span>${s.status==='completed'?(s.mode==='practice'&&s.flowVersion===FLOW_VERSION?(s.qualifiesForLevelCompletion?'本关已完成':'尝试已保存，认词卡尚未全部完成'):'已完成'):s.status==='abandoned'?'已结束的旧旅程，记录保留':'正在进行'} · ${Object.values(s.phases||{}).reduce((n,p)=>n+(p.completed||0),0)}/${Object.values(s.phases||{}).reduce((n,p)=>n+(p.total||0),0)} 个小任务</span></div><time>${formatDate(s.startedAt)}</time></li>`).join('')}</ul>`:'<p class="fine-print">还没有开始记录。</p>'}</section></aside></div>`;
  $('#review-start').addEventListener('click',async()=>{if(!topicEligibility().unlocked)return;const active=activeFor();if(active&&active.flowVersion!==FLOW_VERSION){await createSession('practice',true);}else if(active){session=active;view='game';render();toast('先继续尚未完成的小旅程。');}else await createSession('delayed');});
  $('[data-goto-activity]')?.addEventListener('click',()=>{adultTab='activity';render();});
}
function renderActivity(container){
  const topic=selectedLesson(),observations=(parentReport?.observations||[]).filter(o=>(o.topicId||'toys')===topic.id&&(o.levelId||'level-1')===selectedLevelId),latest=observations[0],items=latest?.items||[];
  container.innerHTML=`<div class="parent-grid"><section class="panel"><h2>${esc(topic.topicTitle)} · 第 ${topic.number} 关生活小游戏</h2><p>${esc(topic.homeActivity)}</p><div class="notice">先确认孩子看见材料，再说一句英文。等待几秒，不翻译、不指向答案。孩子不愿参与时就结束。</div><form id="observation-form">${topic.words.map(w=>`<div class="field"><label>${esc(w.cn)} · “${esc(w.prompt)}”</label><div class="observation-item"><button type="button" class="round-button" data-real-audio="${w.id}" aria-label="播放 ${esc(w.label)} 的英文请求">${icons.sound}</button><select name="${w.id}" aria-label="${esc(w.cn)}的生活观察结果"><option value="not_observed">这次没有观察</option><option value="independent">没有提示，独立回应正确</option><option value="prompted">提示或示范后回应正确</option><option value="not_yet">暂时没选对 / 没回应</option></select></div></div>`).join('')}<div class="field"><label class="checkbox-row"><input type="checkbox" name="voluntary"><span>孩子还自愿说了一个英语词（仅作家长观察，不自动评分）</span></label></div><button type="submit" class="primary-button green small-button">保存这一关的观察</button><p id="observation-status" class="form-error" role="status"></p></form><p class="fine-print">每次只观察方便的几个词即可，其他保留“这次没有观察”。这是家长观察，不会上传录音或家庭照片。</p></section><aside><section class="panel"><h2>少一点提示，多一点等待</h2><p>可以说“谢谢你陪我玩”，不需要用“全对”结束游戏。今天没有回应，也是一条值得保留的观察。</p><p>若孩子主动说英语，轻松回应即可。不要为了记一条成绩要求反复开口。</p></section><section class="panel"><h2>本关最近一次观察</h2>${latest&&items.length!==topic.words.length?'<p class="fine-print">这是早期版本的观察记录，保留原有项目，没有补写新单词。</p>':''}${items.length?`<ul class="session-list">${items.map(x=>`<li><strong>${esc(names[x.target]||x.target)}</strong><span>${({independent:'独立回应正确',prompted:'提示后回应正确',not_yet:'暂时没完成',not_observed:'未观察'})[x.status]||'未观察'}</span></li>`).join('')}</ul>`:'<p>这一关还没有保存生活观察。可以只做一次，留下一条真实记录。</p>'}${latest?`<p class="fine-print" style="margin-top:14px">自愿表达：${latest.voluntaryExpression?'家长记录到孩子主动说英语':'本次未记录，不代表孩子不会表达'}。</p>`:''}</section></aside></div>`;
  $$('[data-real-audio]').forEach(el=>el.addEventListener('click',()=>playClip(`give-${el.dataset.realAudio}`)));
  $('#observation-form').addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget,b=$('button[type="submit"]',f);b.disabled=true;try{await api('/api/parent/observations',{method:'POST',headers:{'X-Parent-Token':parentToken},body:JSON.stringify({topicId:topic.id,levelId:selectedLevelId,items:topic.words.map(w=>({target:w.id,status:f.elements[w.id].value})),voluntaryExpression:f.elements.voluntary.checked})});parentReport=await api('/api/parent/report',{headers:{'X-Parent-Token':parentToken}});render();toast('这一关的生活观察已保存。');}catch(err){$('#observation-status').textContent=err.message;b.disabled=false;}});
}
function renderData(container){
  container.innerHTML=`<div class="parent-grid"><section class="panel"><h2>这份记录，属于你们</h2><p>保存的是每题选择、提示、重听、完成时间和技术错误，以及你主动填写的实物观察。不采集孩子姓名，不录音，不进行自动发音评分。</p><div class="panel-actions"><button class="secondary-button" id="export-data">导出原始记录</button><button class="secondary-button" id="print-report">打印观察页面</button></div><div class="notice">记录仅保存在当前设备浏览器。换设备、无痕使用或清除站点数据后，不能凭家长 PIN 找回。请定期导出备份。换设备后，可在空白浏览器的家长空间选择“已有备份？恢复本机记录”，并设置新的 PIN。仅支持本浏览器版备份，不会覆盖已有记录。</div><h2 style="margin-top:27px">结束试用</h2><p>删除会从此浏览器移除本家庭所有主题的陪玩、生活观察和家长访问凭证；没有可用备份时无法恢复。已下载到你设备的导出文件需自行删除。</p><button class="danger-button" id="delete-data">删除本家庭全部记录</button></section><aside><section class="panel"><h2>如何理解这些结果</h2><p>一次选对可能是猜测；多次点到正确也不代表独立理解。我们保留过程，避免把不同表现混成一个总分。</p><p>这些记录仅帮助家长回顾陪玩过程，不代表能力评级。</p><button class="text-button" id="lock-parent">退出家长空间</button></section></aside></div>`;
  $('#export-data').addEventListener('click',async()=>{try{const data=await api('/api/parent/export',{headers:{'X-Parent-Token':parentToken}});const blob=new Blob([typeof data==='string'?data:JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`toy-picnic-records-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);toast('备份下载已发起，请检查下载文件并妥善保存。');}catch(e){toast(e.message);}});
  $('#print-report').addEventListener('click',()=>{adultTab='report';render();window.print();});
  $('#lock-parent').addEventListener('click',()=>{parentToken='';parentReport=null;view='home';render();});
  $('#delete-data').addEventListener('click',()=>{openModal(`<h2>删除本家庭的全部记录？</h2><p>所有主题的陪玩记录、生活观察和家长凭证都会被删除。操作后需要重新设置本机家长 PIN。</p><div class="field"><label for="delete-confirm">请输入“删除”确认</label><input id="delete-confirm" autocomplete="off" placeholder="删除"></div><p class="form-error" id="delete-error"></p><button class="danger-button" id="delete-confirm-button" style="width:100%" disabled>确认永久删除</button>`);$('#delete-confirm').addEventListener('input',e=>$('#delete-confirm-button').disabled=e.target.value!=='删除');$('#delete-confirm-button').addEventListener('click',async()=>{const btn=$('#delete-confirm-button');btn.disabled=true;try{await api('/api/parent/data',{method:'DELETE',headers:{'X-Parent-Token':parentToken}});session=null;pending=null;storePending();acknowledgedBreaks.clear();try{localStorage.removeItem('wg.toy.break-ack.v3');}catch{}parentToken='';parentReport=null;justCompletedSession=null;bootstrap=await api('/api/bootstrap');closeModal();view='home';render();toast('本家庭记录已删除。');}catch(e){$('#delete-error').textContent=e.message;btn.disabled=false;}});});
}
function formatDate(value){const date=new Date(value);return Number.isNaN(+date)?'':date.toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});}
async function init(){
  try{bootstrap=await api('/api/bootstrap');selectTopic(availableTopics().some(t=>t.id===selectedTopicId)?selectedTopicId:'toys');session=activeFor(selectedTopicId)||null;if(pending&&session?.id!==pending.sessionId){try{const data=await api(`/api/sessions/${encodeURIComponent(pending.sessionId)}`);session=data.session||data;selectTopic(session.topicId||'toys');selectLevel(session.levelId||'level-1');}catch(error){if(error.status===401||error.status===404){pending=null;}else pending.error=error.message;storePending();}}render();if(pending)toast('有一步还在等待保存，请点击“重新保存”。');else showOpening();}catch(e){app.innerHTML=`<main class="error-screen"><div style="width:130px;margin:0 auto 20px">${bear()}</div><h1>小熊还没准备好</h1><p>${esc(e.message)}</p><button class="primary-button green" id="reload-app">重新读取本机记录</button></main>`;$('#reload-app').addEventListener('click',init);}
}
window.addEventListener('online',()=>{if(pending&&!busy)sendPending();});
let refreshingLocal=false,localRefreshQueued=false;
async function refreshLocalView(){if(document.hidden||busy||pending||opening||refreshingLocal)return;if(document.querySelector('.modal-backdrop')){localRefreshQueued=true;return;}refreshingLocal=true;try{const next=await api('/api/bootstrap');bootstrap=next;if(!next.hasFamily){session=null;parentToken='';parentReport=null;view='home';closeModal();}else if(view==='game'||view==='break'){session=activeFor(selectedTopicId,selectedLevelId)||null;if(!session)view='levels';}else if(view==='parent'&&parentToken){try{parentReport=await api('/api/parent/report',{headers:{'X-Parent-Token':parentToken}});}catch{parentToken='';parentReport=null;view='home';}}if(!document.querySelector('.modal-backdrop'))render();}catch(error){toast(error.message);}finally{refreshingLocal=false;}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshLocalView();});
window.addEventListener('word-garden:storage-changed',refreshLocalView);
subscribeLocalChanges(refreshLocalView);
window.addEventListener('pagehide',()=>{finishOpening({restoreFocus:false});stopAudio();$$('.motion-slot video').forEach(video=>video.pause());});
window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',event=>{
  if(!event.matches)return;
  if(opening){opening.video?.pause();opening.video?.setAttribute('hidden','');opening.element.classList.remove('is-playing');opening.element.classList.add('is-static');}
  document.getAnimations?.().forEach(animation=>animation.cancel());
  $$('[data-motion-slot]').forEach(slot=>{slot.querySelector('video')?.pause();slot.hidden=true;slot.parentElement.classList.remove('motion-active');slot.replaceChildren();});
  bindMotionMedia();
});
init();
