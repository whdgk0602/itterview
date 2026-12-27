import { beforeEach, describe, expect, it } from 'vitest'
import { keepPending, loadPending, savePending } from './pending'

const today = new Date(2026, 11, 23)

beforeEach(() => window.localStorage.clear())

describe('loadPending / savePending', () => {
  it('저장한 질문과 답변을 그대로 불러온다', () => {
    const pending = { date: '2026-12-23', question: 'Q', answer: '쓰던 답' }
    savePending(pending)
    expect(loadPending()).toEqual(pending)
  })

  it('문제를 이미 바꿨다는 표시를 유지한다', () => {
    const pending = { date: '2026-12-23', question: 'Q', answer: '', replaced: true }
    savePending(pending)
    expect(loadPending()).toEqual(pending)
  })

  it('null을 저장하면 지워진다', () => {
    savePending({ date: '2026-12-23', question: 'Q', answer: '' })
    savePending(null)
    expect(loadPending()).toBeNull()
  })

  it('깨진 값이면 null을 반환한다', () => {
    window.localStorage.setItem('ai-coaching-mvp:pending', '{oops')
    expect(loadPending()).toBeNull()
    window.localStorage.setItem('ai-coaching-mvp:pending', '{"question":"Q"}')
    expect(loadPending()).toBeNull()
  })
})

describe('keepPending', () => {
  it('오늘 받은 질문은 답변이 비어 있어도 유지한다', () => {
    const pending = { date: '2026-12-23', question: 'Q', answer: '' }
    expect(keepPending(pending, today)).toBe(pending)
  })

  it('어제 받은 질문은 답변이 비어 있으면 버린다', () => {
    expect(keepPending({ date: '2026-12-22', question: 'Q', answer: ' ' }, today)).toBeNull()
  })

  it('어제 받은 질문이라도 쓰던 답변이 있으면 유지한다', () => {
    const pending = { date: '2026-12-22', question: 'Q', answer: '쓰던 답' }
    expect(keepPending(pending, today)).toBe(pending)
  })
})
