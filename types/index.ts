export type DifficultyLevel = '기초' | '보통' | '심화'

export interface UserProfile {
  targetJob: string
  focusTopic: string
  difficultyLevel: DifficultyLevel
}

export interface HistoryEntry {
  date: string // YYYY-MM-DD
  question: string
  isCorrect: boolean
  feedback: string
  // 아래는 리디자인 이후 기록에만 있다 (예전 기록/백업에는 없음)
  answer?: string
  isUnknown?: boolean // "모르겠어요"로 제출. isCorrect는 항상 false
  followUpQuestion?: string | null
  encouragement?: string | null
  modelAnswer?: string | null // 정답일 때만
}

export interface AppState {
  userProfile: UserProfile
  streak: number
  lastCheckIn: string // YYYY-MM-DD
  history: HistoryEntry[]
  categoryPickedAt?: string // YYYY-MM-DD, 이번 주 분야를 고른 날. 없으면 다음 접속 때 묻는다
}

export interface GenerateQuestionRequest {
  targetJob: string
  focusTopic: string
  difficultyLevel: DifficultyLevel
  recentQuestions?: string[] // 최근 질문, 오래된 것부터. 같은 개념을 다시 내지 않게 한다
}

export interface GenerateQuestionResponse {
  question: string
}

export interface SubmitAnswerRequest {
  question: string
  answer: string
}

export interface AIGradeResponse {
  isCorrect: boolean
  feedback: string
  followUpQuestion: string | null
  encouragement: string | null
  modelAnswer: string | null
}
