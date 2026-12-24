export interface ChatMessage {
  role: 'system' | 'user'
  content: string
}

export class OpenRouterError extends Error {
  status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'OpenRouterError'
    this.status = status
  }
}

/** 사용자에게 보여줄 문구. 자세한 원인은 서버 로그에만 남긴다. */
const UNAVAILABLE = 'AI 면접관이 잠시 응답하지 못하고 있어요. 잠시 후 다시 시도해주세요.'

export async function callOpenRouter(messages: ChatMessage[], temperature?: number): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY
  // 쉼표로 여러 개를 적으면 앞 모델이 실패할 때 OpenRouter가 다음 모델로 넘긴다
  const models = (process.env.OPENROUTER_MODEL ?? '').split(',').map((m) => m.trim()).filter(Boolean)

  if (!apiKey || models.length === 0) {
    console.error('OpenRouter 설정(OPENROUTER_API_KEY/OPENROUTER_MODEL)이 누락되었습니다.')
    throw new OpenRouterError(UNAVAILABLE)
  }

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    // 추론을 켜면 한 줄 질문에도 수천 토큰을 써서 1분 가까이 걸린다. 채점 제한은 60초다
    body: JSON.stringify({ models, messages, temperature, reasoning: { enabled: false } }),
  })

  if (response.status === 429) {
    throw new OpenRouterError('요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.', 429)
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    console.error(`OpenRouter 요청 실패 (status: ${response.status}) ${detail.slice(0, 300)}`)
    throw new OpenRouterError(UNAVAILABLE, 502)
  }

  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[]
  }

  const content = data.choices?.[0]?.message?.content
  if (!content) {
    console.error('OpenRouter 응답에 콘텐츠가 없습니다.')
    throw new OpenRouterError(UNAVAILABLE)
  }

  return content
}
