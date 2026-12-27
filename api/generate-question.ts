import type { VercelRequest, VercelResponse } from '@vercel/node'
import { callAI } from './_shared/ai.js'
import { isSameOrigin, isText } from './_shared/guard.js'
import { MAX_OPTION_LENGTH } from './_shared/limits.js'
import { OpenRouterError } from './_shared/openrouter.js'
import type { DifficultyLevel, GenerateQuestionRequest, GenerateQuestionResponse } from '../types'

const LEVEL_GUIDE: Record<DifficultyLevel, string> = {
  기초: '용어의 뜻이나 핵심 원리 하나를 묻습니다. 전공 수업을 막 들은 사람이 두세 문장으로 답할 수 있어야 합니다. 내부 상태 이름, 세부 수치, 예외 상황은 묻지 마세요. 최근 오답으로 낮아진 난이도일 수 있으니 편안한 어조로 물으세요.',
  보통: '신입 개발자 면접에서 자주 나오는 수준으로, 동작 원리 하나 또는 두 개념의 차이 하나를 묻습니다.',
  심화: '한 가지 상황을 두고 원인, 해결 방법, 트레이드오프 중 하나를 깊게 묻습니다.',
}

const MAX_RECENT = 10
const MAX_RECENT_LENGTH = 300

function recentQuestionsPrompt(value: unknown): string {
  if (!Array.isArray(value)) return ''
  const recent = value.filter((q): q is string => typeof q === 'string' && !!q.trim()).slice(-MAX_RECENT)
  if (recent.length === 0) return ''
  const list = recent.map((q) => `- ${q.replace(/\s+/g, ' ').slice(0, MAX_RECENT_LENGTH)}`).join('\n')
  return `\n\n아래는 최근에 이미 출제한 질문입니다. 표현만 바꾸거나 같은 개념을 다시 묻지 말고, 같은 기술이나 프로토콜의 다른 세부 사항도 피하세요. 주제 안에서 아직 다루지 않은 영역을 고르세요.\n${list}`
}

/** 질문 전체를 따옴표로 감싸 보내는 경우가 있다 */
function cleanQuestion(raw: string): string {
  return raw.trim().replace(/^["“]([^"“”]*)["”]$/, '$1').trim()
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

  const { targetJob, focusTopic, difficultyLevel, recentQuestions } = (req.body ?? {}) as Partial<GenerateQuestionRequest>

  if (!targetJob || !focusTopic || !difficultyLevel) {
    res.status(400).json({ error: '필수 파라미터가 누락되었습니다.' })
    return
  }

  if (![targetJob, focusTopic, difficultyLevel].every((value) => isText(value, MAX_OPTION_LENGTH))) {
    res.status(400).json({ error: '요청 형식이 올바르지 않습니다.' })
    return
  }

  try {
    const question = await callAI([
      {
        role: 'system',
        content: `당신은 10년 차 이상의 시니어 개발자이자 깐깐하지만 실력 향상에 진심인 기술 면접관입니다. 지원자 직무는 "${targetJob}"이고, 오늘의 주제는 "${focusTopic}", 오늘의 난이도는 "${difficultyLevel}"입니다.
난이도 기준: ${LEVEL_GUIDE[difficultyLevel] ?? LEVEL_GUIDE['보통']}
질문은 개념 하나만 다루고, 물음표 하나로 끝나는 한두 문장(100자 이내)으로 쓰세요. 여러 질문을 이어 붙이지 마세요. "차이와 활용 사례", "원리와 장단점"처럼 두 가지를 묶어 묻지 말고 하나만 물으세요.
이유, 원리, 차이를 자기 말로 설명하게 하는 질문이어야 합니다. 상태, 메서드, 명령어의 이름처럼 단어 하나로 답이 끝나는 질문은 내지 마세요.
실제로 있는 기술과 정확한 용어만 사용하고, 확실하지 않은 API 이름은 쓰지 마세요.
존댓말을 사용하되 감정적이지 않고 객관적이며 전문적인 어조를 유지하세요.
면접 질문을 하나만, 질문 텍스트만 출력하세요. 다른 설명이나 인사말, 따옴표, 마크다운을 붙이지 마세요.${recentQuestionsPrompt(recentQuestions)}`,
      },
      { role: 'user', content: '오늘의 기술 면접 질문을 출제해주세요.' },
    ])

    const body: GenerateQuestionResponse = { question: cleanQuestion(question) }
    res.status(200).json(body)
  } catch (error) {
    if (error instanceof OpenRouterError) {
      res.status(error.status ?? 502).json({ error: error.message })
      return
    }
    res.status(500).json({ error: '알 수 없는 오류가 발생했습니다.' })
  }
}
