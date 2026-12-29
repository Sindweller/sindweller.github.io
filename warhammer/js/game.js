/* ========================================
   GAME STATE
======================================== */
/* ========================================
   GAME STATE - State Machine
======================================== */
const State = {
  // Game phase machine: 'title' | 'prologue' | 'route_select' | 'route' | 'minigame' | 'battle' | 'ending'
  gamePhase:'title',
  __endingLock:false,

  // Core
  scene:'title',
  player:'新兵',
  route:null,
  history:[],
  autoMode:false,
  skipMode:false,
  autoOvertime:false, // 每日加班快进：工作日默认加班、不去锤店
  hasNamed:false,
  typing:false,
  currentText:'',
  textIndex:0,
  typeTimer:null,

  // NPC Affinity (existing)
  haidi:0, duorou:0, ligong:0, shalaxi:0, ss:0,
  // Non-datable NPC affinity/counters (from 剧情.md)
  tp:0,   // TP - 30K中年人 (不可攻略但有好感计数)

  // Player Attributes (from 世界观.md + 剧情.md)
  intellect:0,    // 计谋 - from battle/strategy choices
  aesthetic:0,    // 审美 - from painting/art choices
  luck:0,         // 运气 - from random/fate choices
  paintSkill:0,   // 涂装技术 - 剧情.md 中 P1-18 选项3 的属性

  // Time & Energy System (from 世界观.md)
  day:1,
  week:1,
  energy:5,
  maxEnergy:5,

  // Buff/Flag system (from 剧情.md)
  dailyDiceMod:0,      // 每日首次骰子 ±1 (P0-1选项3「迷路了」触发)

  // God Blessings (from 世界观.md)
  diceGodWorshiped:false,   // 骰神 - 每日朝拜获得计谋(CP)
  worshipedToday:false,     // 今日是否已朝拜（每日重置）
  khorneBlessed:false,      // 恐虐 - 冲锋12获得
  hornedRatBlessed:false,   // 大角鼠 - 士气2获得
  slaneeshCount:0,          // 色孽计数 - 3个NPC喜爱触发
  tzeentchCount:0,          // 巧高奇计数 - 3次离经叛道选择触发

  // Model System (from 世界观.md)
  modelColor:null,    // 'red' | 'blue' | 'green'
  modelQuality:0,     // 模型品质 0-100

  // Special flags
  morningLuckBonus:false,  // P0-1 迷路了 buff
  randomEncountered:{zhou:false, huyou:false, tan:false, yao:false, alex:false, kids:false},
  randomReturnTo:null,

  // === Chapter 2 additions ===
  chapterTwoStarted:false,
  money:0,                   // 资金
  purchases:{},              // 商城商品名 → 已购件数
  addiction:0,               // 锤瘾
  hobbyToday:false,          // 已完成当天的战锤活动，睡觉时不再涨锤瘾
  dayOfWeek:1,               // 1=周一 … 7=周日
  isHoliday:false,           // 剧情日历明确标注的假日，普通周日不算
  chargeCount:0,             // 累计"冲锋结果12"次数 → 恐虐
  moraleCount:0,             // 累计"士气结果2"次数 → 大角鼠
  moraleRollToday:0,         // 士气骰面，不含任何加值，0 表示尚未检定
  heresyCount:0,             // 离经叛道发言，独立于士气检定
  dailyReroll:0,             // 骰神朝拜后获得，每日可重投
  npcMetToday:{haidi:false, duorou:false, ligong:false, shalaxi:false},
  revisitingPosters:false,
  ateToday:false,
  battleToday:false,
  eventToday:false,
  storeRaceEnrolled:false,
  storeRaceRank:null,
  storeRaceScore:0,
  storeRacePlayed:false,
  storeRaceWins:0,
  chapter2Ending:null,       // 1~4
  slaneeshBlessed:false,     // 色孽赐福
  tzeentchBlessed:false,     // 巧高奇赐福（预留）
  cutsceneShown:{khorne:false, hornedrat:false, slaneesh:false, tzeentch:false},

  // === Chapter 3 / 4 ===
  month:'july',              // 'july' | 'august'
  chapter3Started:false,
  chapter3Ending:null,       // 1~5
  leagueQualified:false,
  mysteriousRing:false,
  gpRole:'player',           // player | staff | playOn | withdraw
  gpResults:[],              // 大奖赛每轮掷骰即落盘，读档不能改掷
  chapter4Ending:null,
  __busyNpcName:null
};

/* ========================================
   CHARACTERS
======================================== */
const Chars = {
  haidi:{name:'海底', port:portraitHaidi},
  duorou:{name:'多肉', port:portraitDuorou},
  zhou:{name:'周师傅', port:portraitZhou},
  ligong:{name:'李工', port:portraitLigong},
  shalaxi:{name:'青嶙', port:portraitShalaxi},
  ss:{name:'SS', port:portraitSS},
  huyou:{name:'忽悠', port:portraitHuyou},
  dz:{name:'DZ', port:portraitDZ},
  tan:{name:'谭老师', port:portraitTan},
  yao:{name:'药师傅', port:portraitYao},
  alex:{name:'Alex', port:portraitAlex},
  narration:{name:'', cls:'narration'}
};


/* ========================================
   GAME ENGINE
======================================== */
const $ = id => document.getElementById(id);
let currentSceneId = null;
let dialoguePage = 0;
let sceneVersion = 0;
let autoTimer = null;
let waitingForModal = false;
const modalIds = ['shop-overlay', 'qrcode-modal', 'worship-modal', 'race-modal',
  'qte-modal', 'yao-image-modal', 'ligong-image-modal', 'kids-image-modal'];

// 同一场景也可能重入。上一页排队的回调不能修改新一页或标题画面。
function afterScene(fn, delay){
  const version = sceneVersion;
  return setTimeout(()=>{ if(version === sceneVersion) fn(); }, delay);
}

function leaveScene(){
  sceneVersion++;
  clearTimeout(autoTimer);
  clearInterval(State.typeTimer);
  State.typing = false;
  waitingForModal = false;
  __pendingChoices = null;
  $('fade-overlay').classList.remove('show');
  $('scene-label').classList.remove('show');
  $('choices-layer').classList.remove('show');
  $('choices-layer').innerHTML = '';
}

function goToScene(id, delay=400){
  if($('fade-overlay').classList.contains('show')) return;
  $('fade-overlay').classList.add('show');
  // 加班每 450ms 切一次场景，连续淡出会使画面一直黑屏。
  afterScene(()=>renderScene(id), State.autoOvertime ? 0 : delay);
}

function canAdvance(){
  return !waitingForModal && !modalIds.some(id=>$(id).classList.contains('show'))
    && $('title-screen').classList.contains('hidden')
    && $('name-input-screen').classList.contains('hidden')
    && !$('ending-screen').classList.contains('show')
    && !$('fade-overlay').classList.contains('show');
}

function scheduleAutoAdvance(){
  clearTimeout(autoTimer);
  if(State.autoMode && !State.typing && canAdvance() && $('dialogue-box').classList.contains('show')){
    const pause = Scenes[currentSceneId]?.pages ? Math.max(2200, State.currentText.length * 45) : 1500;
    autoTimer = afterScene(advance, pause);
  }
}

function setAutoMode(on){
  State.autoMode = on;
  const btn = $('btn-auto');
  btn.style.color = on ? 'var(--gold-l)' : '';
  btn.style.borderColor = on ? 'var(--gold-d)' : '';
  scheduleAutoAdvance();
}

function setBg(name){
  const layer = $('bg-layer');
  layer.innerHTML = '';
  const div = document.createElement('div');
  div.className = 'bg-scene bg-'+name+' active';
  layer.appendChild(div);
}

function setChar(pos, charKey, expr){
  const el = $('char-'+pos);
  if(!charKey){
    el.classList.remove('active');
    setTimeout(()=>{ if(!el.classList.contains('active')) el.innerHTML=''; }, 500);
    return;
  }
  el.innerHTML = Chars[charKey].port(expr||'normal');
  requestAnimationFrame(()=>{
    el.classList.add('active');
  });
}

function setSpeaker(charKey){
  const el = $('speaker-name');
  if(charKey==='narration' || !charKey){
    el.textContent = '';
    el.className = 'narration';
    return;
  }
  el.textContent = Chars[charKey].name;
  el.className = charKey;
}

function showSceneLabel(label, sub){
  if(!label) return;
  const el = $('scene-label');
  el.innerHTML = label + (sub?'<small>'+sub+'</small>':'');
  el.classList.add('show');
  afterScene(()=>el.classList.remove('show'), 2200);
}

function typewriter(text){
  State.currentText = text;
  State.typing = true;
  const el = $('dialogue-text');
  el.textContent = '';
  el.scrollTop = 0;
  let i = 0;
  State.typeTimer = setInterval(()=>{
    if(i < text.length){
      el.textContent = text.slice(0, ++i);
    } else {
      skipTypewriter();
    }
  }, 28);
}

function skipTypewriter(){
  if(!State.typing) return false;
  clearInterval(State.typeTimer);
  State.typing = false;
  const el = $('dialogue-text');
  el.textContent = State.currentText;
  const cursor = document.createElement('span');
  cursor.className = 'cursor-blink';
  cursor.textContent = '▼';
  el.appendChild(cursor);
  scheduleAutoAdvance();
  return true;
}

function renderScene(id, restoring=false, page=0){
  const sc = Scenes[id];
  if(!sc) return;
  leaveScene();
  currentSceneId = id;
  dialoguePage = Number.isInteger(page) && page >= 0 && page < sc.pages?.length ? page : 0;
  $('game').classList.toggle('grand-prix', sc.gpDay != null || !!sc.epilogue);
  // 进入戒指剧情后资金已经判定，不允许再从顶栏花掉这笔钱。
  $('btn-shop').disabled = id === 'p3_end_precious' || !!sc.type || sc.gpDay != null;

  // Apply scene-level flags (e.g. chapterOneDone at p1_19)
  if(sc.flags){
    for(const [key, val] of Object.entries(sc.flags)){
      State[key] = val;
    }
  }

  // Apply scene-level state effects (Chapter 2)
  // 存档中的好感已包含该场景奖励，读档不能把李工从 14 再加到 15。
  if(!restoring) applySceneEffects(sc);

  // onEnter callback: run before any text/choices render
  if(!restoring && sc.onEnter && typeof window[sc.onEnter] === 'function'){
    try{ window[sc.onEnter](); }catch(e){ console.error(e); }
  }
  if(sc.gpDay != null) setGrandPrixDay(sc.gpDay);

  // Resolve dynamic text / choices for this render
  const scText = sc.pages?.[dialoguePage] ?? (sc.textFn ? sc.textFn(State) : sc.text || '');
  let scChoices = sc.choicesFn ? sc.choicesFn(State) : sc.choices;
  if(Array.isArray(scChoices)){
    scChoices = scChoices.filter(c => !c.enabledIf || c.enabledIf(State));
  }

  // Random encounter check at choice points
  // 触发条件：第一章已完成 + 未选路线 + 不在小剧场返回途中 + 非第二章日常循环内
  if(scChoices && State.chapterOneDone && State.route === null && !State.randomReturnTo && !/^p[2-5]_/.test(id)){
    const reScene = grabRandomEncounter();
    if(reScene){
      State.randomReturnTo = id;
      goToScene(reScene);
      return;
    }
  }

  // 选项页也有已结算的报名、日历和奖励。渲染完成前同步落盘。
  if(!restoring && (!sc.type || sc.epilogue)) saveGame();

  // Choices: 如果场景同时有 text，先显示 text，等用户点击后再显示 choices（在 advance() 里处理）
  // 如果场景只有 choices 没有 text，则直接显示选项
  if(scChoices && !scText){
    __pendingChoices = scChoices;
    showChoices(scChoices);
    return;
  }

  // Ending
  if(sc.type){
    showEnding(sc);
    return;
  }

  // Background
  if(sc.bg){
    setBg(sc.bg);
  }

  // Scene label
  if(sc.label || sc.labelSub){
    showSceneLabel(sc.label, sc.labelSub);
  }

  // Characters
  setChar('left', null);
  setChar('center', null);
  setChar('right', null);
  if(sc.char){
    const pos = sc.charPos || 'center';
    setChar(pos, sc.char, sc.expr);
  }
  if(sc.char2){
    setChar(sc.charPos2 || 'right', sc.char2, sc.expr2);
  }

  // Speaker
  setSpeaker(sc.speaker);

  // Dialogue
  $('dialogue-box').classList.add('show');

  // 图片弹窗预告期间也不能抢先翻页。涂装则等玩家读完教程。
  if(sc.showYaoImage || sc.showKidsImage){
    waitingForModal = true;
    afterScene(()=>{
      waitingForModal = false;
      $(sc.showYaoImage ? 'yao-image-modal' : 'kids-image-modal').classList.add('show');
    }, 800);
  }

  __pendingChoices = scChoices || null;
  showDialogue(sc, scText);
}

// 翻页只更新对白，不能重新执行场景的奖励、入场事件或随机判定。
function showDialogue(sc, scText){
  clearTimeout(autoTimer);
  const progress = sc.pages ? (dialoguePage + 1) + ' / ' + sc.pages.length + '　' : '';
  $('click-hint').textContent = progress + '▼ 点击继续';
  const txt = scText.replace(/\{money\}/g, State.money)
             .replace(/\{week\}/g, State.week)
             .replace(/\{day\}/g, State.day)
             .replace(/\{addiction\}/g, State.addiction)
             .replace(/\{dayName\}/g, weekdayName(State.dayOfWeek))
             .replace(/\{energy\}/g, State.energy)
             .replace(/\{maxEnergy\}/g, State.maxEnergy)
             .replace(/\{name\}/g, ()=>State.player);
  typewriter(txt);
}

/* Chapter 2: scene effects & helpers ------------------------------- */
let __pendingChoices = null;

function applySceneEffects(sc){
  const money = typeof sc.money === 'function' ? sc.money(State) : sc.money;
  if(money){
    State.money += money;
    showMoneyPopup(money);
    updateHUD();
  }
  if(typeof sc.addiction === 'number' && sc.addiction !== 0){
    State.addiction += sc.addiction;
    showAttributePopup('addiction', sc.addiction);
    updateHUD();
  }
  if(typeof sc.energyDelta === 'number' && sc.energyDelta !== 0){
    State.energy = Math.max(0, Math.min(State.maxEnergy, State.energy + sc.energyDelta));
    showAttributePopup('energy', sc.energyDelta);
    updateHUD();
  }
  if(sc.affinity){
    for(const [k,v] of Object.entries(sc.affinity)){
      State[k] += v; showAffinityPopup(k, v);
    }
    updateHUD();
  }
  if(sc.attributes){
    for(const [k,v] of Object.entries(sc.attributes)){
      State[k] += v; showAttributePopup(k, v);
    }
    updateHUD();
  }
  if(sc.hobby) satisfyHobby();
}

function weekdayName(d){
  return ['','周一','周二','周三','周四','周五','周六','周日'][d] || '';
}

function showMoneyPopup(val){
  const el = $('affinity-popup');
  const sign = val>0?'+':'';
  el.innerHTML = '💰 资金 ' + sign + val;
  el.style.color = val>0 ? '#e0c078' : '#c88';
  el.classList.add('show');
  setTimeout(()=>el.classList.remove('show'), 1200);
}

function showChoices(choices){
  $('dialogue-box').classList.remove('show');
  $('scene-label').classList.remove('show');
  $('affinity-popup').classList.remove('show');
  const layer = $('choices-layer');
  const version = sceneVersion;
  layer.innerHTML = '';
  layer.scrollTop = 0;
  layer.classList.toggle('with-visits', choices.some(c=>c.visit));
  choices.forEach(c=>{
    const btn = document.createElement(c.visit ? 'button' : 'div');
    if(c.visit){
      const reason = visitBlockReason(State, c.visit);
      btn.type = 'button';
      btn.className = 'choice-btn visit-choice';
      btn.disabled = !!reason;
      btn.innerHTML = c.text + '<span class="visit-status">' + (reason || '体力 -1') + '</span>';
    } else {
      btn.className = 'choice-btn';
      btn.innerHTML = c.text + (c.hint?'<br><span style="font-size:12px;color:var(--dim);margin-top:4px;display:block">'+c.hint+'</span>':'');
    }
    btn.onclick = (e)=>{
      e.stopPropagation();
      if(version !== sceneVersion || !layer.classList.contains('show')) return;
      makeChoice(c);
    };
    layer.appendChild(btn);
  });
  afterScene(()=>layer.classList.add('show'), 200);
}

function makeChoice(choice){
  if(!canAdvance() || (choice.enabledIf && !choice.enabledIf(State))) return;
  if(choice.visit && visitBlockReason(State, choice.visit)) return;
  $('choices-layer').classList.remove('show');
  afterScene(()=>$('choices-layer').innerHTML='', 300);

  // Apply affinity
  if(choice.affinity){
    for(const [key, val] of Object.entries(choice.affinity)){
      State[key] += val;
      showAffinityPopup(key, val);
    }
    updateHUD();
  }

  // Apply random affinity (P0-1 choice 1: random NPC +1)
  if(choice.randomAffinity){
    const keys = Object.keys(choice.randomAffinity);
    const pool = [];
    for(const k of keys){
      for(let i=0; i<choice.randomAffinity[k]; i++) pool.push(k);
    }
    if(pool.length > 0){
      const pick = pool[Math.floor(Math.random() * pool.length)];
      State[pick] += 1;
      showAffinityPopup(pick, 1);
    }
    updateHUD();
  }

  // Apply attribute changes
  if(choice.attributes){
    for(const [key, val] of Object.entries(choice.attributes)){
      State[key] += val;
      showAttributePopup(key, val);
    }
    updateHUD();
  }

  // Apply flags (set to specific value, e.g. dailyDiceMod)
  if(choice.flags){
    for(const [key, val] of Object.entries(choice.flags)){
      State[key] = val;
      showAttributePopup(key, val);
    }
    updateHUD();
  }

  // Chapter 2: choice-level money/energy/counters
  if(typeof choice.money === 'number' && choice.money !== 0){
    State.money += choice.money; showMoneyPopup(choice.money); updateHUD();
  }
  if(choice.hobby) satisfyHobby();
  if(typeof choice.energyDelta === 'number' && choice.energyDelta !== 0){
    State.energy = Math.max(0, Math.min(State.maxEnergy, State.energy + choice.energyDelta));
    showAttributePopup('energy', choice.energyDelta);
    updateHUD();
  }
  if(choice.mark){ // mark daily-once flags like npcMetToday.haidi
    for(const [k,v] of Object.entries(choice.mark)){
      if(k.indexOf('.')>=0){
        const [a,b]=k.split('.'); if(State[a]) State[a][b]=v;
      } else {
        State[k]=v;
      }
    }
  }
  if(choice.counter){ // increment story counters (chargeCount / moraleCount / heresyCount)
    for(const [k,v] of Object.entries(choice.counter)){
      State[k] = (State[k]||0) + v;
    }
  }

  // Set model color
  if(choice.modelColor){
    State.modelColor = choice.modelColor;
  }

  // Set route
  if(choice.route){
    State.route = choice.route;
    State.gamePhase = 'route';
  }

  // Action dispatch (openWorship / openShop / endDay / storeRace / signup)
  if(choice.action){
    handleAction(choice.action, choice);
    return;
  }

  // Random encounter return
  if(choice.autoReturn && State.randomReturnTo){
    const returnTo = State.randomReturnTo;
    State.randomReturnTo = null;
    goToScene(returnTo);
    return;
  }

  // Compute dynamic next
  let nextId = choice.next;
  if(!nextId && choice.nextFn){ nextId = choice.nextFn(State); }
  if(nextId){
    goToScene(nextId);
  }
}

/* Chapter 2: choice actions ------------------------------- */
function handleAction(action, choice){
  const nextId = choice.next || (choice.nextFn ? choice.nextFn(State) : null);
  switch(action){
    case 'openWorship':
      openWorshipModal();
      if(nextId) goToScene(nextId, 300);
      break;
    case 'openShop':
      if(nextId) renderScene(nextId);
      openShop();
      break;
    case 'signupRace':
      if(!canSignUpForRace(State)) return;
      State.money -= STORE_RACE_FEE;
      State.storeRaceEnrolled = true;
      showMoneyPopup(-STORE_RACE_FEE);
      updateHUD();
      if(nextId) goToScene(nextId, 300);
      break;
    case 'nextDay':
      // Called from P2-9-5 结算
      endDay();
      const target = getNextDaySceneId();
      goToScene(target);
      break;
    case 'dailyEvent':
      startDailyEvent();
      break;
    case 'storeRace':
      runStoreRace();
      break;
    case 'grandPrix':
      openStoreRaceModal('grandPrix', choice);
      break;
    case 'moraleCheck':
      runMoraleCheck(choice);
      break;
    case 'buyMysteriousRing':
      buyMysteriousRing();
      if(nextId) goToScene(nextId);
      break;
    case 'finishExpoDay':
      finishExpoDay();
      break;
    default:
      // Fallback: 如果 action 是全局函数名，直接调用
      if(typeof window[action] === 'function'){
        try{ window[action](); }catch(e){ console.error(e); }
        return;
      }
      if(nextId) goToScene(nextId);
  }
}

/* Chapter 2: day/week logic ------------------------------- */
function resetDailyBonuses(isHoliday=false){
  State.isHoliday = isHoliday;
  State.worshipedToday = false;
  State.dailyReroll = 0;
  State.hobbyToday = false;
  State.moraleRollToday = 0;
}

function satisfyHobby(){
  State.hobbyToday = true;
  if(!State.addiction) return;
  showAttributePopup('addiction', -State.addiction);
  State.addiction = 0;
  updateHUD();
}

function hasBlessing(s){
  return s.khorneBlessed || s.hornedRatBlessed || s.slaneeshBlessed || s.tzeentchBlessed;
}

function nightlyBlessing(){
  if(hasBlessing(State)) return null;
  const shown = State.cutsceneShown;
  if(!shown.khorne && State.chargeCount >= 3) return 'khorne';
  if(!shown.hornedrat && State.moraleRollToday === 2 && State.moraleCount >= 3) return 'hornedrat';
  const liked = [State.haidi, State.duorou, State.ligong, State.shalaxi].filter(n=>n >= 3);
  if(!shown.slaneesh && liked.length >= 3) return 'slaneesh';
  return null;
}

function endDay(){
  // 加班已在入场时结算。当天尽过兴，就不在睡觉时再涨一次。
  if(!State.hobbyToday && !Scenes[currentSceneId]?.addiction){
    State.addiction += 1;
    showAttributePopup('addiction', 1);
  }
  State.__pendingCutscene = nightlyBlessing();
  // Time advance
  State.day += 1;
  State.dayOfWeek += 1;
  if(State.dayOfWeek > 7){
    State.dayOfWeek = 1;
    State.week += 1;
  }
  // Reset per-day flags & energy
  resetDailyBonuses();
  State.npcMetToday = {haidi:false, duorou:false, ligong:false, shalaxi:false};
  State.ateToday = false;
  State.battleToday = false;
  State.eventToday = false;
  State.maxEnergy = (State.dayOfWeek === 7 ? 3 : 2);
  State.energy = State.maxEnergy;
  updateHUD();
}

function getNextDaySceneId(){
  // Cutscene has highest priority
  if(State.__pendingCutscene){
    const c = State.__pendingCutscene;
    State.__pendingCutscene = null;
    if(c === 'khorne') return 'p2_cs_khorne';
    if(c === 'hornedrat') return 'p2_cs_hornedrat';
    if(c === 'slaneesh') return 'p2_cs_slaneesh';
  }

  // ===== August calendar =====
  if(State.month === 'august'){
    // 第1周 · 周日：城市模型展
    if(State.week === 1 && State.dayOfWeek === 7){
      return 'p3_4';
    }
    // 第4周 · 周五：店赛前提醒
    if(State.week === 4 && State.dayOfWeek === 5){
      return 'p3_5';
    }
    // 第4周 · 周六：八月店赛
    if(State.week === 4 && State.dayOfWeek === 6){
      return State.storeRaceEnrolled ? 'p3_6_1' : 'p3_6_5_1';
    }
    // 第4周 · 周日（若误入）：仍导向店赛/旁观
    if(State.week >= 4 && State.dayOfWeek >= 7){
      return State.storeRaceEnrolled ? 'p3_6_1' : 'p3_6_5_1';
    }
    // 休息日
    if(State.dayOfWeek >= 6){
      return 'p3_3';
    }
    // 工作日
    return 'p3_2';
  }

  // ===== July calendar =====
  // 第4周 · 周日：店赛日
  if(State.week >= 4 && State.dayOfWeek === 7){
    return State.storeRaceEnrolled ? 'p2_9_12' : 'p2_9_15';
  }
  // 第4周 · 周六：明天店赛
  if(State.week >= 4 && State.dayOfWeek === 6){
    return 'p2_9_11';
  }
  // 第4周 · 工作日：加班提示
  if(State.week >= 4 && State.dayOfWeek <= 5){
    return 'p2_9_10';
  }
  // 前3周 · 周六周日
  if(State.dayOfWeek >= 6){
    return 'p2_9_9';
  }
  // 前3周 · 工作日
  return 'p2_9_6';
}

// 大奖赛的两天不走日常结算，否则八月第四周周日会再次触发店赛。
function setGrandPrixDay(day){
  const date = 27 + day; // 第四周周六赛前夜 → 周日 → 调休周一
  if(State.month !== 'august' || State.day !== date){
    State.month = 'august';
    State.day = date;
    State.week = day === 2 ? 5 : 4;
    State.dayOfWeek = day === 2 ? 1 : 6 + day;
    resetDailyBonuses(day === 2);
    State.energy = State.maxEnergy = day === 1 ? 3 : 2;
  }
  updateHUD();
}

function recordGrandPrixBye(){
  // 只有坚持参赛的玩家拿轮空胜，退赛或回溯不占用第四轮。
  if(State.gpResults.length === 3) State.gpResults.push({bye:true, won:true, diff:0});
}

/* 店赛与大奖赛共用掷骰界面，赛程、重投规则、存档和结算独立。 */
// 简单 QTE 版店赛：3 轮瑞士轮，玩家亲自掷骰，可用 CP 重投一颗骰子
const Race = {
  round:0,
  lastRound:3,
  gpMatch:null,
  rolling:false,
  myDice:[0,0],          // 玩家 2d6
  oppDice:[0,0],         // 对手 2d6
  myBonus:0,             // 属性加成
  oppBonus:0,            // 对手随机加成
  myLocked:[false,false],// 骰子是否已确认（不能再重投）
  total:0,               // 累计有效分差
  wins:0,                // 胜场（平局不计）
  mode:'july',           // 'july' | 'august' | 'grandPrix'
  rolled:false,          // 本轮玩家已掷
  oppRolled:false,       // 本轮对手已掷
  opponents:['李工','海底','多肉']
};

// 店赛可以花 CP 重投，必须连同开赛时的加成和已锁定的骰子一起恢复。
const storeRaceFields = ['round','total','wins','rolled','myDice','oppDice','myBonus','oppBonus','myLocked'];

function openStoreRaceModal(mode, gpMatch=null, savedRound=null){
  Race.mode = mode || (State.month === 'august' ? 'august' : 'july');
  Race.gpMatch = gpMatch;
  Race.lastRound = gpMatch ? gpMatch.last : 3;
  Race.round = gpMatch ? Math.max(gpMatch.first, Math.min(gpMatch.last, State.gpResults.length)) : 1;
  Race.rolling = false;
  Race.total = 0;
  Race.wins = 0;
  Race.rolled = false;
  Race.oppRolled = false;
  Race.myDice = [0,0];
  Race.oppDice = [0,0];
  Race.myLocked = [false,false];
  Race.myBonus = Math.min(6, Math.floor(State.intellect/2) + Math.floor(State.luck/3) + Math.floor(State.paintSkill/3));
  Race.oppBonus = 0;
  $('race-log').innerHTML = '';
  if(savedRound){
    for(const field of storeRaceFields) Race[field] = savedRound[field];
    Race.oppRolled = Race.rolled;
    logRace('店赛进度已恢复，已结算 ' + (Race.round-1) + ' 轮，获胜 ' + Race.wins + ' 轮。');
  } else if(gpMatch){
    const previous = State.gpResults.slice(0, Race.round - 1);
    Race.wins = previous.filter(r=>r.won).length;
    Race.total = previous.reduce((sum,r)=>sum+r.diff, 0);
    if(previous.length) logRace('此前战绩：' + Race.wins + ' 胜 ' + (previous.length - Race.wins) + ' 负' + (previous.some(r=>r.bye) ? '（含轮空）' : ''));
    const saved = State.gpResults[Race.round-1];
    if(saved){
      Race.myDice = saved.myDice;
      Race.oppDice = saved.oppDice;
      Race.myBonus = saved.myBonus;
      Race.oppBonus = saved.oppBonus;
      Race.rolled = Race.oppRolled = true;
      logRace('已恢复第 ' + Race.round + ' 轮掷骰，结果已锁定。');
    }
  }
  $('race-title').textContent = gpMatch ? '🎲 城市大奖赛' : '🎲 达米拉多店赛 · 瑞士轮';
  $('race-modal').classList.add('show');
  updateRaceUI();
  if(!gpMatch && !savedRound) saveGame();
}

function raceOpponent(round){
  if(!Race.gpMatch) return Race.opponents[round-1];
  return Race.gpMatch.opponent || (round === 1 ? '首轮抽签选手' : '同战绩选手');
}

function updateRaceUI(){
  const round = Math.min(Race.lastRound, Race.round);
  $('race-round').textContent = '第 ' + round + ' / ' + (Race.gpMatch ? 5 : 3) + ' 轮';
  $('race-opp-name').textContent = raceOpponent(round);
  const my1=$('race-die-my1'), my2=$('race-die-my2');
  const op1=$('race-die-op1'), op2=$('race-die-op2');
  my1.textContent = Race.myDice[0]||'?';
  my2.textContent = Race.myDice[1]||'?';
  op1.textContent = Race.oppDice[0]||'?';
  op2.textContent = Race.oppDice[1]||'?';
  my1.classList.toggle('locked', Race.myLocked[0]);
  my2.classList.toggle('locked', Race.myLocked[1]);
  $('race-my-bonus').textContent = '加成 +' + Race.myBonus;
  $('race-opp-bonus').innerHTML = Race.oppBonus>0 ? ('加成 +' + Race.oppBonus) : '&nbsp;';
  const mySum = Race.rolled ? (Race.myDice[0]+Race.myDice[1]+Race.myBonus) : '-';
  const opSum = Race.oppRolled ? (Race.oppDice[0]+Race.oppDice[1]+Race.oppBonus) : '-';
  $('race-my-sum').textContent = mySum;
  $('race-opp-sum').textContent = opSum;
  const roundDiff = (Race.rolled && Race.oppRolled) ? raceDiff() : 0;
  $('race-diff-val').textContent = roundDiff;
  $('race-total-val').textContent = Race.total;
  // Buttons
  const rollBtn = $('race-roll-btn');
  const rerollBtn = $('race-reroll-btn');
  rerollBtn.textContent = State.dailyReroll > 0 ? '♻️ 当日重投（免费）' : '♻️ CP 重投（消耗 1）';
  const nextBtn = $('race-next-btn');
  const finishBtn = $('race-finish-btn');
  if(Race.round > Race.lastRound){
    rollBtn.style.display = 'none'; rerollBtn.style.display = 'none';
    nextBtn.style.display = 'none';
    finishBtn.style.display = '';
    return;
  }
  if(!Race.rolled){
    rollBtn.style.display = ''; rollBtn.disabled = Race.rolling;
    rerollBtn.style.display = ''; rerollBtn.disabled = true;
    nextBtn.style.display = 'none'; finishBtn.style.display = 'none';
  } else {
    rollBtn.style.display = 'none';
    rerollBtn.style.display = '';
    rerollBtn.disabled = Race.rolling || (State.dailyReroll <= 0 && State.intellect <= 0) || Race.myLocked.every(Boolean);
    nextBtn.style.display = ''; nextBtn.disabled = Race.rolling;
    nextBtn.textContent = Race.round === Race.lastRound ? '结算本轮' : '下一轮 ▶';
    finishBtn.style.display = 'none';
  }
  if(Race.gpMatch) rerollBtn.style.display = 'none';
}

function clamp20(n){ return Math.max(-20, Math.min(20, n)); }

function raceRoll(){
  if(Race.rolled || Race.rolling || Race.round > Race.lastRound) return;
  Race.rolling = true;
  $('race-roll-btn').disabled = true;
  // Animate
  $('race-die-my1').classList.add('rolling');
  $('race-die-my2').classList.add('rolling');
  $('race-die-op1').classList.add('rolling');
  $('race-die-op2').classList.add('rolling');
  let ticks = 0;
  const interval = setInterval(()=>{
    Race.myDice = [rollD6(), rollD6()];
    Race.oppDice = [rollD6(), rollD6()];
    updateRaceUI();
    ticks++;
    if(ticks >= 8){
      clearInterval(interval);
      $('race-die-my1').classList.remove('rolling');
      $('race-die-my2').classList.remove('rolling');
      $('race-die-op1').classList.remove('rolling');
      $('race-die-op2').classList.remove('rolling');
      // final rolls
      Race.myDice = [rollD6(), rollD6()];
      Race.oppDice = [rollD6(), rollD6()];
      Race.oppBonus = Math.floor(Math.random()*5);
      Race.rolling = false;
      Race.rolled = true;
      Race.oppRolled = true;
      if(Race.gpMatch){
        const diff = raceDiff();
        // 原稿只有胜负。同分以次要任务决胜，随本次骰点一起锁定。
        State.gpResults[Race.round-1] = {
          myDice:Race.myDice, oppDice:Race.oppDice,
          myBonus:Race.myBonus, oppBonus:Race.oppBonus,
          opponent:raceOpponent(Race.round), diff,
          won:diff === 0 ? Math.random() < 0.5 : diff > 0
        };
      }
      // 赛场的对抗总点数不是士气检定。
      const myTotal = Race.myDice[0]+Race.myDice[1];
      if(myTotal === 12){ State.chargeCount += 1; showAttributePopup('冲锋12', 1); }
      saveGame();
      logRace('第 ' + Race.round + ' 轮：你 ' + Race.myDice.join('+') + '(+' + Race.myBonus + ') vs 对手 ' + Race.oppDice.join('+') + (Race.oppBonus?'(+'+Race.oppBonus+')':''));
      updateRaceUI();
    }
  }, 60);
}

function rollD6(){ return Math.floor(Math.random()*6)+1; }

function raceReroll(){
  if(!Race.rolled || Race.rolling || Race.gpMatch || Race.round > Race.lastRound) return;
  const free = State.dailyReroll > 0;
  if(!free && State.intellect <= 0) return;
  // 选一颗未锁定且分数较低的骰子重投
  let pick = -1;
  if(!Race.myLocked[0] && !Race.myLocked[1]){
    pick = (Race.myDice[0] <= Race.myDice[1]) ? 0 : 1;
  } else if(!Race.myLocked[0]){
    pick = 0;
  } else if(!Race.myLocked[1]){
    pick = 1;
  }
  if(pick < 0) return;
  Race.rolling = true;
  updateRaceUI();
  if(free){
    State.dailyReroll = 0;
  } else {
    State.intellect -= 1;
    showAttributePopup('intellect', -1);
  }
  updateHUD();
  const die = $('race-die-my'+(pick+1));
  die.classList.add('rolling');
  let ticks = 0;
  const interval = setInterval(()=>{
    Race.myDice[pick] = rollD6();
    updateRaceUI();
    ticks++;
    if(ticks >= 6){
      clearInterval(interval);
      die.classList.remove('rolling');
      Race.myDice[pick] = rollD6();
      Race.myLocked[pick] = true;
      Race.rolling = false;
      saveGame();
      logRace((free ? '当日免费重投第' : 'CP 重投第') + (pick+1) + '颗骰子 → ' + Race.myDice[pick]);
      updateRaceUI();
    }
  }, 60);
}

function raceDiff(){
  const mySum = Race.myDice[0]+Race.myDice[1]+Race.myBonus;
  const opSum = Race.oppDice[0]+Race.oppDice[1]+Race.oppBonus;
  return clamp20((mySum - opSum) * 2);
}

function raceNext(){
  if(!Race.rolled || Race.rolling || Race.round > Race.lastRound) return;
  const diff = raceDiff();
  Race.total += diff;
  if(Race.gpMatch && diff === 0){
    const won = State.gpResults[Race.round-1].won;
    if(won) Race.wins++;
    logRace('  → 同分，次要任务决胜：' + (won ? '胜' : '负') + '（胜场 ' + Race.wins + '）', won ? 'log-win' : 'log-lose');
  } else if(diff > 0){
    Race.wins += 1;
    logRace('  → 本轮胜 +'+diff+'（胜场 '+Race.wins+'）', 'log-win');
  } else if(diff < 0){
    logRace('  → 本轮负 '+diff, 'log-lose');
  } else {
    logRace('  → 本轮平（不计胜场）', 'log-lose');
  }
  Race.round += 1;
  if(Race.round > Race.lastRound){
    // 保留最后一轮的骰点供核对，直到玩家查看结果。
    if(!Race.gpMatch) saveGame();
    updateRaceUI();
    return;
  }
  Race.rolled = false;
  Race.oppRolled = false;
  Race.oppBonus = 0;
  Race.myDice = [0,0];
  Race.oppDice = [0,0];
  Race.myLocked = [false,false];
  if(!Race.gpMatch) saveGame();
  updateRaceUI();
}

function raceFinish(){
  if(Race.round <= Race.lastRound || !$('race-modal').classList.contains('show')) return;
  $('race-modal').classList.remove('show');
  satisfyHobby();
  if(Race.gpMatch){
    renderScene(Race.gpMatch.after);
    return;
  }
  State.storeRaceScore = Race.total;
  State.storeRaceWins = Race.wins;
  State.storeRacePlayed = true;
  // 胜场定名次：3→第1｜2→第3｜0~1→第5（八月另文案第6）
  if(Race.wins >= 3) State.storeRaceRank = 1;
  else if(Race.wins === 2) State.storeRaceRank = 3;
  else State.storeRaceRank = (Race.mode === 'august') ? 6 : 5;

  let nextId;
  if(Race.mode === 'august'){
    if(Race.wins >= 3) nextId = 'p3_6_4_1';
    else if(Race.wins === 2) nextId = 'p3_6_4_2';
    else nextId = 'p3_6_4_3';
  } else {
    if(Race.wins >= 3){ State.chapter2Ending = 1; nextId = 'p2_9_13'; }
    else if(Race.wins === 2){ State.chapter2Ending = 2; nextId = 'p2_9_14'; }
    else { State.chapter2Ending = 3; nextId = 'p2_9_14d'; }
  }
  goToScene(nextId, 300);
}

function logRace(msg, cls){
  const el = $('race-log');
  const line = document.createElement('div');
  line.className = 'log-line' + (cls?' '+cls:'');
  line.textContent = msg;
  el.appendChild(line);
  el.scrollTop = el.scrollHeight;
}

// 由 handleAction('storeRace') 调用：改为打开 QTE 界面而非直接结算
function runStoreRace(){
  openStoreRaceModal(State.month === 'august' ? 'august' : 'july');
}

// 匹配用 d6，模型展用 2d6。只看士气骰面，不能把加值或普通比赛的骰点算进去。
function resolveMorale(raw, bonus=0){
  State.moraleRollToday = raw;
  if(raw === 2 && !hasBlessing(State) && !State.cutsceneShown.hornedrat){
    State.moraleCount = Math.min(3, State.moraleCount + 1);
  }
  State.__lastMoraleRoll = raw + bonus + (State.hornedRatBlessed ? 1 : 0);
  return State.__lastMoraleRoll;
}

/* 士气测试：2d6 + bonus，默认成功率阈值 7 */
function runMoraleCheck(choice){
  const roll = resolveMorale(rollD6() + rollD6(), choice.moraleBonus);
  const need = choice.moraleNeed || 7;
  const pass = roll >= need;
  State.__lastMoralePass = pass;
  showAttributePopup('士气检定 ' + roll + (pass?' ✓':' ✗'), pass?1:-1);
  const nextId = pass ? (choice.nextSuccess || choice.next) : (choice.nextFail || choice.next);
  if(nextId) goToScene(nextId, 500);
}

function buyMysteriousRing(){
  const cost = State.money;
  if(cost > 0){
    State.money = 0;
    showMoneyPopup(-cost);
  }
  State.mysteriousRing = true;
  updateHUD();
}

function showAttributePopup(attr, val){
  const el = $('affinity-popup'); // reuse same popup element
  const labels = {intellect:'计谋(CP)', aesthetic:'审美', luck:'运气', paintSkill:'涂装技术', dailyDiceMod:'每日骰运', tp:'TP好感', addiction:'锤瘾', energy:'体力'};
  const blessings = {khorneBlessed:'恐虐', hornedRatBlessed:'大角鼠', slaneeshBlessed:'色孽'};
  const sign = val>0?'+':'';
  const relieved = attr === 'addiction' && val < 0;
  el.textContent = '⚜️ ' + (blessings[attr] ? '获得' + blessings[attr] + '赐福'
    : relieved ? '锤瘾已消除' : (labels[attr] || attr) + ' ' + sign + val);
  el.style.color = val>0 || relieved ? '#c5a059' : '#666';
  el.classList.add('show');
  setTimeout(()=>el.classList.remove('show'), 1200);
}

function showAffinityPopup(char, val){
  const el = $('affinity-popup');
  const icons = {haidi:'💙',duorou:'🧡',ligong:'💜',shalaxi:'💜',ss:'🐟'};
  const colors = {haidi:'#8ab4d8',duorou:'#e8a888',ligong:'#b8a0d8',shalaxi:'#c080e0',ss:'#80b8a0'};
  const name = icons[char] || '💕';
  const sign = val>0?'+':'';
  el.innerHTML = name + ' ' + sign + val;
  el.style.color = val>0 ? (colors[char]||'#ccc') : '#666';
  el.classList.add('show');
  setTimeout(()=>el.classList.remove('show'), 1200);
}

function updateHUD(){
  // Affinity bars
  $('bar-haidi').style.width = Math.min(100, State.haidi*10) + '%';
  $('bar-duorou').style.width = Math.min(100, State.duorou*10) + '%';
  $('bar-ligong').style.width = Math.min(100, State.ligong*10) + '%';
  $('bar-shalaxi').style.width = Math.min(100, State.shalaxi*10) + '%';
  $('bar-ss').style.width = Math.min(100, State.ss*10) + '%';
  // Attribute bars
  $('bar-aesthetic').style.width = Math.min(100, State.aesthetic*8) + '%';
  $('bar-luck').style.width = Math.min(100, State.luck*8) + '%';
  const paintBar = $('bar-paintSkill');
  if(paintBar) paintBar.style.width = Math.min(100, State.paintSkill*8) + '%';
  // Time & Energy
  const el = $('hud-time');
  if(el){
    let extra = '';
    if(State.dailyDiceMod !== 0) extra = ' 🎲' + (State.dailyDiceMod>0?'+':'') + State.dailyDiceMod;
    if(State.dailyReroll > 0) extra += ' ♻️';
    let mon = '';
    if(State.chapterTwoStarted){
      mon = (State.month === 'august' ? '八月' : '七月') + '·';
    }
    let dow = State.chapterTwoStarted ? (' ' + weekdayName(State.dayOfWeek)) : '';
    el.textContent = mon + '第' + State.week + '周' + dow + ' | ' + '❤️'.repeat(State.energy) + '🖤'.repeat(Math.max(0, State.maxEnergy - State.energy)) + extra;
    const gpDay = Scenes[currentSceneId]?.gpDay;
    if(gpDay != null){
      const wins = grandPrixWins(State);
      const record = State.gpResults.length ? ' · ' + wins + '胜' + (State.gpResults.length - wins) + '负' : '';
      el.textContent = ['八月 · 周六 · 赛前夜','八月 · 周日 · 第一天','八月 · 周一 · 第二天'][gpDay] + record + ' · 李工好感 ' + State.ligong;
    }
  }
  // CP == 计谋
  const cpEl = $('hud-cp');
  if(cpEl){
    let ch2 = '';
    if(State.chapterTwoStarted){
      ch2 = ' | 💰¥' + State.money + ' | 🔨锤瘾' + State.addiction;
      const flags = [];
      if(State.khorneBlessed) flags.push('🔴恐虐');
      if(State.hornedRatBlessed) flags.push('🟢大角鼠');
      if(State.slaneeshBlessed) flags.push('🟣色孽');
      if(State.tzeentchBlessed) flags.push('🔵巧高奇');
      if(flags.length) ch2 += ' ' + flags.join(' ');
    }
    cpEl.textContent = '🎲 CP(计谋): ' + State.intellect + ch2;
  }
}

// Get next scene id
function getNextSceneId(id){
  const sc = Scenes[id];
  if(!sc) return null;
  if(sc.choices || sc.choicesFn) return null; // wait for choice
  if(sc.type) return null; // ending
  if(sc.endingCheck) return null; // ending trigger - handled by advance()
  // If scene has explicit next, use it
  if(sc.next) return sc.next;
  if(sc.nextFn) return sc.nextFn(State);
  // Find next sequential scene, skip re_* and hz/z scenes
  const keys = Object.keys(Scenes);
  const idx = keys.indexOf(id);
  for(let i = idx + 1; i < keys.length; i++){
    const k = keys[i];
    if(!k.startsWith('re_') && !k.startsWith('hz') && !k.startsWith('z') && Scenes[k] && !Scenes[k].type){
      return k;
    }
  }
  return null;
}

// Advance dialogue
function advance(skipPages=false){
  if(!canAdvance() || !$('dialogue-box').classList.contains('show')) return;

  // Skip typewriter if typing
  if(skipTypewriter()) return;

  const curScNI = Scenes[currentSceneId];
  const pages = curScNI?.pages;
  if(pages && dialoguePage + 1 < pages.length){
    dialoguePage = skipPages ? pages.length - 1 : dialoguePage + 1;
    showDialogue(curScNI, pages[dialoguePage]);
    saveGame();
    if(!skipPages) return;
    skipTypewriter();
  }

  if(curScNI?.qte && !State.modelQuality){
    openPaintQTE();
    return;
  }

  // 输入名字和显示选项都在最后一页之后。
  if(curScNI && curScNI.nameInput && !State.hasNamed){
    $('name-input-screen').classList.remove('hidden');
    $('player-name-input').focus();
    $('player-name-input').select();
    return;
  }

  // Show choices after user reads text (for scenes with both text and choices)
  if(curScNI && (curScNI.choices || curScNI.choicesFn)){
    const chs = __pendingChoices || (curScNI.choicesFn ? curScNI.choicesFn(State) : curScNI.choices);
    const filtered = chs ? chs.filter(c => !c.enabledIf || c.enabledIf(State)) : chs;
    showChoices(filtered);
    return;
  }

  // Check for ending transitions
  const curSc = Scenes[currentSceneId];
  if(curSc && curSc.endingCheck){
    checkEnding(curSc.endingCheck);
    return;
  }

  const next = curSc?.encounterOutro ? takeEncounterReturn() : getNextSceneId(currentSceneId);
  if(next) goToScene(next);
}

// 小剧场是主线的子程序，返回地址只在内存里。丢失时兜底回路线选择——绝不能交给 getNextSceneId
// 顺延，因为 key 顺序下游是不可达的 z*/hz* 孤儿线，过滤后的第一个落点是 l1（李工线）。
function takeEncounterReturn(){
  const returnTo = State.randomReturnTo || 'c1_choice';
  State.randomReturnTo = null;
  return returnTo;
}

const encounterScenes = {
  zhou:['re_zhou1','re_zhou2'],
  huyou:['re_huyou1','re_huyou2'],
  tan:['re_tan1','re_tan2'],
  yao:['re_yao1','re_yao2'],
  alex:['re_alex1','re_alex2','re_alex3'],
  kids:['re_kids1']
};

function pickEncounter(allowRepeat){
  // 先筛当天可出现的人。即使所有人都见过了，重抽也不能越过日期限制。
  const eligible = Object.keys(encounterScenes).filter(key=>
    key !== 'kids' || State.dayOfWeek === 6 || State.isHoliday
  );
  const unseen = eligible.filter(key=>!State.randomEncountered[key]);
  const pool = unseen.length || !allowRepeat ? unseen : eligible;
  if(!pool.length) return null;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  State.randomEncountered[pick] = true;
  const variants = encounterScenes[pick];
  return variants[Math.floor(Math.random() * variants.length)];
}

function grabRandomEncounter(){
  if(State.route !== null || Math.random() > 0.15) return null;
  return pickEncounter(false);
}

// HUD 满格参考：affinity * 10（仅显示用）
// 结局不再因好感提前跳转，一律等到角色线尾 endingCheck → checkEnding()
const AFFINITY_MAX = 10;
const AFFINITY_NORMAL_PCT = 50;

function checkEnding(route){
  $('fade-overlay').classList.add('show');
  afterScene(()=>{
    let ending;
    if(route==='haidi'){
      if(State.haidi >= AFFINITY_MAX) ending = 'ending_haidi_good';
      else if(State.haidi * 10 > AFFINITY_NORMAL_PCT) ending = 'ending_haidi_normal';
      else ending = 'ending_bad';
    } else if(route==='duorou'){
      if(State.duorou >= AFFINITY_MAX) ending = 'ending_duorou_good';
      else if(State.duorou * 10 > AFFINITY_NORMAL_PCT) ending = 'ending_duorou_normal';
      else ending = 'ending_bad_duo';
    } else if(route==='ligong'){
      // 隐藏 ≥8 / Good ≥5 / Normal ≥2 / 其余 Bad
      if(State.ligong >= 8) ending = 'ending_ligong_wtc';
      else if(State.ligong >= 5) ending = 'ending_ligong_good';
      else if(State.ligong >= 2) ending = 'ending_ligong_normal';
      else ending = 'ending_bad_quiet';
    } else if(route==='slaneesh'){
      if(State.shalaxi >= AFFINITY_MAX) ending = 'ending_slaneesh';
      else ending = 'ending_bad';
    } else if(route==='ss'){
      if(State.ss >= AFFINITY_MAX) ending = 'ending_ss_good';
      else if(State.ss * 10 > AFFINITY_NORMAL_PCT) ending = 'ending_ss_normal';
      else ending = 'ending_bad';
    } else {
      ending = 'ending_bad';
    }
    renderScene(ending);
    $('fade-overlay').classList.remove('show');
  }, 600);
}

function showEnding(sc){
  setAutoMode(false);
  stopAutoOvertime();
  $('ending-screen').scrollTop = 0;
  $('dialogue-box').classList.remove('show');
  setChar('left', null);
  setChar('center', null);
  setChar('right', null);
  if(sc.bg) setBg(sc.bg);
  if(sc.label) showSceneLabel(sc.label, sc.labelSub);
  $('hud').classList.remove('show');

  $('ending-type').textContent = sc.type;
  $('ending-title').textContent = sc.title;
  $('ending-text').innerHTML = sc.text.replace(/\n/g,'<br>');
  $('btn-epilogue').hidden = !sc.epilogue;
  if(sc.epilogue){
    const affinity = document.createElement('div');
    affinity.className = 'ending-affinity';
    affinity.textContent = '好感度　' + ['haidi','duorou','ligong','shalaxi','ss','tp']
      .map(k=>(Chars[k]?.name || 'TP') + ' ' + State[k]).join('　');
    $('ending-text').appendChild(affinity);
  }

  // Ligong WTC image popup
  if(sc.showLigongImage){
    afterScene(()=>{
      $('ligong-image-modal').classList.add('show');
    }, 800);
  }

  afterScene(()=>{
    $('ending-screen').classList.add('show');
  }, 1500);
}

/* ========================================
   SAVE / LOAD
======================================== */
function saveGame(){
  const data = {
    scene: State.randomReturnTo || currentSceneId,
    dialoguePage: State.randomReturnTo ? 0 : dialoguePage,
    player: State.player,
    hasNamed: State.hasNamed,
    __lastMoraleRoll: State.__lastMoraleRoll,
    __busyNpcName: State.__busyNpcName,
    haidi: State.haidi,
    duorou: State.duorou,
    ligong: State.ligong,
    shalaxi: State.shalaxi,
    ss: State.ss,
    tp: State.tp,
    route: State.route,
    intellect: State.intellect,
    aesthetic: State.aesthetic,
    luck: State.luck,
    paintSkill: State.paintSkill,
    dailyDiceMod: State.dailyDiceMod,
    day: State.day,
    week: State.week,
    energy: State.energy,
    maxEnergy: State.maxEnergy,
    diceGodWorshiped: State.diceGodWorshiped,
    worshipedToday: State.worshipedToday,
    khorneBlessed: State.khorneBlessed,
    hornedRatBlessed: State.hornedRatBlessed,
    slaneeshCount: State.slaneeshCount,
    tzeentchCount: State.tzeentchCount,
    modelColor: State.modelColor,
    modelQuality: State.modelQuality,
    morningLuckBonus: State.morningLuckBonus,
    randomEncountered: State.randomEncountered,
    // Chapter 2
    chapterTwoStarted: State.chapterTwoStarted,
    money: State.money,
    purchases: State.purchases,
    addiction: State.addiction,
    hobbyToday: State.hobbyToday,
    dayOfWeek: State.dayOfWeek,
    isHoliday: State.isHoliday,
    chargeCount: State.chargeCount,
    moraleCount: State.moraleCount,
    moraleRollToday: State.moraleRollToday,
    heresyCount: State.heresyCount,
    dailyReroll: State.dailyReroll,
    npcMetToday: State.npcMetToday,
    revisitingPosters: State.revisitingPosters,
    ateToday: State.ateToday,
    battleToday: State.battleToday,
    eventToday: State.eventToday,
    storeRaceEnrolled: State.storeRaceEnrolled,
    storeRaceRank: State.storeRaceRank,
    storeRaceScore: State.storeRaceScore,
    storeRacePlayed: State.storeRacePlayed,
    storeRaceWins: State.storeRaceWins,
    chapter2Ending: State.chapter2Ending,
    slaneeshBlessed: State.slaneeshBlessed,
    tzeentchBlessed: State.tzeentchBlessed,
    cutsceneShown: State.cutsceneShown,
    chapterOneDone: State.chapterOneDone,
    month: State.month,
    chapter3Started: State.chapter3Started,
    chapter3Ending: State.chapter3Ending,
    leagueQualified: State.leagueQualified,
    mysteriousRing: State.mysteriousRing,
    gpRole: State.gpRole,
    gpResults: State.gpResults,
    chapter4Ending: State.chapter4Ending
  };
  if($('race-modal').classList.contains('show') && !Race.gpMatch){
    if(Race.rolling) return false;
    data.storeRaceProgress = Object.fromEntries(storeRaceFields.map(key=>[key,Race[key]]));
  }
  try{
    localStorage.setItem('warhammer_save', JSON.stringify(data));
    return true;
  }catch(e){
    console.warn('无法存档', e);
    return false;
  }
}

function loadGame(){
  try{
    const data = JSON.parse(localStorage.getItem('warhammer_save'));
    if(typeof data?.scene !== 'string' ||
        (data.scene !== 'p4_tbc' && !Object.hasOwn(Scenes, data.scene))) return null;
    return data;
  }catch(e){
    console.warn('无法读取存档', e);
    return null;
  }
}

function startNewGame(){
  State.gamePhase = 'prologue';
  State.__endingLock = false;
  State.hasNamed = false;
  State.chapterOneDone = false;
  State.haidi = 0;
  State.duorou = 0;
  State.ligong = 0;
  State.shalaxi = 0;
  State.ss = 0;
  State.tp = 0;
  State.intellect = 0;
  State.aesthetic = 0;
  State.luck = 0;
  State.paintSkill = 0;
  State.dailyDiceMod = 0;
  State.day = 1;
  State.week = 1;
  State.energy = 5;
  State.maxEnergy = 5;
  State.diceGodWorshiped = false;
  State.worshipedToday = false;
  State.khorneBlessed = false;
  State.hornedRatBlessed = false;
  State.slaneeshCount = 0;
  State.tzeentchCount = 0;
  State.modelColor = null;
  State.modelQuality = 0;
  State.morningLuckBonus = false;
  State.route = null;
  State.autoOvertime = false;
  if(typeof clearAutoOvertimeTimer === 'function') clearAutoOvertimeTimer();
  if(typeof updateAutoOvertimeBtn === 'function') updateAutoOvertimeBtn();
  State.randomEncountered = {zhou:false, huyou:false, tan:false, yao:false, alex:false, kids:false};
  State.randomReturnTo = null;
  resetChapterTwoState();
  $('hud').classList.add('show');
  updateHUD();
  $('title-screen').classList.add('hidden');
  renderScene('p0_1');
}

function resetChapterTwoState(){
  State.revisitingPosters = false;
  State.chapterTwoStarted = false;
  State.money = 0;
  State.purchases = {};
  State.addiction = 0;
  State.dayOfWeek = 1;
  State.chargeCount = 0;
  State.moraleCount = 0;
  State.heresyCount = 0;
  resetDailyBonuses();
  State.npcMetToday = {haidi:false, duorou:false, ligong:false, shalaxi:false};
  State.ateToday = false;
  State.battleToday = false;
  State.eventToday = false;
  State.storeRaceEnrolled = false;
  State.storeRaceRank = null;
  State.storeRaceScore = 0;
  State.storeRacePlayed = false;
  State.storeRaceWins = 0;
  State.chapter2Ending = null;
  State.slaneeshBlessed = false;
  State.tzeentchBlessed = false;
  State.cutsceneShown = {khorne:false, hornedrat:false, slaneesh:false, tzeentch:false};
  State.month = 'july';
  State.chapter3Started = false;
  State.chapter3Ending = null;
  State.leagueQualified = false;
  State.mysteriousRing = false;
  State.gpRole = 'player';
  State.gpResults = [];
  State.chapter4Ending = null;
  State.__busyNpcName = null;
  State.__lastMoraleRoll = null;
}

function continueGame(){
  const data = loadGame();
  if(!data) return;
  State.__endingLock = false;
  State.player = data.player || '新兵';
  State.hasNamed = data.hasNamed ?? false;
  State.__lastMoraleRoll = data.__lastMoraleRoll ?? null;
  State.__busyNpcName = data.__busyNpcName ?? null;
  State.haidi = data.haidi || 0;
  State.duorou = data.duorou || 0;
  State.ligong = data.ligong || 0;
  State.shalaxi = data.shalaxi || 0;
  State.ss = data.ss || 0;
  State.tp = data.tp || 0;
  State.intellect = data.intellect || 0;
  State.aesthetic = data.aesthetic || 0;
  State.luck = data.luck || 0;
  State.paintSkill = data.paintSkill || 0;
  State.dailyDiceMod = data.dailyDiceMod || 0;
  State.day = data.day || 1;
  State.week = data.week || 1;
  State.energy = data.energy ?? 5;
  State.maxEnergy = data.maxEnergy || 5;
  State.diceGodWorshiped = data.diceGodWorshiped || false;
  State.worshipedToday = data.worshipedToday || false;
  State.khorneBlessed = data.khorneBlessed || false;
  State.hornedRatBlessed = data.hornedRatBlessed || false;
  State.slaneeshCount = data.slaneeshCount || 0;
  State.tzeentchCount = data.tzeentchCount || 0;
  State.modelColor = data.modelColor || null;
  State.modelQuality = data.modelQuality || 0;
  State.morningLuckBonus = data.morningLuckBonus || false;
  State.route = data.route || null;
  State.randomEncountered = Object.assign(
    {zhou:false, huyou:false, tan:false, yao:false, alex:false, kids:false},
    data.randomEncountered || {}
  );
  State.randomReturnTo = null;
  State.chapterOneDone = !!data.chapterOneDone;
  // Chapter 2
  State.chapterTwoStarted = !!data.chapterTwoStarted;
  State.money = data.money || 0;
  State.purchases = data.purchases || {};
  State.addiction = data.addiction || 0;
  State.dayOfWeek = data.dayOfWeek || 1;
  State.isHoliday = data.isHoliday === true;
  State.chargeCount = data.chargeCount || 0;
  // 旧档把士气 1 点和比赛点数也混入计数，无法区分来源。已作出的赐福选择照常保留。
  State.moraleRollToday = data.moraleRollToday || 0;
  State.moraleCount = data.moraleRollToday == null ? 0 : data.moraleCount || 0;
  State.heresyCount = data.heresyCount || 0;
  State.dailyReroll = data.dailyReroll || 0;
  State.npcMetToday = data.npcMetToday || {haidi:false, duorou:false, ligong:false, shalaxi:false};
  State.revisitingPosters = !!data.revisitingPosters;
  State.ateToday = !!data.ateToday;
  State.battleToday = !!data.battleToday;
  State.hobbyToday = data.hobbyToday ?? (State.ateToday || State.battleToday ||
    Object.values(State.npcMetToday).some(Boolean) || !!Scenes[data.scene]?.hobby);
  if(State.hobbyToday) State.addiction = 0;
  State.eventToday = !!data.eventToday;
  State.storeRaceEnrolled = !!data.storeRaceEnrolled;
  State.storeRaceRank = data.storeRaceRank || null;
  State.storeRaceScore = data.storeRaceScore || 0;
  State.storeRacePlayed = !!data.storeRacePlayed;
  State.storeRaceWins = data.storeRaceWins || 0;
  State.chapter2Ending = data.chapter2Ending || null;
  State.slaneeshBlessed = !!data.slaneeshBlessed;
  State.tzeentchBlessed = !!data.tzeentchBlessed;
  State.cutsceneShown = data.cutsceneShown || {khorne:false, hornedrat:false, slaneesh:false, tzeentch:false};
  State.month = data.month || 'july';
  State.chapter3Started = !!data.chapter3Started;
  State.chapter3Ending = data.chapter3Ending || null;
  State.leagueQualified = !!data.leagueQualified;
  State.mysteriousRing = !!data.mysteriousRing;
  State.gpRole = data.gpRole || 'player';
  State.gpResults = data.gpResults || [];
  State.chapter4Ending = data.chapter4Ending || null;
  $('hud').classList.add('show');
  updateHUD();
  $('title-screen').classList.add('hidden');
  $('name-input-screen').classList.add('hidden');
  let scene = data.scene;
  // 旧档可能正停在已拒绝或与现有赐福冲突的选择页。这时日期已经推进过了。
  const offer = /^p2_cs_(khorne|hornedrat|slaneesh)$/.exec(scene)?.[1];
  if(offer && (hasBlessing(State) || State.cutsceneShown[offer] ||
      (offer === 'hornedrat' && State.moraleCount < 3))){
    scene = getNextDaySceneId();
    renderScene(scene);
    return;
  }
  if(scene === 'p4_tbc') scene = [4,5].includes(State.chapter3Ending) ? 'p4_spectate' : 'p4_1';
  renderScene(scene && scene.startsWith('re_') ? 'c1_choice' : scene, true, data.dialoguePage);
  const saved = data.storeRaceProgress;
  if(saved && Scenes[scene]?.choices?.some(c=>c.action==='storeRace') &&
      [1,2,3,4].includes(saved.round) && [saved.myDice,saved.oppDice,saved.myLocked].every(a=>Array.isArray(a) && a.length===2)){
    skipTypewriter();
    $('dialogue-box').classList.remove('show');
    openStoreRaceModal(State.month, null, saved);
  }
}

/* ========================================
   EVENT HANDLERS
======================================== */
$('game').addEventListener('click', (e)=>{
  // Don't advance if clicking on buttons/choices
  if(e.target.closest('button') || e.target.closest('.choice-btn')) return;
  if($('choices-layer').classList.contains('show')) return;
  if($('ending-screen').classList.contains('show')) return;
  advance();
});

$('btn-start').addEventListener('click', ()=>{
  $('title-screen').classList.add('hidden');
  // 名字先用默认，P1-2 场景会触发取名弹窗
  State.player = '新兵';
  startNewGame();
});

$('btn-confirm-name').addEventListener('click', ()=>{
  const name = $('player-name-input').value.trim() || '新兵';
  State.player = name;
  State.hasNamed = true;
  $('name-input-screen').classList.add('hidden');
  // 取完名后推进到下一个场景
  const next = getNextSceneId(currentSceneId);
  if(next){
    renderScene(next);
  } else {
    renderScene(currentSceneId);
  }
});

$('player-name-input').addEventListener('keydown', (e)=>{
  if(e.key==='Enter') $('btn-confirm-name').click();
});

$('btn-continue').addEventListener('click', continueGame);

$('btn-about').addEventListener('click', ()=>{
  alert('《达米拉多战锤俱乐部 - 战火与羁绊》\n\n一个关于战锤、友情与选择的文字冒险游戏。\n\n你将扮演一位新加入达米拉多战锤俱乐部的玩家，\n在与俱乐部成员的互动中做出选择，\n你的每一个决定都将影响最终的结局。\n\n可攻略角色：\n💙 海底 — 俱乐部负责人，冷静沉稳\n🧡 多肉 — 涂装高手，活泼开朗\n💜 李工 — 新玩家，社恐但真诚\n💜 青嶙 — 神秘常客，色孽的引诱\n🐟 SS — 比耶鱼，爱好血碗/小飞机/巢都，神秘莫测\n\n周师傅、忽悠、谭老师、药师傅、Alex 会作为随机事件出现在剧情中。\n\n点击屏幕推进剧情，选择影响好感度与结局。\n\n⚠ 色孽线包含黑暗主题内容。\n⚠ SS线好感度获取极难，需要耐心。');
});

$('btn-epilogue').addEventListener('click', ()=>{
  if(!Scenes[currentSceneId]?.epilogue) return;
  $('ending-screen').classList.remove('show');
  renderScene('p5_1');
});

$('btn-restart').addEventListener('click', ()=>{
  leaveScene();
  $('btn-continue').style.display = loadGame() ? '' : 'none';
  $('ending-screen').classList.remove('show');
  $('title-screen').classList.remove('hidden');
  $('dialogue-box').classList.remove('show');
  setChar('left', null);
  setChar('center', null);
  setChar('right', null);
  State.gamePhase = 'title';
  State.__endingLock = false;
  State.hasNamed = false;
  State.chapterOneDone = false;
  State.haidi = 0;
  State.duorou = 0;
  State.ligong = 0;
  State.shalaxi = 0;
  State.ss = 0;
  State.tp = 0;
  State.intellect = 0;
  State.aesthetic = 0;
  State.luck = 0;
  State.paintSkill = 0;
  State.dailyDiceMod = 0;
  State.day = 1;
  State.week = 1;
  State.energy = 5;
  State.maxEnergy = 5;
  State.diceGodWorshiped = false;
  State.worshipedToday = false;
  State.khorneBlessed = false;
  State.hornedRatBlessed = false;
  State.slaneeshCount = 0;
  State.tzeentchCount = 0;
  State.modelColor = null;
  State.modelQuality = 0;
  State.morningLuckBonus = false;
  State.route = null;
  State.autoOvertime = false;
  if(typeof clearAutoOvertimeTimer === 'function') clearAutoOvertimeTimer();
  if(typeof updateAutoOvertimeBtn === 'function') updateAutoOvertimeBtn();
  State.randomEncountered = {zhou:false, huyou:false, tan:false, yao:false, alex:false, kids:false};
  State.randomReturnTo = null;
  resetChapterTwoState();
  updateHUD();
  $('hud').classList.remove('show');
});

let saveFeedbackTimer;
const saveLabel = $('btn-save').textContent;
$('btn-save').addEventListener('click', (e)=>{
  e.stopPropagation();
  if(!currentSceneId || Scenes[currentSceneId].type || $('fade-overlay').classList.contains('show')) return;
  const btn = $('btn-save');
  btn.textContent = saveGame() ? '✓' : '⚠';
  clearTimeout(saveFeedbackTimer);
  saveFeedbackTimer = setTimeout(()=>btn.textContent = saveLabel, 1000);
});

$('btn-auto').addEventListener('click', (e)=>{
  e.stopPropagation();
  setAutoMode(!State.autoMode);
});

$('btn-skip').addEventListener('click', (e)=>{
  e.stopPropagation();
  skipToNextChoice();
});

$('btn-skip-branch').addEventListener('click', (e)=>{
  e.stopPropagation();
  skipToNextChoice();
});

$('btn-skip-overtime').addEventListener('click', (e)=>{
  e.stopPropagation();
  toggleAutoOvertime();
});

function updateAutoOvertimeBtn(){
  const btn = $('btn-skip-overtime');
  if(!btn) return;
  btn.style.color = State.autoOvertime ? 'var(--gold-l)' : '';
  btn.style.borderColor = State.autoOvertime ? 'var(--gold)' : '';
  btn.textContent = State.autoOvertime ? '💼 加班中' : '💼 加班';
}

function clearAutoOvertimeTimer(){
  if(State.__autoOtInterval){
    clearInterval(State.__autoOtInterval);
    State.__autoOtInterval = null;
  }
}

function stopAutoOvertime(msg){
  const wasOn = State.autoOvertime;
  State.autoOvertime = false;
  clearAutoOvertimeTimer();
  updateAutoOvertimeBtn();
  if(wasOn && msg) alert(msg);
}

function toggleAutoOvertime(){
  if(State.autoOvertime){
    stopAutoOvertime();
    return; // 关闭不再弹窗，避免「每次都提示」
  }
  const ok = confirm(
    '开启「每日加班」快进？\n\n' +
    '开启后将自动：\n' +
    '· 工作日选择「加班」（不去锤店）\n' +
    '· 休息日进店后直接回家睡觉\n\n' +
    '第一章也会先尽量快进；进入第二章第 1 周起正式按天加班。\n' +
    '到第 4 周店赛临近时会自动停止并提醒你。\n' +
    '再点一次「加班」可关闭（无额外弹窗）。'
  );
  if(!ok) return;
  State.autoOvertime = true;
  updateAutoOvertimeBtn();
  // 持续轮询，不依赖刚好停在某个场景
  clearAutoOvertimeTimer();
  State.__autoOtInterval = setInterval(()=>{
    if(!State.autoOvertime){
      clearAutoOvertimeTimer();
      return;
    }
    tickAutoOvertime();
  }, 450);
  tickAutoOvertime();
}

function tickAutoOvertime(){
  if(!State.autoOvertime || State.__endingLock || !canAdvance()) return;

  // 店赛/模型展临近停止
  if(State.chapterTwoStarted && State.week >= 4 && State.dayOfWeek >= 5){
    stopAutoOvertime('已到店赛相关日期，「每日加班」快进已停止。请手动继续。');
    return;
  }
  if(State.month === 'august' && State.week === 1 && State.dayOfWeek >= 7){
    stopAutoOvertime('已到模型展日，「每日加班」快进已停止。请手动继续。');
    return;
  }
  const stopIds = {
    p2_9_11:1, p2_9_12:1, p2_9_12b:1, p2_9_12c:1, p2_9_12d:1,
    p2_9_bridge:1, c1_choice:1, c1:1,
    p3_4:1, p3_5:1, p3_6_1:1, p3_6_5_1:1, p4_1:1, p4_spectate:1
  };
  if(currentSceneId && (stopIds[currentSceneId] ||
      currentSceneId.startsWith('p2_9_13') ||
      currentSceneId.startsWith('p2_9_14') ||
      currentSceneId.startsWith('p2_9_15') ||
      currentSceneId.startsWith('p3_6_') ||
      currentSceneId.startsWith('p4_') ||
      currentSceneId.startsWith('p5_'))){
    stopAutoOvertime('已进入店赛/模型展/联赛，「每日加班」快进已停止。');
    return;
  }

  const id = currentSceneId;
  const sc = Scenes[id];
  if(!sc) return;

  skipTypewriter();

  const pick = choice=>{
    if(!choice) return false;
    makeChoice(choice);
    return true;
  };

  // —— 第二/三章日常：加班循环 ——
  if(id === 'p2_9_6' || id === 'p2_9_10'){
    const ch = (sc.choices || []).find(c => c.next === 'p2_9_7');
    if(pick(ch)) return;
  }
  if(id === 'p3_2' || id === 'p3_5'){
    const ch = (sc.choices || []).find(c => c.next === 'p3_2_1');
    if(pick(ch)) return;
  }
  if(id === 'p2_9_7' || id === 'p2_9_5' || id === 'p3_2_1'){
    const ch = (sc.choices || []).find(c => c.action === 'nextDay');
    if(pick(ch)) return;
  }
  if(id === 'p2_9_1'){
    const list = (sc.choicesFn ? sc.choicesFn(State) : (sc.choices || []))
      .filter(c => !c.enabledIf || c.enabledIf(State));
    const home = list.find(c => c.next === 'p2_9_5');
    if(pick(home)) return;
  }
  if(id === 'p2_9_9' || id === 'p2_9_8' || id === 'p2_9_2' ||
     id === 'p2_9_4' || id === 'p3_3' ||
     (id && id.startsWith('p2_9_') && id.endsWith('_end'))){
    if(!sc.choices && !sc.choicesFn){
      advance();
      return;
    }
  }

  // 若当前已弹出选项层：优先点加班 / 回家 / 睡觉
  if($('choices-layer').classList.contains('show')){
    const pending = __pendingChoices ||
      (sc.choicesFn ? sc.choicesFn(State) : sc.choices) || [];
    const filtered = pending.filter(c => !c.enabledIf || c.enabledIf(State));
    const prefer =
      filtered.find(c => c.next === 'p2_9_7') ||
      filtered.find(c => c.next === 'p3_2_1') ||
      filtered.find(c => c.action === 'nextDay') ||
      filtered.find(c => c.next === 'p2_9_5');
    if(prefer && pick(prefer)) return;
  }

  // —— 尚未进入第二章：尽量快进旁白到下一选项（第一章）——
  if(!State.chapterTwoStarted){
    if(sc.choices || sc.choicesFn){
      // 停在选项让玩家自己点（避免乱选线）；若只有「继续」类可自动点
      return;
    }
    if(!sc.endingCheck && !sc.type) advance();
  }
}

// 快进只跳过纯对白。按真实出口行进，不能从选项按对象声明顺序跳到别的线路。
function skipToNextChoice(){
  if(!canAdvance() || !$('dialogue-box').classList.contains('show')) return;
  skipTypewriter();
  let id = currentSceneId;
  const seen = new Set();
  while(!seen.has(id)){
    seen.add(id);
    const sc = Scenes[id];
    if(sc.choices || sc.choicesFn || sc.endingCheck || sc.type ||
       (sc.nameInput && !State.hasNamed) || (sc.qte && !State.modelQuality)){
      if(id === currentSceneId) advance(true);
      break;
    }
    const next = sc.encounterOutro ? takeEncounterReturn() : getNextSceneId(id);
    const dest = Scenes[next];
    if(!dest) break;
    id = next;
    // 大奖赛跨日的纯对白也要同步日期；奖励与互动必须在对应场景结算。
    if(dest.gpDay != null && dest.gpDay !== sc.gpDay) setGrandPrixDay(dest.gpDay);
    if(dest.onEnter || dest.flags || dest.money || dest.addiction || dest.hobby || dest.energyDelta ||
       dest.affinity || dest.attributes || dest.showYaoImage || dest.showKidsImage ||
       dest.qte) break;
  }
  if(id !== currentSceneId) goToScene(id, 300);
}

/* ======== WORSHIP (Dice God) ======== */
function openWorshipModal(){
  const doBtn = $('worship-do-btn');
  const status = $('worship-status');
  const idol = $('worship-idol');
  idol.classList.remove('blessed');
  status.textContent = State.worshipedToday ? '今日已朝拜，明天再来吧'
    : State.energy < 1 ? '体力不足，朝拜需要 1 点体力' : '今日尚未朝拜';
  status.classList.toggle('done', State.worshipedToday);
  doBtn.disabled = !canWorship(State);
  $('worship-modal').classList.add('show');
}

$('btn-worship').addEventListener('click', (e)=>{
  e.stopPropagation();
  openWorshipModal();
});

$('worship-do-btn').addEventListener('click', ()=>{
  if(!worshipDiceGod()) return;
  $('worship-idol').classList.add('blessed');
  $('worship-status').textContent = '朝拜成功！体力 -1，计谋 +1，获得一次当日重投';
  $('worship-status').classList.add('done');
  $('worship-do-btn').disabled = true;
  // 顶栏可在日常对白期间打开，更新底下的体力文字和可用选项。
  if(currentSceneId === 'p2_9_1' || currentSceneId === 'p2_flyer_npcs'){
    renderScene(currentSceneId, true);
  }
  saveGame();
});

$('worship-close-btn').addEventListener('click', ()=>{
  $('worship-modal').classList.remove('show');
});

$('worship-modal').addEventListener('click', (e)=>{
  if(e.target === $('worship-modal')){
    $('worship-modal').classList.remove('show');
  }
});

/* ======== STORE RACE (瑞士轮) ======== */
$('race-roll-btn').addEventListener('click', (e)=>{ e.stopPropagation(); raceRoll(); });
$('race-reroll-btn').addEventListener('click', (e)=>{ e.stopPropagation(); raceReroll(); });
$('race-next-btn').addEventListener('click', (e)=>{ e.stopPropagation(); raceNext(); });
$('race-finish-btn').addEventListener('click', (e)=>{ e.stopPropagation(); raceFinish(); });

/* Advance day helper: reset per-day flags */
function advanceDay(){
  State.day += 1;
  resetDailyBonuses();
  State.energy = State.maxEnergy;
  updateHUD();
}

/* Chapter 2 onEnter: start the daily-loop system */
function startChapter2(){
  if(State.chapterTwoStarted) return;
  State.chapterTwoStarted = true;
  State.month = 'july';
  // 从第一章第一天之后，直接进入第一周·周一（早晨闹钟）
  State.week = 1;
  State.day = 1;
  State.dayOfWeek = 1;
  resetDailyBonuses();
  State.maxEnergy = 2;
  State.energy = 2;
  State.addiction = 1; // P2-1 "锤瘾"解锁 +1
  showAttributePopup('addiction', 1);
  updateHUD();
}

/* Chapter 3 onEnter: 八月开篇 */
function startChapter3(){
  if(State.chapter3Started) return;
  State.chapter3Started = true;
  State.month = 'august';
  State.week = 1;
  State.day = 1;
  State.dayOfWeek = 1;
  State.storeRaceEnrolled = false;
  State.storeRacePlayed = false;
  State.storeRaceWins = 0;
  State.storeRaceRank = null;
  State.storeRaceScore = 0;
  resetDailyBonuses();
  State.npcMetToday = {haidi:false, duorou:false, ligong:false, shalaxi:false};
  State.ateToday = false;
  State.battleToday = false;
  State.eventToday = false;
  State.maxEnergy = 2;
  State.energy = 2;
  // 七月结局 1/2 已有联赛资格
  if(State.chapter2Ending === 1 || State.chapter2Ending === 2){
    State.leagueQualified = true;
  }
  updateHUD();
}

/* 模型展结束后跳到八月第2周周一 */
function finishExpoDay(){
  State.__pendingCutscene = nightlyBlessing();
  State.week = 2;
  State.dayOfWeek = 1;
  State.day += 1;
  resetDailyBonuses();
  State.npcMetToday = {haidi:false, duorou:false, ligong:false, shalaxi:false};
  State.ateToday = false;
  State.battleToday = false;
  State.eventToday = false;
  State.maxEnergy = 2;
  State.energy = 2;
  updateHUD();
  goToScene(getNextDaySceneId(), 300);
}

/* 顶栏和日常共用同一次扣费与奖励，进入场景时不再另扣体力。 */
function worshipDiceGod(){
  if(!canWorship(State)) return false;
  State.energy -= 1;
  State.worshipedToday = true;
  State.diceGodWorshiped = true;
  State.dailyReroll = 1;
  State.intellect += 1;
  showAttributePopup('intellect', 1);
  updateHUD();
  return true;
}

/* Chapter 2 onEnter: 聚餐 P2-9-4 */
function runDinner(){
  const pool = ['haidi','duorou','ligong','shalaxi'];
  // Pick 2 random npcs
  const p1 = pool.splice(Math.floor(Math.random()*pool.length),1)[0];
  const p2 = pool.splice(Math.floor(Math.random()*pool.length),1)[0];
  State[p1] += 1; showAffinityPopup(p1, 1);
  State[p2] += 1; showAffinityPopup(p2, 1);
  State.energy = Math.min(State.maxEnergy, State.energy + 1);
  showAttributePopup('energy', 1);
  const cost = 20 + Math.floor(Math.random()*31);
  State.money = Math.max(0, State.money - cost);
  showMoneyPopup(-cost);
  State.ateToday = true;
  satisfyHobby();
  updateHUD();
}

/* Chapter 2 onEnter: 随机对战 P2-9-battle */
function runRandomBattle(){
  // 冲锋掷 2d6，士气掷 d6
  const charge = rollD6() + rollD6();
  resolveMorale(rollD6());
  if(charge === 12){ State.chargeCount += 1; showAttributePopup('冲锋12', 1); }
  const win = Math.random() < 0.5 + Math.min(0.3, State.intellect*0.03);
  if(win){
    State.intellect += 1; showAttributePopup('intellect', 1);
  } else {
    State.paintSkill += 1; showAttributePopup('paintSkill', 1);
  }
  State.battleToday = true;
  satisfyHobby();
  updateHUD();
}

/* Chapter 2: 远处似乎有些热闹 —— 跳进 re_* 小剧场，看完回 p2_9_1 */
function pickDailyRandomEvent(){
  return pickEncounter(true);
}

function applyDailyEventFallbackReward(){
  const roll = Math.random();
  if(roll < 0.4){
    const gain = 20 + Math.floor(Math.random()*30);
    State.money += gain; showMoneyPopup(gain);
  } else if(roll < 0.7){
    State.aesthetic += 1; showAttributePopup('aesthetic', 1);
  } else {
    State.luck += 1; showAttributePopup('luck', 1);
  }
  updateHUD();
}

function startDailyEvent(){
  if(State.eventToday || State.energy < 1) return;
  State.energy = Math.max(0, State.energy - 1);
  showAttributePopup('energy', -1);
  State.eventToday = true;
  updateHUD();

  const reId = pickDailyRandomEvent();
  if(reId && Scenes[reId]){
    State.randomReturnTo = 'p2_9_1';
    goToScene(reId);
    return;
  }
  // 兜底：资源事件短剧情
  applyDailyEventFallbackReward();
  goToScene('p2_9_event');
}

/* Chapter 2 onEnter: 每日随机事件（旧入口兼容，已改由 startDailyEvent） */
function runDailyEvent(){
  applyDailyEventFallbackReward();
  State.eventToday = true;
  updateHUD();
}

/* 升魔过场：接受赐福 */
function markKhorne(){
  State.khorneBlessed = true;
  State.cutsceneShown.khorne = true;
  updateHUD();
  const next = getNextDaySceneId();
  goToScene(next);
}
function markHornedRat(){
  State.hornedRatBlessed = true;
  State.cutsceneShown.hornedrat = true;
  updateHUD();
  const next = getNextDaySceneId();
  goToScene(next);
}
function markSlaneesh(){
  State.slaneeshBlessed = true;
  State.cutsceneShown.slaneesh = true;
  updateHUD();
  const next = getNextDaySceneId();
  goToScene(next);
}

/* ======== YAO IMAGE MODAL ======== */
$('yao-image-close').addEventListener('click', ()=>{
  $('yao-image-modal').classList.remove('show');
});

/* ======== LIGONG IMAGE MODAL ======== */
$('ligong-image-close').addEventListener('click', ()=>{
  $('ligong-image-modal').classList.remove('show');
});

$('yao-image-modal').addEventListener('click', (e)=>{
  if(e.target === $('yao-image-modal')){
    $('yao-image-modal').classList.remove('show');
  }
});

/* ======== KIDS IMAGE MODAL ======== */
$('kids-image-close').addEventListener('click', ()=>{
  $('kids-image-modal').classList.remove('show');
});
$('kids-image-modal').addEventListener('click', (e)=>{
  if(e.target === $('kids-image-modal')){
    $('kids-image-modal').classList.remove('show');
  }
});

/* ======== PAINT QTE (涂装读条) ======== */
const Paint = {
  stage: 0,                 // 0=未开始, 1..3=当前阶段
  stages: [
    { name:'剪水口', targetW:32, speed:1.6 },
    { name:'喷底漆', targetW:26, speed:2.1 },
    { name:'点眼睛', targetW:18, speed:2.7 }
  ],
  targetLeft: 0,
  indicatorPos: 0,
  direction: 1,
  animId: null,
  results: [null,null,null],
  clicked: false
};

function openPaintQTE(){
  Paint.stage = 1;
  Paint.results = [null,null,null];
  $('qte-modal').classList.add('show');
  startPaintStage();
}

function startPaintStage(){
  const st = Paint.stages[Paint.stage-1];
  // 目标区随机（留出边距，避免贴边）
  Paint.targetLeft = 5 + Math.random() * (95 - st.targetW - 5);
  Paint.indicatorPos = 0;
  Paint.direction = 1;
  Paint.clicked = false;

  $('paint-stage-label').textContent = '第 ' + Paint.stage + ' / 3 · ' + st.name;
  const targetEl = $('paint-target');
  targetEl.style.left = Paint.targetLeft + '%';
  targetEl.style.width = st.targetW + '%';
  $('paint-action-btn').textContent = '点击停下';
  $('paint-action-btn').disabled = false;
  const msg = $('paint-hitmsg');
  msg.textContent = '\u00a0';
  msg.classList.remove('miss');
  updatePaintResults();
  runPaintAnim();
}

function runPaintAnim(){
  if(Paint.animId) cancelAnimationFrame(Paint.animId);
  const st = Paint.stages[Paint.stage-1];
  function tick(){
    if(Paint.clicked) return;
    Paint.indicatorPos += Paint.direction * st.speed;
    if(Paint.indicatorPos >= 100){ Paint.indicatorPos = 100; Paint.direction = -1; }
    if(Paint.indicatorPos <= 0){ Paint.indicatorPos = 0; Paint.direction = 1; }
    $('paint-indicator').style.left = Paint.indicatorPos + '%';
    Paint.animId = requestAnimationFrame(tick);
  }
  Paint.animId = requestAnimationFrame(tick);
}

function paintActionClick(){
  if(Paint.stage < 1 || Paint.stage > 3) return;
  if(!Paint.clicked){
    // Stop the indicator
    Paint.clicked = true;
    if(Paint.animId) cancelAnimationFrame(Paint.animId);
    const st = Paint.stages[Paint.stage-1];
    const hit = Paint.indicatorPos >= Paint.targetLeft &&
                Paint.indicatorPos <= Paint.targetLeft + st.targetW;
    Paint.results[Paint.stage-1] = hit ? 'hit' : 'miss';
    updatePaintResults();
    const msg = $('paint-hitmsg');
    if(hit){
      msg.textContent = '✓ 完美！';
      msg.classList.remove('miss');
    } else {
      msg.textContent = '✗ 手抖了';
      msg.classList.add('miss');
    }
    $('paint-action-btn').textContent = (Paint.stage >= 3) ? '查看结果' : '下一阶段 ▶';
    return;
  }
  // Advance
  if(Paint.stage >= 3){
    paintFinish();
  } else {
    Paint.stage += 1;
    startPaintStage();
  }
}

function updatePaintResults(){
  const ids = ['paint-r1','paint-r2','paint-r3'];
  for(let i=0;i<3;i++){
    const el = $(ids[i]);
    if(!el) continue;
    el.classList.remove('hit','miss');
    if(Paint.results[i]==='hit') el.classList.add('hit');
    else if(Paint.results[i]==='miss') el.classList.add('miss');
  }
}

function paintFinish(){
  if(Paint.animId) cancelAnimationFrame(Paint.animId);
  const hits = Paint.results.filter(r=>r==='hit').length;
  applyPaintRewards(hits);
  $('qte-modal').classList.remove('show');
  Paint.stage = 0;
  scheduleAutoAdvance();
}

function paintSkip(){
  // 跳过：给桌涂默认奖励
  if(Paint.animId) cancelAnimationFrame(Paint.animId);
  if(Paint.stage !== 0){
    applyPaintRewards(1); // 视作 1 命中：桌涂
  }
  $('qte-modal').classList.remove('show');
  Paint.stage = 0;
  scheduleAutoAdvance();
}

function applyPaintRewards(hits){
  if(hits >= 3){
    State.paintSkill += 2; showAttributePopup('paintSkill', 2);
    State.aesthetic += 1;  showAttributePopup('aesthetic', 1);
    State.duorou += 2;     showAffinityPopup('duorou', 2);
    State.modelQuality = 90;
  } else if(hits === 2){
    State.paintSkill += 1; showAttributePopup('paintSkill', 1);
    State.duorou += 1;     showAffinityPopup('duorou', 1);
    State.modelQuality = 65;
  } else if(hits === 1){
    State.paintSkill += 1; showAttributePopup('paintSkill', 1);
    State.modelQuality = 40;
  } else {
    State.modelQuality = 20;
  }
  updateHUD();
  saveGame();
}

$('paint-action-btn').addEventListener('click', (e)=>{ e.stopPropagation(); paintActionClick(); });
$('qte-close-btn').addEventListener('click', (e)=>{ e.stopPropagation(); paintSkip(); });
// 屏蔽点击 modal 背景关闭（避免误触失去 QTE 奖励）
$('qte-modal').addEventListener('click', (e)=>{ e.stopPropagation(); });

/* ======== SHOP ======== */
// 展示和扣款使用同一个标价。每件商品只绑定一次，购买时再核验当前余额。
const shopItems = Array.from(document.querySelectorAll('.shop-item'), button=>{
  const product = button.getAttribute('data-product');
  const price = Number(button.getAttribute('data-price'));
  function line(cls, text){
    const span = document.createElement('span');
    span.className = cls;
    span.textContent = text;
    button.appendChild(span);
    return span;
  }
  line('shop-item-name', product);
  line('shop-item-price', '¥' + price);
  const status = line('shop-item-status', '');
  button.addEventListener('click', ()=>buyShopItem(product, price));
  return {button, product, price, status};
});

function canAfford(price){
  return Number.isSafeInteger(price) && price > 0 && State.money >= price;
}

function openShop(){
  if(!canAdvance() || $('btn-shop').disabled) return;
  $('shop-balance').textContent = '余额 ¥' + State.money;
  for(const {button, product, price, status} of shopItems){
    button.disabled = !canAfford(price);
    const count = State.purchases[product] || 0;
    const action = button.disabled ? '还差 ¥' + (price - State.money) : '购买';
    status.textContent = count ? '已购 ' + count + ' 件 · ' + action : action;
  }
  const button = $('shop-signup');
  // 与日常菜单共用店赛报名条件和扣款动作，不走模型商品的二维码流程。
  const signup = currentSceneId === 'p2_9_1' && Scenes.p2_9_1.choicesFn(State)
    .find(c=>c.action === 'signupRace' && c.enabledIf(State));
  button.hidden = !signup;
  if(signup){
    button.textContent = signup.text;
    button.onclick = ()=>{
      if(!$('shop-overlay').classList.contains('show') ||
         currentSceneId !== 'p2_9_1' || !signup.enabledIf(State)) return;
      closeShop();
      handleAction('signupRace', signup);
    };
  }
  $('shop-panel').scrollTop = 0;
  $('shop-overlay').inert = false;
  $('shop-overlay').classList.add('show');
}

function closeShop(){
  $('shop-overlay').classList.remove('show');
  $('shop-overlay').inert = true;
  $('shop-signup').onclick = null;
}

function buyShopItem(product, price){
  if(!$('shop-overlay').classList.contains('show') || !canAfford(price)) return;
  closeShop();
  State.money -= price;
  State.purchases[product] = (State.purchases[product] || 0) + 1;
  updateHUD();
  // 日常页上的余额及报名选项也要刷新，不能重新结算当前场景。
  if(currentSceneId === 'p2_9_1') renderScene(currentSceneId, true);
  const saved = saveGame();
  $('qrcode-product').textContent = product + ' × 1\n扣除 ¥' + price + '　余额 ¥' + State.money
    + (saved ? '' : '\n自动存档失败，请在离开前重试存档。');
  $('qrcode-panel').scrollTop = 0;
  $('qrcode-modal').inert = false;
  $('qrcode-modal').classList.add('show');
}

$('btn-shop').addEventListener('click', (e)=>{
  e.stopPropagation();
  openShop();
});

$('shop-close').addEventListener('click', closeShop);

$('shop-overlay').addEventListener('click', (e)=>{
  if(e.target === $('shop-overlay')) closeShop();
});

function closeReceipt(){
  $('qrcode-modal').classList.remove('show');
  $('qrcode-modal').inert = true;
}

$('qrcode-close').addEventListener('click', closeReceipt);
$('qrcode-modal').addEventListener('click', (e)=>{
  if(e.target === $('qrcode-modal')) closeReceipt();
});

// 关闭按钮和背景点击不再冒泡到游戏底层。关窗后恢复本页的自动播放。
for(const id of modalIds){
  $(id).addEventListener('click', e=>{
    e.stopPropagation();
    if(!$(id).classList.contains('show')) scheduleAutoAdvance();
  });
}

$('btn-menu').addEventListener('click', (e)=>{
  e.stopPropagation();
  if($('fade-overlay').classList.contains('show') || Scenes[currentSceneId]?.type) return;
  if(confirm('返回标题画面？\n（进度会自动保存）')){
    if(!saveGame() && !confirm('无法保存进度，仍然返回标题画面？')) return;
    setAutoMode(false);
    stopAutoOvertime();
    leaveScene();
    State.gamePhase = 'title';
    $('ending-screen').classList.remove('show');
    $('dialogue-box').classList.remove('show');
    $('choices-layer').classList.remove('show');
    $('choices-layer').innerHTML = '';
    setChar('left', null);
    setChar('center', null);
    setChar('right', null);
    $('hud').classList.remove('show');
    $('title-screen').classList.remove('hidden');
    setBg('exterior');
    if(loadGame()){
      $('btn-continue').style.display = '';
    }
  }
});

/* ========================================
   INIT
======================================== */
setBg('exterior');
if(loadGame()){
  $('btn-continue').style.display = '';
}

// 预览结局：?ending=ligong_wtc / haidi_good / duorou_normal / bad 等
(function previewEndingFromQuery(){
  const q = new URLSearchParams(location.search).get('ending');
  if(!q) return;
  const map = {
    ligong_wtc: 'ending_ligong_wtc',
    ligong_good: 'ending_ligong_good',
    ligong_normal: 'ending_ligong_normal',
    haidi_good: 'ending_haidi_good',
    haidi_normal: 'ending_haidi_normal',
    duorou_good: 'ending_duorou_good',
    duorou_normal: 'ending_duorou_normal',
    ss_good: 'ending_ss_good',
    ss_normal: 'ending_ss_normal',
    slaneesh: 'ending_slaneesh',
    bad: 'ending_bad'
  };
  const id = map[q] || (q.startsWith('ending_') ? q : 'ending_' + q);
  if(!Scenes[id]) return;
  $('title-screen').classList.add('hidden');
  State.__endingLock = true;
  setTimeout(()=>renderScene(id), 100);
})();

/* 调试跳转：
 *  三小只事件 → http://127.0.0.1:8765/?event=kids
 *  任意场景   → http://127.0.0.1:8765/?scene=re_kids1
 * 控制台也可：debugScene('re_kids1') / debugEvent('kids')
 */
const DEBUG_EVENT_MAP = {
  kids: 're_kids1',
  zhou: 're_zhou1',
  huyou: 're_huyou1',
  tan: 're_tan1',
  yao: 're_yao1',
  alex: 're_alex1'
};

function prepareDebugJump(){
  State.gamePhase = 'prologue';
  State.__endingLock = false;
  State.chapterOneDone = true;
  State.chapterTwoStarted = true;
  State.month = State.month || 'july';
  State.week = State.week || 2;
  State.dayOfWeek = State.dayOfWeek || 6;
  State.energy = Math.max(State.energy || 0, 2);
  State.maxEnergy = Math.max(State.maxEnergy || 0, 2);
  State.money = Math.max(State.money || 0, 200);
  State.player = State.player || '调试员';
  State.randomReturnTo = 'p2_9_1';
  State.eventToday = false;
  $('title-screen').classList.add('hidden');
  $('name-input-screen').classList.add('hidden');
  $('ending-screen').classList.remove('show');
  $('hud').classList.add('show');
  updateHUD();
}

function debugScene(id){
  if(!Scenes[id]){
    console.warn('[debug] 场景不存在:', id);
    return false;
  }
  // 预览限定日期的场景时，后续选项也沿用对应的游戏日期。
  if(id === 'p2_9_11' || id.startsWith('re_kids')){
    if(id === 'p2_9_11'){
      State.month = 'july';
      State.week = 4;
    }
    State.dayOfWeek = 6;
    State.day = (State.week - 1) * 7 + State.dayOfWeek;
  }
  prepareDebugJump();
  if(!id.startsWith('re_')) State.randomReturnTo = null;
  renderScene(id);
  console.log('[debug] 已跳转 →', id);
  return true;
}

function debugEvent(key){
  const id = DEBUG_EVENT_MAP[key] || (key && key.startsWith('re_') ? key : null);
  if(!id){
    console.warn('[debug] 未知事件。可用:', Object.keys(DEBUG_EVENT_MAP).join(', '));
    return false;
  }
  return debugScene(id);
}

window.debugScene = debugScene;
window.debugEvent = debugEvent;

(function previewSceneFromQuery(){
  const params = new URLSearchParams(location.search);
  if(params.get('ending')) return; // 结局预览优先
  const eventKey = params.get('event');
  const sceneId = params.get('scene');
  const target = (eventKey && DEBUG_EVENT_MAP[eventKey]) || sceneId;
  if(!target || !Scenes[target]) return;
  setTimeout(()=>debugScene(target), 120);
})();
