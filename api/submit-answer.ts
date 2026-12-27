import type { VercelRequest, VercelResponse } from '@vercel/node'
import { callAI } from './_shared/ai.js'
import { isSameOrigin, isText } from './_shared/guard.js'
import { MAX_ANSWER_LENGTH, MAX_QUESTION_LENGTH } from './_shared/limits.js'
import { OpenRouterError } from './_shared/openrouter.js'
import { parseGradeResponse } from './_shared/aiResponseSchema.js'
import type { AIGradeResponse, SubmitAnswerRequest } from '../types'

const SYSTEM_PROMPT = `당신은 10년 차 이상의 시니어 개발자이자 깐깐하지만 실력 향상에 진심인 기술 면접관입니다. 지원자의 기술 면접 답변을 채점하세요.
반드시 아래 JSON 형식으로만 응답하세요. 다른 텍스트나 코드 펜스를 포함하지 마세요.
{"reason": string, "isCorrect": boolean, "feedback": string, "followUpQuestion": string | null, "encouragement": string | null, "modelAnswer": string | null}

reason에는 답변에서 맞게 설명한 핵심이나 틀린 점을 먼저 한 문장으로 적고, 그 내용에 맞춰 isCorrect를 정하세요.
판정은 너그럽게, 피드백은 깐깐하게 하세요.
feedback에서는 답변에 실제로 적힌 내용만 맞았다고 인정하세요. 답변에 없는 내용은 설명한 것처럼 칭찬하지 말고, 빠진 내용으로 알려주세요.

정답 기준:
- 질문이 물은 핵심을 맞게 설명했으면 isCorrect는 true입니다. 비교 질문은 결정적인 차이를 하나 이상 맞게 설명하면 핵심을 맞힌 것으로 봅니다.
- 답변이 짧거나 세부 내용이 빠졌다는 이유만으로 오답 처리하지 마세요. 빠진 내용은 feedback에서 보완하세요.
- 핵심을 틀리게 설명했거나, 질문에 답하지 않았거나, 설명 없이 용어만 나열했으면 false입니다.

판정 예시 (질문: 프로세스와 스레드의 차이는?)
- "스레드는 메모리를 공유하고 프로세스는 따로 씁니다." → true. 짧지만 결정적인 차이를 맞혔으므로, 빠진 내용은 feedback에서 보완합니다.
- "프로세스끼리는 메모리를 공유하고 스레드는 따로 씁니다." → false. 핵심이 반대입니다.
- "컨텍스트 스위칭, 힙, 스택" → false. 용어만 나열했습니다.

정답이면 feedback에 짧은 칭찬 1문장과 명확하고 구체적인 기술 피드백을 작성하고, followUpQuestion에 실무 적용 사례나 심화 개념을 묻는 꼬리질문을 1개 채우고, modelAnswer에 면접에서 그대로 말할 수 있는 모범답안을 3~4문장으로 작성하고 encouragement는 null로 두세요.
오답이거나 "모르겠다"는 답변이면 feedback에 질문의 정답과 핵심 원리를 간결하게 설명하고, encouragement에 내일 다시 도전할 수 있도록 격려 메시지를 채우고 followUpQuestion과 modelAnswer는 null로 두세요.
어조는 존댓말을 사용하되 감정적이지 않고 객관적이며 전문적으로 유지하세요.`

/** 작은 모델은 격려를 빠뜨리기도 한다. 오답에는 항상 격려를 보여준다. */
const DEFAULT_ENCOURAGEMENT = '오늘 해설을 한 번 더 읽어두면 다음에는 자신 있게 답할 수 있어요. 내일 새 질문으로 다시 도전해봐요.'

async function requestGrade(question: string, answer: string): Promise<AIGradeResponse | null> {
  const raw = await callAI(
    [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `질문: ${question}\n답변: ${answer}` },
    ],
    0, // 같은 답변은 같은 판정을 받게 한다
  )
  return parseGradeResponse(raw)
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' })
    return
  }

  if (!isSameOrigin(req)) {
    res.status(403).json({ error: '잇터뷰 화면에서만 사용할 수 있어요.' })
    return
  }

  const { question, answer } = (req.body ?? {}) as Partial<SubmitAnswerRequest>

  if (!question || !answer) {
    res.status(400).json({ error: '필수 파라미터가 누락되었습니다.' })
    return
  }

  if (typeof answer === 'string' && answer.length > MAX_ANSWER_LENGTH) {
    res.status(400).json({ error: `답변은 ${MAX_ANSWER_LENGTH.toLocaleString('ko-KR')}자까지 보낼 수 있어요. 조금 줄여주세요.` })
    return
  }

  if (!isText(question, MAX_QUESTION_LENGTH) || !isText(answer, MAX_ANSWER_LENGTH)) {
    res.status(400).json({ error: '요청 형식이 올바르지 않습니다.' })
    return
  }

  try {
    let result = await requestGrade(question, answer)
    if (!result) {
      result = await requestGrade(question, answer)
    }

    if (!result) {
      res.status(502).json({ error: 'AI 응답을 해석하지 못했습니다. 다시 시도해주세요.' })
      return
    }

    if (!result.isCorrect && !result.encouragement?.trim()) {
      result = { ...result, encouragement: DEFAULT_ENCOURAGEMENT }
    }

    res.status(200).json(result)
  } catch (error) {
    if (error instanceof OpenRouterError) {
      res.status(error.status ?? 502).json({ error: error.message })
      return
    }
    res.status(500).json({ error: '알 수 없는 오류가 발생했습니다.' })
  }
}
