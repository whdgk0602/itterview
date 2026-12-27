import { describe, it, expect, vi, beforeEach } from 'vitest'
import handler from './submit-answer'
import * as openrouter from './_shared/openrouter'

const headers = { origin: 'https://itterview.test', host: 'itterview.test' }

function mockRes() {
  return {
    statusCode: 0,
    body: undefined as unknown,
    status(code: number) {
      this.statusCode = code
      return this
    },
    json(payload: unknown) {
      this.body = payload
      return this
    },
  }
}

const validReq = {
  method: 'POST', headers,
  body: { question: '가상 메모리란?', answer: '물리 메모리를 확장한 개념입니다.' },
} as any

describe('submit-answer handler', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('POST가 아니면 405를 반환한다', async () => {
    const res = mockRes()
    await handler({ method: 'GET', body: {} } as any, res as any)
    expect(res.statusCode).toBe(405)
  })

  it('필수 파라미터가 없으면 400을 반환한다', async () => {
    const res = mockRes()
    await handler({ method: 'POST', headers, body: {} } as any, res as any)
    expect(res.statusCode).toBe(400)
  })

  it('첫 응답이 유효한 JSON이면 그대로 반환한다', async () => {
    vi.spyOn(openrouter, 'callOpenRouter').mockResolvedValue(
      JSON.stringify({ isCorrect: true, feedback: 'F', followUpQuestion: 'Q2', encouragement: null }),
    )
    const res = mockRes()
    await handler(validReq, res as any)
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ isCorrect: true, feedback: 'F', followUpQuestion: 'Q2', encouragement: null, modelAnswer: null })
  })

  it('첫 응답 파싱 실패, 재시도 응답이 유효하면 재시도 결과를 반환한다', async () => {
    vi.spyOn(openrouter, 'callOpenRouter')
      .mockResolvedValueOnce('이건 JSON이 아님')
      .mockResolvedValueOnce(
        JSON.stringify({ isCorrect: false, feedback: 'F2', followUpQuestion: null, encouragement: 'E' }),
      )
    const res = mockRes()
    await handler(validReq, res as any)
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ isCorrect: false, feedback: 'F2', followUpQuestion: null, encouragement: 'E', modelAnswer: null })
  })

  it('오답인데 격려가 비어 있으면 기본 문구를 채운다', async () => {
    vi.spyOn(openrouter, 'callOpenRouter').mockResolvedValue(
      JSON.stringify({ isCorrect: false, feedback: 'F', followUpQuestion: null, encouragement: null }),
    )
    const res = mockRes()
    await handler(validReq, res as any)
    expect((res.body as { encouragement: string }).encouragement).toContain('다시 도전')
  })

  it('두 번 모두 파싱에 실패하면 502를 반환한다', async () => {
    vi.spyOn(openrouter, 'callOpenRouter').mockResolvedValue('이건 JSON이 아님')
    const res = mockRes()
    await handler(validReq, res as any)
    expect(res.statusCode).toBe(502)
  })

  it('OpenRouterError가 발생하면 해당 status로 응답한다', async () => {
    vi.spyOn(openrouter, 'callOpenRouter').mockRejectedValue(
      new openrouter.OpenRouterError('한도 초과', 429),
    )
    const res = mockRes()
    await handler(validReq, res as any)
    expect(res.statusCode).toBe(429)
  })

  it('다른 사이트나 출처 없는 요청은 AI를 부르지 않고 403으로 막는다', async () => {
    const call = vi.spyOn(openrouter, 'callOpenRouter')
    for (const origin of ['https://evil.example', 'null', undefined]) {
      const res = mockRes()
      await handler({ ...validReq, headers: { ...headers, origin } }, res as any)
      expect(res.statusCode).toBe(403)
    }
    expect(call).not.toHaveBeenCalled()
  })

  it('답변이 2,000자를 넘거나 질문이 지나치게 길면 400으로 막는다', async () => {
    const call = vi.spyOn(openrouter, 'callOpenRouter').mockResolvedValue(
      JSON.stringify({ isCorrect: true, feedback: 'F', followUpQuestion: 'Q', encouragement: null }),
    )
    const send = async (body: unknown) => {
      const res = mockRes()
      await handler({ ...validReq, body } as any, res as any)
      return res
    }
    const long = await send({ question: 'Q', answer: 'a'.repeat(2001) })
    expect(long.statusCode).toBe(400)
    expect((long.body as { error: string }).error).toContain('2,000자')
    expect((await send({ question: 'q'.repeat(1001), answer: 'A' })).statusCode).toBe(400)
    expect((await send({ question: ['Q'], answer: 'A' })).statusCode).toBe(400)
    expect(call).not.toHaveBeenCalled()
    expect((await send({ question: 'Q', answer: 'a'.repeat(2000) })).statusCode).toBe(200)
  })
})
