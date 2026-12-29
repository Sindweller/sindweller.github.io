/* ========================================
   SCENE DATA
======================================== */
// 普通上班一周够报名一次店赛。加班比平日多 60 元，休息日进店不发薪。
const WORK_PAY = 40;
const OVERTIME_PAY = 100;
const STORE_RACE_FEE = 200;

function beforeRaceDeadline(s){
  // 七月周六已过截止日，八月周六即比赛日。最后机会都是第四周周五。
  return s.week < 4 || (s.week === 4 && s.dayOfWeek <= 5);
}

function canSignUpForRace(s){
  return beforeRaceDeadline(s) && !s.storeRaceEnrolled && !s.storeRacePlayed && s.money >= STORE_RACE_FEE;
}

function canWorship(s){
  return !s.worshipedToday && s.energy >= 1;
}

function moraleResult(s){
  let result = String(s.__lastMoraleRoll || '?');
  if(s.hornedRatBlessed) result += '（含大角鼠 +1）';
  if(s.moraleRollToday === 2 && !hasBlessing(s) && !s.cutsceneShown.hornedrat){
    result += '，骰面 2 累计 ' + s.moraleCount + '/3';
  }
  return result;
}

// 日常和传单显示相同的拜访状态，点选时按当天的状态再检查一次。
function visitBlockReason(s, key){
  if(s.npcMetToday[key]) return '今日已见';
  return s.energy < 1 ? '体力不足' : '';
}

function dailyNpcChoices(s){
  return [
    ['haidi', '海底', '💙'], ['duorou', '多肉', '🧡'],
    ['ligong', '李工', '💜'], ['shalaxi', '青嶙', '💜']
  ].map(([key, name, icon])=>({
    text:icon + (s.npcMetToday[key] ? ' ' : ' 去找') + name,
    visit:key, next:'p2_9_' + key
  }));
}

const Scenes = {

/* ===== PROLOGUE: P0 - 序章 ===== */

/* P0-1: Opening narration */
p0_1:{
  bg:'exterior', label:'序章', labelSub:'初到达米拉多',
  speaker:'narration',
  text:'七月的天，炎热非常。\n这天下午，你走进繁华街道中的一座小写字楼。走出电梯，电梯门口摆着一个身着蓝色装甲的巨人立牌，立牌上签着密密麻麻的名字。\n你记得你是怎么找到这来的——',
  next:'p0_1_choice'
},

/* P0-1 Choice: how did you find the club */
p0_1_choice:{
  speaker:null,
  choices:[
    {text:'朋友介绍', next:'p0_5', hint:'谷中密友（随机1位NPC好感+1等级）', randomAffinity:{haidi:2,duorou:2,ligong:2,shalaxi:2,ss:2}},
    {text:'社交平台', next:'p0_5', hint:'小有名气，每位NPC好感+1', affinity:{haidi:1,duorou:1,ligong:1,shalaxi:1,ss:1}},
    {text:'迷路了', next:'p0_5', hint:'祸兮福之所倚（每日首次骰子±1）', flags:{dailyDiceMod:1}},
    {text:'我是来隔壁健身的', next:'p0_2', hint:'速通结局'}
  ]
},

/* P0-2: BE branch - wrong gym */
p0_2:{
  bg:'exterior',
  pages:[
    'BE，健身房的前台没人，四处无人，你自己换了衣服，开始热身，上器材……\n不知练了多久，突然从远处传来一声尖叫，',
    '你只见几个人向你跑来对你又踢又打，把你扭到健身房门口。你定睛望去，门旁的牌子有几个小字——"男士止步"。\n你慌忙解释道：'
  ],
  choices:[
    {text:'"抱歉我走错了！"', next:'p0_3'},
    {text:'"我也是女孩子！"', next:'p0_4'}
  ]
},

/* P0-3: BE ending - speedrun */
p0_3:{
  bg:'night', type:'BAD ENDING',
  title:'速通结局：尴尬的一天',
  text:'真是尴尬的一天。\n你收拾了东西往家走。下午万里无云，没有一丝风，天气更热了，你的内心烦躁。\n却突然想起电梯口的小店，刚路过时，你隐约听见阵阵笑声……\n不知道里面的人在干什么，或许下次可以去转转。\n\n——但至少今天，你逃离了。'
},

/* P0-4: Female perspective - ED */
p0_4:{
  bg:'exterior', type:'BAD ENDING',
  title:'速通结局：女士之夜',
  text:'那位工作人员愣了一下，上下打量了你半天。\n她的表情既复杂又凝重。\n\n经过一番令人窒息的解释和道歉，你终于被放了出来。\n你站在走廊里，感觉整个人都不好了。\n隔壁的战锤俱乐部隐约传来欢声笑语，但你已经没有勇气推开门了。\n\n——有些门，注定不属于今天的你。\n下次一定，先看牌子。'
},

/* P0-5: Finding the club (for choices 1/2/3) */
p0_5:{
  bg:'exterior',
  speaker:'narration',
  pages:[
    '稍近一步，你看到了门牌上写着——"达米拉多战锤俱乐部"。\n你站在门口，旁边的墙上还贴着一张传单，上面印着"新成员招募中"。',
    '门缝里透出暖白色的灯光，空调舒服的凉气，还隐约能听见骰子撞击桌面的脆响和阵阵的欢笑声。',
    '你隐隐感觉到，有什么在召唤着你，有什么在等待着你。\n或许是一个慵懒的下午，或许是一个有趣的下午，或许——是一段传奇。'
  ]
},

/* ===== CHAPTER 1 =====
 * 场景 ID 仍用扁平 p1_*；与 1024 文档对应：
 * p1_1~3 ≈ P1-1-1~3｜p1_4~6 ≈ P1-2-1~3｜p1_7~10 ≈ P1-3-1~4
 * p1_11~18 ≈ P1-4-1~8｜p1_18b ≈ P1-4-9｜p1_19 ≈ P1-5
 */

/* P1-1: Enter the club (P1-1-1) */
p1_1:{
  bg:'interior', label:'第一章', labelSub:'战锤初体验',
  speaker:'narration',
  pages:[
    '你深吸一口气，推开了那扇门。\n叮铃——门上的风铃发出清脆的声响。\n正前方是一个走廊，走廊的左侧是一排玻璃展示柜，你隐约能看见里面有一些花花绿绿的物件。',
    '右前方是一个玻璃墙隔出来的小房间，小房间里有两个埋头工作的人抬头瞄了你一眼，随即继续手头的活计。',
    '右后方传来一阵类似足球比赛的欢呼声。\n欢呼声响了几秒，又戛然而止——\n一个声音从那边游戏区传来——\n"哦？新面孔。"'
  ]
},

/* P1-2: Ask name */
/* P1-2: Haidi introduces himself, then name input */
p1_2:{
  char:'haidi', expr:'smile', speaker:'haidi', nameInput:true,
  text:'一个高大但瘦弱的身影从沙发起身向你走来。\n他推了推眼镜，面带微笑。\n"欢迎来到达米拉多战锤俱乐部。我是这里的店长——大家都叫我海底。"'
},

/* P1-2c: Haidi continues after naming */
p1_2_after:{
  char:'haidi', expr:'smile', speaker:'haidi',
  text:'"很高兴认识你，{name}。"\n海底点了点头。\n"——你就跟着我先转转吧。"'
},

/* P1-3: Haidi - first impression */
p1_3:{
  char:'haidi', expr:'normal', speaker:'haidi',
  text:'"看你这副表情，第一次接触战锤？"\n他嘴角微微上扬，放下手中的手柄。\n"我先带你看一下吧，这里主要经营战锤游戏和战锤涂装。你可以先看看其他会员寄存在我们这里的成品。"'
},

/* P1-4: Meet Duorou at painting area */
p1_4:{
  bg:'painting',
  speaker:'narration',
  pages:[
    '你跟着店长的脚步先是来到涂装区。\n涂装区有两个人正在描摹着手中的东西，其中一个扎着马尾辫的男孩蹦跳着跑过来，手里还攥着一支沾满蓝色颜料的画笔。',
    '"嗨嗨！我叫多肉！你是新来的对吧？喜欢涂装模型吗？"\n他歪着头看你，眼睛亮得像刚涂完高光的模型。'
  ],
  choices:[
    {text:'"很是喜欢！"', next:'p1_6', hint:'多肉好感+1', affinity:{duorou:1}},
    {text:'"不太喜欢……"', next:'p1_6', hint:'无影响'},
    {text:'"涂装是什么？"', next:'p1_5', hint:'虚心求教'}
  ]
},

/* P1-5: Duorou explains painting (choice 3) */
p1_5:{
  char:'duorou', expr:'happy', speaker:'duorou', charPos:'right',
  pages:[
    '"哈哈，可能没见过吧。"\n多肉走回涂装台，拿了几个东西过来。\n"像我们玩的这种模型，买来的时候是一板灰色的塑料。"\n他把灰色的塑料放在一边，又拿起一个已经组装好的模型。',
    '"组装好后，我们需要根据自己的喜好涂上不同的颜色。"\n"你可以按照官方的样例，也可以随心所欲，把他变成你喜欢的样子。"'
  ]
},

/* P1-6: Painting talk continues */
p1_6:{
  char:'duorou', expr:'happy', speaker:'duorou', charPos:'right',
  pages:[
    '多肉跟你交流了一会儿涂装的各个流派，你听得津津有味。\n"总之涂装就是这么一个流程，等会儿转完一圈，你随时可以来找我。"',
    '随后，你跟着海底继续前进。\n离开时，你看到门上贴着一个标牌——"不做就不能出去的房间"。\n你感觉到一丝异样……（色孽线伏笔）'
  ]
},

/* P1-7: TP and 30K */
p1_7:{
  speaker:'narration',
  text:'你们来到展示区，一个中年人正在摆弄柜子中花花绿绿的坦克和小人。\n中年人看你走过来，上前跟你搭话：\n"唉，你玩30K吗？要尝试一下吗？"',
  choices:[
    {text:'"玩啊！"', next:'p1_8', hint:'TP好感度+1', attributes:{tp:1}},
    {text:'"不玩！"', next:'p1_8'},
    {text:'"30K是什么？"', next:'p1_8'}
  ]
},

/* P1-8: Haidi explains 30K vs 40K */
p1_8:{
  char:'haidi', expr:'normal', speaker:'haidi',
  pages:[
    '"好了好了，他还是新人，我还没给他介绍呢。"\n海底回身走过来，打断中年人的介绍。',
    '"刚刚我给你介绍的战锤游戏，主要是指战锤40K的桌面游戏。所谓的40K，指的是公元40000年的故事。"',
    '"而制造商还开发了一款时代更早一些的战锤游戏——30K的故事发生在第30000年。两个游戏的模型相似，但是并不太通用。"'
  ]
},

/* P1-9: TP farewell */
p1_9:{
  char:'haidi', expr:'smile', speaker:'haidi',
  text:'"如果对30K感兴趣的话，等会儿可以来找我。"\n中年人在身后挽留道。\n你对他点头称是，便又跟上海底的脚步。'
},

/* P1-10: Battle area */
p1_10:{
  bg:'table',
  speaker:'narration',
  pages:[
    '你们来到对战区。\n此时的对战区有几桌正在开赛。有人拿着一把卷尺俯身测量，有人抱着肩膀蹙眉长考，有人以手摇骰如同赌徒，有人气急败坏猛锤桌角。',
    '你看向那个气急败坏的人的对手——他的对手面露凶光，有气吞山河之色。\n而他手边，一排排金色的模型徐徐向前，已隐约要推进到对手控制的底边。'
  ]
},

/* P1-11: Color selection */
p1_11:{
  char:'haidi', expr:'normal', speaker:'haidi',
  pages:[
    '回过头，海底顺手拿起三个不同风格的游戏模型（红、蓝、绿三色）。\n"这就是战锤40K的主要模型。不同的模型战斗风格有所差异，也有所克制。',
    '红色擅长进攻，可以打断敌人的战斗计划。\n蓝色擅长防御，可以有效阻止敌人的进攻。\n绿色属于人海战术，如果敌人的攻势不够迅猛，就可以趁机获取战场优势。"',
    '你缓缓点头。\n"作为新人，你可以免费获得门店赠送的第一个模型。现在，请选择你喜欢的战术风格。"'
  ],
  choices:[
    {text:'选择红色 — 进攻型', next:'p1_12', hint:'获得红色模型', modelColor:'red'},
    {text:'选择蓝色 — 防御型', next:'p1_12', hint:'获得蓝色模型', modelColor:'blue'},
    {text:'选择绿色 — 人海型', next:'p1_12', hint:'获得绿色模型', modelColor:'green'}
  ]
},

/* P1-12: Go to painting room */
p1_12:{
  speaker:'narration',
  text:'"现在先去找多肉完成你的第一次模型制作吧。"\n海底说完，指了指刚刚去过的涂装室。'
},

/* P1-13: Painting tutorial (QTE placeholder) */
p1_13:{
  bg:'painting', qte:true,
  speaker:'narration',
  pages:[
    '"嗨，你过来了！现在我先从最基础的制作开始教你吧。"\n多肉递给你几样工具。\n"我们需要先剪水口，再喷底漆，最后上色以及点眼睛。涂装模型可以选择【桌涂】和【精涂】两种方式。"',
    '"越是精美的模型，越会给你带来战斗中的优势，但是消耗的时间也会更多。你先按照我跟你说的试试吧。"'
  ]
},

/* P1-14: Model finished */
p1_14:{
  char:'duorou', expr:'happy', speaker:'duorou', charPos:'right',
  pages:[
    '"哇，你制作的模型很精美！"\n多肉拿起你做完的模型仔细欣赏。\n"现在去试试对战吧，海底应该还在等你。"',
    '你离开涂装室。\n涂装室最瞩目的，还是那块"不做就不能出去的房间"的标牌。\n你有些困惑，但是想不出所以然。'
  ]
},

/* P1-15: Battle rules (P1-4-5) */
p1_15:{
  bg:'table', char:'haidi', expr:'normal', speaker:'haidi',
  pages:[
    '你来到对战区，海底已经等待你多时了。\n"战锤游戏并不是一个模型的对战——你最多可以组建一支包含【5】个单位的战队共同战斗。"',
    '"当然，正如我刚才所说，这不是一个杀人游戏，而是一个得分游戏。在规定回合内通过【做任务】方式取得更多得分，才能取得游戏胜利。"\n"我给你找了一个旗鼓相当的对手，你们先试试吧。"'
  ]
},

/* P1-16: Meet Ligong */
p1_16:{
  speaker:'narration',
  pages:[
    '"你好，我叫李工。"\n一个声音从你的背后传来。\n你定眼看过去，是一个穿着连帽衫的男孩，跟你年纪相仿。',
    '他端着手中丑丑的模型看向你。\n"我也是今天刚来的新人，让我们一起试试第一次战斗吧。"\n\n> 战斗阶段'
  ]
},

/* P1-17: Post-battle */
p1_17:{
  char:'haidi', expr:'smile', speaker:'haidi',
  text:'"好了，这就是今天的战斗，很精彩。"\n随着游戏的结束，海底说道。\n"李工，你刚才走位应该更自信点。{name}，你可能运气稍差一点——但这是骰子游戏，总会给我们很多惊喜。"'
},

/* P1-18: Choice after battle (P1-4-8) */
p1_18:{
  speaker:'narration',
  text:'"时间还有一点，你们可以复盘一下，或者再玩几把。当然，你也可以去涂装室学习一下涂装技巧。"',
  choices:[
    {text:'复盘战斗', next:'p1_18b', hint:'计谋+1', attributes:{intellect:1}},
    {text:'再玩几把', next:'p1_18b', hint:'李工好感+1', affinity:{ligong:1}},
    {text:'去学习涂装', next:'p1_18b', hint:'涂装技术+1', attributes:{paintSkill:1}}
  ]
},

/* P1-4-9 */
p1_18b:{
  speaker:'narration',
  text:'度过了愉快的一下午。',
  next:'p1_19'
},

/* P1-19 / P1-5: End of first day - Dice god */
p1_19:{
  bg:'night',
  speaker:'narration', flags:{chapterOneDone:true},
  pages:[
    '这一天，你在俱乐部待了很晚。\n临走时，海底过来送你。送到门口，他指着一个丑丑的小雕像说道：',
    '"对了，这是我们这里供奉的骰神。毕竟是骰子游戏，如果有兴趣的话，不妨每天拜一拜，或许有意想不到的效果。"\n你满口答应，然后转身离开。\n\n——第一章，完'
  ],
  next:'p2_1'
},

/* ============================================================
 * ===================== CHAPTER 2 =============================
 * ============================================================ */

/* P2-1: 闹钟响起 — 解锁"锤瘾" */
p2_1:{
  bg:'interior', label:'第二章', labelSub:'锤瘾',
  speaker:'narration', onEnter:'startChapter2',
  text:'伴随着闹钟响起，又是平常的一天开始了。但似乎一切又已经不平常。\n你伸手去拍那个复古的机械结构闹钟，却仿佛是在拍棋钟，恍惚间愣了愣神。',
  next:'p2_1b'
},
p2_1b:{
  bg:'interior', speaker:'narration',
  text:'坐到餐桌旁，你把鸡蛋磕在桌子上，又仿佛听见了骰子磕在骰盘里来回滚动的声音。\n面前粥碗和菜盘不够规整，你怎么看怎么觉得别扭，仿佛是被挪动过了的地形必须复位。',
  next:'p2_1c'
},
p2_1c:{
  bg:'interior', speaker:'narration',
  text:'而你最忍不了的，是忍不住想去对面盘子里夹咸菜。\n仿佛那是你对手占领的部署区——\n你，现在、立刻、马上，就得占领那里，完成你抽到的任务。',
  next:'p2_1d'
},
p2_1d:{
  bg:'interior', speaker:'narration',
  text:'出门，地铁，你在闸门关闭前最后一秒跑了进去。你下意识掏出背包中的雨伞空挥了两下。\n突然间，你忍不住笑出声来。\n是啊，你"冲锋"成功了，现在必须发起"近战"，碾碎他们！',
  next:'p2_1e'
},
p2_1e:{
  bg:'interior', speaker:'narration',
  text:'你感受到一股暖意，一份热忱，一阵燥热。你不知道那是什么，但你知道——\n你必须赶往锤店。\n\n【锤瘾】已解锁',
  choices:[
    {text:'谋生（去上班，¥+' + WORK_PAY + '）', next:'p2_2', hint:'拜访锤友、对战或聚餐可以消除锤瘾'}
  ]
},

/* P2-2: 下班后到达俱乐部 */
p2_2:{
  bg:'interior', speaker:'narration', money:WORK_PAY,
  text:'等这一天都结束了，你拖着疲惫的身体来到"达米拉多"，打开冰箱，一瓶可乐的冰凉直冲你的胸膛，清凉的冷气也吹过你的面颊，让你振作起来！\n\n几个目光看向你，然后各自忙回手头的事情。',
  next:'p2_2b'
},
p2_2b:{
  char:'haidi', expr:'smile', speaker:'haidi',
  text:'"你来了！今天想玩点什么？如果还没想好的话，可以看看这几张传单。"',
  next:'p2_3'
},

/* P2-3: 传单菜单（关键节点） */
p2_3:{
  bg:'interior', label:'传单', speaker:'narration',
  text:'（角落的公告墙上贴着几张传单）',
  choices:[
    {text:'📃 达米拉多7月份店赛（联赛预选）', next:'p2_4'},
    {text:'📃 城市模型展将于8月初举办', next:'p2_5'},
    {text:'📃 战锤Cos小组成立', next:'p2_6'},
    {text:'📃 战锤同人游戏筹备中（急招原画师）', next:'p2_7'},
    {text:'我知道我该干什么了', next:'p2_8'},
    {text:'关于传单上的事，你有些想法', next:'p2_flyer_npcs', enabledIf:s=>s.revisitingPosters}
  ]
},

/* P2-4: 店赛传单 */
p2_4:{
  bg:'interior', speaker:'narration',
  pages:[
    '🔥 达米拉多战锤店将在【七月最后一个周日】火热开赛！🔥\n\n欢迎所有 40K 指挥官齐聚桌面沙场。本次店内赛事为【北方城市联赛预选赛】，本次店赛优胜者将直接斩获联赛参赛资格。',
    '无论你是征战多年的老牌战将，还是刚刚组建军队的新人玩家，皆可报名参战。\n\n备好你的军队，打磨涂装、演练卡组！席位静待强者，硝烟即将燃起——\n\n👉 详询店长海底。'
  ],
  next:'p2_3'
},

/* P2-5: 模型展 */
p2_5:{
  bg:'interior', speaker:'narration',
  pages:[
    '🎨 城市模型展定于八月盛大启幕！\n\n本店将组织选手统一报名，有独立展台。本次展会重磅邀请国际顶级涂装赛事【金恶魔奖】特邀评委亲临现场。',
    '展会汇集众多战锤微缩模型创作者，佳作云集，涵盖单体精涂、史诗军团与情景地台作品。\n\n八月的第一周，共赴这场属于涂装与微缩艺术的狂欢！\n\n👉 详询店长多肉。'
  ],
  next:'p2_3'
},

/* P2-6: Cos 小组 */
p2_6:{
  bg:'interior', speaker:'narration',
  pages:[
    '⚔️ 本店战锤 Cos 小组正式组建，招募同好！\n\n无论是人类帝国、星际战士、灵族或是混沌势力，只要热爱战锤世界观，均可加入。',
    '欢迎萌新与资深爱好者齐聚于此，探讨服饰改造、武器道具手工制作。还有欢乐的 Cos 2v2 活动。\n\n想要华丽的踏上现实中的银河战场？扫描下方二维码入群。\n\n👉 详询组长青嶙。'
  ],
  next:'p2_3'
},

/* P2-7: 同人游戏 */
p2_7:{
  bg:'interior', speaker:'narration',
  pages:[
    '⚔️ 战锤同人文字游戏筹备启动！项目完全非盈利，纯粹用俺寻思之力，为爱发癫！\n\n现紧急招募原画师，不要求熟练手绘、擅长 AI 辅助创作即可。',
    '工作内容包含角色立绘、场景插图、道具原画，画风统一即可。\n\n欢迎上班摸鱼、周末无聊爱好战锤游戏者参与。成果仅用于同人作品，不作任何商业用途。\n\n👉 详询策划牢 K。'
  ],
  next:'p2_3'
},

/* P2-8: 海底的两点忠告 */
p2_8:{
  bg:'interior', char:'haidi', expr:'serious', speaker:'haidi',
  pages:[
    '"好吧，看来你已经想好要干什么了。店里的大家都很友好，但是有两点忠告送给你——',
    '第一，观棋不语，除非别人主动问你，不要给出建议或作出评价；\n第二，不要乱动别人的模型，模型毕竟是塑料制品，本身脆弱，有些涂装更是造价不菲。"'
  ],
  next:'p2_8b'
},
p2_8b:{
  char:'haidi', expr:'normal', speaker:'haidi',
  text:'"如果需要进行模型采购，可以找我；如果需要规则教学或者对战训练，也可以随时找我。想和其他玩家约战，则需要看对方的时间——我建议你先从跟你水平差不多的玩家开始。"',
  next:'p2_9_1'
},

/* ============================================================
 * P2-9-1  主日常菜单（关键节点）
 * ============================================================ */
p2_9_1:{
  bg:'interior', label:'达米拉多', speaker:'narration',
  textFn:(s)=>{
    const mon = (s.month === 'august') ? '八月' : '七月';
    const signup = s.storeRaceEnrolled ? '本月店赛已报名。'
      : beforeRaceDeadline(s) ? '店赛报名费 ¥' + STORE_RACE_FEE + '，第四周周五截止。' : '本月店赛报名已截止。';
    return '【' + mon + '·第' + s.week + '周·' + weekdayName(s.dayOfWeek) + '】\n体力：' + '❤️'.repeat(s.energy) + '🖤'.repeat(Math.max(0,s.maxEnergy-s.energy)) + '　资金：¥' + s.money + '　锤瘾：' + s.addiction + '\n' + signup + '\n\n今天要干什么？';
  },
  choicesFn:(s)=>{
    const list = [];
    const hub = 'p2_9_1';
    list.push({text:'🎲 拜一拜骰神（体力 -1）', next:'p2_9_2', enabledIf:canWorship});
    list.push({text:'🛒 购物（打开商城）', action:'openShop', next:hub});
    if(canSignUpForRace(s)){
      const raceLabel = '📝 报名' + (s.month === 'august' ? '8' : '7') + '月店赛（¥' + STORE_RACE_FEE + '）';
      list.push({text:raceLabel, action:'signupRace', next:hub, enabledIf:canSignUpForRace});
    }
    list.push(...dailyNpcChoices(s));
    list.push({text:'⚔️ 在店里随机匹配', next:'p2_9_battle', enabledIf:st=>st.energy>=1 && !st.battleToday});
    list.push({text:'👀 远处似乎有些热闹', action:'dailyEvent', enabledIf:st=>st.energy>=1 && !st.eventToday});
    list.push({text:'🍜 和大家聚餐', next:'p2_9_4', enabledIf:st=>!st.ateToday});
    list.push({text:'📋 看看角落的海报', next:'p2_3', mark:{revisitingPosters:true}});
    list.push({text:'🌙 意满离，今天可以回家了', next:'p2_9_5'});
    return list;
  }
},

/* P2-4-1 / P3-2-3：重看传单时也能找人，保留日常菜单的四个直达入口。 */
p2_flyer_npcs:{
  bg:'interior', speaker:'narration',
  textFn:s=>s.energy ? '关于传单上的事，你有些想法。想去找谁聊聊？\n每人每天可拜访一次，消耗 1 点体力。' : '今天已经没体力了，改天再找大家聊聊吧。',
  choicesFn:s=>[...dailyNpcChoices(s), {text:'回到店里', next:'p2_9_1'}]
},

/* 保留旧存档中尚未读完的忙碌提示。 */
p2_9_busy:{
  bg:'interior', speaker:'narration',
  textFn:(s)=> (s.__busyNpcName || '对方') + '似乎很忙，你可以先找点别的事做。',
  next:'p2_9_1'
},

/* P2-9-2: 拜骰神 */
p2_9_2:{
  bg:'interior', speaker:'narration',
  onEnter:'worshipDiceGod',
  text:'你双手合十拜了拜门口那尊丑丑的小雕像，满心希望命运的天平向你倾斜。\n\n（体力 -1，计谋 +1，获得一次当日重投）',
  next:'p2_9_1'
},

/* 购物专用返回节点（因为购物 UI 是覆盖层，返回主菜单即可） */
p2_9_shop:{
  bg:'interior', speaker:'narration',
  text:'你合上购物窗口，回到店里继续挑选活动。',
  next:'p2_9_1'
},

/* P2-9-海底：日常对话 */
p2_9_haidi:{
  bg:'table', char:'haidi', expr:'smile', speaker:'haidi',
  energyDelta:-1, affinity:{haidi:1}, hobby:true,
  text:'"来了？今天有空的话，跟我复盘几手，我给你讲讲这波你冲锋的时机可以再压一下。"\n海底铺开一张场图，慢条斯理地讲着战术，你听得津津有味。',
  choices:[
    {text:'专注复盘（+计谋）', next:'p2_9_haidi_end', attributes:{intellect:1}, mark:{'npcMetToday.haidi':true}},
    {text:'附和几句就好', next:'p2_9_haidi_end', mark:{'npcMetToday.haidi':true}}
  ]
},
p2_9_haidi_end:{
  bg:'interior', speaker:'narration',
  text:'"下次再打，别急着近战——你先想清楚你要占哪块目标，再决定要不要过桥。"',
  next:'p2_9_1'
},

/* P2-9-多肉：日常对话 */
p2_9_duorou:{
  bg:'painting', char:'duorou', expr:'happy', speaker:'duorou',
  energyDelta:-1, affinity:{duorou:1}, hobby:true,
  text:'"嘿，你来啦！过来过来！我给你演示一下渐层法，一学就会——你先摇匀这瓶稀释剂。"\n多肉边说边把画笔塞到你手里。',
  choices:[
    {text:'认真跟着涂（+涂装）', next:'p2_9_duorou_end', attributes:{paintSkill:1}, mark:{'npcMetToday.duorou':true}},
    {text:'感慨"这也太美了"（+审美）', next:'p2_9_duorou_end', attributes:{aesthetic:1}, mark:{'npcMetToday.duorou':true}}
  ]
},
p2_9_duorou_end:{
  bg:'interior', speaker:'narration',
  text:'"下次再来！我给你留一支限定色的高光笔。"',
  next:'p2_9_1'
},

/* P2-9-李工：日常对话 */
p2_9_ligong:{
  bg:'table', char:'ligong', expr:'nervous', speaker:'ligong',
  energyDelta:-1, affinity:{ligong:1}, hobby:true,
  text:'"要不……我们打一局？我最近在试新阵容，估计还是会输。"\n李工搓了搓手，一副既紧张又期待的样子。',
  choices:[
    {text:'"来！我陪你打到你赢为止。"', next:'p2_9_ligong_end', affinity:{ligong:1}, mark:{'npcMetToday.ligong':true}},
    {text:'"简单对个几手就好。"', next:'p2_9_ligong_end', mark:{'npcMetToday.ligong':true}}
  ]
},
p2_9_ligong_end:{
  bg:'interior', speaker:'narration',
  text:'那一局你玩得很尽兴，李工输了也咧嘴笑着，像是又攒了一点勇气。',
  next:'p2_9_1'
},

/* P2-9-青嶙：日常对话 */
p2_9_shalaxi:{
  bg:'painting', char:'shalaxi', expr:'alluring', speaker:'shalaxi',
  energyDelta:-1, affinity:{shalaxi:1}, hobby:true,
  text:'"过来看看这个新做的地台。"\n青嶙半眯着眼，指尖抚过一块半透明的紫色晶体：\n"再加一层——就再一层，就完美了。"',
  choices:[
    {text:'"确实……再加一层可能会更好。"（离经叛道 +1）', next:'p2_9_shalaxi_end', mark:{'npcMetToday.shalaxi':true}, counter:{heresyCount:1}, affinity:{shalaxi:1}},
    {text:'"我觉得已经很好看了。"', next:'p2_9_shalaxi_end', mark:{'npcMetToday.shalaxi':true}, attributes:{aesthetic:1}}
  ]
},
p2_9_shalaxi_end:{
  bg:'interior', speaker:'narration',
  text:'青嶙冲你眨了眨眼，又转过头去继续涂他那"再一层"的高光。',
  next:'p2_9_1'
},

/* P2-9-4: 聚餐 (Waaagh!) */
p2_9_4:{
  bg:'night', speaker:'narration', onEnter:'runDinner',
  pages:[
    '你发起了一场"吃饭之 Waaagh"，几位锤友一呼百应，浩浩荡荡地杀去楼下的烧烤店。',
    '烟熏火燎里，一人一杯冰啤，几串腰子几串筋，锤瘾和肚子都得到了满足。\n\n（聚餐 —— 体力 +1，随机 2 位 NPC 好感 +1，资金 -20~50）'
  ],
  next:'p2_9_1'
},

/* P2-9-battle: 随机匹配 */
p2_9_battle:{
  bg:'table', speaker:'narration', energyDelta:-1,
  onEnter:'runRandomBattle',
  textFn:s=>'你在群里@了一声，很快就有人举手应战。\n\n骰盘上一阵爆响——冲锋、士气、近战……战局起起落落。战斗结束后你复盘了一下，收获颇丰。'
    + (s.moraleRollToday ? '\n（士气检定：' + moraleResult(s) + '）' : ''),
  choices:[
    {text:'继续游玩', next:'p2_9_1', mark:{battleToday:true}}
  ]
},

/* P2-9-event: 每日随机事件（小剧场已看完时的资源兜底） */
p2_9_event:{
  bg:'interior', speaker:'narration',
  text:'你凑过去一看——原来是几位锤友围在一起闲聊阵容和店赛八卦。\n你听了一会儿，也插了两句嘴，感觉今天运气不错，还顺手捞到一点小收获。',
  choices:[
    {text:'继续游玩', next:'p2_9_1'}
  ]
},

/* ============================================================
 * P2-9-5  日结算：意满离，回家了（关键节点）
 * ============================================================ */
p2_9_5:{
  bg:'night', label:'夜幕降临', speaker:'narration',
  textFn:s=>'你收拾好东西，走出俱乐部。\n夜风吹在脸上，带着一点疲惫和一点满足。\n\n（时间 +1　体力恢复　' + (s.hobbyToday ? '锤瘾已消除' : '锤瘾 +1') + '）',
  choices:[
    {text:'回家睡觉', action:'nextDay'}
  ]
},

/* ============================================================
 * P2-9-6 / P2-9-9 / P2-9-10 / P2-9-11：一天开始
 * ============================================================ */
p2_9_6:{
  bg:'exterior', label:'工作日', speaker:'narration',
  textFn:(s)=>'【第' + s.week + '周·' + weekdayName(s.dayOfWeek) + '】\n忙了一天，你打算——',
  choices:[
    {text:'加班（¥+' + OVERTIME_PAY + '）', next:'p2_9_7'},
    {text:'去锤店（¥+' + WORK_PAY + '）', next:'p2_9_8'}
  ]
},
p2_9_7:{
  bg:'night', speaker:'narration', money:OVERTIME_PAY, addiction:1,
  text:'玩锤的事就留到下次吧！你在办公室里对着屏幕熬到深夜，钱包鼓了一点，锤瘾也涨了一点。',
  choices:[
    {text:'一头栽进被窝', action:'nextDay'}
  ]
},
p2_9_8:{
  bg:'interior', speaker:'narration', money:s=>s.dayOfWeek <= 5 && !s.isHoliday ? WORK_PAY : 0,
  text:'你来到达米拉多。老熟人们招呼你："来啦？"',
  next:'p2_9_1'
},
p2_9_9:{
  bg:'exterior', label:'休息日', speaker:'narration',
  textFn:(s)=>'【第' + s.week + '周·' + weekdayName(s.dayOfWeek) + '】\n今天是休息日，你早早把模型整备完毕——你知道你必须战斗了！',
  next:'p2_9_8'
},
p2_9_10:{
  bg:'exterior', label:'工作日 · 第四周', speaker:'narration',
  textFn:(s)=>'【第' + s.week + '周·' + weekdayName(s.dayOfWeek) + '】\n忙了一天，你记起 7 月店赛快临近了，' + (s.storeRaceEnrolled?'你已经报了名，':'如果还没报名的话，你得赶紧报名了！') + '你打算——',
  choices:[
    {text:'加班（¥+' + OVERTIME_PAY + '）', next:'p2_9_7'},
    {text:'去锤店（¥+' + WORK_PAY + '）', next:'p2_9_8'}
  ]
},
p2_9_11:{
  bg:'interior', label:'店赛前夜', speaker:'narration',
  textFn:(s)=>'明天就是店赛了，你知道必须认真准备。' + (s.storeRaceEnrolled?'':'（如果还没报名，今天已经来不及了。）'),
  next:'p2_9_8'
},

/* ============================================================
 * P2-9-12 店赛日（第4周·周日，已报名）
 * ============================================================ */
p2_9_12:{
  bg:'interior', label:'店赛日', labelSub:'达米拉多 · 瑞士轮',
  speaker:'narration',
  pages:[
    '不知为何，今天你醒的很早。\n吃早饭时，你想起那个奇妙的早晨——那个早晨，你把鸡蛋磕在桌面上，像是听到了骰子在骰盘里的滚动声。',
    '你最后整理了一遍你的军箱：团策、军表、战术，模型、尺子、骰子……一切准备完毕，你拎着收纳箱推开家门。\n\n达米拉多，店赛日。'
  ],
  next:'p2_9_12b'
},
p2_9_12b:{
  bg:'table', speaker:'narration',
  pages:[
    '你推开俱乐部的大门，空调的冷风被店里阵阵的紧张逐渐加热，空气里飘着模型漆淡淡的气味，和人头攒动带来的微微的汗味，桌面上已提前摆好队长战场。',
    '你将军箱搁在角落，小心翼翼地取出排布整齐的棋子，把它们码放在一个方便的托盘里。四周指挥官互相清点兵力，骰子碰撞声响此起彼伏。'
  ],
  next:'p2_9_12c'
},
p2_9_12c:{
  char:'ligong', expr:'happy', speaker:'ligong',
  pages:[
    '"嗨，你来啦！摇号已经结束了，我们是第一轮的对手哦！我很期待你的表现！"',
    '李工一边说着，一边带你来到你们的对战桌，拉开阵势。\n\n这一个月里，有眼见，有耳闻，你知道他成长了很多——但你知道，你也不差。'
  ],
  next:'p2_9_12d'
},
p2_9_12d:{
  bg:'table', speaker:'narration',
  text:'【瑞士轮赛制】三轮无淘汰，首轮随机匹配；第二、三轮同战绩配对。单场有效分差上限 20 分，总分最高者夺得优胜。\n本场特约裁判：Dvd、海底。',
  choices:[
    {text:'🎲 掷骰开战！', action:'storeRace'}
  ]
},

/* ============================================================
 * P2-9-13 店赛结局一 · 三胜 · 第一名（P2-11-1）
 * ============================================================ */
p2_9_13:{
  bg:'ending', label:'第二章·结局一', labelSub:'新人夺冠',
  speaker:'narration', money:400,
  affinity:{ligong:3, haidi:1, duorou:1, shalaxi:1},
  flags:{chapter2Ending:1},
  pages:[
    '经过三轮的厮杀，你终于完成了全部比赛。第一次参加比赛的你克服了紧张和恐惧，你早早完赛，具体名次还要等待其他桌最后一轮的比分结果。',
    '你远远看向海底，不时有人走到他身边，跟海底说了几句，然后两人齐齐看向你，像是在讨论你，看得你小脸微微一热。',
    '你拿了瓶冰凉的可乐猛喝几口，内心积累的焦躁一扫而光，你缓步走到李工那一桌看他的最后一轮对战。'
  ],
  next:'p2_9_13b'
},
p2_9_13b:{
  bg:'table', speaker:'narration',
  pages:[
    '"我不坚守。"李工的对手抱着肩膀，沉思良久，缓缓吐出这么一句。\n"我算错了！我算错了！"那个对手微胖，竖着寸头，他刚做完决定，随即反悔。',
    '"让火焰净化一切！"那个对手面露凶光，甩出一把骰子，李工的先锋瞬间损失了一大半，但你看得出，李工已经留足了后手，这一波反扑只是他对手的垂死反抗……',
    '三轮瑞士轮的厮杀终于落幕，裁判高声公布最终总分——\n你以纯新人的身份夺得本次店赛第一名。'
  ],
  next:'p2_9_13c'
},
p2_9_13c:{
  bg:'ending', speaker:'narration',
  pages:[
    '指尖还残留着紧握骰子的紧绷感，桌上历经多局鏖战的棋子静静陈列。四周棋友围上来道贺，李工也笑着向你致意。赛后所有人结伴聚餐，席间大家复盘各场对局，讨论战术得失。',
    '回想一路走来，反复打磨涂装、推演阵容的日夜都有了归宿。一同入坑的李工实力依旧强劲，稳定跻身前列。',
    '你享受这份胜利，却并未自满——棋盘之上没有永恒的赢家，这次的胜负只是一时结果。\n\n所以，下一步是什么？下个月的店赛吗？还是，城市联赛？',
    '这一切遥远又贴近，虚假而又真实。\n\n李工取得了第二名的成绩，如果他有时间参赛，你们将在城市联赛再次决一雌雄。',
    '你看向李工，你发现李工也在看你，他对你报以微笑，微笑中带有战意——你知道，你依旧是他的"宿敌"。\n\n（完赛 ¥+200　比赛奖励 ¥+200）\n\n—— 第二章 · 完 ——'
  ],
  next:'p2_9_bridge'
},

/* ============================================================
 * P2-9-14 店赛结局二 · 两胜 · 第三名（P2-11-2）
 * ============================================================ */
p2_9_14:{
  bg:'ending', label:'第二章·结局二', labelSub:'第三名',
  speaker:'narration', money:400,
  affinity:{ligong:3, haidi:1, duorou:1, shalaxi:1},
  flags:{chapter2Ending:2},
  pages:[
    '经过三轮的厮杀，你终于完成了全部比赛。第一次参加比赛的你克服了紧张和恐惧，你早早完赛，具体名次还要等待其他桌最后一轮的比分结果。',
    '你拿了瓶冰凉的可乐猛喝几口，缓步走到李工那一桌看他的最后一轮对战。'
  ],
  next:'p2_9_14b'
},
p2_9_14b:{
  bg:'table', speaker:'narration',
  pages:[
    '"我不坚守。"李工的对手抱着肩膀，沉思良久，缓缓吐出这么一句。\n"我算错了！我算错了！"那个对手微胖，竖着寸头，他刚做完决定，随即反悔。',
    '"让火焰净化一切！"那个对手面露凶光，甩出一把骰子……李工已经留足了后手。\n\n三轮对战全部结束，总分核算完毕——第三名。',
    '时也势也，战锤毕竟是个运气游戏，虽未能登顶冠军，但几场对局打得酣畅淋漓。赛事落幕后，众人相约聚餐，席间气氛热闹。'
  ],
  next:'p2_9_14c'
},
p2_9_14c:{
  bg:'ending', speaker:'narration',
  pages:[
    '同你一同起步的李工发挥稳定，竟以新人的身份取得了第二名的好成绩。',
    '你们趁着闲聊交流对局里的失误，互相探讨阵容优劣。\n\n这次参赛让你看清自身阵容存在不少短板，你打算回去改良配置。',
    '静待下一届店赛到来，打磨更强的军团，期待再度站上棋盘，与李工以及众多老对手再度交锋。\n\n（完赛 ¥+200　比赛奖励 ¥+200）\n\n—— 第二章 · 完 ——'
  ],
  next:'p2_9_bridge'
},

/* ============================================================
 * P2-9-14d 店赛结局三 · 零/一胜 · 第五名（P2-11-3）
 * ============================================================ */
p2_9_14d:{
  bg:'ending', label:'第二章·结局三', labelSub:'第五名',
  speaker:'narration', money:1000,
  affinity:{ligong:5, haidi:3, duorou:3, shalaxi:3},
  flags:{chapter2Ending:3},
  pages:[
    '经过三轮的厮杀，你终于完成了全部比赛。第一次参加比赛的你克服了紧张和恐惧，你早早完赛，具体名次还要等待其他桌最后一轮的比分结果。',
    '你拿了瓶冰凉的可乐猛喝几口，缓步走到李工那一桌看他的最后一轮对战。'
  ],
  next:'p2_9_14e'
},
p2_9_14e:{
  bg:'table', speaker:'narration',
  pages:[
    '"我不坚守。"……"让火焰净化一切！"李工的对手垂死反抗，却仍被李工留足的后手化解。\n\n三轮对战全部结束，总分核算完毕——第五名。',
    '时也势也，战锤毕竟是个运气游戏。你灵活调整战术，积累了不少实战经验。赛事落幕后，众人相约聚餐，席间气氛热闹。'
  ],
  next:'p2_9_14f'
},
p2_9_14f:{
  bg:'ending', speaker:'narration',
  pages:[
    '同你一同起步的李工发挥稳定，竟以新人的身份取得了第二名的好成绩。你们趁着闲聊交流对局里的失误，互相探讨阵容优劣。',
    '这次参赛让你看清自身阵容存在不少短板。静待下一届店赛到来，打磨更强的军团，期待再度站上棋盘。\n\n（完赛 ¥+200　比赛奖励 ¥+800）\n\n—— 第二章 · 完 ——'
  ],
  next:'p2_9_bridge'
},

/* ============================================================
 * P2-9-15 店赛结局四 · 未报名（P2-11-4）
 * ============================================================ */
p2_9_15:{
  bg:'interior', label:'第二章·结局四', labelSub:'旁观',
  speaker:'narration', money:200, affinity:{ligong:-1},
  flags:{chapter2Ending:4},
  pages:[
    '或许是由于还没准备好，或许是由于不够自信，或者只是单纯忘了，你并未报名本次店赛。\n\n这天的天气格外好，俱乐部除了店赛暂时不接待其他活动。',
    '你抱着看热闹的心态来到达米拉多，赛场气氛热烈。你围在李工那一桌看他的对战，他正一步步把他的对手逼向角落。'
  ],
  next:'p2_9_15b'
},
p2_9_15b:{
  bg:'table', speaker:'narration',
  pages:[
    '"我不坚守。"李工的对手抱着肩膀，沉思良久，缓缓吐出这么一句。\n"我算错了！我算错了！"那个对手微胖，竖着寸头，他刚做完决定，随即反悔。',
    '"让火焰净化一切！"那个对手面露凶光，甩出一把骰子，李工的先锋瞬间损失了一大半，但你看得出，李工已经留足了后手……',
    '三轮瑞士轮角逐落下帷幕，名次尘埃落定。你得知李工拿下第二名，心中感慨万千——',
    '你们是同时入坑战锤的玩家，当初一同摸索规则、慢慢拼装涂装模型。如今他取得名次甚至可以直接参加城市联赛，你由衷感到欣慰。'
  ],
  next:'p2_9_15c'
},
p2_9_15c:{
  char:'ligong', expr:'happy', speaker:'ligong',
  pages:[
    '"很遗憾没有跟你在比赛中交手，希望你下次一定要出现！"\n\n你拍了拍他的肩膀，还给他一个微笑。',
    '经过一天的鏖战，大家都已经精疲力尽，但是赛后的聚餐，大家讨论起比赛的细节来，又来了精神。',
    '席间你看着李工和其他锤友交流战术、讨论对局得失，你暗自下定决心——这一次你错失同台竞技的机会，但未来还有更多赛场。\n\n—— 第二章 · 完 ——'
  ],
  next:'p2_9_bridge'
},

/* 第二章 → 第三章 */
p2_9_bridge:{
  bg:'interior', label:'尾声', labelSub:'八月将至',
  speaker:'narration',
  pages:[
    '店赛之后，你的日子被战锤填得满满当当。\n\n你开始明白：胜负只是这段旅程的一部分——真正让你留下来的，是这家小小的俱乐部，和它里面的人。',
    '八月的日历已经摊开。模型展、店赛、城市联赛……下一段故事，才刚刚要开始。'
  ],
  next:'p3_1_1'
},

/* ============================================================
 * ===================== CHAPTER 3 =============================
 * ============================================================ */

/* P3-1 八月开篇 */
p3_1_1:{
  bg:'exterior', label:'第三章', labelSub:'西格玛之日',
  speaker:'narration', onEnter:'startChapter3',
  text:'早起赶地铁，嘴里嚼着包子，耳机里传来熟悉的开头——"经常来色孽小课堂的宝贝们肯定知道……"。',
  next:'p3_1_2'
},
p3_1_2:{
  speaker:'narration',
  text:'忙到中午，就着午饭，支起手机，点开首页推荐，是"欢迎来到穷玩战锤系列……"。',
  next:'p3_1_3'
},
p3_1_3:{
  speaker:'narration',
  text:'吃完晚饭，坐着发呆，搞笑视频让你感到无聊，擦边视频让你索然无味，终于上滑到"今天给大家带来的是全面战争：战锤40K的实机演示"。你知道，你已经是西格玛男/女人。',
  next:'p3_1_4'
},
p3_1_4:{
  speaker:'narration',
  text:'已经入夜，坐在工作台边，看着越来越多的工具和颜料，甚是欣慰。你旋开笔刀的盖，打算做点模型，打算放点背景音——"Hello，各位亲爱的观众朋友们，大家好，欢迎来到新一期的十一版规则速评节目……"。',
  next:'p3_1_5'
},
p3_1_5:{
  speaker:'narration',
  text:'你发现在过去的一个月里，你的生活出现了一个轴心，你每天的生活都会围着这个轴心旋转。你多了很多朋友，他们每天都会在微信群里发些规则、涂装、吹水。你随时打开手机，都会有几十条新信息。你会心一笑——就在这样的心情中，八月开始了。',
  next:'p3_1_6'
},
p3_1_6:{
  // 从七月尾声快进会直接落到这个选项，正常阅读时 startChapter3 已初始化。
  onEnter:'startChapter3',
  bg:'interior', speaker:'narration',
  text:'你还记得这个月的活动：\n\n【第一周周日】城市模型展——如果你的精涂模型已经准备好了，你可以参赛；\n【本周起】Cos小组准备舞台剧，会从这周一开始排练；\n【第四周周六】八月店赛（为避开联赛而提前）；\n【第四周周日】城市联赛选拔赛将在汇展中心举办。\n\n如果还没有拿到店赛的优胜推荐资格，八月的店赛将是最后的机会。',
  choices:[
    {text:'开始八月的日常', next:'p3_2'}
  ]
},

/* P3-2 工作日入口 */
p3_2:{
  bg:'exterior', label:'八月·工作日', speaker:'narration',
  textFn:(s)=>'【八月·第' + s.week + '周·' + weekdayName(s.dayOfWeek) + '】\n今天是工作日，你打算——',
  choices:[
    {text:'忙完赚外快（¥+' + OVERTIME_PAY + '）', next:'p3_2_1'},
    {text:'忙完就去俱乐部（¥+' + WORK_PAY + '）', next:'p3_2_go'}
  ]
},
p3_2_1:{
  bg:'night', speaker:'narration', money:OVERTIME_PAY, addiction:1,
  text:'加班或者去打工，总之你多赚了点外快。玩锤的事就留到下次吧！',
  choices:[
    {text:'一头栽进被窝', action:'nextDay'}
  ]
},
p3_2_go:{
  bg:'interior', speaker:'narration', money:WORK_PAY,
  text:'你来到达米拉多。',
  next:'p2_9_1'
},

/* P3-3 休息日 */
p3_3:{
  bg:'exterior', label:'八月·休息日', speaker:'narration',
  textFn:(s)=>'【八月·第' + s.week + '周·' + weekdayName(s.dayOfWeek) + '】\n今天是休息日，你急不可耐地想去俱乐部。',
  next:'p2_9_1'
},

/* P3-5 店赛前提醒（第四周周五） */
p3_5:{
  bg:'exterior', label:'八月·周五', speaker:'narration',
  text:'为了避开城市联赛，这次的店赛提前了——明天就是店赛日了，无论是否要参加，都有一场好戏要看。',
  choices:[
    {text:'忙完赚外快（¥+' + OVERTIME_PAY + '）', next:'p3_2_1'},
    {text:'忙完就去俱乐部（¥+' + WORK_PAY + '）', next:'p3_2_go'}
  ]
},

/* ============================================================
 * P3-4 城市模型展
 * ============================================================ */
p3_4:{
  bg:'exterior', label:'第三章', labelSub:'城市模型展',
  speaker:'narration',
  text:'期待已久的城市模型展开展了。你答应给俱乐部的展台帮忙，所以俱乐部给你拿了一张票。',
  nextFn:(s)=> (s.duorou >= 5) ? 'p3_4_1' : 'p3_4_1b'
},
p3_4_1:{
  bg:'painting', char:'duorou', expr:'happy', speaker:'duorou',
  text:'你的精涂模型完成了大半。虽然还可以继续加精，但多肉帮你报了名，争取了一个展位。\n"基本功还欠火候，不过你的题材还算不错——希望大家能给你多投票！"多肉嘿嘿一笑。',
  nextFn:(s)=> (s.shalaxi >= 5) ? 'p3_4_2' : 'p3_4_2b'
},
p3_4_1b:{
  bg:'painting', speaker:'narration',
  text:'你路过展台，上面摆满了各式各样的精涂模型——战锤、高达、军模，还有一大堆你认识的、不认识的品牌。你的精涂模型没来得及完成，所以只能来学习学习。',
  nextFn:(s)=> (s.shalaxi >= 5) ? 'p3_4_2' : 'p3_4_2b'
},
p3_4_2:{
  bg:'interior', char:'shalaxi', expr:'alluring', speaker:'shalaxi',
  text:'虽然这次只能出一个配角，但是你很庆幸能帮得上大家的忙。舞台在整个模型展的大厅正中央，十点集合，十点半开始。服装和道具组员已经一起打包带过来了——你只要忙完俱乐部这一摊，再及时赶过去就好。\n\n你打量了一圈人群，所有组员都在，但是你并没有看到青嶙。难不成是来晚了？',
  next:'p3_4_3'
},
p3_4_2b:{
  bg:'interior', speaker:'narration',
  text:'听说十点半有一场舞台剧大赛。你记得俱乐部的 Cos 小组彩排了一场中古战锤主题的舞台剧，他们还问过你来着，但是你说没有时间参加。等会儿忙完了，倒是可以过去给他们打打气。',
  next:'p3_4_3'
},

/* 教学局 */
p3_4_3:{
  bg:'table', speaker:'narration',
  text:'模型展正式开始了，人群乌央乌央地从入口涌了进来。好在你们已经安排好了摊位，海底和多肉一边散发着传单，一边介绍着模型产品。微信群也不断地传来有人入群的消息。',
  next:'p3_4_3b'
},
p3_4_3b:{
  bg:'table', speaker:'narration',
  text:'"你好，你好，海底说你可以找你来一个教学局，请多指教。"一个小伙子拉着他的女朋友一起坐在你的对面，兴奋地指了指桌上的新手对战包练习用模型："我可以拿起来看看吗？！"',
  next:'p3_4_3c'
},
p3_4_3c:{
  char:'haidi', expr:'smile', speaker:'haidi',
  text:'"当然可以，反正等会儿你也要亲自操作这些模型。"海底走了过来，就像当初给你讲解一样有耐心地讲解起来，讲罢又说："如果你能够在新手对战中取胜，还可以送你一个试涂模型。"',
  next:'p3_4_3d'
},
p3_4_3d:{
  char:'duorou', expr:'happy', speaker:'duorou', charPos:'right',
  text:'听到还能获得试涂模型，小伙子瞬间认真起来。多肉憋着笑踱步过来，俯下身道："悄悄告诉你，赢不了也送。"',
  choices:[
    {text:'开始教学局（简化对战）', next:'p3_4_3e'}
  ]
},
p3_4_3e:{
  bg:'table', speaker:'narration', hobby:true,
  text:'一场规则简化了不少的新手对战结束了。你一边操作，一边给对面的小伙子讲解规则，还分享了不少背景故事的细节和入坑路上的趣事。你轻而易举地赢了比赛，但你们都很开心。',
  next:'p3_4_3f'
},
p3_4_3f:{
  speaker:'narration',
  text:'你看了一下时间，已经九点一刻了，你需要去舞台剧那边。你简单给小伙子说了下情况，没想到他拍拍胸脯："没关系，我已经完全掌握了这个游戏！我女朋友也挺感兴趣——我们先再玩一遍，后面就由我来守着这个擂台，我今天就是要成为战锤高手！"\n\n海底笑着点了点头，多肉笑了，你也笑得合不拢嘴——能交到新朋友，真好。',
  nextFn:(s)=> (s.shalaxi >= 5) ? 'p3_4_4' : 'p3_4_5'
},

/* 参演舞台剧 */
p3_4_4:{
  bg:'interior', label:'舞台剧', labelSub:'配角登场',
  speaker:'narration',
  text:'来到舞台的后台，各个参加队伍都在自己的化妆台前忙碌着。你们小组已经基本准备完毕。由于只是配角，你只需换上道具服装。\n你对着镜子整理一身震旦远征军的制式甲胄——墨绿色的玉石风格铠甲贴合身形。你望了望四周，还是没看见青嶙。',
  next:'p3_4_4b'
},
p3_4_4b:{
  speaker:'narration',
  text:'头一个是混沌神选艾查恩，一身黑甲，一个红色冲天辫。紧随其后的是人皇卡尔·弗兰茨，手举战锤加尔·马拉兹，帝国将士士气大盛（士气+8）。\n随后蓝衣老者与紫衣假面舞者站到混沌一侧。而你则跟在一身震旦华服的女性演员身后步入舞台——飙龙妙影的台词落下，台下一阵欢呼。',
  next:'p3_4_4c'
},
p3_4_4c:{
  speaker:'narration',
  text:'双方大战数合，进入核心桥段：卡尔假意投降，复刻荆轲刺秦——危急时刻蓝衣老者化作万变魔君真身，妙影化龙挡开魔法。角落里传来嗤笑，紫衣假面舞者摘下面具，露出色孽大魔守密者——好家伙，这不就是青嶙吗！',
  next:'p3_4_4d'
},
p3_4_4d:{
  speaker:'narration',
  text:'守密者加入合围，演员们摆好 pose——可就在此时，意外骤然发生：卡尔手中的道具战锤锤头脱落，哐当一声，眼看就要掉出舞台！\n\n全场一瞬寂静。你来不及思索，当即踏出配角站位，快步上前弯腰捡起锤头，慌乱之间转身将锤头递到了一脸错愕的万变魔君手中。全场哗然……',
  choices:[
    {text:'进行士气测试（卡尔光环 +8）', action:'moraleCheck', moraleBonus:8, nextSuccess:'p3_4_4e', nextFail:'p3_4_4e'}
  ]
},
p3_4_4e:{
  speaker:'narration',
  textFn:(s)=>'（士气检定结果：' + moraleResult(s) + '）\n\n你的脑中灵光乍现，临场即兴发挥，压低嗓音带出诡谲笑意：\n"吾乃清宝天尊（奸奇）门下信徒，潜于震旦十有余载，今献此功，为混沌奉上决胜之资。"\n\n整场舞台剧在阵阵掌声中落幕。青嶙走过来，挽着你的手把你牵向舞台中央——观众向你鼓掌，其他演员也围上来向你鼓掌。此时，你的大脑才一片空白。',
  next:'p3_4_4f'
},
p3_4_4f:{
  bg:'interior', speaker:'narration',
  text:'等你回过神来，你已经与其他演员坐在化妆间卸妆了。大家纷纷过来夸赞你反应迅速，在一场临场失误上加出了神级反转。\n随后你们来到观众席，又看了几场表演——有人 Cos 杰洛特舞真剑，还有京剧版《风暴降生哭北境长城》，逗得你们前仰后合……',
  next:'p3_4_6'
},

/* 旁观舞台剧 */
p3_4_5:{
  bg:'interior', label:'舞台剧', labelSub:'观众席',
  speaker:'narration',
  text:'来到舞台前，你看着几个主办方准备的暖场节目。听说今天青嶙组织报名了一场大型舞台剧，主题是中古战锤背景。你望了望四周，没看见青嶙的身影。\n暖场结束，舞台渐暗，期待已久的舞台剧开始了。',
  next:'p3_4_5b'
},
p3_4_5b:{
  speaker:'narration',
  text:'艾查恩、卡尔·弗兰茨、万变魔君、飙龙妙影轮番登场。紫衣假面舞者摘下面具——色孽大魔守密者赫然是青嶙！合围 pose 定格之际，道具战锤锤头脱落，哐当一声滚向舞台边缘。\n\n全场一瞬寂静，各位演员面面相觑。',
  choices:[
    {text:'进行士气测试', action:'moraleCheck', moraleBonus:0, nextSuccess:'p3_4_5ok', nextFail:'p3_4_5fail'}
  ]
},
p3_4_5ok:{
  speaker:'narration',
  textFn:(s)=>'（士气检定成功：' + moraleResult(s) + '）\n\n现场一片沉默。在这沉默中，你努力镇定，喊出一声"好！"来，随即带头鼓起了掌。瑕不掩瑜，舞台剧获得了相当的成功，没人再去在意那个不听话的锤子。',
  next:'p3_4_5c'
},
p3_4_5fail:{
  speaker:'narration',
  textFn:(s)=>'（士气检定失败：' + moraleResult(s) + '）\n\n你"噗呲"一声笑出声来，随后笑声四起。舞台上的演员强作镇定，做了一个简单的谢幕，随即离开舞台。',
  next:'p3_4_5c'
},
p3_4_5c:{
  speaker:'narration',
  text:'随后你又看了几场表演——杰洛特单人拜年剑法、《风暴降生哭北境长城》……转眼到了下午，你与众人告别，向达米拉多的展台走去。',
  next:'p3_4_6'
},

p3_4_6:{
  bg:'table', speaker:'narration',
  text:'"哈哈哈，你完蛋了！我就说你不能这么操作，你偏要这么操作，你也太笨了！"\n还未走到俱乐部的展台，你就听见一阵哭声。桌边围着几个人，海底和多肉都在憋笑——一早就过来跟你玩过一把的小伙子和他的女朋友端坐两边，女朋友一脸得意，小伙子呜呜哭出声来："我是笨，我笨你就这么说我吗？"\n你呆立几秒，只好悻悻走开。现在换你憋不住笑了。',
  next:'p3_4_7'
},
p3_4_7:{
  bg:'night', speaker:'narration',
  text:'晚上散场，你和老朋友、新朋友一起收拾摊位。远处传来会场广播，播报着现场投票和评委打分评出来的各个奖项。',
  nextFn:(s)=> (s.duorou >= 5) ? 'p3_4_7a' : 'p3_4_7b'
},
p3_4_7a:{
  char:'duorou', expr:'happy', speaker:'duorou',
  text:'意外的，你获得了战锤主题组别的三等奖，还获得了一个"潜力涂装师奖"。你跑去问多肉。\n多肉嘿嘿一笑："一个好消息和一个坏消息。好消息是，你获得了投稿参加金恶魔奖比赛的资格；坏消息是，以你的功底，在之后的日子里要加倍努力了！今后多来找我吧！嘿嘿。"\n\n你立在原地，多巴胺冲击着你的大脑——此刻，你很快乐。',
  next:'p3_4_7c'
},
p3_4_7b:{
  speaker:'narration',
  text:'不出意外的，多肉提前准备的模型获得了战锤主题组别的一等奖，还获得了"潜力涂装师奖"，听说可以直接投稿参加金恶魔奖比赛。后面如果有时间，貌似可以去找他交流学习一下。',
  next:'p3_4_7c'
},
p3_4_7c:{
  bg:'night', speaker:'narration',
  text:'晚上，海底请过来帮忙的各位吃了大餐。几瓶啤酒打开拉环，气氛逐渐热烈。你们闹到很晚。\n\n忙碌的一天结束了。你刚沾枕头，就昏昏睡去——梦里有人啐了一口："娘炮才去天堂呢！这里是英灵殿！这是你的棋子！这是你的骰子！现在去十八号桌打瑞士轮！"\n\n一个熟悉而冷峻的声音在脑海中响起："There is only war！"\n你猛地惊醒，却轻轻笑出了声。这样的生活，似乎也不错。',
  choices:[
    {text:'进入八月第二周', action:'finishExpoDay'}
  ]
},

/* ============================================================
 * P3-6 八月店赛（报名）
 * ============================================================ */
p3_6_1:{
  bg:'interior', label:'八月店赛', labelSub:'瑞士轮',
  speaker:'narration',
  text:'已经不是第一次来店赛了，今天的你异常的平静，就像是每个星期四的早晨，看到群里会肯德基梗一样。\n\n跟七月的店赛一样，三局瑞士轮。除了名字，比赛的奖品也很诱人，是稀有的强力模型。大部分是老队友，也出现了几个新面孔。',
  next:'p3_6_2'
},
p3_6_2:{
  bg:'table', speaker:'narration',
  text:'你打开军箱，把模型逐个整理进方便使用的托盘，又排出两听功能饮料。你看着一个角落的生面孔慌张地翻着赛事手册，走过去和他打了个招呼。\n"第一次来吗？"\n"是，是呀。"\n"别叫前辈，哈哈哈——我也只是第二次参赛。给你传授个经验，就当是参加平时的打牌打麻将，就好。"',
  next:'p3_6_3'
},
p3_6_3:{
  speaker:'narration',
  text:'到你上场表演了。',
  choices:[
    {text:'🎲 掷骰开战！', action:'storeRace'}
  ]
},

/* 报名线结局 */
p3_6_4_1:{
  bg:'ending', label:'第三章·结局一', labelSub:'八月冠军',
  speaker:'narration', flags:{chapter3Ending:1, leagueQualified:true},
  text:'比赛临近尾声……你喝了口水，在赛场里闲逛，来到李工的对战桌——对手正是赛前打过招呼的那个新人。规则争议、观棋不语、Dvd 救场、李工留后手隔墙冲锋……不出意外，李工拿下大胜。\n\n赛后聚餐，新人向李工和 Dvd 道歉，两人隔着餐桌伸手相握，一笑而过。\n\n酒尽人散，群里发来通知：你获得了店赛第一名。店长私信让你今天好好休息——明天还有城市联赛要参加。\n\n嘿嘿，你的心里美滋滋。',
  choices:[
    {text:'前往城市联赛', next:'p4_1'}
  ]
},
p3_6_4_2:{
  bg:'ending', label:'第三章·结局二', labelSub:'八月第三名',
  speaker:'narration', flags:{chapter3Ending:2, leagueQualified:true},
  text:'赛后你同样旁观了李工与新人的规则风波，聚餐席间握手言和。\n\n群里通知：你获得了店赛第三名。店长私信——明天还有城市联赛要参加。\n\n完成新对局，拿到新名次，认识新朋友。嘿嘿，心里美滋滋。',
  choices:[
    {text:'前往城市联赛', next:'p4_1'}
  ]
},
p3_6_4_3:{
  bg:'interior', label:'第三章', labelSub:'轮候名额',
  speaker:'narration',
  textFn:(s)=>'群里通知：你获得了店赛第' + (s.storeRaceRank||6) + '名。\n\n海底发来私信，说第二名到第四名明天都有事参加不了城市联赛，你如果有兴趣的话，可以以轮候的身份去参加。',
  choices:[
    {text:'欣然同意', next:'p3_6_4_3a'},
    {text:'委婉拒绝', next:'p3_6_4_3b'}
  ]
},
p3_6_4_3a:{
  bg:'ending', label:'第三章·结局三', labelSub:'轮候参赛',
  speaker:'narration', flags:{chapter3Ending:3, leagueQualified:true},
  text:'虽然没能在店赛中证明自己的实力，北方联赛更是高手如云，但是能在更高规格的赛场哪怕参与一下，也一定会增进自己的能力。更何况，李工也会去参赛——这让你更加期待。',
  choices:[
    {text:'前往城市联赛', next:'p4_1'}
  ]
},
p3_6_4_3b:{
  bg:'ending', label:'第三章·结局四', labelSub:'婉拒',
  speaker:'narration', flags:{chapter3Ending:4},
  text:'海底的问题问得你一阵惭愧。你谎称自己也有事无法参加，但突然又想起李工会参加明天的比赛，莫名的有些后悔。',
  choices:[
    {text:'翌日旁观联赛', next:'p4_spectate'}
  ]
},

/* ============================================================
 * P3-6-5 未报名八月店赛
 * ============================================================ */
p3_6_5_1:{
  bg:'exterior', label:'八月店赛', labelSub:'旁观',
  speaker:'narration',
  text:'因为家里临时有事，你没能来现场观看比赛。等你忙完，天已经是傍晚。你忍不住来到俱乐部，恰好赶上第三轮比赛的尾声。',
  next:'p3_6_5_2'
},
p3_6_5_2:{
  bg:'table', speaker:'narration',
  text:'你来到李工的对战桌。跟他对战的，是一个新人。规则争议、观棋不语、Dvd 救场、李工留后手……不出意外，李工拿下大胜。他看见你在围观，喊你一起吃饭庆祝。你和李工一起把角落里悻悻收拾模型的新人也喊上了桌。\n\n席间新人道歉，两人握手言和，相约以后再决。',
  nextFn:(s)=>{
    const e = s.chapter2Ending;
    if(e === 1 || e === 2) return 'p3_6_5_12';
    if(e === 3) return 'p3_6_5_13';
    if(e === 4 && s.ligong >= 10) return 'p3_6_5_14';
    if(e === 4) return 'p3_6_5_15';
    // fallback
    if(s.leagueQualified) return 'p3_6_5_12';
    return 'p3_6_5_15';
  }
},
p3_6_5_12:{
  bg:'ending', label:'第三章·结局一', labelSub:'七月资格',
  speaker:'narration', flags:{chapter3Ending:1, leagueQualified:true},
  text:'酒尽人散，群里通知：李工凭借最后一场的优异表现获得了店赛第一名。\n海底发来私信，说七月份你已经拿过资格，让你记得参加明天的城市联赛。',
  choices:[
    {text:'前往城市联赛', next:'p4_1'}
  ]
},
p3_6_5_13:{
  bg:'interior', speaker:'narration',
  text:'酒尽人散，群里通知：李工获得了店赛第一名。\n海底发来私信，说七月份店赛的第二名到第四名明天都有事参加不了城市联赛，你如果有兴趣的话，可以以轮候的身份去参加。',
  choices:[
    {text:'欣然同意', next:'p3_6_4_3a'},
    {text:'委婉拒绝', next:'p3_6_4_3b'}
  ]
},
p3_6_5_14:{
  bg:'ending', label:'第三章·结局五', labelSub:'为李工加油',
  speaker:'narration', flags:{chapter3Ending:5},
  affinity:{ligong:1},
  text:'酒尽人散，群里通知：李工获得了店赛第一名。\n你跟李工约好了明天去给他加油。',
  choices:[
    {text:'翌日旁观联赛', next:'p4_spectate'}
  ]
},
p3_6_5_15:{
  bg:'night', speaker:'narration',
  text:'酒尽人散，群里通知：李工获得了店赛第一名。\n\n可是，这又怎么样呢……',
  nextFn:(s)=> (s.money >= 2000) ? 'p3_end_precious' : 'p3_end_glance'
},
p3_end_glance:{
  bg:'ending', type:'ENDING',
  title:'大结局一 《走马观花》',
  text:'这两个月下来，你觉得稍微有些走马观花。不过，在和这些朋友们的交流中，你发现——战锤不只有打打杀杀，也有厚重的背景，有对政治辛辣的讽刺，有对模型极致美术的追求。\n\n你开始更加期待今后的日子了。\n\n—— 《走马观花》 ——'
},
p3_end_precious:{
  bg:'night', speaker:'narration',
  text:'这些日子，战锤你玩得并不多，但是谁说人生只有战锤一种东西——至少，你现在攒了不少钱。\n\n路过一段小路，一个佝偻的老者走上前，向你推销手中的戒指。起初你不是很感冒，只想快些走开，可渐渐地，你的目光开始无法从他手中闪耀的戒指上移开。\n你紧了紧领口，口腔有些干燥——这么美丽的戒指，不应该被这么肮脏的手持有，你必须买下它！必须！',
  choices:[
    {text:'买下神秘戒指（耗尽当前资金）', action:'buyMysteriousRing', next:'p3_end_precious2'}
  ]
},
p3_end_precious2:{
  bg:'ending', type:'ENDING',
  title:'大结局二 《My precious！》',
  text:'戒指落入掌心的瞬间，世界似乎安静了一秒。\n\nMy precious……\n\n—— 《My precious！》 ——'
},

/* ============================================================
 * 第四章入口（沿用旧存档的场景名，后续见 chapter4.js）
 * ============================================================ */
p4_1:{
  gpDay:0, flags:{gpRole:'player'},
  bg:'exterior', label:'第四章', labelSub:'城市联赛',
  speaker:'narration',
  text:'城市联赛。\n全称是：战锤40K中国北方地区城市联赛。\n\n与以往的店赛完全不一样——每两桌一个固定裁判，还有主裁判全场巡场。强制战备级涂装，查改装，查翻模，不允许指代，赛前严查军表合法性。全场强制棋钟计时，每一次移动、每一次投骰都没有重来的机会。\n\n这里汇聚的全是圈内经验老道的对手，奖品丰厚，而最诱人也最沉重的赌注，是晋级国际大赛的名额。',
  next:'p4_eve'
},
p4_2:{
  gpDay:1,
  bg:'exterior', speaker:'narration',
  text:'车朝着赛场行驶，你的手反复摩挲着军箱扣带，心脏跳得比往常任何一次约局都重。窗外的街景向后掠过，你暗自告诫自己：不要急躁，每一个决策都要在按下棋钟之前想清楚。\n\n这是 41 千年里一场严肃的征伐——没有悔棋，没有宽恕，骰子掷出的结果、时钟跳动的数字，就是战场上唯一的律令。',
  next:'p4_checkin'
},
p4_spectate:{
  gpDay:1, flags:{gpRole:'staff'},
  bg:'exterior', label:'第四章', labelSub:'旁观席',
  speaker:'narration',
  text:'虽然现场隔离，禁止进入赛场，但是会有焦点桌的大屏幕现场直播和解说。难得能看到强者之战——这会就算是死也会值回票价呀！\n\n你在观众席找了个位置坐下，目光越过玻璃与屏幕，落在那些你认识或不认识的指挥官身上。',
  next:'p4_staff'
},

/* ============================================================
 * 升魔过场（简化版）
 * ============================================================ */
p2_cs_khorne:{
  bg:'bloodbowl', label:'恐虐低语', labelSub:'BLOOD FOR THE BLOOD GOD',
  speaker:'narration',
  pages:[
    '骰盘里回响着三次完美的 12 点——一次又一次的完美冲锋。\n你的血液在耳膜里擂鼓。\n\n你听见有个粗粝的声音说：\n"血——献给血神。头骨——献给王座。"',
    '你可以选择接受这份"赐福"：\n· 之后每次冲锋检定获得 +1 加值\n· 但你的战锤之路会染上血色'
  ],
  choices:[
    {text:'接受赐福（+恐虐）', next:'p2_cs_after', flags:{khorneBlessed:true}, mark:{'cutsceneShown.khorne':true}},
    {text:'拒绝', next:'p2_cs_after', mark:{'cutsceneShown.khorne':true}}
  ]
},
p2_cs_hornedrat:{
  bg:'night', label:'大角鼠的低语', labelSub:'Yes-Yes / Die-Die',
  speaker:'narration',
  pages:[
    '"Yes-yes……Die-die……"\n\n阴影里传来吱吱的碎语。算上今天，你已经第三次在士气检定中掷出 2 点了。大角鼠盯上了你。',
    '如果接受大角鼠的赐福：\n· 之后每次士气检定获得 +1 加值\n· 但世界的秩序会开始扭曲'
  ],
  choices:[
    {text:'接受赐福（+大角鼠）', next:'p2_cs_after', flags:{hornedRatBlessed:true}, mark:{'cutsceneShown.hornedrat':true}},
    {text:'拒绝', next:'p2_cs_after', mark:{'cutsceneShown.hornedrat':true}}
  ]
},
p2_cs_slaneesh:{
  bg:'painting', label:'色孽的低语', labelSub:'再一层……就一层',
  speaker:'narration',
  pages:[
    '你环顾四周——海底、多肉、李工、青嶙……他们中有三个人对你露出了同一种笑。',
    '你桌角的模型开始渗出紫色的晶体。\n"再一层，"有人在你耳边说，"就再一层，就完美了。"\n\n· 之后每场对战的涂装加成翻倍\n· 但你会越来越难停下来'
  ],
  choices:[
    {text:'接受赐福（+色孽）', next:'p2_cs_after', flags:{slaneeshBlessed:true}, mark:{'cutsceneShown.slaneesh':true}},
    {text:'拒绝', next:'p2_cs_after', mark:{'cutsceneShown.slaneesh':true}}
  ]
},
p2_cs_after:{
  bg:'interior', speaker:'narration',
  text:'……你回过神来。桌上的骰子还是那颗骰子，模型还是那具模型。\n只是不知怎的，今天的空气好像多了一丝别样的气味。',
  nextFn:(s)=>getNextDaySceneId()
},

/* ===== ROUTE SELECT ===== */
c1:{
  bg:'interior', label:'活动日', labelSub:'选择你的道路',
  next:'c1_choice',
  text:'几天后，你再次推开俱乐部的门。\n今天是周三活动日，俱乐部比上次热闹了不少。\n对战区有人在激烈地掷骰子，涂装区传来画笔和瓶子碰撞的声响，角落的血碗桌边更是传来一阵欢呼。\n你决定今天——'
},
c1_choice:{
  speaker:null,
  choices:[
    {text:'走向对战区，找人学习40K对战', next:'h1', route:'haidi', hint:'战术与谋略'},
    {text:'走向涂装区，找多肉学涂装', next:'d1', route:'duorou', hint:'色彩与创造'},
    {text:'走向角落，看看那个穿连帽衫的男生在干什么', next:'l1', route:'ligong', hint:'耐心与成长'},
    {text:'再次走向展示墙，盯着那个诡异的模型', next:'s1', route:'slaneesh', hint:'低语与诱惑'},
    {text:'走向血碗桌，看到一个人影在独自摆弄小飞机模型', next:'ss1', route:'ss', hint:'神秘与反常'}
  ]
},

/* ===== HAIDI ROUTE ===== */
h1:{
  bg:'table', label:'海底线', labelSub:'棋逢对手',
  text:'你走向对战区。海底正弯腰调整一座微缩废墟的角度，听到脚步声抬起头。'
},
h2:{
  char:'haidi', expr:'smile', speaker:'haidi',
  text:'"来了？想学对战？"\n他拉过一把椅子，示意你坐下。\n"坐。我先给你讲讲基础规则。"'
},
h3:{
  char:'haidi', expr:'normal', speaker:'haidi',
  text:'"战锤不只是扔骰子。"\n海底翻开一本厚得像砖头的规则书，指尖在密密麻麻的文字上滑过。\n"每一个回合——移动、射击、冲锋、近战——每一步都是决策。你的每一个选择，都在影响战局。"'
},
h4:{
  speaker:'narration', text:'海底讲规则的时候，和平时判若两人。\n专注、认真，偶尔露出狂热的神色，像一个在战场上排兵布阵的将军。\n他拿起两支军队——一支星际战士，一支兽人——在桌上摆开阵型。\n"来，我演示给你看。"'
},
h5:{
  char:'haidi', expr:'normal', speaker:'haidi',
  text:'"你听懂了吗？"\n他放下最后一个模型，抬头看你。'
},
h5_choice:{
  speaker:null,
  choices:[
    {text:'"我大概理解了，能不能再详细说说冲锋规则？"（认真听讲）', next:'h6', affinity:{haidi:2}},
    {text:'"你平时也这么严肃吗？感觉跟平时不一样。"（调侃）', next:'h6b', affinity:{haidi:1}},
    {text:'偷偷瞄了一眼多肉那边的涂装台', next:'h6c', affinity:{duorou:1, haidi:-1}}
  ]
},
h6:{
  char:'haidi', expr:'smile', speaker:'haidi', next:'h7',
  text:'"好问题。"\n海底露出一丝赞许的微笑，重新拿起模型。\n"冲锋阶段，你需要先用测量尺确认距离……"\n他讲解得格外耐心，每一个细节都不厌其烦地重复。'
},
h6b:{
  char:'haidi', expr:'serious', speaker:'haidi', next:'h7',
  text:'海底的手停在半空中，沉默了两秒。\n"……我认真的时候，有什么问题吗？"\n他语气听不出情绪，但耳根似乎微微发红。\n"总之，继续。冲锋阶段——"'
},
h6c:{
  speaker:'narration', next:'h7', text:'你的目光飘向涂装区，多肉正在给一个模型上高光，嘴里哼着小曲。\n"咳。"海底清了清嗓子，声音冷了几度。\n"如果我的讲解不够有趣，你可以随时离开。"'
},
h7:{
  char:'haidi', expr:'normal', speaker:'haidi',
  text:'"理论讲完了，来实战。"\n他把一支简化的军队推到你面前。\n"你用星际战士，我用兽人。第一局，我让你。"'
},
h8:{
  speaker:'narration', text:'第一局你输得很惨。\n你的星际战士被兽人的绿皮潮水淹没，海底的每一波进攻都精准到令人窒息。\n但你注意到——他在关键时刻故意浪费了一轮射击，给了你喘息的机会。\n他嘴上说着"让着你"，实际上每一个操作都在教你。'
},
h9:{
  char:'haidi', expr:'smile', speaker:'haidi',
  text:'"不错。"\n他开始收模型，语气淡淡的。\n"第一次对战能撑到第四回合，比我预期的好。"\n"一般人第二回合就崩了。"'
},
h9_choice:{
  speaker:null,
  choices:[
    {text:'"再来一局！这次我不会输得那么惨！"', next:'h10', affinity:{haidi:2}},
    {text:'"谢谢你……教得很认真。"', next:'h10b', affinity:{haidi:1}},
    {text:'"我觉得我可能不太适合对战……"', next:'h10c', affinity:{haidi:-1}}
  ]
},
h10:{
  char:'haidi', expr:'smile', speaker:'haidi', next:'h_break',
  text:'"这个态度才对。"\n海底重新摆好模型，眼中闪过一丝光亮。\n"再来。这次我不会让了。"'
},
h10b:{
  char:'haidi', expr:'normal', speaker:'haidi', next:'h_break',
  text:'海底手上动作顿了一下，没看你。\n"……不用谢。这是俱乐部的义务。"\n他顿了顿，低声补了一句。\n"不过你学得确实快。"'
},
h10c:{
  char:'haidi', expr:'serious', speaker:'haidi', next:'h_break',
  text:'"……随你。"\n海底面无表情地开始收模型。\n"但如果你因为一局就放弃，那你大概也不适合战锤。"\n"战锤最重要的不是赢，是不放弃。"'
},
h_break:{
  speaker:'narration', text:'对战告一段落，海底去柜台接了个电话。\n你活动了一下坐麻的腿，环顾四周。俱乐部的人比刚才多了——\n对战区另一头，一个端着保温杯的老玩家正站在桌边观战，神态悠闲。\n角落里，一个穿着连帽衫的男生正一个人收拾模型，动作缓慢而沮丧——桌上散落着一堆倒下的星际战士，旁边放着一本摊开的规则书，密密麻麻做满了笔记。\n你又看了看涂装区，多肉还在那里涂模型。'
},
h_break_choice:{
  speaker:null,
  choices:[
    {text:'回到对战桌等海底，继续跟他学', next:'h20', affinity:{haidi:1}, hint:'海底线'},
    {text:'走向角落里那个沮丧的男生', next:'l1', route:'ligong', hint:'李工线'}
  ]
},
h11:{
  speaker:'narration', text:'不知不觉到了傍晚，俱乐部的其他人都陆续离开了。\n涂装区的灯灭了，多肉也挥挥手走了。\n你准备起身告辞，却发现海底还坐在对战区，面前摊着几个未完成的模型和一盒颜料。'
},
h12:{
  char:'haidi', expr:'normal', speaker:'haidi',
  text:'"还没走？"\n他拿起一把小锉刀，开始修整模型的毛边。\n"我一般会待到很晚。晚上安静，适合做模型。"'
},
h12_choice:{
  speaker:null,
  choices:[
    {text:'"我陪你待一会儿，正好看看你怎么做模型。"', next:'h13', affinity:{haidi:2}},
    {text:'"那你注意休息，别太晚了。"', next:'h13b', affinity:{haidi:1}}
  ]
},
h13:{
  speaker:'narration', text:'你拉过一把椅子坐在旁边，看海底细致地修整模型。\n俱乐部的灯只开了一盏，暖黄色的光罩在你们两个人身上。窗外是城市的夜景，远处有车流的声音，但这里很安静。\n海底的手很稳，每一刀都恰到好处。'
},
h14:{
  char:'haidi', expr:'smile', speaker:'haidi',
  text:'"知道我为什么开这个俱乐部吗？"\n他放下锉刀，拿起一个已经完成的模型——一个披着红色披风的星际战士连长。\n"以前我也跟你们一样，是个什么都不懂的新人。是一个老玩家把我带进了战锤的世界。"'
},
h15:{
  char:'haidi', expr:'normal', speaker:'haidi',
  text:'"他跟我说——「战锤不只是游戏，是传承。你学会了，就得教给下一个人。」"\n海底把模型放在桌上，抬头看你。\n"所以我开了这家俱乐部。每一个走进来的人，我都想让他们感受到——"'
},
h16:{
  char:'haidi', expr:'smile', speaker:'haidi',
  text:'"——桌面上这些小人，不只是塑料和颜料。"\n"是你的时间、你的心血、你和朋友们并肩作战的记忆。"\n他微微笑了。\n"所以……欢迎加入。"'
},
h17:{
  speaker:'narration', endingCheck:'haidi', text:'夜深了，你走出俱乐部。\n回头看了一眼，那扇窗户里还亮着灯，海底的剪影映在窗帘上。\n你忽然觉得，这座城市好像没那么冷了。\n→ 前往结局判定'
},
h13b:{
  speaker:'narration', endingCheck:'haidi', text:'你告别后走出俱乐部，在门口回头看了一眼。\n灯光从窗户里透出来，映着海底低头做模型的剪影。\n他似乎对你没有多留一会儿感到一丝失望，但什么也没说。\n→ 前往结局判定'
},

/* ===== HAIDI ROUTE - EXPANDED ===== */
h20:{
  speaker:'narration', text:'几天后，你再次推开了俱乐部的门。\n风铃响起的时候，你看到海底正站在对战桌前，双手撑着桌沿，盯着桌上的阵型发呆。\n听到风铃声，他抬起头——\n看到是你，表情闪过一丝意外。'
},
h21:{
  char:'haidi', expr:'normal', speaker:'haidi',
  text:'"……又来了？"\n他收回目光，语气恢复了平常的淡然。\n"我以为你上次只是随便看看。大部分人第一局被打爆之后，至少要隔一两周才敢再来。"\n他拉过椅子，示意你坐下。\n"既然来了，今天就教你高级部署。"'
},
h22:{
  char:'haidi', expr:'serious', speaker:'haidi',
  text:'"基础规则你已经知道了。今天讲部署阶段。"\n他拿起几个模型，开始在桌上摆阵。\n"很多人觉得部署只是把模型放上去——错。部署是整局比赛的基调。你放在哪里，决定了未来五回合的进攻轴线和防守纵深。"\n他说话的速度越来越快，眼中开始泛起那种你在第一天见过的光。'
},
h23:{
  char:'haidi', expr:'serious', speaker:'haidi',
  text:'"你看这个阵型——"\n他拿起一支星际战士小队，精准地放在桌面的一个高地上。\n"制高点。视野开阔，射击线覆盖整个中路。但同时——"\n他又拿起一支兽人单位，绕到了侧翼。\n"如果你的对手够聪明，他会从侧翼切入。所以你必须在部署时就预判他的预判。"\n他抬头看你，像是在等你回答。'
},
h23_choice:{
  speaker:null,
  choices:[
    {text:'"你平时也是这么投入吗？跟平时完全不一样。"', next:'h24a', affinity:{haidi:2}},
    {text:'"我能试试自己部署一局吗？"', next:'h24b', affinity:{haidi:2}},
    {text:'"你……好像只有在讲战术的时候才会这样。"', next:'h24c', affinity:{haidi:-1}}
  ]
},
h24a:{
  char:'haidi', expr:'serious', speaker:'haidi', next:'h25',
  text:'海底的手停了一下。\n"……投入？"\n他低头看了看自己摆在桌上的阵型——已经摆了大半张桌子，每个模型都精确到毫米。\n"……我可能确实有点投入了。"\n耳根微微发红，但语气没有变化。\n"总之，记住侧翼防守的原则。"'
},
h24b:{
  char:'haidi', expr:'smile', speaker:'haidi', next:'h25',
  text:'海底挑了挑眉，嘴角微微上扬。\n"行。你来部署，我在对面。"\n他退到桌对面，双手抱胸。\n"放吧。我看看你学到了多少。"\n他的目光锐利而专注——不是审视，是期待。'
},
h24c:{
  char:'haidi', expr:'normal', speaker:'haidi', next:'h25',
  text:'海底沉默了两秒，然后低下头继续摆模型。\n"……也许吧。"\n他声音很轻，像是在自言自语。\n"只有在棋盘上的时候，事情才是黑白分明的。该进攻就进攻，该撤退就撤退。没有含糊。"\n他顿了顿。\n"不像有些人，来了又不来劲。"\n他没再看你。之后的部署教学，他的语气比之前冷淡了不少。'
},
h25:{
  speaker:'narration', text:'你尝试自己部署，海底在对面挑毛病。\n"这个位置太靠前了。""你的反坦克武器呢？忘了？""这个侧翼谁来守——空气吗？"\n他的批评精准而密集，但你能听出来——每一句都是在教你。\n部署完毕后，你们打了一局。\n这次他没有让着你。'
},
h26:{
  char:'haidi', expr:'smile', speaker:'haidi',
  text:'"你输了。"\n他收起最后倒下的模型，语气淡淡的。\n"但你撑到了第五回合。上次你第四回合就崩了。"\n"部署有进步。但你的临场应变还是太慢——第三回合你犹豫了，如果当机立断，结果可能不一样。"\n他抬头看你，目光比平时柔和了一点。\n"……不差。"'
},
h27:{
  speaker:'narration', text:'这时，俱乐部门被推开了。\n一个戴着棒球帽的男人走进来，身后还跟着一个朋友。\n"海底！在不在？上次输给你不服，今天再打一局！"\n海底的表情瞬间变了——不是平时教你时的认真，是另一种东西。像猎手看到了猎物。\n"来了。"\n他转头看了你一眼。\n"你坐这儿看。学着点。"'
},
h28:{
  speaker:'narration', text:'你坐在旁边，看海底和别人对战。\n这跟你经历过的完全不同。\n他的每一步都快而准，不给对手任何喘息的机会。部署阶段就已经布好了三步陷阱，对手到第三回合才发现自己已经陷进去了。\n第四回合，对手投降。\n整个过程不到二十分钟。\n海底收模型的时候，表情很平静——像只是做了一件很普通的事。\n但他抬头看你的时候，目光里有一丝不易察觉的……等待。'
},
h28_choice:{
  speaker:null,
  choices:[
    {text:'小声说了一句"……好帅"。', next:'h29a', affinity:{haidi:3}},
    {text:'"教教我怎么打出那种陷阱部署！"', next:'h29b', affinity:{haidi:2}},
    {text:'拿起手机看了看时间，没怎么在意。', next:'h29c', affinity:{haidi:-1}}
  ]
},
h29a:{
  char:'haidi', expr:'serious', speaker:'haidi', next:'h30',
  text:'海底接水的动作僵住了。\n空气安静了三秒。\n"……你说什么？"\n他的语气平静得不正常，但你注意到他的耳尖红了——这次不是微红，是明显地红。\n"……我没听清。你再说一遍。"\n你知道他听清了。\n"……算了。别说了。喝水。"\n他把水推回来，自己拿起另一瓶，拧了半天没拧开。'
},
h29b:{
  char:'haidi', expr:'smile', speaker:'haidi', next:'h30',
  text:'"想学？"\n海底的嘴角勾起一个弧度——不是平时的淡然微笑，是一种带了几分锐意的笑。\n"可以。但那种部署不是教你就能学会的——需要你自己打几百局，摔几百次跟头。"\n他拿起一个模型，在手里转了转。\n"不过你可以从今天开始。来，我给你讲讲陷阱部署的基本原理。"'
},
h29c:{
  char:'haidi', expr:'normal', speaker:'haidi', next:'h30',
  text:'海底收模型的手停了一下，看了你一眼。\n你正低头看手机。\n"……嗯。"\n他独自把模型一个一个放回盒子，动作比平时慢。\n收拾完之后，他没再跟你说话，只是靠在桌边看着窗外。\n你收起手机的时候，发现他已经不等你了。'
},
h30:{
  speaker:'narration', text:'对手走了之后，对战区安静了下来。\n海底开始收拾桌面，动作慢悠悠的。你注意到他把那个披着红色披风的星际战士连长单独放进了盒子里——特别小心。\n"对了。"他头也不抬地说。\n"你有没有想过——我为什么叫海底？"\n他放下模型，靠在桌边。'
},
h31:{
  char:'haidi', expr:'normal', speaker:'haidi',
  text:'"不是真名。是以前一起打战锤的人起的。"\n他看着桌面，目光像是在透过模型看到更远的地方。\n"他说我这个人，表面上看起来很深——像海底一样。但实际上，谁也看不到底。"\n"好话是说我城府深。坏话是说我太会藏。"'
},
h31_choice:{
  speaker:null,
  choices:[
    {text:'"名字而已，有什么好说的。"（不感兴趣）', next:'h32a', affinity:{haidi:-1}},
    {text:'"我觉得你不需要藏。你已经很真实了。"', next:'h32b', affinity:{haidi:3}},
    {text:'"……所以你才开这家俱乐部？给人一个不需要藏的地方？"', next:'h32c', affinity:{haidi:2}}
  ]
},
h32a:{
  char:'haidi', expr:'normal', speaker:'haidi', next:'h33',
  text:'海底看了你一眼，嘴角微微抽了一下。\n"……是吗。"\n他拿起模型，转了一下，又放下。\n"行。不说了。"\n他沉默了很长一段时间，气氛变得有些尴尬。\n"你可以走了。今天差不多了。"'
},
h32b:{
  char:'haidi', expr:'serious', speaker:'haidi', next:'h33',
  text:'海底的表情变了——非常微妙的变化。眉头松了一点，眼神里某种戒备降了一层。\n他沉默了很久。\n"……你认识我才几天。"\n语气不像是在反驳，更像是在提醒自己。\n"不过……谢谢。"\n他说这两个字的时候声音很低，低到你差点没听清。'
},
h32c:{
  char:'haidi', expr:'smile', speaker:'haidi', next:'h33',
  text:'海底愣了一下，然后笑了——不是社交性的笑，是真心的、带着一点自嘲的笑。\n"……你这个人啊。"\n他摇了摇头。\n"教了这么多人，你是第一个猜到这个的。"\n"没错。我就是想给人一个地方。不用伪装，不用藏。在棋盘上，你是什么样就是什么样。"\n他看了你一眼。\n"看来你比我以为的更懂我。"'
},
h33:{
  speaker:'narration', text:'阳光从窗户移到了另一个角度，时间在不知不觉中流逝。\n你们聊了很多——不只是战术，还有他开俱乐部的经历、以前一起打战锤的老朋友、他最得意的一场逆转胜。\n他说这些的时候，眼神比平时柔和了许多。不像那个一上桌就变了个人的"海底"，更像是一个普通人——在跟一个他信任的人聊天。\n你忽然意识到，不知从什么时候起，他对你说话不再用那种疏离的平淡语气了。'
},
h34:{
  char:'haidi', expr:'smile', speaker:'haidi',
  text:'"不知不觉就这个点了。"\n他看了一眼窗外的天色——已经从下午变成了傍晚。\n"其他人应该快走了。"\n他收拾桌面，把模型盒摞在一起。动作很自然，像做过千百次。\n"你要走了？还是——"\n他顿了一下。\n"我晚上还要做几个模型。如果你不急的话……可以看看。"'
},
h34_choice:{
  speaker:null,
  choices:[
    {text:'"好啊，我正好想看看你怎么做模型。"', next:'h11', affinity:{haidi:2}},
    {text:'"那你别太晚。我先走了，明天见。"', next:'h13b', affinity:{haidi:1}}
  ]
},

/* ===== DUOROU ROUTE ===== */
d1:{
  bg:'painting', label:'多肉线', labelSub:'色彩交融',
  text:'你走向涂装区。多肉正低头给一个星际战士的头盔上色，笔尖稳定得像机械臂。\n听到脚步声，他猛地抬起头。'
},
d2:{
  char:'duorou', expr:'happy', speaker:'duorou',
  text:'"呀！你来了！"\n他兴奋地挥舞画笔——几滴蓝色颜料飞溅到桌面上。\n"想学涂装？太好了太好了！快坐快坐！"'
},
d3:{
  char:'duorou', expr:'normal', speaker:'duorou',
  text:'"涂装是战锤的灵魂！"\n他郑重地把一支画笔塞到你手里，又推过来一个小人。\n"一个涂得好的模型，能讲故事。你看这个——"\n他举起自己正在涂的星际战士，头盔的蓝色在灯光下泛着金属光泽。'
},
d4:{
  char:'duorou', expr:'happy', speaker:'duorou',
  text:'"底色、阴影、高光、细节——四步走！"\n他掰着手指数，像在背口诀。\n"来来来，先从底色开始。你手握笔的地方很重要，不能太紧也不能太松……"\n他走到你身后，握住你的手调整姿势。'
},
d5:{
  speaker:'narration', text:'多肉的手干燥而温暖，他耐心地引导你的笔触。\n"对，就是这个力度。别急，慢慢来……"\n你第一次在微缩模型上涂下颜色，虽然歪歪扭扭，但确实是你自己画的。'
},
d6:{
  char:'duorou', expr:'happy', speaker:'duorou',
  text:'"不错嘛！第一次涂成这样已经很好了！"\n他拍了拍你的肩膀，忽然凑近看你的脸。\n"不过你脸上好像沾到颜料了——"\n他伸手想帮你擦，手上的画笔却又不小心在你脸上画了一道。'
},
d7:{
  char:'duorou', expr:'normal', speaker:'duorou',
  text:'"啊！！对不起对不起！"\n他手忙脚乱地找纸巾，越擦越花。\n"完了完了，把你脸当画布了……"'
},
d7_choice:{
  speaker:null,
  choices:[
    {text:'拿起画笔，在自己脸上也画了一道，"现在我们配对了。"', next:'d8', affinity:{duorou:3}},
    {text:'轻轻帮他擦掉手上的颜料，"没事，我帮你擦。"', next:'d8b', affinity:{duorou:2}},
    {text:'"沾上了就沾上了，别大惊小怪的。"', next:'d8c', affinity:{duorou:-1}}
  ]
},
d8:{
  char:'duorou', expr:'happy', speaker:'duorou', next:'d9',
  text:'多肉愣了一秒，然后爆发出一阵大笑。\n"哈哈哈哈哈！你也太逗了！"\n他笑得弯下腰，眼角泛出泪花。\n"好吧好吧，我们是颜料搭子了！"'
},
d8b:{
  char:'duorou', expr:'normal', speaker:'duorou', next:'d9',
  text:'多肉的动作僵住了，耳朵微微发红。\n"……谢、谢谢。"\n他低下头，声音变小了。\n"你……手还挺温柔的。"'
},
d8c:{
  char:'duorou', expr:'normal', speaker:'duorou', next:'d9',
  text:'多肉的笑容僵在脸上。\n"……哦。好吧。"\n他默默抽出纸巾自己擦了擦，没有再递给你。\n之后的涂装，他没怎么说话。'
},
d9:{
  speaker:'narration', text:'下午的时光在颜料和聊天中飞速流逝。\n你完成了第一个涂装模型——虽然比多肉的差远了，但他说"有自己的味道"。\n多肉靠在椅背上，手里转着画笔，忽然看你。'
},
d10:{
  char:'duorou', expr:'normal', speaker:'duorou',
  text:'"我跟你说个事。"\n他语气认真起来，收起了嬉皮笑脸。\n"下个月有个区域涂装比赛——双人的。就是两个人合作完成一件作品。"'
},
d11:{
  char:'duorou', expr:'happy', speaker:'duorou',
  text:'"我觉得你有天赋。真的！"\n他双手撑在桌上，凑近你。\n"虽然你现在涂得还一般，但你学得很快——而且你的配色感觉很好！"\n"要不要和我组队参加？"'
},
d11_choice:{
  speaker:null,
  choices:[
    {text:'"好！我们一起拿冠军！"', next:'d12', affinity:{duorou:2}},
    {text:'"我水平够吗？别拖你后腿……"', next:'d12b', affinity:{duorou:1}},
    {text:'"可以是可以，你别嫌我菜就行。"', next:'d12', affinity:{duorou:2}}
  ]
},
d12:{
  char:'duorou', expr:'happy', speaker:'duorou', next:'d13',
  text:'"太好了！！"\n多肉一拳锤在桌上，颜料瓶晃了晃。\n"从明天开始特训！我教你所有的独门秘技——干刷法、渍洗法、点睛法，全都教给你！"\n"我们一定能赢！"'
},
d12b:{
  char:'duorou', expr:'normal', speaker:'duorou', next:'d13',
  text:'"说什么呢！"\n多肉拍了一下你的手臂。\n"我选你当然是因为我觉得你行。"\n"而且比赛最重要的不是赢，是一起做一件作品。这多有意义啊！"'
},
d13:{
  speaker:'narration', text:'多肉开始给你讲他的涂装理念——每个模型都有自己的故事，颜料是给它们注入灵魂的方式。\n他说着说着就兴奋起来，拿起一个又一个模型给你看，从配色讲到涂法，从涂法讲到阵营背景故事。\n他的眼睛在灯光下闪闪发亮，像两颗被打磨到完美的高光。'
},
d14:{
  char:'duorou', expr:'happy', speaker:'duorou', next:'d20',
  text:'"所以！约好了！"\n他伸出手，和你击掌。\n"从明天开始，达米拉多战锤俱乐部涂装特训——启动！"\n"我们的作品，一定要让评委眼前一亮！"'
},
d15:{
  speaker:'narration', endingCheck:'duorou', text:'离开俱乐部的时候，天已经黑了。\n多肉在门口冲你挥手，马尾辫在路灯下晃来晃去。\n"明天见！别忘了带围裙——不带你肯定会后悔的！"\n你笑着点了点头。\n忽然觉得，明天值得期待。\n→ 前往结局判定'
},

/* ===== DUOROU ROUTE - EXPANDED ===== */
d20:{
  speaker:'narration', text:'接下来的两周，你和多肉开始了密集的涂装特训。\n每天放学下班，你都会来俱乐部，坐在涂装区的固定位置。多肉早就给你摆好了颜料、画笔和一个新的防切割垫——上面用马克笔画了个笑脸，写着你的名字。\n"这是你的专属位置！"他说。'
},
d21:{
  char:'duorou', expr:'normal', speaker:'duorou',
  text:'"今天教干刷法。"\n多肉拿起一支旧画笔——笔毛已经分叉了，但被他用得得心应手。\n"干刷就是蘸一点点颜料，在纸巾上蹭掉大部分，然后轻轻扫在模型凸起的地方。"\n他演示了一遍——银色的金属质感在模型边缘浮现，像老旧的盔甲。\n"看到了吗？效果全在手上——力度要轻，像……像摸猫一样。"'
},
d22:{
  char:'duorou', expr:'happy', speaker:'duorou',
  text:'"来试试！"\n他把画笔递给你，然后自然地走到你身后。\n"手腕放松——不是用手指动，是用手腕。"\n他的手覆上来，调整你的握笔角度。\n"对，就是这样……再轻一点……"\n他的呼吸在你耳边，温热的，带着丙烯颜料和橘子汽水的味道。'
},
d22_choice:{
  speaker:null,
  choices:[
    {text:'专注地跟着他的引导画，没有说话。', next:'d23a', affinity:{duorou:2}},
    {text:'"你……可以不用站这么近。"（害羞）', next:'d23b', affinity:{duorou:3}},
    {text:'"你能不能站远点，太挤了。"', next:'d23c', affinity:{duorou:-1}}
  ]
},
d23a:{
  char:'duorou', expr:'normal', speaker:'duorou', next:'d24',
  text:'你们安静地画了一会儿。\n多肉的手慢慢从你的手上移开了——但没有退后。他就站在你身后，偶尔低头看你画的地方，偶尔说一句"对，就是那里"。\n阳光从窗户斜照进来，把你们的影子投在桌面上，交叠在一起。\n"……你学得真快。"他的声音比平时轻。'
},
d23b:{
  char:'duorou', expr:'normal', speaker:'duorou', next:'d24',
  text:'多肉像被电了一样弹开，脸红到脖子。\n"对、对不起！我习惯了——教人的时候会站近——不是故意的——"\n他退到两步之外，手不知道往哪放。\n"……不过你画得很好。真的。"\n他偷偷看了你一眼，又迅速把目光移到模型上。\n"继续继续。我在旁边看着就好。"'
},
d23c:{
  char:'duorou', expr:'normal', speaker:'duorou', next:'d24',
  text:'多肉像被电了一样弹开，退到两步之外。\n"对、对不起。我习惯了——"\n他声音小了很多，拿起自己的画笔，专心盯着模型。\n之后你们各自画各自的，他没再主动靠近。'
},
d24:{
  speaker:'narration', text:'某天下午，多肉突然放下画笔，从包里掏出一本旧旧的速写本。\n封面磨得发白，边角卷起了毛边，显然被翻过无数遍。\n"给你看个东西。"他翻开第一页。'
},
d25:{
  char:'duorou', expr:'normal', speaker:'duorou',
  text:'速写本里画满了模型设计图——不是官方涂装方案的临摹，而是他自己设计的原创场景。\n废墟中的星际战士背靠背战斗、兽人 Warboss 站在山丘上挥旗、一队泰伦虫族在月光下潜伏……\n每一页都有详细的色彩标注和比例计算，笔触虽然青涩，但创意惊人。\n"这些都是我打了几年战锤之后自己设计的。"\n他声音有点紧张。\n"……别笑我啊。"'
},
d25_choice:{
  speaker:null,
  choices:[
    {text:'"画得一般吧，比例不太对。"', next:'d26a', affinity:{duorou:-1}},
    {text:'"你画的角色里……有一个好像你。"', next:'d26b', affinity:{duorou:3}},
    {text:'"你有没有想过做美术相关的工作？"', next:'d26c', affinity:{duorou:2}}
  ]
},
d26a:{
  char:'duorou', expr:'normal', speaker:'duorou', next:'d27',
  text:'多肉的笑容消失了一瞬。\n"……比例不对？哪里不对？"\n他低头看了看自己的画，手指摩挲着纸页边缘。\n"也许你说得对。我毕竟没学过……"\n他合上速写本，声音有点闷。\n"算了，不看了。继续涂装吧。"'
},
d26b:{
  char:'duorou', expr:'normal', speaker:'duorou', next:'d27',
  text:'多肉愣住了，低头看了看自己画里的角色——一个扎着马尾辫、笑得很灿烂的涂装师。\n"……哪里像了。我哪有那么帅。"\n他合上速写本，但嘴角压不住地上扬。\n"……不过你眼光不错。"\n声音很轻，像是不想让你听到。'
},
d26c:{
  char:'duorou', expr:'normal', speaker:'duorou', next:'d27',
  text:'多肉安静了一会儿——这是你第一次看到他安静这么久。\n"……做美术。"\n他重复了一遍，像是在咀嚼这两个字。\n"我爸说做美术没前途。让我好好上班。涂装只是「打发时间的爱好」。"\n他低头翻着速写本，指尖摩挲着纸页。\n"但我觉得……给模型注入灵魂这件事，比上班有意义多了。"'
},
d27:{
  speaker:'narration', text:'特训进入第三周，你们开始合力制作参赛作品——一座微缩战场废墟。\n多肉负责场景搭建和干刷金属质感，你负责人物涂装和细节点睛。配合越来越默契，有时候他递颜料的时候你刚好伸手，不需要说话。\n但有一天，他卡住了。'
},
d28:{
  char:'duorou', expr:'normal', speaker:'duorou',
  text:'"……不对。又不对。"\n多肉放下画笔，盯着废墟中央的一个模型——一个跪在碎石中的星际战士。\n他试着给盔甲做锈蚀效果，但渍洗颜料涂上去总是不均匀，看起来像脏污而不是锈迹。\n"已经试了五遍了。"他揉了揉眼睛，声音疲惫。\n"……我是不是不行啊。"'
},
d28_choice:{
  speaker:null,
  choices:[
    {text:'"你试五遍了都不行，要不要换个简单的？"', next:'d29a', affinity:{duorou:-1}},
    {text:'"你已经盯了一个小时了，休息一下吧。"', next:'d29b', affinity:{duorou:2}},
    {text:'"我帮你调色，你来画。我们配合。"', next:'d29c', affinity:{duorou:3}}
  ]
},
d29a:{
  char:'duorou', expr:'normal', speaker:'duorou', next:'d30',
  text:'多肉的手停住了。\n"……换个简单的？"\n他放下画笔，声音很轻。\n"也许你说得对。这个对我来说确实太难了。"\n他盯着那个涂了五遍都没成功的模型，沉默了好一会儿。\n"……我自己再试试吧。你不用陪我了。"'
},
d29b:{
  char:'duorou', expr:'normal', speaker:'duorou', next:'d30',
  text:'"休息……好吧。"\n多肉放下画笔，靠在椅背上。\n安静了一会儿，他忽然说：\n"你知道吗，我每次做不出效果的时候就会很焦虑。然后就会想——是不是我不够好。"\n他看着天花板，声音很小。\n"……但你在旁边我就不那么焦虑了。不知道为什么。"\n他侧过头看你，露出一个有点不好意思的笑。'
},
d29c:{
  char:'duorou', expr:'normal', speaker:'duorou', next:'d30',
  text:'多肉的手停在半空，然后缓缓放下了画笔。\n"……好。"\n他声音有点闷。\n你调好颜料递给他，他接过去开始画——手比之前稳了。锈蚀效果在他笔下慢慢浮现，比前五次都好。\n画到一半，他忽然停下。\n"……谢谢。"\n他没看你，但声音里有一种很轻的、不太像平时的东西。\n"不是谢调色。是谢你一直在。"'
},
d30:{
  speaker:'narration', text:'那天特训结束的时候，已经快九点了。俱乐部只剩你们两个人。\n多肉在收拾桌面，把颜料盖一个一个拧回去。你注意到他今天格外安静——不是不开心那种安静，是某种很专注的、像在想事情的安静。'
},
d31:{
  char:'duorou', expr:'normal', speaker:'duorou',
  text:'"喂。"\n他放下最后一个颜料瓶，没有看你。\n"你知道我为什么那么喜欢涂装吗？"\n他拿起一个已经完成的模型——就是第一天你涂的那个歪歪扭扭的星际战士。\n"这是你涂的第一个。我一直留着。"'
},
d32:{
  char:'duorou', expr:'normal', speaker:'duorou',
  text:'"小时候我家里没什么钱，买不起模型。我就用橡皮擦刻小人，用水彩笔涂颜色。"\n他把那个歪歪扭扭的模型放在灯光下。\n"后来存了很久的零花钱买了第一个模型——涂得稀烂。但我那个晚上开心得睡不着。"\n"从那以后我就知道了——颜料是给东西注入灵魂的方式。你给它颜色，它就活了。"'
},
d32_choice:{
  speaker:null,
  choices:[
    {text:'"灵魂什么的，你想太多了。"', next:'d33a', affinity:{duorou:-1}},
    {text:'"……你也是这样给身边的人注入灵魂的吗？"', next:'d33b', affinity:{duorou:3}},
    {text:'安静地继续画，偶尔看他一眼。', next:'d33c', affinity:{duorou:2}}
  ]
},
d33a:{
  char:'duorou', expr:'normal', speaker:'duorou', next:'d34',
  text:'多肉安静了下来。\n"……想太多吗。也许吧。"\n他拿起画笔，但没有画，只是盯着模型。\n"我知道有些人觉得涂装就是上色。随便涂涂就行。"\n他没有看你，声音比平时低了很多。\n"但我不那么想。我做不到不那么想。"\n他低下头。\n"……算了。你说得对。别想了。继续画吧。"'
},
d33b:{
  char:'duorou', expr:'normal', speaker:'duorou', next:'d34',
  text:'多肉的动作停住了。\n他张了张嘴，又合上。重复了两次。\n"……你这个人，说话怎么总是——"\n他低下头，耳根红了。但嘴角在笑。\n"……也许吧。也许你是第一个被我注入灵魂的人。"\n说完自己先愣住了，赶紧拿画笔挡住脸。\n"不是那个意思！我是说——算了不说了！"'
},
d33c:{
  char:'duorou', expr:'normal', speaker:'duorou', next:'d34',
  text:'你没有说话，只是继续低头画。\n过了很久，多肉也重新拿起画笔。\n偶尔抬头的时候，你会碰到他的目光——他每次都迅速移开，然后又偷偷看回来。\n涂装区只有画笔碰触模型的细微声响，和窗外远远的车流声。\n安静得刚刚好。'
},
d34:{
  char:'duorou', expr:'normal', speaker:'duorou',
  text:'"对了——"\n他放下画笔，从包里掏出一个小盒子，犹豫了一下递给你。\n"给你的。别嫌弃。"\n盒子里是一个巴掌大的微缩模型——一个小人坐在废墟的台阶上，手里拿着一把画笔，旁边放着颜料瓶。\n涂装非常精细，连颜料瓶上的标签都画了字。\n"……你来了之后，我画东西比以前开心多了。就想……画一个送你。"\n他的耳朵红透了。'
},
d35:{
  speaker:'narration', next:'d15', text:'你接过那个小人，翻来覆去看了很久。\n每一个细节都藏着心意——小人脚边有一支歪歪扭扭的画笔，跟你第一天涂装时用的那支一模一样。小人旁边还放着一杯奶茶，杯子上写着很小的字："谢谢你来了。"\n你抬起头，多肉已经转过身去假装收拾颜料了。但他的马尾辫在轻轻晃——因为他在偷笑。\n比赛还有一周。你想，也许这个作品会是你做过最好的。'
},

/* 周师傅和忽悠的高完整度剧情作为随机事件触发
   在序章推进中随机出现，不改变好感度，不锁定路线 */

/* ===== RANDOM ENCOUNTERS ===== */
re_zhou1:{
  bg:'table',
  next:'re_zhou1b',
  char:'zhou', expr:'smile', speaker:'zhou', charPos:'center',
  pages:[
    '正当你四处张望的时候，一个端保温杯的男人经过你身边，停下来笑了笑。',
    '"新来的？"他朝你举了举保温杯，杯子上贴着"战锤40K"的贴纸。\n"刚来不用着急，慢慢熟悉就好。战锤这个东西啊，越玩越有意思。"'
  ]
},
re_zhou1b:{
  bg:'table',
  zhou:true,
  char:'zhou', expr:'smile', speaker:'zhou',
  pages:[
    '周师傅往对战区走了两步，又回过头来。\n"对了——周三和周六人最多。你要是想找人对战，那两天来准没错。"',
    '他晃了晃手里的保温杯，语气温和但认真。\n"刚入门的话，别急着跟老手打。先从500分小队战开始，慢慢加。我也是这么过来的。"\n说完他冲你点了点头，悠悠地走回对战区。'
  ],
  choices:[
    {text:'"谢谢周师傅！我记住了。"', next:'re_zhou_outro'},
    {text:'"有机会一定找你学两局。"', next:'re_zhou_outro'},
    {text:'微笑点头示意', next:'re_zhou_outro'}
  ]
},
re_zhou2b:{
  bg:'table',
  zhou:true,
  char:'zhou', expr:'smile', speaker:'zhou',
  pages:[
    '周师傅看着展示墙，目光在几个模型之间来回移动。\n"你看这个死灵族的涂装——荧光绿的效果是用多层渐变做的，不是一笔涂上去的。"\n他转头看了你一眼，笑了笑。',
    '"其实战锤最值钱的不是模型，是花在它上面的时间。你要是有耐心，以后也能涂出这样的作品。"\n他举起保温杯喝了一口，杯底微微磕了一下杯盖。\n"行了，不打扰你了。慢慢看。"'
  ],
  choices:[
    {text:'"受教了，以后多来请教。"', next:'re_zhou_outro'},
    {text:'"确实很厉害……我也想像这样。"', next:'re_zhou_outro'},
    {text:'笑着点了点头', next:'re_zhou_outro'}
  ]
},
re_zhou_outro:{
  bg:'table',
  encounterOutro:true,
  speaker:'narration',
  text:'周师傅冲你笑了笑，端着保温杯悠悠地走回了对战区。\n你看着他的背影，觉得这个人温和得像一杯温度刚刚好的热茶——\n以后有机会，一定要找他学两局。'
},
re_zhou2:{
  bg:'table',
  next:'re_zhou2b',
  char:'zhou', expr:'smile', speaker:'zhou',
  pages:[
    '你在展示墙边驻足，身后传来一个温和的声音。\n"这个涂装很不错吧？"周师傅不知什么时候站到了你旁边，手里的保温杯冒着热气。',
    '"作者是个老玩家，去年比赛拿过奖。你要是感兴趣，以后也可以试试参加比赛。"\n他抿了一口茶。\n"俱乐部虽然没有正式教练，但大家都愿意互相教。有什么不懂的，问谁都行。"'
  ]
},
re_zhou2b:{
  bg:'table',
  zhou:true,
  char:'zhou', expr:'smile', speaker:'zhou',
  pages:[
    '周师傅看着展示墙，目光在几个模型之间来回移动。\n"你看这个死灵族的涂装——荧光绿的效果是用多层渐变做的，不是一笔涂上去的。"\n他转头看了你一眼，笑了笑。',
    '"其实战锤最值钱的不是模型，是花在它上面的时间。你要是有耐心，以后也能涂出这样的作品。"\n他举起保温杯喝了一口，杯底微微磕了一下杯盖。\n"行了，不打扰你了。慢慢看。"'
  ],
  choices:[
    {text:'"受教了，以后多来请教。"', next:'re_zhou_outro'},
    {text:'"确实很厉害……我也想像这样。"', next:'re_zhou_outro'},
    {text:'笑着点了点头', next:'re_zhou_outro'}
  ]
},

re_huyou1:{
  bg:'bloodbowl',
  next:'re_huyou1b',
  char:'huyou', expr:'grin', speaker:'huyou',
  pages:[
    '角落的血碗桌那边突然爆发出一阵震天的吼声——\n"哈哈哈哈！暴击！看到没有！"\n你转头看去，一个壮硕的男人正拍着桌子大笑，身上的红色球衣印着"77"号。',
    '对面的玩家苦笑着收模型，他拍了拍对方的肩（差点把人拍趴下）。\n他似乎注意到了你的目光，冲你咧嘴一笑，竖起大拇指。\n你没过去搭话，但他的热情确实感染了你。'
  ]
},
re_huyou1b:{
  bg:'bloodbowl',
  huyou:true,
  char:'huyou', expr:'grin', speaker:'huyou',
  pages:[
    '忽悠又掷了一轮骰子，这次他的球员被对面放倒了。\n他愣了一下，然后笑得更大声了。\n"哈哈哈！好球！这才有意思！"\n他拍了拍桌子，差点把骰子弹飞。',
    '"知道血碗最好玩的是什么吗？不是赢——是骰子翻脸不认人的时候！"\n他重新摆好球员，头也不抬地对你喊道：\n"下次来直接坐我对面！新手优先——我先让你三回合！"'
  ],
  choices:[
    {text:'"好！下次一定来！"', next:'re_huyou_outro'},
    {text:'忍不住笑了一声', next:'re_huyou_outro'},
    {text:'默默记下了这个名字', next:'re_huyou_outro'}
  ]
},
re_huyou2b:{
  bg:'interior',
  huyou:true,
  char:'huyou', expr:'normal', speaker:'huyou',
  pages:[
    '忽悠坐下之后难得安静了几秒，低头整理被他拍乱的骰子盒。\n然后他忽然抬头看你，表情比刚才认真了一些。\n"其实球场上最重要的不是力气——是判断。什么时候冲，什么时候退——"',
    '他做了个手势，像是在球场上指挥。\n"不过这些你得自己打几百局才能体会。跟你说太多也没用。"\n他咧嘴一笑。"下次你来，我教你怎么选首发阵容。"'
  ],
  choices:[
    {text:'"血碗听起来确实有意思。"', next:'re_huyou_outro'},
    {text:'"下次一定来坐你对面的位置。"', next:'re_huyou_outro'},
    {text:'冲他笑了笑', next:'re_huyou_outro'}
  ]
},
re_huyou_outro:{
  bg:'bloodbowl',
  encounterOutro:true,
  speaker:'narration',
  text:'忽悠大笑着拍了拍桌子，转身又投入了新的一局。\n血碗桌那边再次响起骰子的碰撞声和他的吼声——整个俱乐部都被他的热情带得热闹了几分。\n你笑了笑，也许下次真的可以来坐他对面试试。',
},
re_huyou2:{
  bg:'interior',
  next:'re_huyou2b',
  char:'huyou', expr:'grin', speaker:'huyou',
  pages:[
    '俱乐部里忽然响起一阵惊呼。你抬头看去——血碗桌那边，一个穿红色球衣的壮汉正单手把一个被撞飞的模型接住，然后大笑着放回桌上。\n"别紧张！模型没坏！我手快！"',
    '他注意到周围的目光，挠了挠后脑勺。\n"呃……不好意思，太激动了。大家继续，继续。"\n你忍不住笑了一下——这个人还挺有意思的。'
  ]
},
re_huyou2b:{
  bg:'interior',
  huyou:true,
  char:'huyou', expr:'normal', speaker:'huyou',
  pages:[
    '忽悠坐下之后难得安静了几秒，低头整理被他拍乱的骰子盒。\n然后他忽然抬头看你，表情比刚才认真了一些。\n"其实球场上最重要的不是力气——是判断。什么时候冲，什么时候退——"',
    '他做了个手势，像是在球场上指挥。\n"不过这些你得自己打几百局才能体会。跟你说太多也没用。"\n他咧嘴一笑。"下次你来，我教你怎么选首发阵容。"'
  ],
  choices:[
    {text:'"血碗听起来确实有意思。"', next:'re_huyou_outro'},
    {text:'"下次一定来坐你对面的位置。"', next:'re_huyou_outro'},
    {text:'冲他笑了笑', next:'re_huyou_outro'}
  ]
},
re_tan1:{
  bg:'table',
  next:'re_tan1b',
  char:'tan', expr:'smile', speaker:'tan',
  pages:[
    '对战区那边，一个人正弯腰调整桌面的地形，动作十分娴熟。他抬头看到你在看，冲你点了点头。\n"新人？"他指了指桌上的两支军队。"HH和40K我都打，11版规则也熟。"',
    '说完他低头扫了一眼刚摆好的地形，眉头微皱——\n"你这绝对不行……"他自言自语地拔掉一棵塑料树，换了个位置。"——刚才那个位置，要阻挡射手线的。"',
    '然后他拍了拍手，冲你点了点头。"有空可以切磋切磋。"留给你一个淡定的背影。'
  ]
},
re_tan1b:{
  bg:'table',
  tan:true,
  char:'tan', expr:'smile', speaker:'tan',
  pages:[
    '谭老师退后一步打量整体布局，掏出手机拍了一张照片。\n"战锤这个游戏，最好玩的地方不是操作——是有时候你部署对了，对面的阵容和你的预判一模一样，那种感觉就跟你猜中了彩票号码似的。"',
    '他收起手机，扫了一眼你正要开口的表情——\n"你肯定想说"运气也是实力的一部分"对吧？',
    '他摆了摆手。"你这绝对不行——运气是骗人的。概率才是真的。11版的命中表我背得比你身份证号熟。"',
    '然后他笑了一下，语气缓了缓。"俱乐部每周三有教学时间，规则书太重了别自己啃。来问我就行。"'
  ],
  choices:[
    {text:'"太好了，那我就不客气了。"', next:'re_tan_outro'},
    {text:'"谭老师真的很专业啊。"', next:'re_tan_outro'},
    {text:'点头记下周三的安排', next:'re_tan_outro'}
  ]
},
re_tan2b:{
  bg:'table',
  tan:true,
  char:'tan', expr:'smile', speaker:'tan',
  pages:[
    '谭老师讲到一半，忽然从包里翻出一本翻得起了毛边的规则书。\n"11版改了几个关键地方——突击阶段的先后手判定、士气的结算是即时生效的——这些等你入门了再细说。"',
    '他把书翻到某一页，指给你看了一眼，上面用荧光笔做了密密麻麻的标记。\n"有兴趣的话，我可以先给你一份新手速查表。我打印了好几份，就放在柜台那边。"'
  ],
  choices:[
    {text:'"那就麻烦谭老师了！"', next:'re_tan_outro'},
    {text:'"我也去拿一份！"', next:'re_tan_outro'},
    {text:'认真看了看他指的那一页', next:'re_tan_outro'}
  ]
},
re_tan_outro:{
  bg:'table',
  encounterOutro:true,
  speaker:'narration',
  text:'谭老师点了点头，转身继续调整桌面上的地形。\n你看了看时间——周三来拿新手速查表的话，还能顺便看看谭老师的教学课。\n俱乐部的氛围比你想象中好得多，每个人都在用自己的方式欢迎你。'
},
re_tan2:{
  bg:'table',
  next:'re_tan2b',
  char:'tan', expr:'smile', speaker:'tan',
  pages:[
    '你经过对战区时，听到一个人在跟旁边的人讲解规则——"11版的突击阶段跟10版不一样了，这里要注意……"',
    '他讲得很流畅，显然是老玩家。注意到你路过，他停下来冲你笑了笑。\n"新来的？有不懂的规则可以问我。"\n然后他低头看了一眼你手里拿的不知道谁塞给你的新手模型，眉头一皱——',
    '"你这绝对不行……这个涂装底色都没上匀，谁给你瞎涂的？"\n他叹了口气，又补了一句。"……不过周三来，我教你正确流程。从洗件开始讲。"'
  ]
},
re_tan2b:{
  bg:'table',
  tan:true,
  char:'tan', expr:'smile', speaker:'tan',
  pages:[
    '谭老师从包里翻出一本翻得起了毛边的规则书。\n"11版改了几个关键地方——突击阶段的先后手判定、士气的结算是即时生效的——这些等你入门了再细说。"',
    '他把书翻到某一页，指给你看了一眼。\n"你看这个数据表——老版本这个单位4+命中，11版是3+。很多人没注意，拿老思路打，团灭。"',
    '他合上书，又补了一句——\n"对了，有兴趣的话，我可以先给你一份新手速查表。我打印了好几份，就放在柜台那边。\n不过——拿了要背。别搁那儿当书签，你这绝对不行。"'
  ],
  choices:[
    {text:'"这就去拿！一定背！"', next:'re_tan_outro'},
    {text:'"谭老师真的很严格……"', next:'re_tan_outro'},
    {text:'认真看了看他指的那一页', next:'re_tan_outro'}
  ]
},
re_yao1:{
  bg:'interior',
  next:'re_yao1b',
  char:'yao', expr:'smile', speaker:'yao',
  pages:[
    '俱乐部门被推开，一个穿着笔挺西装、提着公文包的男人走了进来。\n"抱歉来晚了，刚开完会。"\n他把公文包往角落一放，脱下西装外套搭在椅背上，动作利落得像在法庭上完成一次质证。',
    '然后他从包里掏出——一排涂装精美的基因窃取者模型。\n你看到他往桌上顺手画了一幅小猪佩奇，线条简洁流畅，相当传神。\n旁边的人笑着说"药师傅今天心情不错啊"，他也笑了笑没否认。'
  ]
},
re_yao1b:{
  bg:'interior',
  yao:true,
  showYaoImage:true,
  char:'yao', expr:'smile', speaker:'yao',
  pages:[
    '药师傅注意到你在看他画的那只小猪佩奇。\n"基因窃取者教派里有一只单位叫帕特里阿克，我一直觉得它长得像佩奇的远房亲戚。"',
    '他把模型推过来给你看了一眼——那是一个狰狞的异形生物，但确实有几分神似。\n"这游戏最吸引人的不是规则，是你可以往里塞任何东西。涂装、背景故事、甚至你喜欢的动画角色。"',
    '他说这话的时候语气跟刚才判若两人——不是在法庭上的冷静，而是一种少见的、有些认真的坦诚。'
  ],
  choices:[
    {text:'"这跨界联想太强了……"', next:'re_yao_outro'},
    {text:'忍不住笑了出来', next:'re_yao_outro'},
    {text:'"您上班也这么有意思吗？"', next:'re_yao_outro'}
  ]
},
re_yao2b:{
  bg:'table',
  yao:true,
  char:'yao', expr:'smile', speaker:'yao',
  pages:[
    '药师傅拧开保温杯喝了一口，然后把桌上那只佩奇涂鸦翻过来给你看背面——背面是一个完整的基因窃取者教派部署图，画得像法律草案一样工整。',
    '"战锤教会我两件事：第一，细节决定成败；第二，不要太把细节当回事。"\n他笑了笑，把笔收进西装口袋。',
    '"其实这些模型有时候就像案子——你准备得再充分，最后还是要掷骰子。学会接受随机性。不管是工作上还是球桌上。"'
  ],
  choices:[
    {text:'"这比喻还挺哲学的……"', next:'re_yao_outro'},
    {text:'"药师傅真会总结。"', next:'re_yao_outro'},
    {text:'若有所思地点了点头', next:'re_yao_outro'}
  ]
},
re_yao_outro:{
  bg:'interior',
  encounterOutro:true,
  speaker:'narration',
  pages:[
    '药师傅冲你笑了笑，收起佩奇涂鸦，把注意力转回到桌上的基因窃取者模型上。',
    '你站在原地，觉得这个人挺有意思的——白天在法庭上唇枪舌剑，晚上来俱乐部画佩奇。\n战锤的魅力大概就在于此：它能让任何人露出另一面。'
  ]
},
re_yao2:{
  bg:'table',
  next:'re_yao2b',
  char:'yao', expr:'smile', speaker:'yao',
  pages:[
    '你注意到角落里有一桌气氛不太一样——一个穿衬衫的男人正在跟对面的人打40K，桌上清一色基因窃取者。\n他的出牌方式非常精密，每一步都像是在推演法律条文。',
    '中场休息时，他放下骰子，随手在记分纸的空白处画了一只小猪佩奇，旁边写了个"准备辩护"。\n对面的人苦笑："药师傅，你能不能别每次画这个打击我士气……"\n他耸耸肩："艺术需要分享。"'
  ]
},
re_yao2b:{
  bg:'table',
  yao:true,
  char:'yao', expr:'smile', speaker:'yao',
  pages:[
    '药师傅拧开保温杯喝了一口，然后把桌上那只佩奇涂鸦翻过来给你看背面——背面是一个完整的基因窃取者教派部署图，画得像法律草案一样工整。',
    '"战锤教会我两件事：第一，细节决定成败；第二，不要太把细节当回事。"\n他笑了笑，把笔收进西装口袋。',
    '"其实这些模型有时候就像案子——你准备得再充分，最后还是要掷骰子。学会接受随机性。不管是工作上还是球桌上。"'
  ],
  choices:[
    {text:'"这比喻还挺哲学的……"', next:'re_yao_outro'},
    {text:'"药师傅真会总结。"', next:'re_yao_outro'},
    {text:'若有所思地点了点头', next:'re_yao_outro'}
  ]
},
re_alex1:{
  bg:'table',
  next:'re_alex1b',
  char:'alex', expr:'grin', speaker:'alex',
  pages:[
    '一阵引擎轰鸣般的骰子声从某张桌子传过来。\n你走过去看了一眼——一个玩家正指挥一排禁军摩托模型在桌面上推进。\n你注意到——他桌对面没有人。\n他在和空气打。',
    '对面明明没有玩家，他却时不时抬头朝空无一人的座位点头、皱眉、微笑。\n"啊……这手打得不错。"他对着空气说。\n旁边的人路过都没看他，像是已经习惯了。'
  ]
},
re_alex1b:{
  bg:'table',
  alex:true,
  char:'alex', expr:'grin', speaker:'alex',
  pages:[
    '你正想悄悄走开，他忽然转过头来，精准地捕捉到了你的目光——就像他一直在等你一样。\n"别走啊。"\n他笑了，笑得很温和。',
    '"刚才那局你没看到最精彩的部分——我的对手在第四回合投降了。"\n他指了指空荡荡的对面座位。\n"他脸都绿了。不信你问他。"\n他拍了拍空椅子，就像那里真的坐着一个人。',
    '"对了，你要不要来一局？你放心——我对新手很温柔的。特别温柔。"\n他重复了一遍"温柔"两个字，咬字很重。'
  ],
  choices:[
    {text:'"呃……下次吧。"（后退一步）', next:'re_alex_outro'},
    {text:'"你对面……真的有人吗？"', next:'re_alex_outro'},
    {text:'礼貌地笑了笑走开了', next:'re_alex_outro'}
  ]
},
re_alex2b:{
  bg:'table',
  alex:true,
  char:'alex', expr:'unsettling', speaker:'alex',
  pages:[
    '他把那个无头禁军模型放在桌上，又从包里掏出一个透明的收纳盒——但里面装的不是模型。\n是一些剪报——全是俱乐部其他玩家的对局记录。',
    '每张剪报上都有密密麻麻的批注，用不同颜色的笔标注了每个人的打法习惯、爱用的阵营、发怒时的微表情……',
    '他顺着你的目光看了一眼盒子，自然地盖上了。\n"收集癖，见笑了。"\n他的笑容还是那么温和。\n"我这个人吧，记性不太好，所以喜欢记录一些……有趣的事。"',
    '"比如你今天跟谁说话了、看了哪个模型三秒以上、进门的时候是先迈左脚还是右脚。"\n他笑了。\n"开玩笑的。……大概。"'
  ],
  choices:[
    {text:'"……我先去那边看看。"（快步离开）', next:'re_alex_outro'},
    {text:'沉默地看了他一会儿', next:'re_alex_outro'},
    {text:'"你……记得挺清楚啊。"', next:'re_alex_outro'}
  ]
},
re_alex_outro:{
  bg:'table',
  encounterOutro:true,
  speaker:'narration',
  text:'你从Alex那边走开，忍不住回头看了一眼——他还坐在那里，一边摆弄那个无头禁军模型，一边对着空荡荡的对面座位自言自语。\n你打了个寒颤，决定……以后还是离那张桌子远一点比较好。'
},
re_alex2:{
  bg:'table',
  next:'re_alex2b',
  char:'alex', expr:'unsettling', speaker:'alex',
  pages:[
    '你看到一个人正蹲在角落的桌子下面，不知道在干什么。\n过了好一会儿他爬出来，手里捏着一个微缩模型——一个禁军士兵，脑袋被拧了下来，放在桌面上当骰子杯垫。',
    '"这样掷骰子的时候，他的眼睛就永远盯着点数了。"\n他注意到你的目光，咧嘴一笑。\n"你不觉得很有趣吗？每个被你打败的模型，都应该用点特殊的方式记住——"'
  ]
},
re_alex2b:{
  bg:'table',
  alex:true,
  char:'alex', expr:'unsettling', speaker:'alex',
  pages:[
    '他把那个无头禁军模型放在桌上，又从包里掏出一个透明的收纳盒——但里面装的不是模型。\n是一些剪报——全是俱乐部其他玩家的对局记录。',
    '每张剪报上都有密密麻麻的批注，用不同颜色的笔标注了每个人的打法习惯、爱用的阵营、发怒时的微表情……',
    '他顺着你的目光看了一眼盒子，自然地盖上了。\n"收集癖，见笑了。"\n他的笑容还是那么温和。\n"我这个人吧，记性不太好，所以喜欢记录一些……有趣的事。"',
    '"比如你今天跟谁说话了、看了哪个模型三秒以上、进门的时候是先迈左脚还是右脚。"\n他笑了。\n"开玩笑的。……大概。"'
  ],
  choices:[
    {text:'"……我先去那边看看。"（快步离开）', next:'re_alex_outro'},
    {text:'沉默地看了他一会儿', next:'re_alex_outro'},
    {text:'"你……记得挺清楚啊。"', next:'re_alex_outro'}
  ]
},
re_alex3:{
  bg:'table',
  next:'re_alex3b',
  char:'alex', expr:'grin', speaker:'alex',
  pages:[
    '你正在俱乐部里闲逛，目光不自觉地被角落最显眼位置的玻璃展柜吸引。\n远远望去，只觉得金光刺目。你定眼瞧过去——',
    '里面密密麻麻地排列着精涂的禁军整军，每一个模型都披坚执锐，面漏凶光。\n金色的铠甲在射灯下泛着冷冽的金属光泽，让人不禁汗毛倒竖，仿佛下一秒就要被人叉着，去面见帝皇本人。',
    '你正看得出神，身后传来一个温和的声音——\n"喜欢？那是我的主力军。要不要来一局？用你的凡人军团，碰碰我的禁军。"\nAlex不知什么时候已经站在了你身后，笑容一如既往地温和。'
  ]
},
re_alex3b:{
  bg:'table', hobby:true,
  alex:true,
  char:'alex', expr:'grin', speaker:'alex',
  pages:[
    '你鬼使神差地坐到了他对面。\n苦也。你暗叫一声，冷汗直流。\n几轮下来，只见桌面上金色的战士横冲直撞，杀得你手中的凡人丢盔弃甲。',
    '明明你的人数是对方的好几倍，却像是巨人手中的蚂蚁，被玩弄戏耍——仿佛随时可以捏死。\n"你用这个从后面冲锋我，我就很吃亏，我肯定打不过你。"',
    '听着Alex的指导，你仿佛看到了一丝希望，用尽最后的力气摇出了两颗冲锋骰。\n等真把模型推到对方的脚下，你才发现——你两个模型是残兵，对方的两个模型却是满编。',
    '此刻，才最体现了禁军精英战士的本色。你的血肉根本无法撼动他的精金盔甲。你以为看到的希望的光——其实是禁军战士的金光降下、剑戟锋芒。\n落子无悔。再想逃跑已经来不及了。',
    '禁军反击的骰子落地，和桌面的敲击声仿佛是来自泰拉的丧钟。恍惚间，你想到——能见到帝皇的，未必是基因原体，还有来自黑船上的"薪柴"。',
    '你可能是一人之下的帝国摄政，也可能只是每天点燃星炬的、微不足道的养料。\n"……是我输了。"\n你不甘地吐出几个字，一屁股坐在椅子上，眼前一黑——',
    '也不知道是输得太过惨烈，还是因为错过晚饭有些低血糖。\nAlex开始收模型，嘴角微微翘着。\n"打得不错。下次再来？"'
  ],
  choices:[
    {text:'"下次一定报仇……"（虚弱）', next:'re_alex_outro'},
    {text:'沉默地瘫在椅子上，说不出话', next:'re_alex_outro'},
    {text:'"你那些禁军……涂了多久？"', next:'re_alex_outro'}
  ]
},

/* ===== 随机事件：经常同时出现的三个神秘生物 ===== */
re_kids1:{
  bg:'table', label:'随机事件', labelSub:'新鲜血液',
  speaker:'narration', showKidsImage:true,
  text:'你寻着喧闹的方向看去，看见两大一小的三个名为“孩子”的神秘生物。这是俱乐部的“新鲜血液”，只有在周六和节假日才能偶尔见到它们。',
  next:'re_kids1b'
},
re_kids1b:{
  bg:'table', speaker:'narration',
  pages:[
    '三个孩子挤在桌子的同一侧，一脸凝重地观察着桌上的战局，偶尔发出一声哀叹，貌似是被对手凹得很惨。',
    '你看不出来它们是怎么分配作战任务的，但最小的那个孩子应该是起到了一个人工骰塔和吉祥物的作用。'
  ],
  choices:[
    {text:'和它们玩一局', next:'re_kids_play', hint:'计谋+1、消除锤瘾', attributes:{intellect:1}, hobby:true},
    {text:'投喂一点零食', next:'re_kids_snack', hint:'资金-10、运气+3', money:-10, attributes:{luck:3}, enabledIf:st=>st.money>=10},
    {text:'继续做自己的事', next:'re_kids_ignore'},
    {text:'“你们的作业写完了没有”', next:'re_kids_hw', hint:'体力-1', energyDelta:-1}
  ]
},
re_kids_play:{
  bg:'table', speaker:'narration', encounterOutro:true,
  pages:[
    '你趁着它们对局结束的时候走过去，表示自己想和它们玩一局，三小只爽快地答应了。旁边的某个人走过来向你表达了感谢，看来你是要暂时替他进行带孩子的任务了。',
    '对局开始，你发现对方小小年纪却操作极其阴险，刁钻的卡距、诡异的走位、迷惑的微操，不知是师出何方神圣。',
    '好在它们的战术能力趋近于0，运气更是为负的，一通菜鸡互啄后，你以微弱的优势赢得了对局。',
    '虽然这场战斗没什么含金量，但是你积累了应对毫无章法的对手的经验。\n\n（计谋 +1，锤瘾已消除）'
  ]
},
re_kids_snack:{
  bg:'interior', speaker:'narration', encounterOutro:true,
  pages:[
    '你去店门口的自动售卖机买了三瓶冰红茶拿过去，它们立刻两眼放光并封你为大王，表示将永远追随你，',
    '你还因此获得了来自“新鲜血液”的赐福。\n\n现在你拥有三个忠实的跟班了。\n\n（资金 -10，运气 +3）'
  ]
},
re_kids_ignore:{
  bg:'table', speaker:'narration', encounterOutro:true,
  text:'你看了看它们，接着低头做自己的事情。\n“真好，俱乐部的气氛又要活跃几分了。”你如此感叹道。'
},
re_kids_hw:{
  bg:'table', speaker:'narration', encounterOutro:true,
  pages:[
    '你发出了一句超高情商的提问，三小只先是疑惑地愣了一下，而后全部开始发出哀嚎。',
    '你没想到的是它们的怨念居然足以对你发起法术攻击，你受到了来自“新鲜血液”的诅咒。\n\n……不过欺负小孩真的很好玩。邪恶的你如此想到。\n\n（体力 -1）'
  ]
},

z1:{
  bg:'table', label:'周师傅线', labelSub:'观战与指导',
  text:'你走到对战桌另一头，那个端着保温杯的玩家身边。\n近距离看，他大概二十出头，穿着一件深绿色外套，气质像大学里那种随和的讲师。保温杯上贴着"战锤40K"的贴纸。'
},
z2:{
  char:'zhou', expr:'smile', speaker:'zhou', charPos:'center',
  text:'"嗯？"\n他转过头，眼睛带着温和的笑意。\n"新面孔啊。"\n他朝你举了举保温杯，像是在敬酒。\n"你也打40K？还是来看热闹的？"'
},
z3:{
  char:'zhou', expr:'normal', speaker:'zhou',
  text:'"哦——刚跟海底学完？"\n他听你说了刚才的经历，点点头。\n"海底教人是很认真的，但有时候太较真了。他那个人啊，一上桌就变了个人。"\n他喝了口保温杯里的东西——看颜色像是枸杞茶。\n"来，我教你几个实战技巧。不是规则那种——是思路。"'
},
z4:{
  char:'zhou', expr:'smile', speaker:'zhou',
  text:'"你看刚才那桌——"\n他指了指旁边正在进行的对战。\n"蓝方犯了什么错误？"\n你顺着他的目光看过去，想了想，不太确定地说出了自己的判断。'
},
z4_choice:{
  speaker:null,
  choices:[
    {text:'"蓝方不该把主力放在侧翼，太冒险了。"（分析正确）', next:'z5', affinity:{zhou:2}},
    {text:'"我看不太出来，随便吧。"', next:'z5b', affinity:{zhou:-1}},
    {text:'"我看不太出来，能帮我讲讲吗？"', next:'z5c', affinity:{zhou:2}}
  ]
},
z5:{
  char:'zhou', expr:'smile', speaker:'zhou', next:'z6',
  text:'周师傅眼睛一亮，放下保温杯。\n"没错！侧翼看似隐蔽，但一旦被包抄就无路可退。"\n"你这分析能力——比很多打了两三年的人都强。"\n他拍了拍你的肩膀，力道恰到好处。\n"有天赋。"'
},
z5b:{
  char:'zhou', expr:'normal', speaker:'zhou', next:'z6',
  text:'周师傅的笑容收了一点。\n"……随便吗。"\n他端起保温杯喝了口茶，没有继续讲。\n之后的观战，他偶尔还是会讲解几句，但语气比之前淡了很多。'
},
z5c:{
  char:'zhou', expr:'smile', speaker:'zhou', next:'z6',
  text:'"好态度。不懂就问，比不懂装懂强一百倍。"\n周师傅语气温和，完全没有居高临下的意思。\n他开始一招一式地给你讲解——不是背规则，而是讲思路。\n"你看，部署阶段就像下棋开局——你现在的每一步，都在影响三个回合后的局势。"'
},
z6:{
  speaker:'narration', text:'周师傅讲课的时候，手里始终端着保温杯，时不时抿一口。\n他的讲解方式和海底完全不同——海底是严谨的战术分析，周师傅更像是在讲故事，每个战术都用自己经历过的对局来举例。\n"有一次我跟人打，对面六个终结者冲我阵地——我手上只剩两个导弹发射器……"\n他讲到精彩处会挑眉，讲到失误处会摇头叹气，像在回忆一段老朋友的往事。'
},
z7:{
  char:'zhou', expr:'normal', speaker:'zhou',
  text:'"对了，你刚学，有没有兴趣跟我打一局？"\n他放下保温杯，卷了卷袖子。\n"放心，我不像海底那样往死里打。我比较温和——也就赢了三十多局而已。"\n说完自己先笑了。\n"开玩笑的。来吧，我边打边教你。"'
},
z8:{
  speaker:'narration', text:'和周师傅打了一局。\n他的打法确实和海底不同——不追求碾压，每一步都会停下来问你"你觉得我下一步该怎么走？"\n你输掉了，但输得心服口服。每一步都学到了东西。'
},
z9:{
  char:'zhou', expr:'smile', speaker:'zhou',
  text:'"不错嘛。"\n他拧上保温杯的盖子。\n"你学东西很快——而且愿意思考，这点很重要。"\n"有些人打了三年还是只会莽冲，你第一天就知道分析局势了。"'
},
z9_choice:{
  speaker:null,
  choices:[
    {text:'"谢谢周师傅！下次还能找你学吗？"', next:'z10', affinity:{zhou:2}},
    {text:'"你赢了三十多局还说不厉害？"（调侃）', next:'z10b', affinity:{zhou:2}},
    {text:'"其实我觉得你比海底教得好。"（直言）', next:'z10c', affinity:{zhou:1, haidi:-1}}
  ]
},
z10:{
  char:'zhou', expr:'shy', speaker:'zhou', next:'z11',
  text:'周师傅摸了摸后脑勺，别过脸去。\n"……叫我老周就行，师傅什么的太客气了。"\n耳朵尖有点红。\n"下次来当然可以。周三和周六我基本都在。"\n他清了清嗓子，声音恢复了平稳。\n"多来几次，我把我压箱底的战术都教你。"'
},
z10b:{
  char:'zhou', expr:'shy', speaker:'zhou', next:'z11',
  text:'"咳……那不一样。"\n周师傅差点被保温杯里的水呛到。\n"三十多局是因为我打了五年了，胜率其实一般——"\n他越描越黑，耳根越来越红。\n"总之！那都是运气！下次我认真打，你就不觉得厉害了！"'
},
z10c:{
  char:'zhou', expr:'normal', speaker:'zhou', next:'z11',
  text:'周师傅的表情微妙地变了一下，随即恢复了笑容。\n"海底有海底的风格，我有我的。各有各的好处。"\n他语气平淡，但你感觉他不太喜欢被拿来比较。\n"不过……谢了。你愿意跟我学，我很高兴。"'
},
z11:{
  speaker:'narration', text:'之后的日子，你开始频繁来俱乐部。\n每次来，周师傅都会在对战桌边等你——保温杯、温和的笑容，像是设好了闹钟一样准时。\n他教你部署、教你读对手的心理、教你在劣势中寻找翻盘点。'
},
z12:{
  char:'zhou', expr:'smile', speaker:'zhou',
  text:'"今天我们换个打法。"\n他把一支你没有用过的军队推到你面前——死灵族。\n"试试这个。死灵的玩法和你之前用的完全不同——不需要莽，需要的是耐心和计算。"\n"我觉得你现在已经准备好了。"'
},
z13:{
  speaker:'narration', text:'用死灵族打了三局，你赢了两局。\n周师傅在旁边看着，不时点头，偶尔补充几句。他没有像之前那样手把手地教，而是让你自己摸索。\n"有些东西，自己悟出来的才记得住。"'
},
z14:{
  char:'zhou', expr:'smile', speaker:'zhou',
  text:'"你进步很快。"\n打完最后一局，他拧上保温杯盖子，看着你。\n"说真的，我带过不少新人，像你这样的不多见。"\n"大部分新人要么急着赢，要么打两次就放弃了。你是真的在享受这个过程。"'
},
z15:{
  char:'zhou', expr:'normal', speaker:'zhou',
  text:'他沉默了一会儿，忽然问：\n"你有没有想过参加下个月的区域赛？"\n"不是单人赛——是双人赛。我可以做你的搭档。"\n他看着你的眼睛，语气难得认真。'
},
z15_choice:{
  speaker:null,
  choices:[
    {text:'"好！跟周师傅组队一定能赢！"（热情）', next:'z16', affinity:{zhou:2}},
    {text:'"我水平够吗……不想拖你后腿。"（谦虚）', next:'z16b', affinity:{zhou:2}},
    {text:'"我再想想吧，不太想承诺什么。"（冷淡）', next:'z16c', affinity:{zhou:-2}}
  ]
},
z16:{
  char:'zhou', expr:'shy', speaker:'zhou', next:'z17',
  text:'"别、别叫师傅——"\n他又被保温杯呛到了，咳了两声。\n"……行。那就这么定了。"\n他别过脸，但嘴角压不住地上扬。\n"从明天开始特训。我那套冠军级死灵军还没输过——加上你，应该没问题。"'
},
z16b:{
  char:'zhou', expr:'smile', speaker:'zhou', next:'z17',
  text:'周师傅笑了，摇了摇头。\n"你知道我为什么选你当搭档吗？"\n"不是因为你强——说实话你现在还差得远。"\n他拍了拍你的肩。\n"是因为你有潜力，而且你值得信任。比赛不只是拼技术，还要拼默契。我觉得我们俩的配合……会很好。"'
},
z16c:{
  char:'zhou', expr:'normal', speaker:'zhou', next:'z17',
  text:'"……嗯，好。"\n周师傅的表情没什么变化，但你注意到他握保温杯的手指收紧了一下。\n"那不勉强。你自己决定。"\n他没有再提这件事。之后的训练，他依然耐心——但少了之前那种热切的期待。'
},
z17:{
  speaker:'narration', next:'z30', text:'训练的日子过得飞快。\n你渐渐发现，周师傅不只是在教你打战锤——他在用自己的方式，把他这些年积累的经验和热爱一点一点地传给你。\n每次你打出好操作，他不会大张旗鼓地夸你，只是端起保温杯抿一口，嘴角微微上翘。\n每次你犯错，他也不会批评，只是平静地说"再来一次，这次试试另一条路"。\n——温和、可靠，像一杯温度刚刚好的茶。'
},
z18:{
  char:'zhou', expr:'normal', speaker:'zhou',
  text:'某天训练结束，俱乐部快关门了。\n周师傅收好模型，犹豫了一下，忽然开口：\n"有件事我一直想跟你说。"\n他放下保温杯，难得地没有喝。\n"其实……你刚来那天，我本来不想主动搭话的。"'
},
z19:{
  char:'zhou', expr:'shy', speaker:'zhou',
  text:'"我这个人吧，看着随和，其实不太擅长跟新人打交道。"\n他转开视线，避开了你的目光。\n"但你走过来的时候，我就觉得——这个人，值得认识。"\n"……也不知道为什么。可能就是直觉吧。"'
},
z19_choice:{
  speaker:null,
  choices:[
    {text:'"我也觉得遇见你很幸运。"', next:'z20', affinity:{zhou:2}},
    {text:'"所以你其实是个傲娇？"', next:'z20b', affinity:{zhou:2}},
    {text:'……沉默地看着他，没什么表情。', next:'z20c', affinity:{zhou:-1}}
  ]
},
z20:{
  char:'zhou', expr:'shy', speaker:'zhou', next:'z_end',
  text:'周师傅愣了一下，然后笑了——不是平时那种温和的笑，是有点手足无措的、真心的笑。\n"……你这个人啊。"\n他拿起保温杯，发现已经空了，又放下。\n"行。那比赛的事——正式说一声。"\n他伸出右手。\n"搭档，请多指教。"'
},
z20b:{
  char:'zhou', expr:'shy', speaker:'zhou', next:'z_end',
  text:'"什——！谁、谁傲娇了！"\n周师傅差点打翻保温杯，脸一下子红到了耳根。\n"我就是……就是正常地表达一下心情！怎么就傲娇了！"\n他结结巴巴地辩解了半天，最后自己绷不住了，笑出声来。\n"……行吧，可能是有一点点。就一点点。"'
},
z20c:{
  char:'zhou', expr:'normal', speaker:'zhou', next:'z_end',
  text:'周师傅被你看得有些不自在，最后苦笑了一下。\n"……好吧。我不擅长读人的表情。"\n他收拾好东西，站起来。\n"那——比赛的事，你想参加就参加。不强求。"\n他的语气比之前客气了很多，像是对一个普通认识的人说话。'
},
z_end:{
  speaker:'narration', text:'走出俱乐部的时候，夜风很凉，但你觉得心里暖暖的。\n周师傅走在你旁边，保温杯的盖子偶尔发出叮当的声响。\n"明天见。"他在路口停下脚步，冲你挥了挥手。\n路灯下，他的影子被拉得很长，和你的交叠在一起。'
},

/* ===== ZHOU ROUTE - EXPANDED ===== */
z30:{
  speaker:'narration', text:'某天训练结束，周师傅拧上保温杯的盖子，犹豫了一下。\n"今天……有空吗？"\n他转开视线，不看你的眼睛。\n"俱乐部旁边有家悠航，开了十几年了。我每次训练完都去。如果你不急的话……"\n他清了清嗓子。\n"就是随便吃点。不是什么大事。"'
},
z30_choice:{
  speaker:null,
  choices:[
    {text:'"好啊！我正好饿了。"', next:'z31', affinity:{zhou:2}},
    {text:'"周师傅约人吃饭还会紧张啊？"', next:'z31b', affinity:{zhou:2}},
    {text:'"我还有事，改天吧。"（推脱）', next:'z31c', affinity:{zhou:-1}}
  ]
},
z31:{
  char:'zhou', expr:'smile', speaker:'zhou', next:'z32',
  text:'"那就走吧。"\n他的脚步轻快了一些，保温杯挂在手指上晃来晃去。\n出了俱乐部门，秋风裹着桂花的味道扑面而来。路灯把人行道照成暖黄色，周师傅走在你左边——你注意到他一直走在靠马路那边。'
},
z31b:{
  char:'zhou', expr:'shy', speaker:'zhou', next:'z32',
  text:'"谁、谁紧张了？我就是……正常的询问。"\n他快步走在前面，但走太快又停下来等你，保温杯盖子拧了又拧。\n"……只是不常约人。别多想。"\n耳根又红了。'
},
z31c:{
  char:'zhou', expr:'normal', speaker:'zhou', next:'z32',
  text:'周师傅的笑容淡了一点。\n"……哦，好。改天。"\n他点了点头，没有追问。\n之后他一个人去了悠航。你后来听说他坐在角落里吃完了，走之前跟老板多聊了几句。'
},
z32:{
  speaker:'narration', text:'悠航很小，只有五张桌子。老板认识周师傅，一进门就喊"老周来了！老样子？"\n周师傅点头，又指了指你："今天加一份。加蛋。"\n老板笑着说"哟，带朋友来了？难得啊。"\n周师傅没接话，但耳朵红了一下。'
},
z33:{
  char:'zhou', expr:'normal', speaker:'zhou',
  text:'端上来之后，周师傅安静地吃了两口。\n然后放下筷子，看着上面的蒸汽发呆。\n"说起来……我已经很久没跟人一起吃饭了。"\n他语气很淡，像在说天气。\n"一个人吃饭一个人训练一个人回家。打了五年战锤，认识的人不少，但能一起出来坐坐的——"\n他停了一下，拿起筷子。\n"算了。不说这个。要凉了。"'
},
z33_choice:{
  speaker:null,
  choices:[
    {text:'"以后我陪你吃。又不是多麻烦的事。"', next:'z34a', affinity:{zhou:3}},
    {text:'"五年了也没交到朋友？是不是你的问题。"', next:'z34b', affinity:{zhou:-1}},
    {text:'安静地把自己碗里的牛肉夹了一块到他碗里。', next:'z34c', affinity:{zhou:3}}
  ]
},
z34a:{
  char:'zhou', expr:'shy', speaker:'zhou', next:'z35',
  text:'周师傅的筷子停在了半空。\n他看着碗里，沉默了好几秒。\n"……你这人，说话怎么这么直。"\n他声音有点闷。\n"那我可当真了啊。"\n然后低头吃，吃得很快，像是为了掩饰什么。\n但你看到他嘴角翘着。'
},
z34b:{
  char:'zhou', expr:'normal', speaker:'zhou', next:'z35',
  text:'周师傅的表情微微一变。\n"……是我的问题吗。"\n他放下筷子，沉默了几秒。\n"也许你说得对。也许就是我自己的问题。"\n他没有再说什么，安静地吃完了面。之后他没有再约过你。'
},
z34c:{
  char:'zhou', expr:'shy', speaker:'zhou', next:'z35',
  text:'周师傅低头看着碗里多出来的牛肉，愣住了。\n"你……"\n他张了张嘴，什么也没说出来。\n然后低下头，声音几乎听不见。\n"……谢谢。"\n他把那块牛肉最后吃了，吃得很慢。\n之后一直没说话，但你注意到他嘴角一直翘着。'
},
z35:{
  speaker:'narration', next:'z18', text:'出来之后，天已经完全黑了。\n周师傅走在你旁边，保温杯安静地挂在手上。路灯把你们的影子拉得很长，在地面上交叠又分开。\n"今天……谢谢你陪我。"\n他在路口停下，难得地直视了你的眼睛。\n"明天见。"\n他转身走了几步，又回过头来。\n"对了——以后出来不用我约。你想去就直接跟我说就行。"\n说完快步走了，像怕你回答一样。'
},
/* z18~z_end, z30~z35 保留为不可达的存档兼容素材，不进入结局判定 */

/* ===== LIGONG ROUTE ===== */
l1:{
  bg:'table', label:'李工线', labelSub:'第十九次',
  text:'你走向角落里那个穿连帽衫的男生。\n走近了才发现，他面前的模型摆得非常认真——每一个星际战士的角度都调整过，阵型排列整齐，旁边还摊着一本写满笔记的规则书。\n但模型全部倒着放——输了。'
},
l2:{
  char:'ligong', expr:'nervous', speaker:'ligong', charPos:'center',
  text:'"啊——！"\n他听到脚步声猛地抬头，像受惊的猫一样缩了一下。\n"你、你好……我姓李……工是工作的工……大家叫我李工……"\n他声音很小，眼神飘忽不定，手指紧张地绞着连帽衫的带子。'
},
l3:{
  speaker:'narration', text:'你注意到他桌上的笔记本——每一页都写满了战术分析，画着阵型图，标注了各种数据。\n有些页面被反复擦改过，纸张都磨毛了。这是一个非常努力、但总是输的玩家。'
},
l4:{
  char:'ligong', expr:'nervous', speaker:'ligong',
  text:'"那个……我、我正在收拾。马上就让位置——"\n他慌忙开始收模型，手忙脚乱间碰倒了一座微缩建筑。\n"啊——！对不起对不起——！"\n他蹲下去捡碎片，耳朵红得像熟透的番茄。'
},
l4_choice:{
  speaker:null,
  choices:[
    {text:'蹲下来帮他一起捡，"别急，我帮你。"', next:'l5', affinity:{ligong:2}},
    {text:'"你不用让位置，我又不是来占桌子的。不过你这摆得也太乱了。"', next:'l5b', affinity:{ligong:-1}},
    {text:'看了看他的笔记本，"你笔记做得很认真啊。"', next:'l5c', affinity:{ligong:2}}
  ]
},
l5:{
  char:'ligong', expr:'nervous', speaker:'ligong', next:'l6',
  text:'李工愣了一下，看着你蹲下来帮他捡碎片，手停在半空中。\n"……谢、谢谢。"\n他声音小得像蚊子叫，但嘴角微微上翘了一点。\n"你不嫌我烦吗？我打得很烂的……已经输了十八场了。"'
},
l5b:{
  char:'ligong', expr:'nervous', speaker:'ligong', next:'l6',
  text:'"哦……好、好的。"\n李工的手僵在半空，然后慢慢放下了模型。\n"对、对不起……我摆得确实有点乱。"\n他低下头，手忙脚乱地收拾桌面，动作因为紧张而更加笨拙。\n之后的对话，他一直低着头，不敢看你。'
},
l5c:{
  char:'ligong', expr:'nervous', speaker:'ligong', next:'l6',
  text:'李工的表情从紧张变成了惊讶，然后是一丝不易察觉的开心。\n"你看、看了吗？那、那些都是我输了的复盘……"\n他递过笔记本，又缩回手，又递过去，反复了三次。\n"如、如果你觉得写得不好也不要笑我……"'
},
l6:{
  speaker:'narration', text:'你翻了翻李工的笔记本。\n说实话，写得非常好——阵型分析、骰子概率计算、对手习惯总结……每一场败局都被详细复盘，标注了"哪里做错了""应该怎么做"。\n问题不在于他不努力——恰恰相反，他太努力了，但缺少实战经验和灵活应变的能力。'
},
l7:{
  speaker:'narration', text:'"你……真的觉得写得好吗？"\n李工小心翼翼地问，声音里带着一丝期待。\n"海底说我的部署没问题，但打起来太死板……可我不知道该怎么改。"\n他低下头，盯着自己倒下的模型们。\n"十八场了。有时候真的想放弃。"'
},
l7_choice:{
  speaker:null,
  choices:[
    {text:'"要不要我陪你打一局？我帮你看看问题在哪。"', next:'l8', affinity:{ligong:3}},
    {text:'"十八场算什么，我陪你练到你赢为止。"', next:'l8b', affinity:{ligong:3}},
    {text:'"也许你应该换个游戏，战锤不适合你。"', next:'l8c', affinity:{ligong:-1}},
    {text:'"你要不要先休息一下？喝杯水？"', next:'l8d', affinity:{ligong:1}}
  ]
},
l8:{
  char:'ligong', expr:'nervous', speaker:'ligong', next:'l9',
  text:'李工猛地抬头，眼镜差点滑下来。\n"你、你愿意陪我打？！"\n他的声音比之前大了一倍，随即又缩了回去。\n"可是……我打得真的很烂，会浪费你时间的……"\n"而且你是新人，我怎么能——"\n他越说越纠结，手指绞着连帽衫带子都快打结了。'
},
l8b:{
  char:'ligong', expr:'nervous', speaker:'ligong', next:'l9',
  text:'"练、练到我赢为止……？"\n李工重复了一遍你的话，像是在确认自己没有听错。\n他的眼眶有点红，赶紧低下头假装整理模型。\n"……你真是个好人。"\n声音闷闷的，带着鼻音。'
},
l8c:{
  char:'ligong', expr:'nervous', speaker:'ligong', next:'l9',
  text:'李工的手指停了一下，整个人僵住了。\n"……不适合我吗。"\n他低下头，盯着自己的笔记本，声音很轻。\n"也许你说得对。十八场了，也许我确实不适合。"\n他合上笔记本，沉默了好一会儿。\n"……不过我已经在这里了。走的话，也不知道去哪。"'
},
l8d:{
  char:'ligong', expr:'nervous', speaker:'ligong', next:'l9',
  text:'李工愣了一下，然后点了点头。\n"好、好的……谢谢。"\n他从包里掏出一个水壶——壶上贴着一个小小的星际战士贴纸。\n喝水的间隙，他偷偷看了你一眼，像是在确认你是不是真的不会嫌弃他。'
},
l9:{
  speaker:'narration', text:'你和李工打了一局。\n他的部署确实没问题——阵型严密、火力交叉合理。但一到实战，他就开始犹豫：每一步都要翻笔记确认，错过了最佳时机；面对突发状况就手忙脚乱，完全忘了自己的优势。'
},
l10:{
  char:'ligong', expr:'nervous', speaker:'ligong',
  text:'"又输了……"\n他开始默默收模型，动作比之前更慢了。\n"第十九场了。"\n他苦笑了一下。\n"你看，我就是不适合这个游戏。"'
},
l10_choice:{
  speaker:null,
  choices:[
    {text:'"你的部署比很多人都好，问题只是太紧张了。"', next:'l11', affinity:{ligong:2}},
    {text:'"再来一局！这次你只许看桌面，不许看笔记。"', next:'l11b', affinity:{ligong:2}},
    {text:'"你觉得刚才哪一步最关键？"（引导他复盘）', next:'l11c', affinity:{ligong:2}}
  ]
},
l11:{
  char:'ligong', expr:'nervous', speaker:'ligong', next:'l12',
  text:'"真、真的吗？"\n李工抬起头，镜片后面的眼睛亮了一下。\n"没人这么跟我说过……大家都说让我多练，但没人说我的部署没问题……"\n他声音有点抖，但嘴角终于露出了一个真正的笑容。'
},
l11b:{
  char:'ligong', expr:'nervous', speaker:'ligong', next:'l12',
  text:'"不、不许看笔记？！"\n李工的眼睛瞪大了，像是你让他不穿衣服出门一样。\n"可是……可是不看笔记我什么都不会啊！"\n但看到你认真的表情，他还是咬了咬牙。\n"……好、好吧。试试看。"'
},
l11c:{
  char:'ligong', expr:'nervous', speaker:'ligong', next:'l12',
  text:'李工想了想，翻开笔记本指着一处。\n"第三回合的射击阶段。我应该先打对面右翼的终结者，但我选择了先冲锋——然后被反杀了。"\n他说着说着自己就发现了问题。\n"啊……原来是这里。我太贪心了。"'
},
l12:{
  speaker:'narration', text:'又打了两局。\n第二局，李工在你的鼓励下尝试不看笔记——结果手忙脚乱，但第三回合打出了一波漂亮的侧翼包抄。\n虽然最后还是输了，但比分比之前接近了很多。'
},
l13:{
  char:'ligong', expr:'happy', speaker:'ligong',
  text:'"虽然输了，但是……"\n李工低头看着桌面，嘴角带着笑。\n"第三回合那个包抄……是我自己想出来的。没有看笔记。"\n他抬起头看你，眼眶有点红，但笑容是真的。\n"谢谢你。从来没有人愿意陪我打这么多局。"'
},
l13_choice:{
  speaker:null,
  choices:[
    {text:'"以后我常来，我们继续练。"（承诺）', next:'l14', affinity:{ligong:2}},
    {text:'"你笑起来比之前好看多了。"（直球）', next:'l14b', affinity:{ligong:3}},
    {text:'"你要不要先把笔记收起来，别丢人了。"', next:'l14c', affinity:{ligong:-1}}
  ]
},
l14:{
  char:'ligong', expr:'happy', speaker:'ligong', next:'l15',
  text:'"你、你会常来吗？"\n李工的声音微微发颤，像是不敢相信。\n"那、那太好了……"\n他低下头，手指无意识地摸着笔记本的封面。\n"我、我每次来都会在对战区那个角落……如果你来的话，可以来找我。"\n声音越来越小，但每个字都听得很清楚。'
},
l14b:{
  char:'ligong', expr:'nervous', speaker:'ligong', next:'l15',
  text:'李工的脸"腾"地红了，连脖子都红透了。\n"什、什么笑起来好看——你不要突然说这种话啊！"\n他慌忙把脸埋进连帽衫的帽子里，只露出一双耳朵，红得像两团火焰。\n"……哼。"\n但帽子里传来一声闷闷的笑。'
},
l14c:{
  char:'ligong', expr:'nervous', speaker:'ligong', next:'l15',
  text:'李工的脸一下子红了。\n"丢、丢人……"\n他默默把笔记本合上，塞进了包里。\n"……对不起。我知道我很笨。笔记也记不好，打也打不赢。"\n他没有再说话。之后的复盘，他只是默默地收模型。'
},
l15:{
  speaker:'narration', next:'l16', text:'之后的日子，你开始定期来陪李工练习。\n一开始他还是紧张得说话结巴，每一步都要偷偷看笔记。但慢慢地，他开始信任你——在你面前不再紧张，会主动分享战术想法，偶尔还会开个小玩笑。'
},
l16:{
  char:'ligong', expr:'happy', speaker:'ligong', next:'l17',
  text:'"今天——今天我想试试不看笔记打完整局。"\n他深吸一口气，把笔记本合上，放在包里。\n"你、你在旁边看着就好。如果我开始慌了……你就提醒我一下。"\n"好不好？"'
},
l17:{
  speaker:'narration', next:'l18', text:'这一局，李工打得很挣扎。\n有好几次他的手伸向包里的笔记本，又缩了回来。第三回合遇到突发状况时他差点崩溃，但你轻轻说了声"深呼吸"——他真的深呼吸了，然后做出了一个出人意料的决策。\n第五回合，他赢了。'
},
l18:{
  char:'ligong', expr:'happy', speaker:'ligong', next:'l19',
  text:'"我……赢了？"\n李工看着桌面，难以置信地喃喃。\n"我赢了？！第十九场之后……第二十三场，我赢了？！"\n他猛地站起来，椅子差点翻倒，然后——\n他一把抱住了你。'
},
l19:{
  char:'ligong', expr:'nervous', speaker:'ligong',
  text:'抱了三秒后他猛地弹开，脸红到耳根。\n"对、对不起！我不是——我太激动了——我不是故意——"\n他语无伦次地道歉，手不知道往哪放，最后抱住了自己。\n"只是……从来没有人像你这样陪我。一直陪我。不嫌弃我。"\n"谢谢你。"'
},
l19_choice:{
  speaker:null,
  choices:[
    {text:'伸手揉了揉他的头，"恭喜你，第一场胜利。"', next:'l20', affinity:{ligong:3}},
    {text:'"以后还有更多胜利等着你。我保证。"', next:'l20b', affinity:{ligong:2}},
    {text:'"才赢一场而已，别太得意了。"', next:'l20c', affinity:{ligong:-1}}
  ]
},
l20:{
  char:'ligong', expr:'happy', speaker:'ligong', next:'l30',
  text:'被你揉了头，李工整个人僵住了——然后慢慢软下来，像一只被摸到弱点的猫。\n"……嗯。"\n他低下头，声音轻得像羽毛。\n"我会继续加油的。"\n他顿了顿，很小声地补了一句。\n"……因为你在我旁边。"'
},
l20b:{
  char:'ligong', expr:'happy', speaker:'ligong', next:'l30',
  text:'李工用力地点了点头，眼角有泪光闪烁。\n"嗯！"\n他擦了擦眼睛，假装什么都没发生。\n"以后每周三和周六——你都会来吧？"\n"那、那我也每次都来。不管输赢。"\n他看着你的眼睛，难得地没有躲闪。'
},
l20c:{
  // 冷淡选项：提前收束，不再进入奶茶扩写线
  char:'ligong', expr:'nervous', speaker:'ligong', next:'l_end',
  text:'李工的笑容消失了。\n"……对。才一场。"\n他低下头，手指绞着连帽衫带子。\n"我知道没什么好得意的。十八场里赢一场而已。"\n他收拾好东西，站起来。\n"那我先走了。"\n他走得很快，没有回头。'
},
l_end:{
  speaker:'narration', endingCheck:'ligong', text:'那天离开俱乐部的时候，李工走在你旁边。\n他平时走路总是低着头，但今天他一直偷偷看你，每次你转头他都会迅速把视线移开。\n走到路口，他忽然停下脚步。\n"那个……下次来的时候，我给你带杯奶茶吧。你喜欢的口味是——"\n他话说到一半，自己先红了脸。\n"算、算了下次再问！明天见！"\n他转身跑走了，连帽衫在风里鼓了起来。\n→ 前往结局判定'
},

/* ===== LIGONG ROUTE - EXPANDED ===== */
l30:{
  speaker:'narration', text:'某个周三，你像往常一样来到俱乐部。\n走到对战区角落的时候，发现桌上放着一杯奶茶——还温热。旁边压着一张纸条，字迹工工整整：\n"不知道你喜欢什么口味，先买了原味。如果不喜欢下次告诉我。\n——李工"\n你拿起奶茶的时候，他正从门口走进来，看到你手里的杯子，脚步顿了一下。'
},
l31:{
  char:'ligong', expr:'nervous', speaker:'ligong',
  text:'"你、你看到了……"\n他走过来，手不知道往哪放，最后插进了连帽衫口袋。\n"就是……上次说要给你带奶茶的。但是不知道你喜欢什么口味，就先买了原味。如果不喜欢的话——"\n他越说越快。\n"其实也不是什么大事！就是路过奶茶店顺手——"\n"……好吧不是顺路的。专门绕了一公里。"\n最后一句声音小得几乎听不见。'
},
l31_choice:{
  speaker:null,
  choices:[
    {text:'"原味正好是我最喜欢的。谢谢你。"', next:'l32a', affinity:{ligong:3}},
    {text:'"你绕了一公里买杯奶茶？有病吧。"', next:'l32b', affinity:{ligong:-1}},
    {text:'没说话，喝了一口，然后笑了。', next:'l32c', affinity:{ligong:3}}
  ]
},
l32a:{
  char:'ligong', expr:'happy', speaker:'ligong', next:'l33',
  text:'李工的眼睛猛地亮了。\n"真、真的吗？太好了！"\n他如释重负地笑了，笑容比之前任何一次都大。\n"那以后……我每周都给你带？如果你不嫌弃的话。"\n他赶紧补了一句：\n"不是因为别的！就是……你每次来都陪我练，我想谢谢你。不是别的意思！"\n越描越黑，耳朵又红了。'
},
l32b:{
  char:'ligong', expr:'nervous', speaker:'ligong', next:'l33',
  text:'李工的脸一下子白了。\n"对、对不起……我不该……"\n他把手缩回去，奶茶杯子放在桌上，像是不知道该怎么处理。\n"我就是……想谢谢你。不是别的意思。"\n他声音越来越小。\n"以后不买了。对不起。"'
},
l32c:{
  char:'ligong', expr:'happy', speaker:'ligong', next:'l33',
  text:'你喝了一口奶茶，然后冲他笑了。\n李工看着你的笑容，整个人像被按了暂停键。\n"……好喝吗？"\n他声音很轻。\n你点头。\n他低下头，嘴角翘得很高，但拼命想压下去。\n"那就好。"\n安静了几秒，他小声嘟囔了一句。\n"……你笑起来真好看。"\n然后立刻假装在整理桌面。'
},
l33:{
  speaker:'narration', text:'喝着奶茶打了两局。\n李工今天状态出奇的好——虽然第二局还是输了，但第三局打出了非常漂亮的防守反击，差点翻盘。\n中场休息的时候，他抱着奶茶杯子，忽然安静下来。'
},
l34:{
  char:'ligong', expr:'nervous', speaker:'ligong',
  text:'"那个……我想跟你说一件事。"\n他把杯子放在桌上，双手交握。\n"你知道我为什么一直输还在打吗？"\n他低着头，盯着杯子上的水珠。\n"不是因为不服输。虽然也有一点。"\n他顿了顿。\n"是因为……输了之后复盘的时候，我会想「下次如果{name}在旁边，会怎么分析这局」。然后就会想来俱乐部。"\n"然后看到你在，就会觉得——啊，今天输了也没关系。"'
},
l34_choice:{
  speaker:null,
  choices:[
    {text:'"不就是个游戏吗，至于这么矫情。"', next:'l35a', affinity:{ligong:-1}},
    {text:'"……是因为在这里能见到想见的人吗？"', next:'l35b', affinity:{ligong:3}},
    {text:'"我也是。因为有人在这里等我，我才来的。"', next:'l35c', affinity:{ligong:3}}
  ]
},
l35a:{
  char:'ligong', expr:'nervous', speaker:'ligong', next:'l36',
  text:'李工的身体缩了一下。\n"……矫情？"\n他低下头，声音几乎听不见。\n"也许吧。我知道你觉得这些没什么。"\n"是我太当回事了。对不起。"\n他没有再说话。之后他开始刻意跟你保持距离。'
},
l35b:{
  char:'ligong', expr:'nervous', speaker:'ligong', next:'l36',
  text:'李工的身体僵住了。\n"什——什么想见的人——我没说——"\n他慌了，手指绞着连帽衫带子快打结了。\n但最后他停了下来，深吸一口气。\n"……好吧。是的。"\n他声音很小，但很清楚。\n"就是想见到你。输了也想来，因为你在。"\n他说完把脸埋进帽子里，只露出两只红透了的耳朵。'
},
l35c:{
  char:'ligong', expr:'happy', speaker:'ligong', next:'l36',
  text:'李工猛地抬头看你，眼镜差点滑下来。\n"你……你也是？"\n他不敢相信地重复了一遍。\n"你也……是因为有人等你才来的？"\n他低下头，手指在桌面上轻轻画圈。\n"那……以后我每次都来。不管输赢。"\n他抬起头，难得地直视你的眼睛。\n"这样你就不用等了。"'
},
l36:{
  speaker:'narration', next:'l_end', text:'那天之后，李工的变化是肉眼可见的。\n他开始主动跟你说话——虽然还是会紧张，但不再躲闪你的目光。\n他笔记的最后一页，从"今天认识了一个人"变成了密密麻麻记录你们每局对战的复盘，偶尔在页边角画一个小小的笑脸。\n你想，也许他快要准备好了。准备好不看笔记，靠自己打出一场胜利。'
},

/* ===== HUYOU ROUTE ===== */
/* 不可攻略：忽悠的剧情作为随机事件素材保留 */
hz1:{
  bg:'bloodbowl', label:'忽悠线', labelSub:'血碗之日',
  text:'你走向角落那张铺着橙色绒布的桌子。\n走近了才看清——桌上摆着两支造型夸张的橄榄球队：一队是兽人，穿着锈迹斑斑的护甲，肌肉比头还大；另一队是精灵，纤细灵活，但看起来一碰就碎。\n桌边围了三四个人，都在看着中间那个身材壮硕的男人掷骰子。'
},
hz2:{
  char:'huyou', expr:'grin', speaker:'huyou', charPos:'center',
  text:'"哈哈哈哈！这就是血碗的美妙之处！"\n那个壮硕的男人发出一阵洪亮的笑声，整个俱乐部都能听见。\n他大概一米八五以上，肩膀宽得像衣柜，穿着一件红色球衣，上面印着"77"号。短发、浓眉、下巴有一道淡淡的疤。\n他一把抓起一把骰子，往桌上一摔——\n"暴击！看到没有！这就是力量！"'
},
hz3:{
  speaker:'narration', text:'他对面的精灵玩家面如死灰——他的四分卫被兽人暴徒一拳 KO，直接抬出场外。\n"行了行了，我认输。"精灵玩家苦笑着收拾模型。\n壮硕男人大笑着拍了拍他的背——那一巴掌差点把对面拍趴下。'
},
hz4:{
  char:'huyou', expr:'grin', speaker:'huyou',
  text:'"嘿！新面孔！"\n他的目光扫到你，笑容立刻又扩大了一圈。\n"来看热闹的？还是来挨揍的？"\n他往旁边挪了一步——这一步让桌子都晃了一下。\n"来来来，坐！"\n他一把拉过一把椅子，力道大得椅子差点飞出去。'
},
hz5:{
  char:'huyou', expr:'normal', speaker:'huyou',
  text:'"你会打血碗不？"\n他一边说一边开始往桌上摆模型——一个全新的兽人球队，涂装粗犷但很有气势。\n"不会也没关系——这游戏简单得很。就是拿着球跑，顺便把对面打趴下。"\n"听起来简单，打起来更简单——只要你够凶就行。"'
},
hz5_choice:{
  speaker:null,
  choices:[
    {text:'"听起来挺有意思，教教我？"', next:'hz6', affinity:{huyou:2}},
    {text:'"你打人会不会太狠了？新手也打？能不能轻点。"', next:'hz6b', affinity:{huyou:-1}},
    {text:'"血碗和40K有什么区别？"', next:'hz6c', affinity:{huyou:1}}
  ]
},
hz6:{
  char:'huyou', expr:'grin', speaker:'huyou', next:'hz7',
  text:'"嘿！好说好说！"\n忽悠一拍桌子，兴奋得像个拿到新玩具的孩子。\n"血碗这游戏啊，核心就一个字——干！"\n他拉过一把椅子让你坐下，然后把你面前的模型排好。\n"你的兽人，我的兽人，咱们来一场友谊赛。放心，我不会把你打太惨的。"\n他咧嘴一笑，露出一口白牙。'
},
hz6b:{
  char:'huyou', expr:'intense', speaker:'huyou', next:'hz7',
  text:'忽悠的笑容收了一点。\n"轻点？"\n他拿起骰子，在手指间转了转。\n"血碗不轻。不喜欢就别打。"\n他没有再开玩笑，语气变得有些生硬。\n"下半场开始。你跟不跟随便。"'
},
hz6c:{
  char:'huyou', expr:'normal', speaker:'huyou', next:'hz7',
  text:'"区别？大了去了！"\n忽悠来了精神，开始掰着手指头数。\n"40K是对战，你打你的我打我的。血碗是球赛——有球，有球门，有犯规。"\n"简单说就是：拿着球跑到对面底线得分，路上随便打人。"\n他嘿嘿一笑。\n"打得越狠，观众越开心。这就叫暴力美学。"'
},
hz7:{
  speaker:'narration', text:'忽悠教你基本规则的方式非常简单粗暴——直接上手打。\n他一边讲规则一边操作，你还没完全理解的时候他已经开始了第一回合。\n"别想太多！看对面四分卫——冲过去！擒抱！摔他！"\n他的声音震得桌上的骰子都在跳。'
},
hz8:{
  char:'huyou', expr:'grin', speaker:'huyou',
  text:'"哈哈哈哈！看到没有！"\n忽悠的兽人暴徒一个擒抱把你的一名球员撞飞出去。\n"这就是血碗的魅力！骰子一掷，生死难料！"\n他笑得前仰后合，桌子被他拍得砰砰响。\n"别灰心！你还有机会——只要你的球还在场上！"'
},
hz9:{
  speaker:'narration', text:'上半场你被忽悠打得满地找牙。\n他的打法非常激进——不考虑防守，全力进攻。每一个能擒抱的位置他都会毫不犹豫地冲上去。\n但奇怪的是，他打得虽然凶，却一直在教你——每一步操作都会解释"为什么这么走"。'
},
hz10:{
  char:'huyou', expr:'normal', speaker:'huyou',
  text:'"中场休息。"\n他靠在椅背上，难得地安静了一会儿。\n"你打得不错。大部分人第一局会被吓住——你没有。"\n他盯着你看了一会儿，目光比之前深沉了一些。\n"你身上有股劲。我喜欢。"'
},
hz10_choice:{
  speaker:null,
  choices:[
    {text:'"那下半场我不会再让你好过了。"', next:'hz11', affinity:{huyou:2}},
    {text:'"你打得也很凶……但教得很好。谢谢。"', next:'hz11b', affinity:{huyou:2}},
    {text:'"你刚才说喜欢我身上的劲？听着有点恶心。"', next:'hz11c', affinity:{huyou:-1}}
  ]
},
hz11:{
  char:'huyou', expr:'grin', speaker:'huyou', next:'hz12',
  text:'"哈！好！好！要的就是这个劲！"\n忽悠猛地站起来，椅子在地上刺啦一声。\n"下半场我认真打了——你做好准备。"\n他的笑容还是那个笑容，但眼神变了——像猎食者看到了值得认真对待的猎物。\n"来吧。让我看看你的本事。"'
},
hz11b:{
  char:'huyou', expr:'grin', speaker:'huyou', next:'hz12',
  text:'"哈，谢什么。"\n忽悠摆摆手，但耳朵似乎红了一下——很快就恢复了。\n"你学得快，值得教。不像有些人打了半年还是怂。"\n他拿起一个兽人暴徒模型，在手心里转了转。\n"下半场我可不客气了——你准备好挨揍吧。"'
},
hz11c:{
  char:'huyou', expr:'intense', speaker:'huyou', next:'hz12',
  text:'忽悠的表情一下子沉了下来。\n"……恶心？"\n他看着你，目光里某种东西闪了一下——不是受伤，是更危险的东西。\n"行。"\n他把骰子往盒子里一扔，发出很响的碰撞声。\n"下半场。我会让你知道什么叫真正的恶心。"\n他没有再笑。'
},
hz12:{
  speaker:'narration', text:'下半场，忽悠果然认真了。\n他的每一步操作都精准而凶狠——你的球队被压着打，几乎没有还手之力。\n但你在上半场学到的东西开始起作用了。你找到了一个漏洞——他的右翼推进太快，后方空虚。\n你抓住了机会。'
},
hz13:{
  char:'huyou', expr:'intense', speaker:'huyou',
  text:'"好！好！好！"\n忽悠连说了三个好字，眼睛亮得吓人。\n"你居然敢这么打——就一个人冲我的后方？不怕被反杀？"\n他盯着棋盘上你的孤军深入的球员，然后看着你。\n"你胆子不小啊。"'
},
hz14:{
  speaker:'narration', text:'虽然最后你还是输了——比分差距不大，但你给忽悠造成了不小的麻烦。\n他收拾模型的时候，一直在看你。不是那种随意的看——是那种在评估什么的目光。'
},
hz15:{
  char:'huyou', expr:'grin', speaker:'huyou',
  text:'"你还来吗？"\n他把最后一个模型收进箱子，抬头问你。\n语气轻描淡写，但你能感觉到他在认真等你的回答。\n"下次我可以教你一些高级战术——犯规、道具、观众暴动。"\n"不过那些得打好基础才能用。"'
},
hz15_choice:{
  speaker:null,
  choices:[
    {text:'"当然来！下次我要赢你。"', next:'hz16', affinity:{huyou:2}},
    {text:'"下次你能不能别那么凶？我有点……"', next:'hz16b', affinity:{huyou:1}},
    {text:'"你为什么这么喜欢血碗？"', next:'hz16c', affinity:{huyou:2}}
  ]
},
hz16:{
  char:'huyou', expr:'grin', speaker:'huyou', next:'hz17',
  text:'"哈哈哈哈！好！我喜欢你的气势！"\n忽悠一把搂过你的肩膀——力道大得你差点岔气。\n"下次来的时候直接找我，我给你留位置。"\n他凑近你耳边，声音低了下来——\n"不过我告诉你，认真起来的忽悠——可没那么好对付。"'
},
hz16b:{
  char:'huyou', expr:'intense', speaker:'huyou', next:'hz17',
  text:'忽悠的表情变了——笑容收敛了一些，但眼底多了一种说不清的东西。\n"凶？我打的是球，又不是你。"\n他歪头看着你，忽然伸手碰了碰你的脸——很轻，像是无意间碰到。\n"不过你要是怕了……那也是正常的。"\n"但我不喜欢胆小鬼。"'
},
hz16c:{
  char:'huyou', expr:'normal', speaker:'huyou', next:'hz17',
  text:'忽悠难得地安静了片刻。\n"因为……血碗是最真实的东西。"\n他摩挲着手里的骰子。\n"40K要算计，要思考，要部署。血碗不用——上去就是干。\"\n"我这个人吧……脑子不太会拐弯。直来直去的，适合这游戏。"\n他看你一眼，嘴角带着一丝自嘲。\n"简单粗暴，多好。"'
},
hz17:{
  speaker:'narration', next:'hz30', text:'之后的日子，你开始定期来打血碗。\n忽悠每次都在——好像他从不会缺席。他的热情像一团火，燃烧的时候能温暖周围所有人，但靠太近……也会被灼伤。\n他教你高级战术的时候，手会不自觉地搭在你肩上，力道总是控制不好——有时候太轻像是在摸，有时候太重让你喊疼。'
},
hz18:{
  char:'huyou', expr:'grin', speaker:'huyou',
  text:'"今天有一场友谊赛。"\n他指了指桌对面——对面站着一个你不认识的玩家。\n"你和我搭档，打对面两个人。"\n他凑近你，压低声音：\n"放心，有我在，没人能动你。"\n说这话的时候，他的手搭在你后背上，没有移开。'
},
hz19:{
  speaker:'narration', text:'比赛很激烈。你和忽悠配合默契——他负责冲撞开路，你负责拿球推进。\n在最后关头，你成功达阵，赢了比赛。忽悠一把把你抱起来转了一圈——周围的人都在起哄。'
},
hz20:{
  char:'huyou', expr:'grin', speaker:'huyou',
  text:'"干得漂亮！"\n他放下你，但手没松开——抓着你的手臂，力度有点大。\n"你是我的幸运星，你知道吗？"\n他的眼神很亮，亮得有点过分了。\n"以后——只跟我搭档好不好？"\n"别人我不放心。"'
},
hz20_choice:{
  speaker:null,
  choices:[
    {text:'"好啊！跟你搭档最开心。"', next:'hz21', affinity:{huyou:2}},
    {text:'"你的手……抓得有点疼。"', next:'hz21b', affinity:{huyou:0}},
    {text:'"只跟你搭档？那也太无聊了吧。"', next:'hz21c', affinity:{huyou:-1}}
  ]
},
hz21:{
  char:'huyou', expr:'intense', speaker:'huyou', next:'hz22',
  text:'忽悠的笑容扩大了一瞬——然后变得温柔了一些。不，不是温柔，是另一种东西。\n"好。说定了。"\n他松开你的手臂，但手指在你手背上划了一下。\n"以后你是我的搭档。只跟我打。"\n他的语气像是在说一件很普通的事，但你隐约觉得，他不只是在说球赛。'
},
hz21b:{
  char:'huyou', expr:'intense', speaker:'huyou', next:'hz22',
  text:'忽悠的手立刻松开了——但他的表情没有歉意，反而多了一层别的什么。\n"抱歉。有时候控制不住力道。"\n他看着自己的手，然后看着你。\n"不过——你疼了也没跑。"\n他的嘴角微微上翘，像是在确认什么。\n"挺好。"'
},
hz21c:{
  char:'huyou', expr:'intense', speaker:'huyou', next:'hz22',
  text:'忽悠的笑容僵了一瞬——然后恢复了，但温度降了几度。\n"无聊？跟我打球无聊？"\n他歪了歪头，像是在思考什么。\n"也对。你接触的人还少。等你在俱乐部待久了——"\n他忽然笑了，笑容比之前更大。\n"你会发现的。谁才是最值得搭档的人。"'
},
hz22:{
  speaker:'narration', text:'你开始注意到一些细节。\n忽悠总是比你先到——每次你推门进来，他已经坐在血碗桌边了。\n你跟别人打球的时候，他会站在旁边看——不打扰，但目光一直追着你。\n有一次你对面的玩家不小心碰到了你的手，忽悠第二天就约那个人打了一局——把对方打得最惨的一次。\n"只是友谊赛。"他后来说，笑得很灿烂。'
},
hz23:{
  char:'huyou', expr:'normal', speaker:'huyou',
  text:'某天训练结束，俱乐部快关门了。\n你收拾东西准备走，忽悠忽然叫住你。\n"等一下。"\n他走过来，比平时近了一些。你能闻到他身上洗衣液和汗味混合的气息。\n"我有话跟你说。"'
},
hz24:{
  char:'huyou', expr:'intense', speaker:'huyou',
  text:'"你来了有一阵了。"\n他的声音比平时低，也不那么大声了。\n"我这个人……不太会表达。你也知道，我直来直去的。"\n他低头看着自己的手——那双经常把骰子拍得震天响的大手。\n"所以我就直说了。"'
},
hz24_choice:{
  speaker:null,
  choices:[
    {text:'"你说。我听着。"', next:'hz25', affinity:{huyou:1}},
    {text:'"你的眼神有点吓人……"', next:'hz25b', affinity:{huyou:0}},
    {text:'"我知道你想说什么。"', next:'hz25c', affinity:{huyou:2}}
  ]
},
hz25:{
  char:'huyou', expr:'intense', speaker:'huyou', next:'hz_end',
  text:'"我喜欢你。"\n他说得很直接，像掷骰子一样干脆。\n"不是搭档的那种喜欢。是想一直看到你、想让你只跟我打球的喜欢。"\n他抬起头，直视你的眼睛。\n"我知道我有时候太凶了。但我会改。只要你在我身边。"\n"你——愿意吗？"'
},
hz25b:{
  char:'huyou', expr:'intense', speaker:'huyou', next:'hz_end',
  text:'"吓人？"\n他歪了歪头，像是在品味这个词。\n"也许吧。我看人的时候确实……比较用力。"\n他往前走了一步。你没退。\n"但你知道吗？你不一样。你从来不躲我。"\n他的手伸过来，停在你脸旁边——没有碰。\n"这让我觉得——你也许能接受这样的我。"'
},
hz25c:{
  char:'huyou', expr:'intense', speaker:'huyou', next:'hz_end',
  text:'忽悠愣了一下，然后笑了——是那种被看穿了的笑。\n"你知道了啊。那我也不用拐弯抹角了。"\n他深吸一口气。\n"我喜欢你。不是搭档的那种。是想要你在身边的那种。"\n"我这个人占有欲强，脾气也不太好。但我会对你好——只要你是我的。"\n"你愿意吗？"'
},
hz_end:{
  speaker:'narration', text:'那天晚上走出俱乐部，忽悠走在你旁边。\n他的脚步很重，每一步都像是在确认什么。\n"明天——还来吧。"\n他头也没回地说。\n"我等你。"\n路灯下他的影子很长，很宽，把你的影子整个罩住了。'
},

/* ===== HUYOU ROUTE - EXPANDED ===== */
hz30:{
  speaker:'narration', text:'某天你来得比平时早。\n推开俱乐部门的时候，血碗桌那边传来一个你没听过的声音——温柔的，轻声细语的。\n你走过去一看，愣住了。\n忽悠正蹲在血碗桌边，面前站着一个大概十岁的小男孩。男孩手里拿着一个拼了一半的兽人球员模型，手足无措。\n忽悠的大手轻轻包着男孩的小手，帮他调整角度。\n"这里要对齐，看到了吗？然后轻轻按下去——对，就是这样。好样的。"'
},
hz31:{
  speaker:'narration', text:'男孩抬起头笑了。忽悠也笑了——不是平时那种豪放的大笑，是一种很温柔的、你没见过的笑。\n"哥哥你真厉害！"男孩说。\n"那当然！你忽悠哥哥拼模型天下第一！"\n他语气夸张，但声音比平时低了八度。\n你站在不远处看着这一幕，没出声。但你的脚步声让他回过头来。\n他看到你的瞬间，表情像被按了切换键——温柔消失了，取而代之的是他惯常的咧嘴笑。\n但你知道，你看到了。'
},
hz31_choice:{
  speaker:null,
  choices:[
    {text:'"你……对小孩还挺温柔的。"', next:'hz32a', affinity:{huyou:2}},
    {text:'"原来你也有这一面。"', next:'hz32b', affinity:{huyou:2}},
    {text:'没说话，翻了个白眼走开了。', next:'hz32c', affinity:{huyou:-1}}
  ]
},
hz32a:{
  char:'huyou', expr:'intense', speaker:'huyou', next:'hz33',
  text:'忽悠的表情微妙地变了——笑容收敛了一点，眼底多了一层防备。\n"温柔？我对谁都这样。小孩嘛，哄哄而已。"\n他拿起骰子盒开始摆桌，动作比平时粗鲁了一些。\n"别想多了。我就是……不想把小孩吓哭。"\n他停了一下，又低声补了一句。\n"……你不许跟别人说。丢人。"'
},
hz32b:{
  char:'huyou', expr:'intense', speaker:'huyou', next:'hz33',
  text:'忽悠的动作顿了一下。\n"哪一面？"\n他没有看你，但声音里少了平时的大大咧咧。\n"我这个人就一面。没什么别的。"\n他沉默了几秒，然后忽然笑了——但这次的笑有点空洞。\n"……行吧。也许偶尔会有一面。但那不是给你看的。"\n他拿起一个兽人模型，在手心里转。\n"你今天来得早。"'
},
hz32c:{
  char:'huyou', expr:'intense', speaker:'huyou', next:'hz33',
  text:'忽悠看着你走开的背影，脸上的笑容完全消失了。\n"……翻什么白眼。"\n他低声说了一句，没有追过来。\n之后打球的时候，他的动作比平时粗暴了很多——摔骰子、拍桌子、把模型用力推到位置上。'
},
hz33:{
  speaker:'narration', text:'那天打球的时候，忽悠比平时安静。\n不是不说话——还是会吼、会笑、会拍桌子。但在间隙的时候，他会安静下来，看着桌面发呆。\n打完一局之后，他收拾模型的速度比平时慢。你站在旁边等他，他忽然开口了。'
},
hz34:{
  char:'huyou', expr:'normal', speaker:'huyou',
  text:'"那个小孩……是俱乐部对面文具店老板的儿子。"\n他一边收模型一边说，像在解释一件不重要的事。\n"他爸忙，他妈不在，放学了就跑来看我们打球。有时候想玩模型但买不起，我就给他拼点旧的。"\n他顿了顿。\n"我小时候也是这样。买不起模型，站在别人店门口看。后来有个老板送了我第一个——我就入坑了。"\n他盖上模型箱。\n"所以我送他一个。没什么大不了的。"'
},
hz35:{
  char:'huyou', expr:'normal', speaker:'huyou',
  text:'他沉默了一会儿，又拿起骰子在手指间转。\n"你知道我为什么打血碗吗？"\n他没等你回答。\n"因为血碗不需要想太多。冲过去，把人撞倒，拿着球跑。简单。"\n"我脑子不太会转弯。从小就这样。想太多就头疼。所以我喜欢简单的东西。"\n他看了你一眼。\n"……你也是个简单的人。在我旁边打球的时候，从来不想太多。"\n"这让我觉得——舒服。"'
},
hz35_choice:{
  speaker:null,
  choices:[
    {text:'"你不需要总是装得很凶。我见过你温柔的样子了。"', next:'hz36a', affinity:{huyou:3}},
    {text:'"那你以后……也可以对我温柔一点。"', next:'hz36b', affinity:{huyou:3}},
    {text:'"跟你打球就是打发时间，别想太多。"', next:'hz36c', affinity:{huyou:-1}}
  ]
},
hz36a:{
  char:'huyou', expr:'intense', speaker:'huyou', next:'hz37',
  text:'忽悠的表情变了——不是生气，是某种更复杂的东西。\n"温柔？"\n他低下头，看着自己的大手。\n"我……不太会温柔。只会使劲。打球使劲，搂人使劲，说话也使劲。"\n他沉默了。\n"但如果是你的话——"\n他停住了，像是说了不该说的话。然后清了清嗓子。\n"……总之。今天的事别跟别人说。行不行。"'
},
hz36b:{
  char:'huyou', expr:'intense', speaker:'huyou', next:'hz37',
  text:'忽悠的身体僵了一下。\n他看着你，嘴角抽动了一下——像是想笑，又忍住了。\n"……你认真的？"\n他的声音比平时低了很多。\n"我这个人，温柔起来很别扭。而且……可能坚持不了多久就会原形毕露。"\n他伸出手，犹豫了一下，轻轻碰了碰你的手背——力道比任何时候都轻。\n"……就这样吧。先这样。"'
},
hz36c:{
  char:'huyou', expr:'intense', speaker:'huyou', next:'hz37',
  text:'忽悠听完这句话，整个人安静了。\n"……打发时间？"\n他重复了一遍，声音比平时低了很多。\n"行。打发时间。"\n他拿起模型箱，站起来，没有再看你。\n"那以后——你自己找人打发时间吧。"\n他推开门走了出去，没有等你。'
},
hz37:{
  speaker:'narration', next:'hz18', text:'从那天起，你发现忽悠对你的态度发生了微妙的变化。\n他打球的时候还是那么凶，吼声还是那么大，拍桌子的力度还是能震飞骰子。\n但间隙的时候——递水的时候、帮你调整模型位置的时候、并肩走出俱乐部的时候——他的动作会忽然慢下来，力道会轻下来，声音也会低下来。\n像是那团火，学会了在你的面前，收起灼人的温度。'
},

/* ===== SLANEESH ROUTE — 色孽升魔线 ===== */
s1:{
  bg:'painting', label:'色孽线', labelSub:'低语与诱惑',
  text:'你鬼使神差地走回了展示墙。\n那个紫色的模型还在那里——在射灯下泛着奇异的光泽。\n你盯着它看了很久，总觉得它在动。不是真的动——像是视角被拉进了一个不属于你的空间。'
},
s2:{
  speaker:'narration',   text:'"你对这个感兴趣？"\n一个声音在你身后响起——不是你听过的任何人的声音。\n你回头，看到了一个人。\n他靠在墙边，穿着深紫色的大衣，长发披散在肩上。\n他的眼睛在昏暗的俱乐部光线下泛着一种说不出的紫色。\n你没看到他是什么时候站在那里的。\n"不是俱乐部的正式成员——只是偶尔会来。"\n他微微歪了歪头，目光落在你身上，像是在打量一件有趣的东西。\n"你喜欢那个模型？眼光不错。那是色孽的印记——"完美"的追求。"\n他的声音很轻，但每一个字都清晰地钻进你的耳朵里。'
},
s3:{
  char:'shalaxi', expr:'alluring', speaker:'shalaxi', charPos:'center',
  text:'"不是俱乐部的正式成员——只是偶尔会来。"\n他微微歪了歪头，目光落在你身上，像是在打量一件有趣的东西。\n"你喜欢那个模型？眼光不错。那是色孽的印记——"完美"的追求。"\n他的声音很轻，但每一个字都清晰地钻进你的耳朵里。'
},
s4:{
  char:'shalaxi', expr:'amused', speaker:'shalaxi',
  text:'"你知道吗——战锤的本质不是胜利，不是策略，不是涂装。"\n他往前走了一步，带起一阵若有若无的香气。\n"是欲望。是那个"我想要更多"的声音。更强的军队、更完美的涂装、更痛快的胜利——还有那些你不敢说出口的渴望。"\n他笑了——那个笑容让你后背发凉，但又移不开眼睛。'
},
s5:{
  char:'shalaxi', expr:'alluring', speaker:'shalaxi',
  text:'"别紧张。我又不是要拉你入教。"\n他退后半步，举起双手做了一个投降的姿势，但眼神里全是挑衅。\n"我只是觉得——你有那个潜力。那个「不满足」的潜力。"\n"大部分人来俱乐部是为了找点乐子。你不是。你想要更多——只是还不知道自己想要什么。"'
},
s5_choice:{
  speaker:null,
  choices:[
    {text:'"你……说得对。我想要更多。"（认同）', next:'s6', affinity:{shalaxi:2}},
    {text:'"你怎么知道我想要什么？少自作聪明。"（拒绝）', next:'s6b', affinity:{shalaxi:0}},
    {text:'盯着他的眼睛，沉默不语。', next:'s6c', affinity:{shalaxi:1}}
  ]
},
s6:{
  char:'shalaxi', expr:'amused', speaker:'shalaxi', next:'s7',
  text:'青嶙的笑容加深了——不是开心，是一种看到猎物上钩的愉悦。\n"当然。我看人很准。"\n他从大衣口袋里掏出一个小盒子——紫色的，上面印着一个你从没见过的符号。\n"这是一个小玩意儿。不是模型——是……纪念品。"\n他把盒子放在你旁边的展示架边缘。\n"如果你想要更多……下次来的时候，告诉我。"\n他转身走了——脚步无声无息。'
},
s6b:{
  char:'shalaxi', expr:'alluring', speaker:'shalaxi', next:'s7',
  text:'青嶙的笑容没有消失——但眼神冷了一点。\n"是吗。"\n他没有反驳你，甚至还轻轻笑了一声。\n"那是我看错了。抱歉。"\n他转身走了两步，又停下来。\n"不过——那个小盒子，我会留在展示架那里。如果你想再看一眼的话……"\n他没说完就走了。\n你发现心跳得厉害。'
},
s6c:{
  char:'shalaxi', expr:'amused', speaker:'shalaxi', next:'s7',
  text:'你们对视了很久。\n久到俱乐部的喧嚣像是被隔在了一层玻璃外面。\n青嶙先笑了——不是之前那种试探的笑，是一种更真实的、带着一点欣赏的笑。\n"……不错。你比我想象的有意思。"\n他从大衣口袋里掏出一个紫色的小盒子，放在展示架边缘。\n"拿着它。或者不拿。都是你的选择。我很好奇——你会怎么做。"'
},
s7:{
  speaker:'narration', text:'青嶙走了之后，你站在原地。\n盒子里是一枚吊坠——紫色的晶体，被做成了星状的形状。\n你把它攥在手里。\n冰冷。但握久了，开始发烫。\n那天晚上你回到家，躺在床上翻来覆去睡不着。\n你脑子里全是那个模型——和那个人的眼神。'
},
s8:{
  bg:'painting', text:'几天后你又去了俱乐部。\n你告诉自己是去学涂装的，但你的目光一直在搜寻那个紫色的人影。\n青嶙不在。\n你坐在涂装区心不在焉地画了一个下午，画完发现——你把那个紫色吊坠的形状画在了模型上。'
},
s9:{
  speaker:'narration', text:'就在你盯着那个标记发呆的时候——\n"你在找我？"\n青嶙不知什么时候已经坐在了你旁边。\n你甚至没有听到椅子拉动的声音。'
},
s10:{
  char:'shalaxi', expr:'amused', speaker:'shalaxi',
  text:'"你已经开始了。"\n他指了指你涂的标记。\n"你甚至没注意到你在画它。这就是欲望——当你开始想它的时候，它已经在控制你了。"\n他靠在椅背上，交叉双手。\n"要不要……了解更多？真正的更多。"'
},
s10_choice:{
  speaker:null,
  choices:[
    {text:'"好。教我。"（投入）', next:'s11', affinity:{shalaxi:2}},
    {text:'"我还没准备好……"（犹豫）', next:'s11b', affinity:{shalaxi:0}},
    {text:'"你到底是什么人？"（直面）', next:'s11c', affinity:{shalaxi:1}}
  ]
},
s11:{
  char:'shalaxi', expr:'intense', speaker:'shalaxi', next:'s12',
  text:'青嶙的笑容变成了另一种东西——认真、专注、像一台精密的仪器正在校准。\n"好。但你得知道——这不是普通的对战技巧，也不是涂装心得。"\n"色孽之道，是关于极致。超越极限——不管是力量的极限、美的极限，还是你对自己的认知的极限。"\n"会付出代价的。"\n他看着你，目光没有一丝闪躲。\n"你准备好了吗？"'
},
s11b:{
  char:'shalaxi', expr:'alluring', speaker:'shalaxi', next:'s12',
  text:'青嶙的表情没有变化——但他微微歪了歪头，像是看到了什么有趣的东西。\n"还没准备好？嗯……也对。这不是能轻易踏上的路。"\n他站起来，拍了拍大衣上不存在的灰尘。\n"那等你准备好的时候——我会在的。"\n他走了两步，回头看你一眼。\n"别让我等太久。欲望不会等人。"'
},
s11c:{
  char:'shalaxi', expr:'amused', speaker:'shalaxi', next:'s12',
  text:'青嶙的眼神闪了一下——像是被冒犯到了，又像是更兴奋了。\n"我是什么人？"\n他低头笑了一声。\n"我是给选择的人。不是替你做选择的人。"\n"你是想问——我是不是危险？"\n他直视你的眼睛。\n"当然是。但危险的东西才值得追求。你不也是因为这个才找上我的吗？"'
},
s12:{
  speaker:'narration', text:'之后的日子，青嶙开始"指导"你。\n不是海底那种严谨的战术教学，也不是多肉那种热情的涂装指导。\n青嶙的方式不一样——他不会告诉你该怎么做。\n他会问你："你想要什么？"然后让你自己去找到达答案的路。\n你开始变了。你对战的时候更狠了——以前你会犹豫的射击，现在毫不犹豫地扣下扳机。\n你涂装的时候更大胆了——色彩越来越艳丽，曲线越来越张扬。\n俱乐部里的人开始注意到你的变化。'
},
s13:{
  char:'shalaxi', expr:'alluring', speaker:'shalaxi',
  text:'"看到效果了？"\n青嶙站在你身后，看着你刚涂完的一个模型——紫色的铠甲，布满水晶状的增生。\n和展示墙上那个模型越来越像了。\n"你在靠近那个形态。"\n他的声音低沉而满意。\n"继续。不要停。一旦停下——你就会失去它。"'
},
s14:{
  speaker:'narration', endingCheck:'slaneesh', text:'那天晚上你回到家，把吊坠挂在床头。\n紫色晶体在黑暗中发出微弱的荧光。\n你躺在床上盯着它，脑子里却什么也没想。\n不——你在想。你在想那一场对战中你毫无犹豫地射出的那一枪。\n你在想那个紫色的模型。\n你在想在青嶙的注视下涂装时，指尖发麻的感觉。\n你已经不太确定——是你在玩这个游戏，\n还是这个游戏……在玩你了。\n→ 前往结局判定'
},

/* ===== SS ROUTE — 比耶鱼 ===== */
ss1:{
  bg:'bloodbowl', label:'SS线', labelSub:'比耶鱼',
  text:'你走向那张铺着橙色绒布的血碗桌。\n一个戴着兜帽的人正低头摆弄一架小飞机模型，指尖在机翼上轻轻敲击，节奏忽快忽慢。\n桌上散落着一些模型——一架小飞机、几个巢都风格的废墟地形、还有一两支血碗球队。\n旁边放着一张写满数字的纸条，看不清是什么。'
},
ss2:{
  speaker:'narration', text:'你走近了，兜帽下面露出一张看不透表情的脸。\n他没有抬头，只是把那个小飞机模型往前推了两厘米，然后忽然开口：\n"你觉得巢都的第四层——从下往上数的第四层，是离天堂更近，还是离地狱更近？"\n说完他抬起头看了你一眼，眼神像一片深水。\n你不知道他是在开玩笑还是认真的。'
},
ss3:{
  char:'ss', expr:'normal', speaker:'ss', charPos:'center',
  text:'"坐。"\n他用下巴指了指对面的椅子，然后低头继续摆弄那架小飞机。\n"血碗我打，40K我也打。巢都……也打。"\n他把小飞机拿起来，对着灯光眯着眼看了看，又放下。\n"你今天来俱乐部是来打球的，还是来被人打的？"\n他说这话的时候嘴角似乎笑了一下——但你又觉得可能没笑。'
},
ss4:{
  speaker:'narration', text:'你和SS打了一局血碗。\n不，准确地说——你和SS"打了"一局血碗。\n他的打法非常奇怪：前两个回合几乎不动，像是在观察什么。然后第三回合他突然发动了一波进攻，精准得不像话——然后第四回合他又停下来了，开始整理桌面上的废墟地形。\n你完全看不懂他在做什么。\n但你赢了。\n他看起来一点也不在乎。'
},
ss5:{
  char:'ss', expr:'tilt', speaker:'ss',
  text:'"嗯。你赢了。"\n他靠在椅背上，兜帽的阴影遮住了大半张脸。\n"赢了的感觉怎么样？"\n他问得很随意，像是在问今天天气怎么样。\n"你是觉得高兴？还是觉得"这就赢了？"——还是说，你其实在复盘的时候已经发现自己只是运气好？"\n他说完静静地看着你，像是在等一个他早就知道答案的问题。'
},
ss5_choice:{
  speaker:null,
  choices:[
    {text:'"赢就是赢，管他运气好不好。"（自信）', next:'ss6', affinity:{ss:1}},
    {text:'"我确实运气好……你的打法我看不懂。"（坦诚）', next:'ss6b', affinity:{ss:2}},
    {text:'"你话好多。还打不打？"（不耐烦）', next:'ss6c', affinity:{ss:-1}}
  ]
},
ss6:{
  char:'ss', expr:'shrug', speaker:'ss', next:'ss7',
  text:'SS沉默了两秒。\n"……嗯。也是。"\n他拿起小飞机在手里转了转。\n"我赢的时候也这么想。"\n他不说话了。\n但你觉得他似乎对你的答案还算满意——又或者他根本不在乎。\n很难说。'
},
ss6b:{
  char:'ss', expr:'smile', speaker:'ss', next:'ss7',
  text:'SS安静了一瞬——然后你看到他的嘴角微微上翘了一下。很轻，但你确定看到了。\n"看不懂就对了。"\n他把小飞机放回桌上，指尖在机翼上轻轻一弹。\n"下次来，我教你一种打法。不是40K也不是血碗——是我自己玩的。"\n他站起来，拉了拉兜帽的边缘。\n"……不过你得先请我喝点什么。楼下便利店，可乐冰沙。"\n说完他走了，没等你回答。'
},
ss6c:{
  char:'ss', expr:'shrug', speaker:'ss', next:'ss7',
  text:'SS耸了耸肩。\n"不打了。"\n他开始收模型，动作不紧不慢。\n"但你刚才那步弃子突袭确实不错——虽然你大概没意识到那是弃子。"\n他把最后一架小飞机收进盒子，站起来。\n"下次来如果我在，可以再打一局。"\n说完他走了，没回头。\n你没搞懂他是在夸你还是在损你。'
},
ss7:{
  speaker:'narration', text:'之后你又来了几次俱乐部。\nSS不是每次都在。他在的时候，也不一定坐在血碗桌边——有时候在小飞机旁边，有时候在写满了数字的纸前面发呆。\n你试着跟他搭话。他的回答总是简短而奇怪。\n"你喜欢血碗还是40K？"——"都喜欢。又都不喜欢。"\n"你今天在算什么东西？"——"在算如果骰子有记忆，它会不会记得自己掷过的每一面。"\n你越来越搞不懂他。\n但奇怪的是，你开始想搞懂他。'
},
ss7_choice:{
  speaker:null,
  choices:[
    {text:'买了可乐冰沙放在他桌上。', next:'ss8', affinity:{ss:2}},
    {text:'"你今天说话比上次正常了。"（调侃）', next:'ss8b', affinity:{ss:0}},
    {text:'假装没看见他，自己打自己的。', next:'ss8c', affinity:{ss:-1}},
    {text:'"走，请你吃辣子鸡。"', next:'ss8d', affinity:{ss:3}}
  ]
},
ss8:{
  char:'ss', expr:'smile', speaker:'ss', next:'ss9',
  text:'SS看到桌上的可乐冰沙，顿了一下。\n他拿起来看了看日期，拧开喝了一口。\n"……你还真买了。"\n他低头盯着牛奶盒子上的字看了好几秒。\n"我以为你只是客气一下。"\n他说话的声音比平时低了一些。\n然后他把牛奶放在小飞机旁边——两个东西并排放着，像是某种仪式。\n他什么也没说，但之后他跟你说话的时候，兜帽稍微拉下来了一点。\n你能看到他的眼睛了。'
},
ss8b:{
  char:'ss', expr:'tilt', speaker:'ss', next:'ss9',
  text:'SS歪了歪头。\n"我上次说话不正常吗？"\n他想了想。\n"哦，你是说骰子记忆那段。那很正常。是我最正常的一段话。"\n他又想了想。\n"不过你提醒我了——我今天应该少说点话。"\n然后他真的不说话了。\n你花了半个小时才从他嘴里问出"再来一局"三个字。'
},
ss8c:{
  char:'ss', expr:'shrug', speaker:'ss', next:'ss9',
  text:'SS看了你一眼，没有说话。\n之后他一直低头摆弄那架小飞机的机翼，好像在调整什么——但那架飞机看起来已经修好了很久。\n你专心打自己的局。但偶尔你能感觉到他的目光从兜帽下面投过来——很短，像是不小心看到的一样。'
},
ss8d:{
  char:'ss', expr:'smile', speaker:'ss', next:'ss9',
  text:'SS抬起头，兜帽下面那双眼睛亮了一下——不是惊喜那种亮，是"你居然说对了暗号"那种亮。\n"……你认真的？"\n他合上小飞机的机盖，站起来。\n"俱乐部对面那条街，第二家。辣子鸡要加花生。他家辣椒是干煸的，不太辣但很香。饮料的话——"\n他顿了顿，"算了，去了再说。"\n他已经开始往门口走了。\n你跟上他的时候，他侧过头看了你一眼——兜帽下面是半张微微上扬的脸。\n"你请客。不要反悔。"\n吃辣子鸡的时候，他一直在从盘子里挑鸡块放到你碗里。动作很自然，像做了很多次一样。\n你问他是不是对谁都这样，他没抬头："只对请我吃辣子鸡的人。"'
},
ss9:{
  speaker:'narration', text:'那天你在俱乐部待到很晚。\nSS已经走了。但他的桌上留了一张纸条。\n纸条上画了一条鱼——很简单，几笔就画完了——鱼鳍比了一个耶。\n下面写了一行字：\n"你猜我今天为什么留下来。"\n你没有答案。\n但你把纸条折好放进了口袋。\n你把纸条折好放进口袋，正准备离开——\n身后传来一个不紧不慢的声音。'
},
ss_dz_intro:{
  char:'dz', expr:'normal', speaker:'dz', charPos:'center',
  text:'"你认识SS？"\n你转过身，看到一个穿深灰色卫衣的男人靠在墙边，双手插兜，嘴角带着友善的笑意。\n他看起来比你大几岁，卫衣下面露出衬衫领子，气质介于学院讲师和资深玩家之间。\n"AOS我打，40K我也打，TOW偶尔玩玩。"\n他歪了歪头，目光越过你落在SS的空座位上。\n"SS那家伙……跟我认识很久了。"\n他笑了笑，语气友善得挑不出毛病。但你隐约觉得——友善只是一种选择。',
  choices:[
    {text:'"你也来找SS打球的？"', next:'ss_dz1', affinity:{ss:-1}},
    {text:'"你就是DZ？SS提起过你。"（撒谎套近乎）', next:'ss_dz2', affinity:{ss:1}},
    {text:'点了点头，没多说什么', next:'ss_dz3', affinity:{ss:0}}
  ]
},
ss_dz1:{
  char:'dz', expr:'smile', speaker:'dz', next:'ss10',
  text:'DZ的笑容没变，但幅度小了一点。\n"找他打球？"他重复了一遍，像是听到了什么有趣的事情。\n"嗯……也算是吧。不过我跟他的关系，不止是球友。"\n他往前走了两步，站到你旁边，和你一起看SS空荡荡的桌面。\n"那家伙的鱼式打法，最早是我陪他练出来的。他刚来俱乐部的时候，谁也不认识——是我带他入的坑。"\n他转头看你一眼，笑容温和。\n"所以——我对他的事比较上心。没别的意思。"'
},
ss_dz2:{
  char:'dz', expr:'smile', speaker:'dz', next:'ss10',
  text:'DZ的笑容微妙地停滞了一瞬间——然后扩大了。\n"哦？他提起过我？"\n他歪了歪头，像是在品味这句话的真伪。\n"……他跟你提到我的时候，怎么说的？"\n他没等你回答，自己先摆了摆手。\n"算了。不管他怎么说的——我跟他之间的事，一两句话说不清楚。"\n他拍了拍你的肩膀，力道恰到好处。\n"你跟他相处久了就知道了。那个人……值得花时间。"\n这句话既像是在夸SS，又像是在宣示什么。'
},
ss_dz3:{
  char:'dz', expr:'smile', speaker:'dz', next:'ss10',
  text:'DZ看了你几秒，嘴角的笑意加深了一点。\n"话不多？好。"\n他也没再找话，只是顺着你的目光看了一眼SS的桌面。\n"他桌上那架小飞机——是我送他的。"\n他轻描淡写地补了一句，语气就像在说今天天气不错。\n然后他转身走了，没等你回应。\n你站在原地，总觉得那句话是刻意说给你听的。'
},
ss10:{
  speaker:'narration', endingCheck:'ss', text:'之后的日子，你开始习惯了SS的存在。\n他不常来，但来的时候总是坐在同一个位置。\n桌上的东西换来换去——有时候是小飞机，有时候是巢都废墟，有时候只是一瓶可乐冰沙。\n你们打的局不多。但他教了你一种完全不一样的打法——他叫它"鱼式"，不按任何规则书的套路走，全靠直觉。\n你有时候赢了，有时候输了。他不评价。\n但每次你走的时候，他会轻轻抬一下手指——像是挥别，又像是举起比耶的鱼鳍。\n偶尔你会遇到DZ。他总是笑着跟你打招呼，像什么也没发生过。\n但你发现，只要他在，SS说话就会变少。\n你始终没有搞懂他们之间到底是怎么回事。\n但你忽然觉得，可能搞懂并不是最好的结果。\n→ 前往结局判定'
},

/* ===== ENDINGS ===== */
ending_haidi_good:{
  bg:'ending', label:'结局', labelSub:'Haidī Route - Good Ending',
  type:'GOOD ENDING', title:'海底的秘密', text:'自那以后，你成了达米拉多最常来的玩家之一。\n海底不再只是你的教练——他变成了你的朋友，你的对手，你愿意在下班后多待两小时的人。\n\n某个深秋的夜晚，俱乐部只剩你们两个人。\n他完成了最后一个模型的涂装，忽然说："你知道吗，我以前从没想过会有人陪我待到这么晚。"\n你笑了笑没回答，只是看着窗外城市的灯光。\n\n海底并非深不可测。只要你愿意潜下去。\n\n—— 战火与羁绊·海底线·完 ——'
},
ending_haidi_normal:{
  bg:'ending', label:'结局', labelSub:'Haidī Route - Normal Ending',
  type:'NORMAL ENDING', title:'表面的波澜', text:'你跟海底学了很长时间的对战。\n技术进步了不少，但你们之间始终隔着一层什么。他教你是认真的，聊天是礼貌的，但你总觉得他藏着很多话没说。\n\n某天你离开俱乐部的时候，看到海底一个人站在柜台后面，望着窗外发呆。\n你想问他怎么了——但最终没有开口。\n\n有些人像海面，看起来平静，却不知道下面有多深。\n而你还没有潜下去的勇气。\n\n—— 战火与羁绊·海底线·完 ——'
},
ending_duorou_good:{
  bg:'ending', label:'结局', labelSub:'Duorou Route - Good Ending',
  type:'GOOD ENDING', title:'永不褪色', text:'比赛那天，你们的作品拿了第二名。\n多肉捧着奖牌，笑得比第一名的还灿烂。\n"下次一定是第一！"他说。\n\n回去的路上，他忽然把奖牌挂在了你脖子上。\n"给你。没有你，我连参赛都不敢想。"\n你没推辞。因为你知道，他说的不只是比赛。\n\n从那以后，涂装区的固定位置有了两个并排的座位。\n颜料的气味、画笔的沙沙声、偶尔碰到的肩膀——都在告诉你：有些颜色，真的永远不会褪。\n\n—— 战火与羁绊·多肉线·完 ——'
},
ending_duorou_normal:{
  bg:'ending', label:'结局', labelSub:'Duorou Route - Normal Ending',
  type:'NORMAL ENDING', title:'淡淡的色彩', text:'你和多肉一起参加了涂装比赛，但没有拿到名次。\n多肉说没关系，下次再努力。\n\n你们还是会在俱乐部一起涂装，他还是会跟你分享新学的技巧。\n但比赛中那种一起为一个目标拼命的感觉——后来再也没有了。\n\n某天你去俱乐部的时候，多肉正在教另一个新人涂装。\n他教得很认真，笑得很灿烂。\n你在旁边看了一会儿，没有走过去。\n\n有些距离，不是靠近就能消除的。\n\n—— 战火与羁绊·多肉线·完 ——'
},
ending_ligong_good:{
  bg:'ending', label:'结局', labelSub:'Ligong Route - Good Ending',
  type:'GOOD ENDING', title:'第二十四场', text:'那天之后，李工的笔记本上多了一页新的记录——"第二十四场：胜利"。\n他在这页纸的旁边画了一个小小的笑脸。\n\n后来他赢的局越来越多——十局里能赢三四局了。\n但他再也没有把笔记本收起来过。他把它放在桌上最显眼的位置，翻开的那一页永远是第一次赢的那局复盘。\n\n你没有问他为什么。\n因为你也知道——那不只是关于战锤。\n是因为那天有人愿意坐下来，陪一个输了十九场的人，打第二十场。\n\n后来每次你到俱乐部，都会发现桌上有一杯温热的奶茶。\n杯子上写着你的名字，旁边压着一张纸条："今天想打几局？——李工"\n\n—— 战火与羁绊·李工线·完 ——'
},
ending_ligong_normal:{
  bg:'ending', label:'结局', labelSub:'Ligong Route - Normal Ending',
  type:'NORMAL ENDING', title:'一小步', text:'李工开始慢慢能赢几局了。\n他不再那么紧张，说话也不会一直结巴了。\n\n但你们之间始终保持着不远不近的距离。\n他偶尔会给你带奶茶——原味的。有时候放了糖，有时候忘了。\n你们一起打了很多局，赢了就笑，输了就复盘。\n\n某天你发现他的笔记本最后一页写着：\n"认识了一个人。打了很多局。很开心。"\n\n你没有问那个人是谁。\n但你每次去俱乐部的时候，都会看到他在那个角落等你。\n\n—— 战火与羁绊·李工线·完 ——'
},
ending_ligong_wtc:{
  bg:'ending', label:'结局', labelSub:'Ligong Route - Hidden Ending',
  type:'HIDDEN ENDING', title:'暗黑天使的加冕', showLigongImage:true,
  text:'几年后的一天，你像往常一样推开俱乐部的门。\n风铃响起的时候，你看到俱乐部里比平时热闹得多——所有人围在一起，中间传来一个你无比熟悉的声音。\n\n"我……我做到了！"\n李工从人群中挤出来，一眼就看到了你。\n他的眼眶通红，手里攥着那张你后来见过无数次的照片——\n"WTC冠军……我用暗黑天使……我赢了。"\n他说到最后几个字的时候，声音在发抖。\n\n照片里的李工站在领奖台上，身穿印有暗黑天使标志的队服，高举奖杯。\n背后的屏幕上显示着决赛比分，他的对手正无奈地笑着摇头，而他的暗黑天使军团在桌面上列阵——每一个模型都涂装得完美无缺。\n\n"你还记得吗？"他声音很轻。\n"我第一次赢的时候……是你陪我打的。第二十四场。"\n他把奖牌从脖子上取下来，不由分说地挂在了你的脖子上。\n"这个……应该分你一半。"\n\n整个俱乐部都在起哄。\n海底在角落里笑了。多肉举起画笔当荧光棒摇。连周师傅都放下了保温杯在鼓掌。\n你低头看着胸前的奖牌，又看了看照片里那个曾经输了十九场也不敢抬头的李工——\n\n原来暗黑天使，真的会在最深的黑暗中，迎来最耀眼的光。\n\n—— 战火与羁绊·李工线·隐藏结局·完 ——'
},
ending_bad:{
  bg:'ending', label:'结局', labelSub:'Bad Ending',
  type:'BAD ENDING', title:'擦肩而过', text:'你渐渐不再去俱乐部了。\n不是因为不喜欢战锤——只是总觉得格格不入。\n偶尔路过那扇门，能听见里面的欢笑声和骰子声。\n你知道那里有一群热爱战锤的人，但你始终没有再推门进去。\n\n有些缘分，需要一个推力才能开始。\n而你，差了那一步。'
},
ending_bad_quiet:{
  bg:'ending', label:'结局', labelSub:'Bad Ending',
  type:'BAD ENDING', title:'过客', text:'你在俱乐部待了一段时间，和每个人都保持着不远不近的距离。\n没有人跟你特别熟，也没有人特别讨厌你。\n\n"你还来吗？"某天离开时，海底问你。\n"再说吧。"你回答。\n\n你没有再去。\n不是因为不开心——只是没有找到那个让你想留下的理由。\n战锤是一个很好的世界，但你只是路过。\n路过的人，终究只是过客。'
},
ending_bad_duo:{
  bg:'ending', label:'结局', labelSub:'Bad Ending',
  type:'BAD ENDING', title:'褪色', text:'比赛那天，你和多肉的作品没能通过初选。\n多肉没有说什么，只是笑了笑。\n\n但之后他不再约你一起涂装了。不是生气——只是你们的频率对不上了。\n\n"下次有空再来涂装区坐坐啊！"他在门口挥手，语气和第一天认识你时一模一样。\n你忽然意识到——你又变回了一个普通的会员。\n有些颜色，涂上了就洗不掉。但有些，时间久了，会自然褪去。'
},
ending_slaneesh:{
  bg:'ending', label:'结局', labelSub:'Slaneesh Route - Ascension Ending',
  type:'??? ENDING', title:'升魔', text:'你已经很久没有在白天去俱乐部了。\n俱乐部的门你照常推——但你知道，你去的不是为了那些绿色桌子上的塑料小人。\n你是去找青嶙的。\n\n他不总是在。但当你需要他的时候——当你涂装到凌晨三点、感觉自己还能再涂一层的时候——他就会出现。\n"快到了。"他说。\n你没问他什么快到了。\n\n你桌角的那个模型已经彻底变了——紫色的晶体从铠甲缝隙里长出来，覆盖了原来的所有颜色。\n你看着它的时候，觉得它在看你。\n\n有一天你照镜子，发现自己的瞳孔里映着一丝紫色。\n你没有害怕。\n\n你只是觉得——还不够。想要更多。\n永远。更多。\n\n—— 战火与羁绊·色孽升魔线·完 ——'
},
ending_ss_good:{
  bg:'ending', label:'结局', labelSub:'SS Route - Good Ending',
  type:'GOOD ENDING', title:'比耶鱼', text:'你后来和SS打了不知道多少局。\n他依然神秘莫测，依然会说奇怪的话。\n但他也开始在你不来的时候——在桌上留一张小纸条。\n有时候是画，从来不多写一个字的评价，从来不问你看了没有，你也不说你看了。\n你学会了"鱼式"打法的精髓——不是按规则走，是按直觉走。\n\n某天他照例坐在血碗桌边。桌上放着一架小飞机——机身上用马克笔画了一个小小的比耶。\n你坐下来，他看着你。\n"你知道我为什么叫SS吗？不是缩写。"\n你没回答。\n他沉默了片刻，忽然说："是悄悄话首字母的缩写。但我不会告诉你那两个字是什么。"\n然后他低头开始摆模型，兜帽下露出一截扬起的嘴角。\n有些人的秘密，也许不是用来解开的——是用来陪在身边的。\n\n—— 战火与羁绊·SS线·完 ——'
},
ending_ss_normal:{
  bg:'ending', label:'结局', labelSub:'SS Route - Normal Ending',
  type:'NORMAL ENDING', title:'鱼鳍的方向', text:'你和SS断断续续打了不少局。\n你始终没有搞懂他——他的打法、他的喜好、他那张写着数字的纸条到底什么意思。\n但他每次来的时候，你会注意到他不坐别的桌子。\n你不再问他问题了。你也学会了在他旁边安静地摆自己的模型。\n\n有一天你到俱乐部的时候，发现他已经走了。\n桌上留了一张纸条——只有一条鱼的轮廓，没有比耶。\n你把它翻过来，背面写着："下次来带两杯可乐冰沙。"\n\n你去了便利店。\n\n—— 战火与羁绊·SS线·完 ——'
}
};
