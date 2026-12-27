/// <reference types="vite/client" />

/**
 * 익명 사용 기록. 질문과 답변 내용은 절대 넘기지 않는다.
 * 여기 적힌 이벤트와 값만 보낼 수 있다.
 */
interface Events {
  started: Record<string, never>
  question_received: Record<string, never>
  question_replaced: Record<string, never>
  answer_completed: { result: 'correct' | 'incorrect' | 'unknown'; level: string; streak: number }
  error_shown: { stage: 'question' | 'grading' }
}

const KEY = import.meta.env.VITE_POSTHOG_KEY as string | undefined
const HOST = (import.meta.env.VITE_POSTHOG_HOST as string | undefined) || 'https://us.i.posthog.com'

export const ANALYTICS_ENABLED = !!KEY

// 첫 화면을 늦추지 않도록 따로 불러온다. 차단되거나 실패해도 서비스에는 영향이 없다.
const client = KEY
  ? import('posthog-js')
      .then(({ default: posthog }) => {
        posthog.init(KEY, {
          api_host: HOST,
          persistence: 'localStorage',
          person_profiles: 'identified_only',
          autocapture: false,
          capture_pageview: false,
          capture_pageleave: false,
          capture_performance: false,
          capture_exceptions: false,
          capture_heatmaps: false,
          capture_dead_clicks: false,
          disable_session_recording: true,
          disable_surveys: true,
          disable_external_dependency_loading: true,
          advanced_disable_flags: true,
        })
        return posthog
      })
      .catch(() => null)
  : null

export function track<E extends keyof Events>(event: E, properties: Events[E]): void {
  client?.then((posthog) => posthog?.capture(event, properties)).catch(() => {})
}
