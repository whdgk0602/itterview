import type { History, Result } from './types'

export type DayState = 'correct' | 'incorrect' | 'missed' | 'before' | 'today' | 'future'

export interface Day {
  date: Date
  state: DayState
  isToday: boolean
}

export const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'] as const

export function dateKey(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
}

/** 그 날짜가 속한 주의 월요일 */
export function weekStart(d: Date): Date {
  return addDays(d, -((d.getDay() + 6) % 7))
}

/**
 * 이번 주 분야를 골라야 하는지 확인합니다. 질문을 만들기 전에 호출하세요.
 * @param pickedAt 마지막으로 분야를 고른 날짜 키(온보딩 포함). 기록이 없으면 undefined
 */
export function needsCategoryPick(pickedAt: string | undefined, today: Date): boolean {
  return !pickedAt || pickedAt < dateKey(weekStart(today))
}

const toState = (r: Result): DayState => (r === 'correct' ? 'correct' : 'incorrect')

/** 월요일부터 7칸씩 4줄. 마지막 줄이 이번 주입니다. 첫 답변보다 앞선 날은 쉰 날이 아니라 before입니다. */
export function lastFourWeeks(today: Date, history: History): Day[] {
  const first = addDays(weekStart(today), -21)
  const todayKey = dateKey(today)
  const startKey = Object.keys(history).sort()[0] ?? todayKey
  return Array.from({ length: 28 }, (_, i) => {
    const date = addDays(first, i)
    const key = dateKey(date)
    const done = history[key]
    const isToday = key === todayKey
    const state: DayState = done ? toState(done) : isToday ? 'today' : key > todayKey ? 'future' : key < startKey ? 'before' : 'missed'
    return { date, state, isToday }
  })
}

const LABEL: Record<DayState, string> = {
  correct: '정답',
  incorrect: '오답',
  missed: '미참여',
  before: '시작 전',
  today: '오늘, 아직 답변 전',
  future: '아직 오지 않음',
}

export function dayLabel({ date, state }: Day): string {
  return `${date.getMonth() + 1}월 ${date.getDate()}일 ${LABEL[state]}`
}

export function weekdayName(d: Date): string {
  return `${WEEKDAYS[(d.getDay() + 6) % 7]}요일`
}
