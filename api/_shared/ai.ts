import { callOpenRouter, type ChatMessage } from './openrouter.js'

const GROQ_TIMEOUT_MS = 15_000

async function callGroq(apiKey: string, model: string, messages: ChatMessage[], temperature?: number): Promise<string> {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, temperature, reasoning_effort: 'low' }),
    signal: AbortSignal.timeout(GROQ_TIMEOUT_MS),
  })
  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new Error(`status: ${response.status} ${detail.slice(0, 300)}`)
  }
  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] }
  const content = data.choices?.[0]?.message?.content
  if (!content) throw new Error('응답에 콘텐츠가 없습니다.')
  return content
}

/** Groq 모델을 적힌 순서대로 쓰고, 모두 실패하거나 키가 없으면 OpenRouter로 넘어간다. */
export async function callAI(messages: ChatMessage[], temperature?: number): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY
  const models = (process.env.GROQ_MODEL ?? '').split(',').map((m) => m.trim()).filter(Boolean)

  if (apiKey) {
    for (const model of models) {
      try {
        return await callGroq(apiKey, model, messages, temperature)
      } catch (error) {
        console.error(`Groq 요청 실패 (${model}) ${error instanceof Error ? error.message : error}`)
      }
    }
  }
  return callOpenRouter(messages, temperature)
}
