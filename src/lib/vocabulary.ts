/**
 * The stage is the interval currently scheduled, in [1, 3, 7, 14, 30] days.
 * Each interval starts on the day the learner actually reviews the word.
 * A new word starts at stage 0 (tomorrow); a successful review moves up one
 * stage. "Again" resets to stage 0. Stage 4 repeats every 30 days.
 */
export interface VocabularyItem {
  id: string
  word: string
  meaning: string
  example: string
  source: string
  addedDate: string
  dueDate: string
  stage: number
  reviewCount: number
}

export interface WordInput {
  word: string
  meaning: string
  example?: string
  source?: string
}

export type ReviewRating = 'again' | 'known'

export const REVIEW_INTERVALS = [1, 3, 7, 14, 30] as const

const limits = { id: 120, word: 100, meaning: 500, example: 1500, source: 300 }
const maxWords = 10000

function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value
}

function requireDate(value: string): void {
  if (!isValidDate(value)) throw new TypeError('日期必须是有效的 YYYY-MM-DD。')
}

function addDays(value: string, count: number): string {
  const parsed = new Date(`${value}T00:00:00Z`)
  parsed.setUTCDate(parsed.getUTCDate() + count)
  const result = parsed.toISOString().slice(0, 10)
  if (!isValidDate(result)) throw new RangeError('复习日期超出支持的范围。')
  return result
}

function validText(value: unknown, max: number, required = false): value is string {
  return typeof value === 'string' && value.length <= max && (!required || value.trim().length > 0)
}

function isVocabularyItem(value: unknown): value is VocabularyItem {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const item = value as Record<string, unknown>
  return validText(item.id, limits.id, true)
    && validText(item.word, limits.word, true)
    && validText(item.meaning, limits.meaning, true)
    && validText(item.example, limits.example)
    && validText(item.source, limits.source)
    && isValidDate(item.addedDate)
    && isValidDate(item.dueDate)
    && item.dueDate >= item.addedDate
    && Number.isInteger(item.stage)
    && typeof item.stage === 'number' && item.stage >= 0 && item.stage < REVIEW_INTERVALS.length
    && Number.isSafeInteger(item.reviewCount)
    && typeof item.reviewCount === 'number' && item.reviewCount >= 0
}

/** Validate a whole imported list; duplicate IDs and oversized lists are rejected. */
export function validateVocabularyItems(value: unknown): value is VocabularyItem[] {
  if (!Array.isArray(value) || value.length > maxWords) return false
  const ids = new Set<string>()
  for (const item of value) {
    if (!isVocabularyItem(item) || ids.has(item.id)) return false
    ids.add(item.id)
  }
  return true
}

export function createWord(input: WordInput, dateStr: string): VocabularyItem {
  requireDate(dateStr)
  if (typeof input !== 'object' || input === null) throw new TypeError('请填写词汇和释义。')
  const item: VocabularyItem = {
    id: globalThis.crypto?.randomUUID?.()
      ?? `word-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`,
    word: typeof input.word === 'string' ? input.word.trim() : '',
    meaning: typeof input.meaning === 'string' ? input.meaning.trim() : '',
    example: typeof input.example === 'string' ? input.example.trim() : '',
    source: typeof input.source === 'string' ? input.source.trim() : '',
    addedDate: dateStr,
    dueDate: addDays(dateStr, REVIEW_INTERVALS[0]),
    stage: 0,
    reviewCount: 0,
  }
  if (!isVocabularyItem(item)) throw new TypeError('请检查词汇、释义和文本长度。')
  return item
}

/** Recording a review is explicit: merely opening the page never changes a word. */
export function reviewWord(item: VocabularyItem, rating: ReviewRating, dateStr: string): VocabularyItem {
  requireDate(dateStr)
  if (!isVocabularyItem(item)) throw new TypeError('词汇记录无效。')
  if (rating !== 'again' && rating !== 'known') throw new TypeError('复习结果无效。')
  if (dateStr < item.addedDate) throw new RangeError('复习日期不能早于添加日期。')
  if (item.reviewCount === Number.MAX_SAFE_INTEGER) throw new RangeError('复习次数超出支持的范围。')
  const stage = rating === 'again' ? 0 : Math.min(item.stage + 1, REVIEW_INTERVALS.length - 1)
  return {
    ...item,
    stage,
    dueDate: addDays(dateStr, REVIEW_INTERVALS[stage]),
    reviewCount: item.reviewCount + 1,
  }
}

/** Overdue words remain due; sorting is stable by date, then word. */
export function dueWords(words: VocabularyItem[], dateStr: string): VocabularyItem[] {
  requireDate(dateStr)
  return words.filter(item => item.dueDate <= dateStr)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.word.localeCompare(b.word))
}
