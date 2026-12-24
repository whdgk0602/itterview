import { describe, expect, it } from 'vitest'
import type { AppState, HistoryEntry } from '../../types'
import { levelMessage, stripBold, toFeedback, toProgress } from './view'

const entry = (over: Partial<HistoryEntry>): HistoryEntry => ({
  date: '2026-12-22',
  question: 'Q',
  isCorrect: true,
  feedback: 'F',
  ...over,
})

describe('toProgress', () => {
  const state: AppState = {
    userProfile: { targetJob: '백엔드 개발자', focusTopic: '네트워크', difficultyLevel: '보통' },
    streak: 3,
    lastCheckIn: '2026-12-22',
    history: [
      entry({ date: '2026-12-20' }),
      entry({ date: '2026-12-21', isCorrect: false }),
      entry({ date: '2026-12-22', isCorrect: false, isUnknown: true }),
    ],
  }

  it('기록을 날짜별 결과로 바꾼다', () => {
    const progress = toProgress(state, new Date(2026, 11, 23))
    expect(progress).toMatchObject({ streak: 3, level: '보통', category: '네트워크' })
    expect(progress.history).toEqual({
      '2026-12-20': 'correct',
      '2026-12-21': 'incorrect',
      '2026-12-22': 'unknown',
    })
  })

  it('이미 끊긴 연속 참여는 0으로 보여준다', () => {
    expect(toProgress(state, new Date(2026, 11, 25)).streak).toBe(0)
  })

  it('지난 기록을 오래된 날부터 다시 볼 수 있게 넘긴다', () => {
    const history = [entry({ date: '2026-12-21', question: '**B**', answer: '답' }), entry({ date: '2026-12-20', question: 'A' })]
    const { records } = toProgress({ ...state, history }, new Date(2026, 11, 23))
    expect(records.map((r) => [r.date, r.question, r.answer])).toEqual([
      ['2026-12-20', 'A', ''],
      ['2026-12-21', 'B', '답'],
    ])
    expect(records[0].feedback.result).toBe('correct')
  })

  it('목록에 없는 주제는 분야를 비운다', () => {
    const old = { ...state, userProfile: { ...state.userProfile, focusTopic: '디자인패턴' } }
    expect(toProgress(old, new Date(2026, 11, 23)).category).toBeUndefined()
  })
})

describe('stripBold', () => {
  it('짝이 맞는 굵은 글씨 표시만 지운다', () => {
    expect(stripBold('특히 **DNS 조회, TLS** 관점과 **CRP**')).toBe('특히 DNS 조회, TLS 관점과 CRP')
    expect(stripBold('2 ** 3의 결과는?')).toBe('2 ** 3의 결과는?')
  })
})

describe('toFeedback', () => {
  it('꼬리질문과 격려의 굵은 글씨 표시를 지우고, 해설은 그대로 둔다', () => {
    expect(toFeedback(entry({ feedback: '**핵심**', followUpQuestion: '**꼬리**' }))).toMatchObject({ feedback: '**핵심**', followUp: '꼬리' })
    expect(toFeedback(entry({ isCorrect: false, encouragement: '**격려**' })).encouragement).toBe('격려')
  })

  it('정답에는 꼬리질문만 넘긴다', () => {
    expect(toFeedback(entry({ followUpQuestion: '꼬리', encouragement: '격려', modelAnswer: '모범' }))).toEqual({
      result: 'correct',
      feedback: 'F',
      followUp: '꼬리',
      modelAnswer: '모범',
      encouragement: undefined,
    })
  })

  it('오답과 모르겠어요에는 격려만 넘긴다', () => {
    const wrong = entry({ isCorrect: false, followUpQuestion: '꼬리', encouragement: '격려', modelAnswer: '모범' })
    expect(toFeedback(wrong)).toMatchObject({ result: 'incorrect', followUp: undefined, modelAnswer: undefined, encouragement: '격려' })
    expect(toFeedback({ ...wrong, isUnknown: true }).result).toBe('unknown')
  })
})

describe('levelMessage', () => {
  it.each([
    ['보통', '보통', true, '지금 난이도는 보통이에요. 내일도 정답이면 심화로 올라가요.'],
    ['기초', '기초', true, '지금 난이도는 기초예요. 내일도 정답이면 보통으로 올라가요.'],
    ['보통', '심화', true, '2번 연속 정답이라 난이도가 심화로 올라갔어요.'],
    ['심화', '심화', true, '지금 가장 높은 심화 난이도를 풀고 있어요.'],
    ['보통', '보통', false, '오늘도 참여로 기록했어요. 난이도는 보통 그대로예요.'],
    ['보통', '기초', false, '오늘도 참여로 기록했어요. 다음 문제는 기초 난이도로 차근차근 풀어봐요.'],
  ] as const)('%s → %s, 정답 %s', (previous, current, isCorrect, message) => {
    expect(levelMessage(previous, current, isCorrect)).toBe(message)
  })
})
