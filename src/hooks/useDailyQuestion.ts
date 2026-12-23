import { useCallback, useEffect, useRef, useState } from 'react'
import type { GenerateQuestionResponse, UserProfile } from '../../types'
import { todayString } from '../lib/date'
import { keepPending, loadPending, savePending, type PendingAnswer } from '../lib/pending'

const FALLBACK_ERROR = '질문을 불러오지 못했어요. 다시 시도해주세요.'

/** 오늘의 질문과 작성 중인 답변. 둘 다 채점에 성공할 때까지 localStorage에 남는다. */
export function useDailyQuestion(today: Date) {
  const [pending, setPending] = useState(() => keepPending(loadPending(), today))
  const [error, setError] = useState<string | null>(null)
  // 진행 중인 요청 번호. 0이면 없음. 번호가 바뀐 뒤 도착한 응답은 버린다.
  const requestId = useRef(0)
  const lastId = useRef(0)

  const update = useCallback((next: PendingAnswer | null) => {
    savePending(next)
    setPending(next)
  }, [])

  useEffect(() => {
    setPending((prev) => keepPending(prev, today))
    setError(null)
  }, [today])

  const fetchQuestion = useCallback(
    async (profile: UserProfile, recentQuestions: string[]) => {
      if (requestId.current) return
      const id = ++lastId.current
      requestId.current = id
      setError(null)

      let question: string | null = null
      let message = FALLBACK_ERROR
      try {
        const res = await fetch('/api/generate-question', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetJob: profile.targetJob,
            focusTopic: profile.focusTopic,
            difficultyLevel: profile.difficultyLevel,
            recentQuestions,
          }),
        })
        if (res.ok) {
          question = ((await res.json()) as GenerateQuestionResponse).question || null
        } else {
          const body = (await res.json().catch(() => null)) as { error?: string } | null
          message = body?.error ?? FALLBACK_ERROR
        }
      } catch {
        // 네트워크 오류나 해석할 수 없는 응답: 기본 문구를 보여준다
      }

      if (requestId.current !== id) return
      requestId.current = 0
      if (question) update({ date: todayString(), question, answer: '' })
      else setError(message)
    },
    [update],
  )

  const setAnswer = useCallback(
    (answer: string) => {
      if (pending) update({ ...pending, answer })
    },
    [pending, update],
  )

  /** 진행 중인 요청과 질문을 버린다. keepDraft면 쓰던 답변이 있는 질문은 남긴다. */
  const clearQuestion = useCallback(
    ({ keepDraft = false } = {}) => {
      requestId.current = 0
      setError(null)
      if (!keepDraft || !pending?.answer.trim()) update(null)
    },
    [pending, update],
  )

  return { pending, error, fetchQuestion, setAnswer, clearQuestion }
}
