import { formatLocalDate } from './date'

const PENDING_KEY = 'ai-coaching-mvp:pending'

/** 아직 채점받지 못한 질문과 작성 중인 답변. 새로고침해도 같은 질문에 이어 쓸 수 있게 저장한다. */
export interface PendingAnswer {
  date: string // 질문을 받은 날, YYYY-MM-DD
  question: string
  answer: string
  replaced?: boolean // "문제가 이상해요"로 이미 한 번 바꾼 질문
}

export function loadPending(): PendingAnswer | null {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(PENDING_KEY) ?? 'null') as Partial<PendingAnswer> | null
    if (!parsed || typeof parsed.date !== 'string' || typeof parsed.question !== 'string' || typeof parsed.answer !== 'string') return null
    return { date: parsed.date, question: parsed.question, answer: parsed.answer, ...(parsed.replaced === true && { replaced: true }) }
  } catch {
    return null
  }
}

export function savePending(pending: PendingAnswer | null): void {
  if (pending) window.localStorage.setItem(PENDING_KEY, JSON.stringify(pending))
  else window.localStorage.removeItem(PENDING_KEY)
}

/** 날이 바뀌면 새 질문을 받는다. 단, 쓰던 답변이 있으면 채점받을 때까지 버리지 않는다. */
export function keepPending(pending: PendingAnswer | null, today: Date): PendingAnswer | null {
  if (!pending) return null
  return pending.date === formatLocalDate(today) || pending.answer.trim() ? pending : null
}
