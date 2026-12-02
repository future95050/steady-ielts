export type Skill = 'vocab' | 'listening' | 'reading' | 'writing' | 'speaking' | 'review'
export type Task = { id: string; title: string; detail: string; skill: Skill; minutes60: number; minutes90: number; material?: string }
export type StudyDay = { weekday: 1 | 2 | 3 | 4 | 6; kind: 'core' | 'optional'; title: string; tasks: Task[] }
export type WeekPlan = { week: number; title: string; goal: string; checkpoint: string; days: StudyDay[] }
export type ScheduledDay = { date: string; week: number; weekday: number; kind: 'core' | 'optional' | 'rest'; title: string; tasks: Task[] }
type TaskInput = [Skill, string, string, number, number, string?]
const vocab: TaskInput = ['vocab','语境词汇与到期复习','先主动回忆20—40个旧词，再从听读材料选8—12个新词；90分钟版旧词30—50个、新词最多15个。时间到就停，积压时暂停加新。',12,15]
const recap: TaskInput = ['review','整理错因，写下一步','记录正确数、用时和一个主要错因；只写一条下次行动。勾选任务后保存打卡。',6,8]
function day(week: number, weekday: StudyDay['weekday'], title: string, rows: TaskInput[]): StudyDay {
  return { weekday, kind: [2,4,6].includes(weekday) ? 'core' : 'optional', title,
    tasks: rows.map(([skill,title,detail,minutes60,minutes90,material],i) => ({ id: `w${week}-d${weekday}-${i}`, title, detail, skill, minutes60, minutes90, material })) }
}
const listen = (title: string, detail: string, m60=32, m90=47, material='剑桥19，选未做题'): TaskInput => ['listening', title, detail, m60,m90,material]
const read = (title: string, detail: string, m60=32, m90=47, material='剑桥19 Academic，选未做题'): TaskInput => ['reading', title, detail, m60,m90,material]
const write = (title: string, detail: string, m60=10, m90=20, material='剑桥A类写作题'): TaskInput => ['writing', title, detail, m60,m90,material]
const speak = (title: string, detail: string, m60=10, m90=20): TaskInput => ['speaking',title,detail,m60,m90]
const weeklyReview: TaskInput = ['review','每周复盘与下周调整','看核心日完成数、同类题正确率/用时、重复错因及写说产出；低于70%连续两次则减题量增复盘，80%以上再加量。复制摘要给教练。',10,15]

export const weeklyPlans: WeekPlan[] = [
  { week:1, title:'诊断与起步', goal:'熟悉题型，建立听力全套、分篇阅读和写说样本基线。先找到问题，再决定训练重点。', checkpoint:'记录听力40题结果；阅读三篇分开记录，不能当作一次完整限时阅读分数；保存写作和口语原始样本。', days:[
    day(1,1,'认识考试，准备材料',[
      vocab, ['review','认识A类评分与题型','浏览官方考试结构及写作/口语评分维度。准备剑18 Test 1音频、题目和计时器；真题做过就换一套未做题。',18,25,'ielts.org 官方考试说明'],
      write('Task 2构思样本','选剑18 Test 1 Task 2，独立审题并列观点、理由、例子；保留原稿，60分钟版不要求写完整作文。',15,25,'剑18 Test 1 Task 2'),
      speak('Part 1原始录音','自选家乡或学习话题，录60—90秒，回听标出停顿、重复和不会说的表达。',10,15),
      ['review','记录起点','写下最不确定的题型与学习条件，不估算雅思分数。',5,10],
    ]),
    day(1,2,'听力完整诊断',[
      ['vocab','轻量复习，不加新词','主动回忆5—10个已有词，诊断日为完整听力留时间。',5,10],
      listen('一遍音频，完成40题','按资料附带方式完整播放，不暂停、不提前看答案。预留40分钟覆盖音频及核对填写；若练机考，遵守机考实际核对方式。',40,40,'剑18 Test 1 Listening'),
      ['review','评分与初步归因','记录正确数/40。错题标为声音未辨、同义替换、定位跟丢或拼写问题；本次只深挖2—3题，余下周三或后续听力课复盘。',15,25,'剑18 Test 1答案与文本'],
      ['speaking','口头复述，可在90分钟版完成','用英文概括刚听到的一个场景，录音并自查；60分钟版本项不安排。',0,15],
    ]),
    day(1,3,'听力诊断深度复盘',[
      vocab,listen('精听2—3处关键错句','先不看文本重听，短句听写；再对照原文找出连读或同义替换，最后跟读。未做周二则先熟悉题型，等诊断完成再复盘。',30,45,'剑18 Test 1已完成的听力'),
      speak('一分钟场景复述','复用听力里的3个表达，录1分钟；90分钟版再重录一次并比较。',12,22),recap,
    ]),
    day(1,4,'阅读基线与写作样本',[
      ['vocab','旧词快速回忆','只复习已收录词；今天先测阅读和写作，不追新词量。',5,10],
      read('Passage 1限时诊断','20分钟独立做一篇，记录题数、正确数与超时题；再用10分钟为错题标出原文证据。',30,35,'剑18 Test 1 Academic Reading Passage 1'),
      write('Task 2主体段样本','用15分钟写一个观点清晰的主体段（约80—100词），5分钟检查主谓、时态和句间逻辑。90分钟版可完成全文初稿并留5分钟检查。',20,40,'剑18 Test 1 Writing Task 2'),
      ['review','保存样本与问题','记录真实用时、阅读结果、写作原稿；发给教练分析，不自行给作文定正式分数。',5,5],
    ]),
    day(1,6,'阅读补诊断与周复盘',[
      ['reading','Passage 2与3分篇测评','两篇各20分钟，分别记录正确数/题数与用时；90分钟版多15分钟查原文证据。与周四结果合看定位难点，分次成绩不换算完整阅读分数。',40,55,'剑18 Test 1 Academic Reading Passage 2—3'],
      ['vocab','精选诊断词','只选5个真正影响理解的词，写释义与来源；90分钟版加到8个。',5,10],
      speak('Part 1口语样本','如果周一没录音，补录1分钟；已录则回听一次，选一个最明显问题。',5,10), weeklyReview,
    ]),
  ]},
  { week:2, title:'定位与精听', goal:'减少听力拼写和定位失误；阅读用原文证据作答。写作先稳定一个主体段，口语练完整回答。', checkpoint:'对比同题型练习；听力每错一题写出原因，阅读每题能标证据。留一段改前改后的写作。', days:[
    day(2,1,'补强写作基本句', [vocab,write('观点—解释—例子','选一个教育类Task 2，先列观点再写80—100词主体段，检查句子是否完整；90分钟版扩成两段。',30,45,'剑19 Test 1 Task 2'),speak('Part 1回答扩展','练3个问题，每题用回答+理由+细节，录音，避免背整段模板。',12,22),recap]),
    day(2,2,'听力填空与拼写',[vocab,listen('Part 1/2定位训练','选一至两个未做部分，一遍音频作答；按答案找3个丢分点，重听定位句，检查数字、单复数和词性。90分钟版增加精听。',32,47,'剑19 Test 1 Listening Part 1—2'),write('改写一个主体段','修改上周原稿里最影响理解的两处；未做过则写一个主题句并展开。',10,20),recap]),
    day(2,3,'阅读证据练习',[vocab,read('段落定位与句子理解','选一篇未做Passage 1，20分钟做题，余下时间为错题圈出定位词和证据句。',30,45,'剑19 Test 1 Academic Reading Passage 1'),speak('用阅读词汇讲一个例子','挑2—3个表达，讲自己的经历或观点，录音后检查是否用对。',12,22),recap]),
    day(2,4,'阅读判断题与证据',[vocab,read('T/F/NG或Y/N/NG','从未做篇章中选含判断题的一篇；注意题干与原文是否矛盾或信息缺失，不靠常识猜。20分钟作答、余下查证。',32,47,'剑19 Test 1 Reading剩余篇章，按实际题型选择'),speak('Part 1录音与重答','练3题，回听一个回答，重录去掉重复词和长停顿。',10,20),recap]),
    day(2,6,'听读纠错与周复盘',[vocab,listen('听力易错片段回炉','从本周错题挑2—3处：先盲听，再文本核对，最后离开文本复述；不要把重做成绩当新题成绩。',18,25,'本周已做听力'),read('阅读证据回看','选择本周两道典型错题，解释每个选项为何成立或不成立。',20,35,'本周阅读错题'),weeklyReview]),
  ]},
  { week:3, title:'题型与替换', goal:'识别听读中的同义替换，针对诊断暴露的题型训练；写作加入A类Task 1概述，口语开始Part 2。', checkpoint:'整理10组实际遇到的替换；完成一个Task 1概述和一个Part 2录音，并明确一个反复错因。', days:[
    day(3,1,'Task 1概述入门',[vocab,write('描述趋势与写概述','选A类图表，辨认最大变化和主要对比；写开头与overview，不逐个罗列数字。90分钟版写全文并检查数据。',30,45,'剑19 Test 2 Writing Task 1'),speak('Part 2准备与录音','用1分钟列人物/事件/细节，讲1—2分钟；回听是否覆盖题卡要点。',12,22),recap]),
    day(3,2,'听力Part 3替换识别',[vocab,listen('选择与匹配题训练','从Part 3选实际存在的选择/匹配题。先圈题干差异，一遍作答，再对照干扰项，写出原文与题干替换。',32,47,'剑19 Test 2 Listening Part 3；无该题型则换未做部分'),write('Task 2解释与例子','写一个主体段，检查例子是否真的支持观点；90分钟版重写并对比。',10,20),recap]),
    day(3,3,'阅读匹配与替换',[vocab,read('匹配信息专项','选择含匹配题的未做篇章；先识别段落主题，再定位细节，做后逐一核对证据。',30,45,'剑19 Test 2 Reading，按实际题型选篇'),speak('Part 2第二次尝试','同一题重录，保持自然叙述；只借鉴有用表达，不背整篇稿。',12,22),recap]),
    day(3,4,'阅读配标题与段落结构',[vocab,read('抓段落主旨','选含配标题的未做篇章；每段写一句中文/英文主旨，警惕局部细节冒充主旨。无该题型就练段落概括。',32,47,'剑19 Test 2剩余Reading或剑20 Test 1'),speak('Part 2录音','1分钟准备，讲至接近2分钟；回听连接是否自然，标出一个可改点。',10,20),recap]),
    day(3,6,'中期小测与周复盘',[vocab,listen('未做Part 3小测','一遍作答，记录正确数和错因；与第二周相近题型比较，不直接比较不同难度总分。',18,25,'剑19 Test 3 Listening Part 3'),read('未做阅读小测','限时做一组题，再核对证据；90分钟版扩为一篇，剩余时间查错。',20,35,'剑19 Test 3 Reading选一组未做题'),weeklyReview]),
  ]},
  { week:4, title:'计时与输出', goal:'在时间限制下保持定位与理解；写作练完整Task 2，口语练观点与理由。', checkpoint:'完成一篇限时Task 2；阅读记录每篇用时；本周末找出限时表现与非限时表现的差距。', days:[
    day(4,1,'Task 2完整写作',[['vocab','短时旧词复习','复习到期词，写作日减少新词量。',5,10],write('40分钟完整Task 2','5分钟审题构思、30分钟成文、5分钟检查；至少250词，先保证回应题目、段落清晰、例子相关。',40,40,'剑20 Test 1 Writing Task 2'),['review','回看并修改作文','对照官方四项评分维度，自查问题并发给教练反馈；90分钟版增加针对性改写。',15,40]]),
    day(4,2,'听力Part 4笔记填空',[vocab,listen('学术独白跟随结构','做一个未做Part 4，预判空格词性，记录信号词；精听导致丢分的句子，检查拼写。',32,47,'剑20 Test 1 Listening Part 4'),write('Task 1概述巩固','从一张未做图表提取两点主要特征，写概述；90分钟版补主体段。',10,20,'剑20 Test 1 Writing Task 1'),recap]),
    day(4,3,'阅读连续两篇',[['vocab','词汇轻量复习','先复习，到期多时不加新词。',5,10],read('两篇连续计时','两篇各20分钟，连续完成，不中途查词；之后核对答案与证据，记录先慢后快或定位卡点。',45,60,'剑20 Test 1 Academic Reading，选两篇未做'),['review','记录时间分配','为最耗时的一题写下次处理规则。',10,20]]),
    day(4,4,'阅读计时与口语论证',[vocab,read('单篇20分钟训练','选难度较高且未做的一篇，20分钟作答，再用余时查原文证据；标出超过两分钟的单题。',32,47,'剑20 Test 2 Academic Reading选一篇'),speak('Part 3观点—理由—例子','选2个与教育、科技或环境有关的问题，每题回答约45秒；90分钟版重录。',10,20),recap]),
    day(4,6,'计时差距复盘',[vocab,listen('薄弱题型新题验证','选本周最薄弱题型的未做部分，记录正确数，复盘一个主要失误。',18,25,'剑20 Test 2 Listening按弱项选部分'),read('阅读同类新题验证','选一组同类未做题，计时完成，对比用时和证据定位。',20,35,'剑20 Test 2未做Reading'),weeklyReview]),
  ]},
  { week:5, title:'整套检测', goal:'听力和阅读分日进行完整检测，写作口语单独练。模拟日减少其他任务，不突破每天时间预算。', checkpoint:'取得未做整套听力40题与阅读40题的独立结果，记录条件和用时；写作口语交由教练反馈。', days:[
    day(5,1,'口语模拟与写作改稿',[vocab,speak('口语三部分练习','参考熟悉话题，Part 1/2/3合计约11—14分钟；回听只标三个影响表达的问题。90分钟版增加针对重答。',25,40),write('修改第四周Task 2','根据反馈先改论点/结构，再改典型语言错误；未获反馈则对照评分维度自查。',17,27),recap]),
    day(5,2,'听力全套检测',[['vocab','短时旧词复习','不加新词，为整套检测留时间。',5,10],listen('完整听力模拟','一遍音频完成40题，不暂停、不查词；按资料时间完整执行，记录真实答题条件。',40,40,'剑21 Test 1 Listening，必须未做；没有则换拥有的较新未做套题'),['review','核分与简要归因','记录正确数/40，挑3个影响最大的错题，深度复盘留到下次；90分钟版可多做精听。',15,40]]),
    day(5,3,'Task 1完整练习',[vocab,write('20分钟完整Task 1','约3分钟观察、14分钟写作、3分钟检查，至少150词；剩余时间核对图表事实及概述。',30,45,'剑20 Test 2 Writing Task 1'),speak('纠正口语重复问题','回看周一录音，重答最卡的一题；关注内容展开与清晰表达。',12,22),recap]),
    day(5,4,'阅读全套检测',[read('60分钟完整阅读模拟','连续做3篇40题，不暂停、不查词。60分钟版今天全部用于模拟，交卷后下次再核分；90分钟版额外15分钟核分、15分钟分析。',60,60,'剑21 Test 1 Academic Reading，必须未做'),['review','核分与定位问题（扩展版）','60分钟版本项留到周六；90分钟版记录正确数/40、每篇用时，再找影响最大的3题。',0,30]]),
    day(5,6,'模拟结果分析',[['vocab','复习模拟中的关键词','旧词优先；只挑5—8个真正导致丢分的词收录。',10,15],['review','核分并分析听读结果','若周四没核分，先核分；区分知识缺口、定位、时间与拼写，列两个最值得修正的问题。整套原始分参考书附说明估计，分篇结果不换算。',25,35],write('写作定向修补','重写一个最影响逻辑的主体段，90分钟版加Task 1概述。',15,25),weeklyReview]),
  ]},
  { week:6, title:'巩固与复测', goal:'集中修补两个高频错因，复测听读并对比；根据真实结果决定下一阶段，而非追求刷题数量。', checkpoint:'完成第二套未做听读复测，保留写说反馈；若单项仍低于目标，制定延长训练安排。', days:[
    day(6,1,'写作与口语复核',[['vocab','旧词短复习','优先到期词，不追新增量。',5,10],write('40分钟Task 2复核','换一个未写过的题，按考试时间完成；保留原稿，比较第一周主体段与当前表达，请教练反馈。',40,40,'剑20 Test 3 Task 2或另一未写题'),speak('重录一段口语并比较','回听第一周录音，再以相近话题作答；比较内容、停顿和句子完整度。',10,25),['review','写下变化','用事实描述变化，不自行保证达到6.5。',5,15]]),
    day(6,2,'听力复测',[['vocab','旧词轻量复习','保持手感，完整复测日不加新词。',5,10],listen('第二套完整听力复测','一遍完成40题，使用与第五周相同条件；记录正确数，并比较错因构成而非只看单次分数。',40,40,'剑21 Test 2 Listening或另一较新未做套题'),['review','核分与变化记录','挑两个重复失误，用本次原文说明下阶段怎么练。90分钟版增加精听和跟读。',15,40]]),
    day(6,3,'薄弱点最后巩固',[vocab,read('阅读弱项专项','根据第五周结果挑一个反复错题型，做一组新题并查证；90分钟版增加一篇完整训练。',30,45,'剑20 Test 3 Reading按弱项选未做题'),speak('Part 2/3表达巩固','1分钟准备后讲2分钟，随后回答一个延伸问题，回听一处需要改进的表达。',12,22),recap]),
    day(6,4,'阅读复测',[read('第二套60分钟完整阅读','连续完成40题，记录各篇时间；60分钟版本次不另加任务，周六核分。90分钟版核分并查主要错误。',60,60,'剑21 Test 2 Academic Reading或另一未做套题'),['review','核分与变化记录（扩展版）','记录正确数/40，比较相同条件下的两次结果。套题难度不同，单次波动不代表稳定水平。',0,30]]),
    day(6,6,'六周总结与下一步',[['vocab','词汇回忆抽查','抽20个已复习词，先回忆再看释义；记录回忆率，下阶段保留有用词，减少盲目新增。',10,15],['review','听读核分与趋势总结','核分，比较第一周、第五周、第六周的可比数据；分篇诊断不能与整套等同。检查是否仍有时间不足。',20,30],write('写说样本复盘','汇总写作与口语反馈，各选一个下阶段重点；没有反馈就发样本给教练。',15,25),['review','制定下一阶段','记录核心日完成率、时长、听读整套原始分和写说表现。尚未接近目标就延长训练；若有考试计划，安排按正式条件的全科模考。',15,20]]),
  ]},
]

function validDate(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const d = new Date(s + 'T00:00:00Z')
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0,10) === s
}
export function dateInShanghai(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA',{ timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit' }).formatToParts(date)
  return ['year','month','day'].map(type => parts.find(p => p.type === type)?.value).join('-')
}
export function addDays(s: string, n: number): string {
  if (!validDate(s) || !Number.isInteger(n)) throw Error('日期无效')
  const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0,10)
}
export function buildSchedule(startDate: string): ScheduledDay[] {
  if (!validDate(startDate) || new Date(startDate + 'T00:00:00Z').getUTCDay() !== 1) throw Error('请选择周一作为起点')
  return Array.from({ length:42 },(_,i) => {
    const date = addDays(startDate,i); const week = Math.floor(i/7) + 1
    const weekday = new Date(date + 'T00:00:00Z').getUTCDay()
    const source = weeklyPlans[week-1].days.find(d => d.weekday === weekday)
    return { date, week, weekday, kind:source?.kind ?? 'rest', title:source?.title ?? '休息与恢复', tasks:source?.tasks ?? [] }
  })
}
export function getPlanDay(date: string, startDate: string) { return buildSchedule(startDate).find(d => d.date === date) }
const escapeICS = (s: string) => s.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,')
// RFC 5545 content lines are folded at <=75 UTF-8 octets; do not split a Chinese character.
function foldLine(line: string): string {
  const encoder = new TextEncoder(); let result = ''; let part = ''; let bytes = 0
  for (const ch of line) { const length = encoder.encode(ch).length; if (bytes + length > 75) { result += part + '\r\n'; part = ' '; bytes = 1 }; part += ch; bytes += length }
  return result + part
}
export function formatICS(schedule: ScheduledDay[], reminderTime: string, includeOptional=false, duration: 60 | 90 = 60): string {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(reminderTime)) throw Error('提醒时间无效')
  const [hour,minute] = reminderTime.split(':').map(Number)
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z/,'Z')
  const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Steady IELTS//Six Week Plan//ZH','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:稳步IELTS六周计划','X-WR-TIMEZONE:Asia/Shanghai']
  for (const day of schedule.filter(d => d.kind === 'core' || (includeOptional && d.kind === 'optional'))) {
    const begin = new Date(day.date + 'T00:00:00Z'); begin.setUTCMinutes(hour * 60 + minute - 480)
    const end = new Date(begin.getTime()+duration*60000)
    const taskMinutes = (task: Task) => duration === 60 ? task.minutes60 : task.minutes90
    const text = `第${day.week}周 ${day.kind === 'core' ? '核心' : '可选'}｜${day.title}\n${duration}分钟版\n${day.tasks.filter(t=>taskMinutes(t)>0).map(t => `${t.title}（${taskMinutes(t)}分钟）：${t.detail}${t.material ? '；'+t.material : ''}`).join('\n')}\n完成后打开学习网页打卡，记录正确数、错因与下一步。`
    lines.push('BEGIN:VEVENT',`UID:steady-${day.date}-${reminderTime.replace(':','')}@ielts.local`,`DTSTAMP:${stamp(new Date())}`,`DTSTART:${stamp(begin)}`,`DTEND:${stamp(end)}`,`SUMMARY:${escapeICS('雅思学习 · '+day.title)}`,`DESCRIPTION:${escapeICS(text)}`,'BEGIN:VALARM','TRIGGER:PT0S','ACTION:DISPLAY','DESCRIPTION:到雅思学习时间了','END:VALARM','END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(foldLine).join('\r\n')+'\r\n'
}
