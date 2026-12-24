import type { AppState, DifficultyLevel, HistoryEntry } from '../../types'
import { formatLocalDate } from './date'
import { visibleStreak } from './streak'
import { CATEGORIES, JOBS, type AnswerRecord, type Category, type Feedback, type Job, type Progress, type Result } from '../itterview'

function toResult(entry: HistoryEntry): Result {
  if (entry.isUnknown) return 'unknown'
  return entry.isCorrect ? 'correct' : 'incorrect'
}

/** 저장된 주제가 지금 목록에 없으면 undefined */
export function toCategory(focusTopic: string): Category | undefined {
  return CATEGORIES.find((c) => c === focusTopic)
}

/** 저장된 직무가 지금 목록에 없으면 undefined */
export function toJob(targetJob: string): Job | undefined {
  return JOBS.find((j) => j === targetJob)
}

function toRecord(entry: HistoryEntry): AnswerRecord {
  return { date: entry.date, question: stripBold(entry.question), answer: entry.answer ?? '', feedback: toFeedback(entry) }
}

export function toProgress(state: AppState, today: Date): Progress {
  return {
    today,
    streak: visibleStreak(state.streak, state.lastCheckIn, formatLocalDate(today)),
    level: state.userProfile.difficultyLevel,
    category: toCategory(state.userProfile.focusTopic),
    history: Object.fromEntries(state.history.map((entry) => [entry.date, toResult(entry)])),
    records: state.history.map(toRecord).sort((a, b) => a.date.localeCompare(b.date)),
  }
}

/** AI가 넣은 굵은 글씨 표시(**)를 지운다. 질문처럼 마크다운을 해석하지 않는 자리에 쓴다. */
export function stripBold(text: string): string {
  return text.replace(/\*\*([^*]+)\*\*/g, '$1')
}

export function toFeedback(entry: HistoryEntry): Feedback {
  return {
    result: toResult(entry),
    feedback: entry.feedback,
    followUp: entry.isCorrect && entry.followUpQuestion ? stripBold(entry.followUpQuestion) : undefined,
    modelAnswer: (entry.isCorrect && entry.modelAnswer) || undefined,
    encouragement: !entry.isCorrect && entry.encouragement ? stripBold(entry.encouragement) : undefined,
  }
}

const NEXT_LEVEL: Record<DifficultyLevel, DifficultyLevel | null> = { 기초: '보통', 보통: '심화', 심화: null }
const IS: Record<DifficultyLevel, string> = { 기초: '기초예요', 보통: '보통이에요', 심화: '심화예요' }
const TO: Record<DifficultyLevel, string> = { 기초: '기초로', 보통: '보통으로', 심화: '심화로' }

/** 채점 직후 보여줄 난이도 안내. 난이도 자체는 calculateDifficulty가 정하고 여기서는 문구만 고른다. */
export function levelMessage(previous: DifficultyLevel, current: DifficultyLevel, isCorrect: boolean): string {
  if (isCorrect) {
    if (previous !== current) return `2번 연속 정답이라 난이도가 ${TO[current]} 올라갔어요.`
    const next = NEXT_LEVEL[current]
    if (!next) return '지금 가장 높은 심화 난이도를 풀고 있어요.'
    return `지금 난이도는 ${IS[current]}. 내일도 정답이면 ${TO[next]} 올라가요.`
  }
  if (previous !== current) return `오늘도 참여로 기록했어요. 다음 문제는 ${current} 난이도로 차근차근 풀어봐요.`
  return `오늘도 참여로 기록했어요. 난이도는 ${current} 그대로예요.`
}
