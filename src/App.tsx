import { useEffect, useRef, useState } from 'react'
import { BookOpen, Headphones, PenLine, Mic, LayoutDashboard, CalendarDays, BarChart3, Settings2, ArrowUpRight, ArrowRight, ChevronRight, Check, Plus, X, Download, Upload, Bell, Leaf, CircleHelp, Clock3, Play, Pause, RotateCcw, CheckCircle2, ListChecks, Sparkles, ExternalLink, Copy } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { weeklyPlans, dateInShanghai, addDays, buildSchedule, formatICS } from './lib/planner'
import type { Task, Skill } from './lib/planner'
import { createWord, dueWords, reviewWord } from './lib/vocabulary'
import { downloadFile, emptyLog, loadData, storageKey, validDate, validateData } from './lib/storage'
import type { AppData, DayLog } from './lib/storage'
import './App.css'

type Tab = 'today' | 'plan' | 'vocab' | 'progress' | 'settings'
const nav: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: 'today', label: '今日学习', icon: LayoutDashboard }, { id: 'plan', label: '六周计划', icon: CalendarDays },
  { id: 'vocab', label: '我的词汇', icon: BookOpen }, { id: 'progress', label: '学习进度', icon: BarChart3 },
]
const skills: Record<Skill, { label: string; icon: LucideIcon; color: string }> = {
  vocab: { label: '词汇', icon: BookOpen, color: 'gold' }, listening: { label: '听力', icon: Headphones, color: 'blue' },
  reading: { label: '阅读', icon: BookOpen, color: 'green' }, writing: { label: '写作', icon: PenLine, color: 'purple' },
  speaking: { label: '口语', icon: Mic, color: 'pink' }, review: { label: '复盘', icon: ListChecks, color: 'gray' },
}
const weekDays = ['日','一','二','三','四','五','六']
const shortDate = (d: string) => `${Number(d.slice(5,7))}月${Number(d.slice(8,10))}日`
const weekday = (d: string) => new Date(d + 'T12:00:00Z').getUTCDay()
const oneDecimal = (n: number) => Number(n.toFixed(1))

function App() {
  const [initial] = useState(loadData)
  const [data, setData] = useState<AppData>(initial.data)
  const [initialRaw] = useState(() => { try { return localStorage.getItem(storageKey) } catch { return null } })
  const lastStored = useRef<string | null>(initialRaw)
  const [storageError, setStorageError] = useState(initial.error)
  const [tab, setTab] = useState<Tab>('today')
  const [today, setToday] = useState(dateInShanghai())
  const [selectedDate, setSelectedDate] = useState(today)
  const [selectedWeek, setSelectedWeek] = useState(1)
  const [previewDay, setPreviewDay] = useState(2)
  const [toast, setToast] = useState('')
  const [modal, setModal] = useState<'checkin' | 'word' | 'help' | null>(null)
  const [draft, setDraft] = useState<DayLog>(emptyLog(today))
  const [pendingDraft, setPendingDraft] = useState<{ date: string; ids: string[] }>({ date: today, ids: [] })
  const pending = pendingDraft.date === selectedDate ? pendingDraft.ids : []
  const setPending = (ids: string[]) => setPendingDraft({ date: selectedDate, ids })
  const [wordDraft, setWordDraft] = useState({ word: '', meaning: '', example: '', source: '' })
  const [revealed, setRevealed] = useState(false)
  const [imported, setImported] = useState<AppData | null>(null)
  const [settingsDraft, setSettingsDraft] = useState(data.settings)
  const [focus, setFocus] = useState({ seconds: 25 * 60, running: false, target: 0 })
  const [showFocus, setShowFocus] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const start = data.settings.startDate
  const schedule = start ? buildSchedule(start) : []
  const activeDay = schedule.find(d => d.date === selectedDate)
  const week = weeklyPlans[selectedWeek - 1]
  const preview = week.days.find(d => d.weekday === previewDay) ?? week.days[0]
  const currentLog = data.logs[selectedDate]
  const dayMinutes = currentLog?.planMinutes ?? data.settings.minutes
  const currentTasks = (start ? activeDay?.tasks ?? [] : weeklyPlans[0].days.find(d => d.weekday === 2)!.tasks).filter(t => (dayMinutes === 60 ? t.minutes60 : t.minutes90) > 0)
  const checked = currentLog?.completed ?? pending
  const logs = Object.values(data.logs)
  const totalMinutes = logs.reduce((sum, l) => sum + l.minutes, 0)
  const due = dueWords(data.vocabulary, today)
  const currentWord = due[0]
  const actualWeek = start ? Math.min(6, Math.max(1, Math.floor((new Date(today).getTime() - new Date(start).getTime()) / 604800000) + 1)) : 1
  const weekSchedule = schedule.filter(d => d.week === actualWeek)
  const completedCore = weekSchedule.filter(d => d.kind === 'core' && data.logs[d.date] && d.tasks.filter(t => (data.logs[d.date].planMinutes === 90 ? t.minutes90 : t.minutes60) > 0).every(t => data.logs[d.date].completed.includes(t.id))).length
  const currentPlan = weeklyPlans[actualWeek - 1]

  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(''), 4000); return () => clearTimeout(id) }, [toast])
  useEffect(() => {
    const id = setInterval(() => {
      const nowDate = dateInShanghai(); setToday(nowDate)
      if (nowDate !== today) setSelectedDate(nowDate)
      if (!start) return
      const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date())
      const day = buildSchedule(start).find(d => d.date === nowDate)
      if (time < data.settings.reminderTime || !day || day.kind === 'rest' || (day.kind === 'optional' && !data.settings.includeOptional) || data.logs[nowDate]) return
      const key = 'steady-reminded-' + nowDate
      try {
        if (sessionStorage.getItem(key)) return
        sessionStorage.setItem(key, '1')
        setToast('到学习时间了，给今天的自己留出一小时。')
        if ('Notification' in window && Notification.permission === 'granted') void navigator.serviceWorker?.ready.then(reg => reg.showNotification('稳步 IELTS · 到学习时间了', { body: '打开今日任务，完成今天的一小步。', icon: './icon-192.png', tag: nowDate }))
      } catch { /* in-page reminder still works without storage */ }
    }, 15000)
    return () => clearInterval(id)
  }, [data, start, today])
  useEffect(() => {
    if (!focus.running) return
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((focus.target - Date.now()) / 1000))
      setFocus(v => ({ ...v, seconds: left, running: left > 0 }))
      if (left === 0) setToast('本轮专注已完成。休息一下，再保存今天的打卡。')
    }, 500)
    return () => clearInterval(id)
  }, [focus.running, focus.target])
  useEffect(() => {
    if (!modal && !showFocus && !imported) return
    const listener = (event: KeyboardEvent) => { if (event.key === 'Escape') { setModal(null); setShowFocus(false); setImported(null) } }
    document.addEventListener('keydown', listener)
    return () => document.removeEventListener('keydown', listener)
  }, [modal, showFocus, imported])

  const notify = (s: string) => setToast(s)
  const openSettings = () => { setSettingsDraft(data.settings); setTab('settings') }
  const updateData = (update: AppData | ((previous: AppData) => AppData)): boolean => {
    if (initial.error) { notify('本机数据异常，暂时无法写入。请先导出原始数据，并导入有效备份恢复。'); return false }
    try {
      const current = localStorage.getItem(storageKey)
      if (current !== lastStored.current) {
        const latest = current ? JSON.parse(current) as unknown : null
        if (latest && validateData(latest)) { setData(latest); setSettingsDraft(latest.settings); lastStored.current = current }
        notify('另一个页面已更新记录。已加载最新数据，请检查后重新操作。')
        return false
      }
      const next = typeof update === 'function' ? update(data) : update
      if (!validateData(next)) { notify('数据格式无效，未保存。'); return false }
      const encoded = JSON.stringify(next)
      localStorage.setItem(storageKey, encoded)
      lastStored.current = encoded; setData(next); setStorageError('')
      return true
    } catch { setStorageError('存储失败：请先导出备份，并检查浏览器存储权限。'); notify('保存失败，数据尚未写入本机。'); return false }
  }
  const toggleTask = (id: string) => {
    if (!start) { notify('当前是计划预览。请先在设置中选择开始日期。'); return }
    if (selectedDate > today) { notify('未来任务可以查看，到学习当天再记录完成情况。'); return }
    const next = checked.includes(id) ? checked.filter(x => x !== id) : [...checked, id]
    if (currentLog) updateData(d => ({ ...d, logs: { ...d.logs, [selectedDate]: { ...currentLog, completed: next } } }))
    else setPending(next)
  }
  const openCheckin = () => {
    if (!start) { openSettings(); notify('选定开始日期后，就可以正式打卡。'); return }
    if (selectedDate < start || selectedDate > addDays(start, 41) || selectedDate > today) { notify('请选择计划范围内已到来的日期。'); return }
    setDraft(currentLog ?? { ...emptyLog(selectedDate), completed: pending, minutes: data.settings.minutes, planMinutes: data.settings.minutes })
    setModal('checkin')
  }
  const saveCheckin = (event: React.FormEvent) => {
    event.preventDefault()
    const next = { ...data, logs: { ...data.logs, [draft.date]: draft } }
    if (!validateData(next)) { notify('请检查时长与题数：正确数不能超过总题数，两个题数字段需一起填写。'); return }
    if (updateData(next)) { setModal(null); notify('打卡已保存在本机。今天的努力，记下了。') }
  }
  const status = (date: string, kind: string, tasks: Task[]) => {
    const log = data.logs[date]
    if (log) return tasks.length > 0 && tasks.filter(t => (log.planMinutes === 90 ? t.minutes90 : t.minutes60) > 0).every(t => log.completed.includes(t.id)) ? '已完成' : '已记录'
    if (kind === 'rest') return '休息日'
    if (date > today) return '待学习'
    if (date === today) return kind === 'optional' ? '可选学习' : '待打卡'
    return kind === 'optional' ? '可选未反馈' : '未反馈'
  }
  const saveSettings = (event: React.FormEvent) => {
    event.preventDefault()
    if (settingsDraft.startDate && (!validDate(settingsDraft.startDate) || weekday(settingsDraft.startDate) !== 1)) { notify('请选择周一作为六周计划起点；本周的第一个核心学习日在周二。'); return }
    if (settingsDraft.startDate !== start && logs.length > 0) { notify('已有学习记录时请先导出备份。第一版锁定起始日，避免记录错位。'); return }
    if (!updateData(d => ({ ...d, settings: settingsDraft }))) return
    notify('设置已保存。' + (settingsDraft.startDate ? '六周计划已排好。' : '开始日期仍为待定。'))
    if (settingsDraft.startDate && settingsDraft.startDate > today) setSelectedDate(settingsDraft.startDate)
  }
  const exportCalendar = () => {
    if (!start) { notify('请先保存开始日期，再导出日历提醒。'); return }
    downloadFile('IELTS六周学习提醒.ics', formatICS(schedule, data.settings.reminderTime, data.settings.includeOptional, data.settings.minutes), 'text/calendar;charset=utf-8')
    notify('日历文件已导出。导入系统日历后，请检查首个事件和提醒时间。')
  }
  const requestNotifications = async () => {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) { notify('此浏览器暂不支持。iPhone请先添加到主屏幕；系统日历提醒更适合第一版。'); return }
    try {
      const permission = await Notification.requestPermission()
      if (permission === 'granted') { const reg = await navigator.serviceWorker.getRegistration(); if (!reg) { notify('当前是开发预览，未注册离线服务。生产部署后再测试通知，或先使用日历提醒。'); return }; await reg.showNotification('稳步 IELTS', { body: '测试成功。第一版的网页提醒需要页面保持打开。', icon: './icon-192.png' }); notify('通知权限已开启。网页关闭后的定时提醒请使用系统日历。') }
      else notify('尚未开启通知。你仍可以使用系统日历提醒。')
    } catch { notify('通知暂不可用，请使用系统日历提醒。') }
  }
  const importBackup = async (file?: File) => {
    if (!file) return
    try {
      if (file.size > 10 * 1024 * 1024) throw Error('文件超过10MB')
      const candidate: unknown = JSON.parse(await file.text())
      if (!validateData(candidate)) throw Error('备份格式不匹配')
      setImported(candidate)
    } catch { notify('无法导入：请选择本应用导出的有效JSON备份。') }
    if (fileInput.current) fileInput.current.value = ''
  }
  const copyReport = async () => {
    const rows = logs.sort((a,b) => a.date.localeCompare(b.date)).map(l => `${l.date}｜${l.minutes}分钟｜新词${l.newWords}，复习${l.reviewedWords}｜听力${l.listeningCorrect ?? '-'} / ${l.listeningTotal ?? '-'}｜阅读${l.readingCorrect ?? '-'} / ${l.readingTotal ?? '-'}\n材料：${l.material || '未填'}\n写作/口语：${l.output || '未填'}\n困难：${l.difficulty || '未填'}\n下一步：${l.next || '待调整'}`)
    const unreported = schedule.filter(d => d.date < today && d.kind === 'core' && !data.logs[d.date]).map(d => d.date)
    const report = `雅思六周学习记录｜A类｜目标7 / 单项6.5\n开始日期：${start || '待定'}；周二四六核心，一三可选\n累计${logs.length}次打卡，${totalMinutes}分钟\n\n${rows.join('\n\n') || '尚未打卡'}\n\n核心日未反馈：${unreported.join('、') || '无'}\n请更新我的对话进度表，分析本周表现，并调整下一步任务。`
    try { await navigator.clipboard.writeText(report); notify('记录已复制，粘贴到这个对话即可让我复盘。') }
    catch { downloadFile('雅思打卡摘要.txt', report, 'text/plain;charset=utf-8'); notify('已导出文字摘要，可粘贴到这个对话。') }
  }
  const addWord = (event: React.FormEvent) => {
    event.preventDefault()
    if (data.vocabulary.some(w => w.word.toLowerCase() === wordDraft.word.trim().toLowerCase())) { notify('这个单词已经在词汇本中。'); return }
    try { const word = createWord(wordDraft, today); if (!updateData(d => ({ ...d, vocabulary: [...d.vocabulary, word] }))) return; setWordDraft({ word: '', meaning: '', example: '', source: '' }); setModal(null); notify('单词已加入，明天开始复习。') }
    catch { notify('请填写单词和释义，并检查文本长度。') }
  }
  const submitReview = (rating: 'again' | 'known') => {
    if (!currentWord) return
    if (!updateData(d => ({ ...d, vocabulary: d.vocabulary.map(w => w.id === currentWord.id ? reviewWord(w, rating, today) : w) }))) return
    setRevealed(false); notify(rating === 'known' ? '已记录：下次间隔复习已安排。' : '已记录：明天再巩固一次。')
  }

  const renderTaskList = (tasks: Task[], interactive = true) => { const mode = interactive ? dayMinutes : data.settings.minutes; return <div className="task-list">{tasks.filter(t => (mode === 60 ? t.minutes60 : t.minutes90) > 0).map((task, index) => {
    const meta = skills[task.skill]; const Icon = meta.icon; const done = checked.includes(task.id)
    return <div className={'task-row ' + (done && interactive ? 'is-done' : '')} key={task.id}>
      {interactive ? <button className={'task-check ' + (done ? 'checked' : '')} onClick={() => toggleTask(task.id)} aria-label={`${done ? '取消完成' : '完成'}：${task.title}`}>{done && <Check size={13}/>}</button> : <span className="task-number">{String(index + 1).padStart(2,'0')}</span>}
      <span className={'skill-icon ' + meta.color}><Icon size={18}/></span>
      <div className="task-body"><div className="task-title">{task.title}<span className={'skill-label ' + meta.color}>{meta.label}</span></div><p>{task.detail}</p>{task.material && <span className="material">{task.material}</span>}</div>
      <span className="task-duration">{mode === 60 ? task.minutes60 : task.minutes90}<small>分钟</small></span>
    </div>
  })}</div> }

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#" onClick={e => { e.preventDefault(); setTab('today') }}><span className="brand-mark"><Leaf size={23}/></span><div>稳步<span>IELTS STUDY</span></div></a>
      <div className="space-label">我的学习空间</div>
      <nav>{nav.map(item => <button className={'nav-item ' + (tab === item.id ? 'active' : '')} key={item.id} onClick={() => setTab(item.id)}><item.icon size={19}/><span>{item.label}</span>{item.id === 'vocab' && due.length > 0 && <b>{due.length}</b>}{tab === item.id && <span className="nav-dot"/>}</button>)}</nav>
      <div className="sidebar-journey"><span className="tiny-label">这一次，为自己</span><h3>把大目标，<br/>变成每天的一小步。</h3><div className="journey-line"><i/><i/><i/><i/><i/><i/></div><p>6 周 · 专注听读 · 稳步向前</p><Leaf size={50} className="journey-leaf"/></div>
      <div className="sidebar-bottom"><button className={'nav-item ' + (tab === 'settings' ? 'active' : '')} onClick={() => { openSettings() }}><Settings2 size={19}/>学习设置</button><button className="nav-item" onClick={() => setModal('help')}><CircleHelp size={19}/>使用指南</button><div className="profile"><span className="avatar">我</span><div>我的备考计划<small>A 类学术雅思</small></div><span className="local-tag">本机</span></div></div>
    </aside>
    <div className="main-shell">
      <header className="topbar"><div className="breadcrumbs">我的学习空间 <span>/</span> <strong>{tab === 'settings' ? '学习设置' : nav.find(n => n.id === tab)?.label}</strong></div><div className="topbar-right"><span className="local-status"><i/>本机保存</span><span className="top-date">{shortDate(today)}，星期{weekDays[weekday(today)]}</span><button className="icon-button" aria-label="提醒设置" onClick={() => { openSettings() }}><Bell size={19}/><i className="bell-dot"/></button><span className="avatar small">我</span></div></header>
      <main>
        {storageError && <div className="notice error">{storageError}<button onClick={() => downloadFile('原始学习备份.json', initialRaw ?? '{}')}>导出原始数据</button></div>}
        {tab === 'today' && <>
          <div className="page-heading"><div><div className="eyebrow">A LITTLE PROGRESS, EVERY DAY</div><h1>每天一小步，离目标近一点<span className="heading-dot">。</span></h1><p>把今天的一小时，留给更有把握的自己。</p></div><button className="button secondary" onClick={() => setShowFocus(true)}><Clock3 size={16}/>开始专注</button></div>
          <div className="hero-grid"><section className="hero-card"><div className="hero-copy"><span className="hero-tag"><i/>{start ? `第 ${actualWeek} 周 · ${currentPlan.title}` : '你的六周雅思备考计划'}</span><h2>先把听读练扎实，<br/>让进步有迹可循。</h2><p>每天 60 分钟，词汇与听读为主，写作口语持续积累。</p><div className="hero-footer"><button className="button light" onClick={() => start ? setTab('plan') : openSettings()}>{start ? '查看本周计划' : '设置开始日期'}<ArrowUpRight size={17}/></button><span><CalendarDays size={14}/>{start ? `${shortDate(start)}开始 · 共6周` : '开始日期待定 · 现在可预览'}</span></div></div><div className="hero-art" aria-hidden="true"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-book book-back"/><div className="art-book book-front"><span>ONE STEP<br/>AT A TIME.</span><div className="book-lines"/><span className="book-leaf"><Leaf size={40}/></span><small>YOUR IELTS JOURNEY</small></div><span className="art-spark s1">✦</span><span className="art-spark s2">✧</span><span className="art-spark s3">+</span></div></section><section className="goal-card"><div className="card-eyebrow">我的目标 <ArrowUpRight size={17}/></div><div className="goal-score">7.0<span>目标总分</span></div><div className="goal-divider"/><div className="goal-bottom"><div><strong>6.5</strong><span>各单项不低于</span></div><div><strong>6<span>周</span></strong><span>循序渐进备考</span></div></div><div className="goal-note">从诊断出发，每周调整节奏</div></section></div>
          <div className="stats-grid"><div className="mini-stat"><span className="stat-icon green"><CalendarDays size={20}/></span><div><span>累计学习</span><strong>{logs.length}<small>天</small></strong></div><span className="stat-note">从第一天开始</span></div><div className="mini-stat"><span className="stat-icon blue"><Clock3 size={20}/></span><div><span>累计投入</span><strong>{oneDecimal(totalMinutes / 60)}<small>小时</small></strong></div><span className="stat-note">每一分钟都算数</span></div><div className="mini-stat"><span className="stat-icon gold"><BookOpen size={20}/></span><div><span>我的词汇本</span><strong>{data.vocabulary.length}<small>个</small></strong></div><span className="stat-note">{due.length} 个待复习</span></div></div>
          <div className="content-grid"><section className="panel today-panel"><div className="panel-header"><div><h2>{!start ? '学习任务预览' : selectedDate === today ? '今日学习任务' : `${shortDate(selectedDate)}的任务`}<span className="badge">{dayMinutes} MIN</span></h2><p>{!start ? '第1周 · 周二核心日，选定开始日期后生成日历' : activeDay?.kind === 'rest' ? '今天留白，让大脑整理吸收。' : activeDay?.title ?? '当前日期不在六周计划内，可通过周计划选择日期。'}</p></div><span className="day-label">{start ? (activeDay?.kind === 'core' ? '核心日' : activeDay?.kind === 'optional' ? '可选日' : '休息日') : '核心日'}</span></div>
            {currentTasks.length > 0 ? renderTaskList(currentTasks) : <div className="empty-state"><Leaf size={32}/><h3>{activeDay?.kind === 'rest' ? '休息也是计划的一部分' : '还没到计划中的学习日'}</h3><p>不补堆积的任务。下个核心日，继续最重要的一项。</p><button className="text-button" onClick={() => setTab('plan')}>查看六周安排 <ArrowRight size={15}/></button></div>}
            <div className="task-footer"><span><CheckCircle2 size={15}/>{checked.filter(id => currentTasks.some(t => t.id === id)).length} / {currentTasks.length} 项已勾选{!currentLog && start ? ' · 待保存打卡' : ''}</span><button className="button primary" onClick={openCheckin}>{currentLog ? '编辑今日打卡' : '记录今日学习'}<ArrowRight size={16}/></button></div>
          </section><div className="right-stack"><section className="panel week-card"><div className="panel-header compact"><h2>本周节奏</h2><span className="muted">WEEK {String(actualWeek).padStart(2,'0')}</span></div><div className="week-strip">{[1,2,3,4,5,6,0].map((day,i) => { const item = weekSchedule.find(d => weekday(d.date) === day); const done = item && data.logs[item.date]; return <button key={day} className={'week-day ' + ([2,4,6].includes(day) ? 'core ' : [1,3].includes(day) ? 'optional ' : '') + (done ? 'done ' : '') + (item?.date === today ? 'today' : '')} onClick={() => { if (item) setSelectedDate(item.date); else { setPreviewDay(day === 0 || day === 5 ? 2 : day); setTab('plan') } }}><span>{weekDays[day]}</span><b>{done ? <Check size={15}/> : start && item ? Number(item.date.slice(8)) : ['一','二','三','四','五','六','日'][i]}</b></button> })}</div><div className="week-legend"><span><i className="core-dot"/>核心学习</span><span><i className="optional-dot"/>灵活选学</span><span><i className="rest-dot"/>休息</span></div><div className="week-progress-label"><span>核心日完成</span><strong>{completedCore} / 3</strong></div><div className="progress-track"><div style={{ width: `${completedCore / 3 * 100}%` }}/></div><button className="text-button full" onClick={() => setTab('plan')}>查看完整计划<ArrowRight size={15}/></button></section>
            <section className="vocab-nudge"><span className="nudge-icon"><BookOpen size={21}/></span><h3>记住单词，从遇见它开始。</h3><p>从今天的听读材料里挑选 8—12 个词，带着语境记，再按间隔复习。</p><button className="text-button" onClick={() => setTab('vocab')}>打开我的词汇本<ArrowUpRight size={16}/></button><span className="nudge-decor">Aa</span></section>
          </div></div>
          <div className="gentle-note"><Sparkles size={16}/><span>允许偶尔慢下来。可选日可以跳过，核心日没完成也不必把所有任务堆到明天。</span></div>
        </>}

        {tab === 'plan' && <>
          <div className="page-heading"><div><div className="eyebrow">YOUR SIX-WEEK ROADMAP</div><h1>六周，走好每一步。</h1><p>周二、四、六完成核心任务；周一、三按精力选学，周五、日休息。</p></div><div className="segmented"><button className={data.settings.minutes === 60 ? 'selected' : ''} onClick={() => updateData(d => ({ ...d, settings: { ...d.settings, minutes: 60 } }))}>60分钟</button><button className={data.settings.minutes === 90 ? 'selected' : ''} onClick={() => updateData(d => ({ ...d, settings: { ...d.settings, minutes: 90 } }))}>90分钟</button></div></div>
          <div className="notice"><CircleHelp size={17}/><span>目标总分7、单项6.5。高考成绩无法直接换算雅思分数；先测基础，再决定是否需要延长备考。{!start && ' 目前开始日期待定，以下为按周预览。'}</span></div>
          <div className="week-selector">{weeklyPlans.map(w => <button key={w.week} className={selectedWeek === w.week ? 'selected' : ''} onClick={() => setSelectedWeek(w.week)}><span>WEEK {String(w.week).padStart(2,'0')}</span><strong>{w.title}</strong></button>)}</div>
          <section className="panel phase-panel"><div className="phase-number">0{week.week}</div><div><span className="eyebrow">本周重点</span><h2>{week.title}</h2><p>{week.goal}</p><div className="checkpoint"><CheckCircle2 size={16}/>{week.checkpoint}</div></div></section>
          <div className="plan-layout"><div className="day-selector">{week.days.map(d => { const scheduled = schedule.find(s => s.week === selectedWeek && s.weekday === d.weekday); return <button key={d.weekday} className={previewDay === d.weekday ? 'selected' : ''} onClick={() => setPreviewDay(d.weekday)}><span>周{weekDays[d.weekday]}<small>{scheduled ? shortDate(scheduled.date) : d.kind === 'core' ? '核心学习日' : '灵活选学日'}</small></span><span className={'day-kind ' + d.kind}>{d.kind === 'core' ? '核心' : '可选'}</span><ChevronRight size={15}/></button> })}<p>周五、周日休息<br/>可选日不计入核心完成率</p></div><section className="panel plan-tasks"><div className="panel-header"><div><h2>周{weekDays[preview.weekday]} · {preview.title}</h2><p>{preview.kind === 'optional' ? '精力允许再做，可跳过，不累积欠账。' : '完成、复盘、记录，让每次练习留下反馈。'}</p></div><Clock3 size={20}/></div>{renderTaskList(preview.tasks, false)}{start && <div className="task-footer"><span>{preview.tasks.reduce((s,t) => s + (data.settings.minutes === 60 ? t.minutes60 : t.minutes90),0)}分钟 · 含词汇与复盘</span><button className="button primary" onClick={() => { const day = schedule.find(s => s.week === selectedWeek && s.weekday === preview.weekday); if (day) setSelectedDate(day.date); setTab('today') }}>查看当天任务<ArrowRight size={16}/></button></div>}</section></div>
          <div className="strategy-grid"><section className="panel prose"><h3>词汇怎么记</h3><p>60分钟版：新词8—12个，旧词20—40个，封顶12分钟。90分钟版：新词最多15个，旧词30—50个，封顶15分钟。优先词义、发音、搭配和原句，听力词要能听辨、拼写。</p><p>复习间隔为1、3、7、14、30天，从实际复习日往后计算。单词卡到期后保留，休息日不用强行清空。复习压力大时暂停加新词；连续两次回忆率≥80%，再少量加词。</p></section><section className="panel prose"><h3>错题怎么改</h3><p>听力：没听出声音 / 同义替换 / 跟丢定位 / 拼写与单复数。阅读：定位失败 / 句子没读懂 / 题型规则 / 时间不足。每次只选一个主要原因，写一句下次行动。</p><p>连续两次同题型正确率低于70%，下个同类任务改为一半题量、增加复盘；达到80%后再加量。分篇正确率仅用于追踪，不直接换算正式雅思分数。</p></section><section className="panel prose"><h3>没学完怎么办</h3><p>可选任务到周末自动放下。核心任务最多结转一个最关键的15分钟纠错单元，用它替换下次同科目的部分练习，不叠加。词汇先复习再加新，保持60/90分钟上限。</p><p>一周核心日少于2次：下周先保留词汇和一项听读训练，延后模拟，不用压缩休息补齐。六周结束后根据实测成绩决定下一阶段。</p></section></div>
        </>}

        {tab === 'vocab' && <>
          <div className="page-heading"><div><div className="eyebrow">WORDS THAT STAY WITH YOU</div><h1>在语境里遇见，在复习中记住。</h1><p>只收录你真正遇到的词。回忆之后，再揭开答案。</p></div><button className="button primary" onClick={() => setModal('word')}><Plus size={17}/>添加词汇</button></div>
          <div className="vocab-stats"><div><strong>{data.vocabulary.length}</strong><span>已收录词汇</span></div><div><strong>{due.length}</strong><span>今天待复习</span></div><div><strong>{data.vocabulary.reduce((s,w) => s + w.reviewCount,0)}</strong><span>累计回忆次数</span></div><div className="intervals"><span>间隔复习</span><p>1 <ArrowRight size={12}/> 3 <ArrowRight size={12}/> 7 <ArrowRight size={12}/> 14 <ArrowRight size={12}/> 30 天</p></div></div>
          <section className="panel flashcard">{currentWord ? <><span className="eyebrow">今日复习 · 还剩 {due.length} 个</span><h2>{currentWord.word}</h2><p className="word-source">{currentWord.source || '我的听读词汇'}</p>{revealed ? <div className="answer"><h3>{currentWord.meaning}</h3><p>{currentWord.example || '建议补充一条来自材料的原句。'}</p><div className="flash-actions"><button className="button secondary" onClick={() => submitReview('again')}>还不熟 · 明天再练</button><button className="button primary" onClick={() => submitReview('known')}>记住了<Check size={17}/></button></div></div> : <><p className="recall-prompt">试着说出词义、搭配，回想材料里的那句话。</p><button className="button primary" onClick={() => setRevealed(true)}>显示释义<ArrowRight size={16}/></button></>}</> : <div className="empty-state"><BookOpen size={38}/><h3>{data.vocabulary.length ? '今天的到期复习已完成' : '从今天遇到的第一个词开始'}</h3><p>{data.vocabulary.length ? '新词明天开始复习，到期后会出现在这里。' : '建议每天8—12个新词，记下释义、原句和出处。'}</p><button className="button primary" onClick={() => setModal('word')}><Plus size={16}/>添加词汇</button></div>}</section>
          <section className="panel"><div className="panel-header"><h2>我的词汇本</h2><span className="muted">{data.vocabulary.length} 个单词 · 自动保存在本机</span></div>{data.vocabulary.length === 0 ? <p className="list-empty">还没有单词。练习时遇到值得记住的词，就收进来。</p> : <div className="word-table">{[...data.vocabulary].reverse().map(w => <div className="word-row" key={w.id}><div><strong>{w.word}</strong><small>{w.source || '未填写出处'}</small></div><span>{w.meaning}</span><span className={'badge ' + (w.dueDate <= today ? 'warm' : '')}>{w.dueDate <= today ? '待复习' : shortDate(w.dueDate) + '复习'}</span></div>)}</div>}</section>
        </>}

        {tab === 'progress' && <>
          <div className="page-heading"><div><div className="eyebrow">EVERY EFFORT LEAVES A TRACE</div><h1>让你的努力，看得见。</h1><p>记录事实，再调整方法。没有反馈的核心日会保留为“未反馈”。</p></div><button className="button secondary" onClick={copyReport}><Copy size={16}/>复制记录给教练</button></div>
          <div className="stats-grid"><div className="mini-stat"><span className="stat-icon green"><CheckCircle2 size={20}/></span><div><span>累计打卡</span><strong>{logs.length}<small>天</small></strong></div></div><div className="mini-stat"><span className="stat-icon blue"><Clock3 size={20}/></span><div><span>学习时长</span><strong>{totalMinutes}<small>分钟</small></strong></div></div><div className="mini-stat"><span className="stat-icon gold"><CalendarDays size={20}/></span><div><span>核心日未反馈</span><strong>{schedule.filter(d => d.kind === 'core' && d.date < today && !data.logs[d.date]).length}<small>天</small></strong></div></div></div>
          <section className="panel"><div className="panel-header"><h2>六周学习日历</h2><span className="muted">点击已到来的日期，查看或补充记录</span></div>{start ? <><div className="calendar-grid calendar-head">{['一','二','三','四','五','六','日'].map(day => <span key={day}>周{day}</span>)}</div><div className="calendar-grid">{schedule.map(d => { const state = status(d.date,d.kind,d.tasks); return <button key={d.date} className={'calendar-cell ' + (data.logs[d.date] ? 'recorded ' : '') + (d.date === today ? 'is-today ' : '') + (state === '未反馈' ? 'missing ' : '') + (d.kind === 'rest' ? 'rest' : '')} onClick={() => { setSelectedDate(d.date); setTab('today') }}><span>{shortDate(d.date)}</span><strong>{state}</strong><small>{data.logs[d.date] ? `${data.logs[d.date].minutes}分钟` : d.kind === 'core' ? '核心' : d.kind === 'optional' ? '可选' : '休息'}</small></button>})}</div></> : <div className="empty-state"><CalendarDays size={36}/><h3>开始日期还未确定</h3><p>选定一个周一作为起点，六周日历会自动生成。</p><button className="button primary" onClick={() => openSettings()}>设置开始日期<ArrowRight size={15}/></button></div>}</section>
          <div className="strategy-grid two"><section className="panel prose"><h3>每周复盘怎么做</h3><p>每周六看四件事：核心日完成数、听力/阅读正确数与用时、反复出现的错因、写作/口语产出。相同题型的两次结果才适合比较。</p><p>{logs.length === 0 ? '目前还没有记录。第一周先完成诊断，再据此调整。' : `已记录${logs.length}天，总计${totalMinutes}分钟。${completedCore < 2 ? '本周先保证两个核心日，优先恢复节奏。' : '保持核心日节奏，下一步聚焦重复错因。'}`}</p><button className="text-button" onClick={copyReport}>复制完整摘要，交给我复盘<ArrowUpRight size={15}/></button></section><section className="panel prose"><h3>对话与网页如何配合</h3><p>网页记录保存在这台设备的浏览器中。点击“复制记录给教练”，把摘要粘贴到这个对话，我就能据此更新进度表、分析错题和调整下一步。</p><p>浏览器记录不会自动发送到对话。手机和电脑各自保存；可以导出JSON备份，在另一台设备手动导入。</p></section></div>
          <section className="panel"><div className="panel-header"><h2>最近的学习记录</h2><button className="text-button" onClick={() => downloadFile('IELTS学习备份.json', JSON.stringify(data,null,2))}><Download size={15}/>导出备份</button></div>{logs.length ? <div className="log-list">{logs.sort((a,b) => b.date.localeCompare(a.date)).map(l => <button key={l.date} onClick={() => { setSelectedDate(l.date); setTab('today') }}><span className="log-date">{shortDate(l.date)}<small>{l.date}</small></span><div><strong>{l.material || '今日学习记录'}</strong><p>{l.difficulty || l.output || '已保存打卡，点击补充练习内容。'}</p></div><span>{l.minutes}分钟<small>新词{l.newWords} · 复习{l.reviewedWords}</small></span><ChevronRight size={16}/></button>)}</div> : <p className="list-empty">第一条学习记录，会成为你进步的起点。</p>}</section>
        </>}

        {tab === 'settings' && <>
          <div className="page-heading"><div><div className="eyebrow">MAKE IT FIT YOUR LIFE</div><h1>让计划，适合你的生活。</h1><p>先选定开始日期，再让提醒帮你留出学习时间。</p></div></div>
          <div className="settings-grid"><form className="panel settings-panel" onSubmit={saveSettings}><div className="panel-header"><h2>计划与提醒设置</h2><Settings2 size={19}/></div><div className="form-body"><label>计划开始日期<input type="date" value={settingsDraft.startDate} disabled={logs.length > 0} onChange={e => setSettingsDraft(s => ({ ...s, startDate: e.target.value }))}/><small>以周一为周起点，连续六周；周二开始核心学习。尚未确定可以留空。</small></label><div className="field-row"><label>每日学习时长<select value={settingsDraft.minutes} onChange={e => setSettingsDraft(s => ({ ...s, minutes: Number(e.target.value) as 60 | 90 }))}><option value={60}>60分钟 · 日常版</option><option value={90}>90分钟 · 扩展版</option></select></label><label>提醒时间 · 北京时间<input type="time" value={settingsDraft.reminderTime} required onChange={e => setSettingsDraft(s => ({ ...s, reminderTime: e.target.value }))}/></label></div><div className="schedule-summary"><span>核心日 <b>周二 / 周四 / 周六</b></span><span>可选日 <b>周一 / 周三</b></span><span>休息日 <b>周五 / 周日</b></span></div><label className="checkbox-field"><input type="checkbox" checked={settingsDraft.includeOptional} onChange={e => setSettingsDraft(s => ({ ...s, includeOptional: e.target.checked }))}/><span>可选学习日也提醒我<small>默认只提醒每周三个核心日。</small></span></label><button className="button primary" type="submit">保存设置<Check size={16}/></button></div></form>
            <section className="panel settings-panel"><div className="panel-header"><h2>在iPhone上提醒自己</h2><Bell size={19}/></div><div className="form-body prose"><div className="recommended">推荐 · 系统日历提醒</div><h3>关掉网页，也能留一份提醒。</h3><p>保存开始日期后，导出六周的日历事件，带学习内容与开始时提醒。导入iPhone系统日历，并检查日历通知权限。可通过Mac日历同步、邮件附件或支持导入ICS的日历工具添加。</p><button className="button primary" type="button" onClick={exportCalendar}><Download size={16}/>导出系统日历 .ics</button><div className="divider"/><h3>网页内提醒</h3><p>网页打开时，在设定时间显示提示。支持的浏览器可授权系统通知。第一版没有推送服务器，网页关闭后不会主动唤醒。</p><button className="button secondary" type="button" onClick={requestNotifications}><Bell size={16}/>开启并测试网页通知</button></div></section>
            <section className="panel settings-panel"><div className="panel-header"><h2>数据与备份</h2><Download size={19}/></div><div className="form-body prose"><p>记录存放在当前浏览器。清理网站数据、换设备或换网址前，请先导出。相同设备的Safari与主屏幕网页可能使用不同存储，安装后也建议核对记录。</p><div className="button-row"><button className="button secondary" onClick={() => downloadFile('IELTS学习备份.json', JSON.stringify(data,null,2))}><Download size={16}/>导出JSON</button><button className="button secondary" onClick={() => fileInput.current?.click()}><Upload size={16}/>导入备份</button></div><input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={e => void importBackup(e.target.files?.[0])}/><button className="text-button" onClick={copyReport}><Copy size={16}/>复制学习摘要到对话</button></div></section>
            <section className="panel settings-panel"><div className="panel-header"><h2>安装到主屏幕</h2><Leaf size={19}/></div><div className="form-body prose"><p>用iPhone的Safari打开部署后的HTTPS地址，轻点“分享”，选择“添加到主屏幕”。首次联网打开后，已缓存的页面可以离线使用，记录继续保存在手机本机。</p><p>当前本地预览用于检查功能。要在iPhone稳定使用，需要把网页部署为HTTPS站点；没有上传剑桥原题，练习时打开你已有的资料。</p><button className="text-button" onClick={() => setModal('help')}>查看项目与使用说明<ArrowUpRight size={16}/></button></div></section>
          </div>
        </>}
        <footer className="page-footer"><span><Leaf size={13}/>稳步 IELTS · 记录每一小步</span><span>A类 · 六周计划 · 数据仅存本机</span></footer>
      </main>
    </div>
    <nav className="mobile-nav">{nav.map(n => <button className={tab === n.id ? 'active' : ''} key={n.id} onClick={() => setTab(n.id)}><n.icon size={21}/><span>{n.label}</span></button>)}<button className={tab === 'settings' ? 'active' : ''} onClick={() => { openSettings() }}><Settings2 size={21}/><span>设置</span></button></nav>
    {toast && <div className="toast" role="status"><CheckCircle2 size={18}/>{toast}<button onClick={() => setToast('')} aria-label="关闭提示"><X size={16}/></button></div>}
    {(modal || showFocus || imported) && <div className="modal-backdrop" onClick={() => { setModal(null); setShowFocus(false); setImported(null) }}><div className={'modal ' + (modal === 'checkin' ? 'wide' : '')} role="dialog" aria-modal="true" aria-label={modal === 'checkin' ? '学习打卡' : modal === 'word' ? '添加词汇' : showFocus ? '专注计时' : imported ? '导入备份' : '使用指南'} onClick={e => e.stopPropagation()}><button className="modal-close icon-button" aria-label="关闭弹窗" onClick={() => { setModal(null); setShowFocus(false); setImported(null) }}><X size={21}/></button>
      {modal === 'checkin' && <form onSubmit={saveCheckin}><div className="eyebrow">TODAY COUNTS</div><h2>{shortDate(draft.date)} · 学习打卡</h2><p className="modal-subtitle">记录实际完成情况，部分完成也值得记下来。</p><div className="field-row three"><label>学习时长 / 分钟<input autoFocus type="number" min="0" max="1440" required value={draft.minutes} onChange={e => setDraft(d => ({ ...d, minutes: Number(e.target.value) }))}/></label><label>新学词汇 / 个<input type="number" min="0" max="2000" required value={draft.newWords} onChange={e => setDraft(d => ({ ...d, newWords: Number(e.target.value) }))}/></label><label>复习词汇 / 个<input type="number" min="0" max="2000" required value={draft.reviewedWords} onChange={e => setDraft(d => ({ ...d, reviewedWords: Number(e.target.value) }))}/></label></div><div className="checkin-tasks">{currentTasks.map(t => <label className="checkbox-field" key={t.id}><input type="checkbox" checked={draft.completed.includes(t.id)} onChange={() => setDraft(d => ({ ...d, completed: d.completed.includes(t.id) ? d.completed.filter(id => id !== t.id) : [...d.completed,t.id] }))}/>{t.title}</label>)}</div><label>练习材料与内容<input maxLength={5000} value={draft.material} placeholder="如：剑18 Test 1，听力全套 / 阅读Passage 1" onChange={e => setDraft(d => ({ ...d, material: e.target.value }))}/></label><div className="field-row"><div className="score-field"><span>听力 · 正确 / 总题数</span><div><input aria-label="听力正确数" type="number" min="0" max="100" value={draft.listeningCorrect ?? ''} placeholder="—" onChange={e => setDraft(d => ({ ...d, listeningCorrect: e.target.value === '' ? null : Number(e.target.value) }))}/><b>/</b><input aria-label="听力总题数" type="number" min="1" max="100" value={draft.listeningTotal ?? ''} placeholder="—" onChange={e => setDraft(d => ({ ...d, listeningTotal: e.target.value === '' ? null : Number(e.target.value) }))}/></div></div><div className="score-field"><span>阅读 · 正确 / 总题数</span><div><input aria-label="阅读正确数" type="number" min="0" max="100" value={draft.readingCorrect ?? ''} placeholder="—" onChange={e => setDraft(d => ({ ...d, readingCorrect: e.target.value === '' ? null : Number(e.target.value) }))}/><b>/</b><input aria-label="阅读总题数" type="number" min="1" max="100" value={draft.readingTotal ?? ''} placeholder="—" onChange={e => setDraft(d => ({ ...d, readingTotal: e.target.value === '' ? null : Number(e.target.value) }))}/></div></div></div><label>写作 / 口语产出<textarea rows={2} maxLength={5000} value={draft.output} placeholder="如：写了一段主体段 / 录制了1分钟Part 1回答" onChange={e => setDraft(d => ({ ...d, output: e.target.value }))}/></label><div className="field-row"><label>困难 / 未完成任务<textarea rows={2} maxLength={5000} value={draft.difficulty} placeholder="卡在哪里？主要错因是什么？" onChange={e => setDraft(d => ({ ...d, difficulty: e.target.value }))}/></label><label>下次行动<textarea rows={2} maxLength={5000} value={draft.next} placeholder="只写一个最重要的改进动作" onChange={e => setDraft(d => ({ ...d, next: e.target.value }))}/></label></div><div className="modal-actions"><span className="muted">保存到本机，可随时修改</span><button className="button primary" type="submit">保存打卡<Check size={17}/></button></div></form>}
      {modal === 'word' && <form onSubmit={addWord}><div className="eyebrow">A WORD IN CONTEXT</div><h2>收录一个新词</h2><p className="modal-subtitle">留下遇见它的语境，明天再来回忆。</p><label>单词或短语<input autoFocus required maxLength={100} value={wordDraft.word} onChange={e => setWordDraft(w => ({ ...w, word: e.target.value }))} placeholder="如：sustainable"/></label><label>释义与搭配<input required maxLength={500} value={wordDraft.meaning} onChange={e => setWordDraft(w => ({ ...w, meaning: e.target.value }))} placeholder="如：可持续的；sustainable development"/></label><label>原句<textarea rows={3} maxLength={1500} value={wordDraft.example} onChange={e => setWordDraft(w => ({ ...w, example: e.target.value }))} placeholder="把材料中包含它的句子摘下来"/></label><label>材料出处<input maxLength={300} value={wordDraft.source} onChange={e => setWordDraft(w => ({ ...w, source: e.target.value }))} placeholder="如：剑18 Test 1 阅读Passage 1"/></label><div className="modal-actions"><span className="muted">首次复习：{shortDate(addDays(today,1))}</span><button className="button primary" type="submit">加入词汇本<Plus size={16}/></button></div></form>}
      {modal === 'help' && <div className="prose"><div className="eyebrow">A SMALL GUIDE</div><h2>把稳步，用成你的学习伙伴。</h2><p>1. 在“六周计划”预览每周任务。选一个周一作为起点，在设置中保存；正式学习日是周二、四、六。</p><p>2. 用已有剑桥资料练习，勾选任务并填写打卡。网页不包含原题或自动作文判分，写作与口语样本可发到这个对话获得反馈。</p><p>3. 新词加入词汇本，按1、3、7、14、30天间隔回忆。打开页面不会自动算完成，主动点击复习结果后才更新。</p><p>4. 每周复制打卡摘要到这个对话；我会根据记录调整后续安排。休息日正常留白，未反馈不等于没学。</p><p>5. 在设置中导出日历提醒与JSON备份。网页首次安装和移动设备使用需要HTTPS地址。第一版在本机运行，尚未发布。</p><div className="divider"/><h3>开源项目与复用</h3><p>实际采用 Vite 的React/TypeScript模板与 vite-plugin-pwa 离线组件，图标来自Lucide，均为许可明确的开源组件。打卡与间隔复习按本次需求实现。</p><div className="source-links"><a href="https://github.com/vitejs/vite" target="_blank" rel="noreferrer">Vite <ExternalLink size={13}/></a><a href="https://github.com/vite-pwa/vite-plugin-pwa" target="_blank" rel="noreferrer">Vite PWA <ExternalLink size={13}/></a><a href="https://github.com/jofoerster/habitsync" target="_blank" rel="noreferrer">HabitSync参考 <ExternalLink size={13}/></a></div></div>}
      {showFocus && <div className="focus-content"><span className="eyebrow">JUST THIS MOMENT</span><h2>给自己一段专注时间</h2><div className="focus-clock">{String(Math.floor(focus.seconds / 60)).padStart(2,'0')}<span>:</span>{String(focus.seconds % 60).padStart(2,'0')}</div><p>专注25分钟，休息5分钟。计时不会自动计入学习记录。</p><div className="flash-actions"><button className="button secondary" onClick={() => setFocus({ seconds: 1500, running: false, target: 0 })}><RotateCcw size={17}/>重置</button><button className="button primary" onClick={() => setFocus(f => ({ ...f, running: !f.running && f.seconds > 0, target: Date.now() + f.seconds * 1000 }))}>{focus.running ? <Pause size={17}/> : <Play size={17}/>} {focus.running ? '暂停' : '开始'}</button></div></div>}
      {imported && <div className="prose"><h2>确认恢复这份备份</h2><p>备份含{Object.keys(imported.logs).length}条打卡、{imported.vocabulary.length}个单词，开始日为{imported.settings.startDate || '待定'}。导入会替换当前本机数据，建议先导出当前记录。</p><div className="button-row"><button className="button secondary" onClick={() => downloadFile('导入前学习备份.json', JSON.stringify(data,null,2))}>先导出当前数据</button><button className="button primary" onClick={() => { if (initial.error) { try { localStorage.setItem(storageKey, JSON.stringify(imported)); window.location.reload() } catch { notify('恢复失败，请检查浏览器存储权限。') }; return } if (updateData(imported)) { setSettingsDraft(imported.settings); setImported(null); notify('备份已恢复。') } }}>确认替换并恢复</button></div></div>}
    </div></div>}
  </div>
}
export default App
