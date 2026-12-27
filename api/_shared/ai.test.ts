import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { callAI } from './ai'

const messages = [{ role: 'user' as const, content: 'hi' }]
const reply = (content: string) => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content } }] }) })
const failure = (status: number) => ({ ok: false, status, text: async () => 'limit' })
const calls = (mock: ReturnType<typeof vi.fn>) =>
  mock.mock.calls.map(([url, init]) => [new URL(url).host, JSON.parse(init.body).model])

describe('callAI', () => {
  beforeEach(() => {
    vi.stubEnv('GROQ_API_KEY', 'groq-key')
    vi.stubEnv('GROQ_MODEL', 'a, b')
    vi.stubEnv('OPENROUTER_API_KEY', 'or-key')
    vi.stubEnv('OPENROUTER_MODEL', 'c:free')
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('Groq이 답하면 다른 곳은 호출하지 않는다', async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply('groq'))
    vi.stubGlobal('fetch', fetchMock)
    expect(await callAI(messages, 0)).toBe('groq')
    expect(calls(fetchMock)).toEqual([['api.groq.com', 'a']])
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ temperature: 0, reasoning_effort: 'low' })
  })

  it('한도 초과나 시간 초과면 다음 모델, 마지막에는 OpenRouter로 넘어간다', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(failure(429))
      .mockRejectedValueOnce(new DOMException('timeout', 'TimeoutError'))
      .mockResolvedValueOnce(reply('openrouter'))
    vi.stubGlobal('fetch', fetchMock)
    expect(await callAI(messages)).toBe('openrouter')
    expect(calls(fetchMock).map(([host]) => host)).toEqual(['api.groq.com', 'api.groq.com', 'openrouter.ai'])
  })

  it('Groq 키가 없으면 바로 OpenRouter를 쓴다', async () => {
    vi.stubEnv('GROQ_API_KEY', '')
    const fetchMock = vi.fn().mockResolvedValue(reply('openrouter'))
    vi.stubGlobal('fetch', fetchMock)
    expect(await callAI(messages)).toBe('openrouter')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
