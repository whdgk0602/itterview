import { useCallback, useRef, useState } from 'react'
import type { AIGradeResponse } from '../../types'
import { track } from '../lib/analytics'

const TIMEOUT_MS = 60_000
const FALLBACK_ERROR = '답변을 채점하지 못했어요. 다시 시도해주세요.'

export interface Submission {
  question: string
  answer: string
  startedAt: number
}

export function useSubmitAnswer() {
  const [submission, setSubmission] = useState<Submission | null>(null)
  const [error, setError] = useState<{ question: string; message: string } | null>(null)
  const controllerRef = useRef<AbortController | null>(null)

  /** 채점 결과. 실패하면 error를 남기고, 취소됐거나 이미 채점 중이면 조용히 null을 반환한다. */
  const submitAnswer = useCallback(async (question: string, answer: string): Promise<AIGradeResponse | null> => {
    if (controllerRef.current) return null
    const controller = new AbortController()
    controllerRef.current = controller
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, TIMEOUT_MS)
    setError(null)
    setSubmission({ question, answer, startedAt: Date.now() })

    let result: AIGradeResponse | null = null
    let message = FALLBACK_ERROR
    try {
      const res = await fetch('/api/submit-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, answer }),
        signal: controller.signal,
      })
      if (res.ok) {
        result = (await res.json()) as AIGradeResponse
      } else {
        const body = (await res.json().catch(() => null)) as { error?: string } | null
        message = body?.error ?? FALLBACK_ERROR
      }
    } catch {
      if (timedOut) message = '채점이 너무 오래 걸려 멈췄어요. 잠시 후 다시 시도해주세요.'
    } finally {
      clearTimeout(timer)
    }

    if (controllerRef.current !== controller) return null
    controllerRef.current = null
    setSubmission(null)
    if (!result) {
      setError({ question, message })
      track('error_shown', { stage: 'grading' })
    }
    return result
  }, [])

  const cancelGrading = useCallback(() => {
    controllerRef.current?.abort()
    controllerRef.current = null
    setSubmission(null)
    setError(null)
  }, [])

  return { submission, error, submitAnswer, cancelGrading }
}
