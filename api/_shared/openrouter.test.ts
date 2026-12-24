import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { callOpenRouter, OpenRouterError } from './openrouter'

describe('callOpenRouter', () => {
  beforeEach(() => {
    vi.stubEnv('OPENROUTER_API_KEY', 'test-key')
    vi.stubEnv('OPENROUTER_MODEL', 'test-model:free')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('성공 응답에서 message content를 반환한다', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ choices: [{ message: { content: '안녕하세요' } }] }),
      }),
    )

    const result = await callOpenRouter([{ role: 'user', content: 'hi' }])
    expect(result).toBe('안녕하세요')
  })

  it('쉼표로 적은 모델을 순서대로 넘긴다', async () => {
    vi.stubEnv('OPENROUTER_MODEL', 'a:free, b:free')
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'x' } }] }) })
    vi.stubGlobal('fetch', fetchMock)
    await callOpenRouter([{ role: 'user', content: 'hi' }])
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ models: ['a:free', 'b:free'], reasoning: { enabled: false } })
  })

  it('429 응답이면 OpenRouterError(429)를 던진다', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 429, json: async () => ({}) }),
    )

    await expect(callOpenRouter([{ role: 'user', content: 'hi' }])).rejects.toMatchObject({
      status: 429,
    })
  })

  it('모델이 없어져도(404) 내부 사정을 드러내지 않고 502로 알린다', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404, text: async () => 'No endpoints found' }))

    const error = await callOpenRouter([{ role: 'user', content: 'hi' }]).catch((e) => e)
    expect(error.status).toBe(502)
    expect(error.message).not.toMatch(/OpenRouter|404/)
    expect(log).toHaveBeenCalledWith(expect.stringContaining('404'))
  })

  it('일반 실패 응답이면 OpenRouterError를 던진다', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 500, text: async () => '' }),
    )

    await expect(callOpenRouter([{ role: 'user', content: 'hi' }])).rejects.toBeInstanceOf(
      OpenRouterError,
    )
  })

  it('환경변수가 없으면 OpenRouterError를 던진다', async () => {
    vi.unstubAllEnvs()
    await expect(callOpenRouter([{ role: 'user', content: 'hi' }])).rejects.toBeInstanceOf(
      OpenRouterError,
    )
  })
})
