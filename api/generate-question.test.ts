import { describe, it, expect, vi, beforeEach } from 'vitest'
import handler from './generate-question'
import * as openrouter from './_shared/openrouter'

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

describe('generate-question handler', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('POST가 아니면 405를 반환한다', async () => {
    const req = { method: 'GET', body: {} } as any
    const res = mockRes()
    await handler(req, res as any)
    expect(res.statusCode).toBe(405)
  })

  it('필수 파라미터가 없으면 400을 반환한다', async () => {
    const req = { method: 'POST', body: {} } as any
    const res = mockRes()
    await handler(req, res as any)
    expect(res.statusCode).toBe(400)
  })

  it('정상 요청이면 200과 question을 반환한다', async () => {
    vi.spyOn(openrouter, 'callOpenRouter').mockResolvedValue('가상 메모리란 무엇인가요?')
    const req = {
      method: 'POST',
      body: { targetJob: '백엔드 개발자', focusTopic: '운영체제(OS)', difficultyLevel: '보통' },
    } as any
    const res = mockRes()
    await handler(req, res as any)
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ question: '가상 메모리란 무엇인가요?' })
  })

  it('최근 질문을 최대 10개까지 프롬프트에 넣는다', async () => {
    const call = vi.spyOn(openrouter, 'callOpenRouter').mockResolvedValue('Q')
    const recentQuestions = Array.from({ length: 12 }, (_, i) => `지난질문-${i}-` + 'x'.repeat(500))
    const body = { targetJob: '백엔드 개발자', focusTopic: '네트워크', difficultyLevel: '보통', recentQuestions }
    await handler({ method: 'POST', body } as any, mockRes() as any)
    const prompt = call.mock.calls[0][0].map((m) => m.content).join('\n')
    expect(prompt).not.toContain('지난질문-1-')
    expect(prompt).toContain('지난질문-2-')
    expect(prompt).toContain('지난질문-11-')
    expect(prompt).not.toContain('x'.repeat(301))
  })

  it('recentQuestions가 없거나 형식이 틀려도 출제한다', async () => {
    vi.spyOn(openrouter, 'callOpenRouter').mockResolvedValue('Q')
    for (const recentQuestions of [undefined, 'x', [1, null]]) {
      const res = mockRes()
      const body = { targetJob: '백엔드 개발자', focusTopic: '네트워크', difficultyLevel: '보통', recentQuestions }
      await handler({ method: 'POST', body } as any, res as any)
      expect(res.statusCode).toBe(200)
    }
  })

  it('질문 전체를 감싼 따옴표를 지운다', async () => {
    vi.spyOn(openrouter, 'callOpenRouter').mockResolvedValue('"TCP란 무엇인가요?"\n')
    const res = mockRes()
    const body = { targetJob: '백엔드 개발자', focusTopic: '네트워크', difficultyLevel: '보통' }
    await handler({ method: 'POST', body } as any, res as any)
    expect(res.body).toEqual({ question: 'TCP란 무엇인가요?' })
  })

  it('OpenRouterError가 발생하면 해당 status로 응답한다', async () => {
    vi.spyOn(openrouter, 'callOpenRouter').mockRejectedValue(
      new openrouter.OpenRouterError('한도 초과', 429),
    )
    const req = {
      method: 'POST',
      body: { targetJob: '백엔드 개발자', focusTopic: '운영체제(OS)', difficultyLevel: '보통' },
    } as any
    const res = mockRes()
    await handler(req, res as any)
    expect(res.statusCode).toBe(429)
  })
})
