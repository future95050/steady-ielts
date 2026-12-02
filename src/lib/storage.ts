import { validateVocabularyItems } from './vocabulary.ts'
import type { VocabularyItem } from './vocabulary.ts'

export type DayLog = {
  date: string; minutes: number; planMinutes?: 60 | 90; completed: string[]; newWords: number; reviewedWords: number;
  listeningCorrect: number | null; listeningTotal: number | null;
  readingCorrect: number | null; readingTotal: number | null;
  material: string; output: string; difficulty: string; next: string;
}
export type AppData = {
  version: 1; settings: { startDate: string; reminderTime: string; includeOptional: boolean; minutes: 60 | 90 };
  logs: Record<string, DayLog>; vocabulary: VocabularyItem[];
}
export const storageKey = 'steady-ielts-v1'
export const defaultData: AppData = {
  version: 1, settings: { startDate: '', reminderTime: '20:30', includeOptional: false, minutes: 60 },
  logs: {}, vocabulary: [],
}
export function validDate(s: unknown): s is string {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const d = new Date(s + 'T00:00:00Z')
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}
const boundedText = (s: unknown) => typeof s === 'string' && s.length <= 5000
const count = (n: unknown) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 2000
export function validateData(value: unknown): value is AppData {
  if (!value || typeof value !== 'object') return false
  const d = value as AppData
  if (d.version !== 1 || !d.settings || !d.logs || Array.isArray(d.logs) || typeof d.logs !== 'object') return false
  const s = d.settings
  if (s.startDate !== '' && (!validDate(s.startDate) || new Date(s.startDate + 'T00:00:00Z').getUTCDay() !== 1)) return false
  if (typeof s.reminderTime !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(s.reminderTime) || typeof s.includeOptional !== 'boolean' || ![60,90].includes(s.minutes)) return false
  if (Object.keys(d.logs).length > 5000 || !validateVocabularyItems(d.vocabulary) || d.vocabulary.length > 10000) return false
  return Object.entries(d.logs).every(([key, l]) => {
    if (!l || !validDate(key) || key !== l.date || !count(l.minutes) || l.minutes > 1440 || !count(l.newWords) || !count(l.reviewedWords)) return false
    if (l.planMinutes !== undefined && ![60,90].includes(l.planMinutes)) return false
    if (!Array.isArray(l.completed) || l.completed.length > 20 || !l.completed.every(id => typeof id === 'string' && /^[\w-]{1,100}$/.test(id))) return false
    if (![l.material,l.output,l.difficulty,l.next].every(boundedText)) return false
    return [['listeningCorrect','listeningTotal'],['readingCorrect','readingTotal']].every(([c,t]) => {
      const correct = l[c as keyof DayLog], total = l[t as keyof DayLog]
      return (correct === null && total === null) || (count(correct) && count(total) && (total as number) > 0 && (correct as number) <= (total as number) && (total as number) <= 100)
    })
  })
}
export function loadData(): { data: AppData; error: string } {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return { data: structuredClone(defaultData), error: '' }
    const parsed: unknown = JSON.parse(raw)
    if (!validateData(parsed)) return { data: structuredClone(defaultData), error: '旧记录格式异常，已保留原始数据。请先导出原始备份，再恢复有效备份。' }
    return { data: parsed, error: '' }
  } catch { return { data: structuredClone(defaultData), error: '暂时无法读取本机记录，请检查浏览器存储设置。' } }
}
export function emptyLog(date: string): DayLog {
  return { date, minutes: 60, completed: [], newWords: 0, reviewedWords: 0, listeningCorrect: null, listeningTotal: null, readingCorrect: null, readingTotal: null, material: '', output: '', difficulty: '', next: '' }
}
export function downloadFile(filename: string, content: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
