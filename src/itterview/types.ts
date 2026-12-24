export const JOBS = ['프론트엔드 개발자', '백엔드 개발자', 'iOS 개발자', 'Android 개발자'] as const
export const CATEGORIES = ['운영체제(OS)', '네트워크', '자료구조', '데이터베이스', '알고리즘'] as const

export type Job = (typeof JOBS)[number]
export type Category = (typeof CATEGORIES)[number]
export type Level = '기초' | '보통' | '심화'

/** unknown은 "모르겠어요"로 제출한 경우입니다. 기록과 난이도에서는 오답으로 다룹니다. */
export type Result = 'correct' | 'incorrect' | 'unknown'

/** 채점 API에서 받아야 하는 형태입니다. */
export interface Feedback {
  result: Result
  /** 정답이면 피드백, 오답이나 모르겠어요면 정답 해설 */
  feedback: string
  /** correct일 때만 */
  followUp?: string
  /** correct일 때만. 예전 기록에는 없습니다. */
  modelAnswer?: string
  /** incorrect, unknown일 때만 */
  encouragement?: string
}

/** 날짜 키는 사용자 기기 시간 기준 YYYY-MM-DD입니다. */
export type History = Record<string, Result>

/** 답변을 마친 하루의 기록 */
export interface AnswerRecord {
  /** YYYY-MM-DD */
  date: string
  question: string
  /** 예전 기록에는 답변이 없어 빈 문자열일 수 있습니다. */
  answer: string
  feedback: Feedback
}

export interface Progress {
  today: Date
  streak: number
  level: Level
  /** 이번 주 분야를 아직 고르지 않았으면 비워둡니다. */
  category?: Category
  history: History
  /** 다시 볼 수 있는 기록. 오래된 날부터 */
  records: AnswerRecord[]
}
