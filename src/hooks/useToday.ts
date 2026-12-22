import { useCallback, useEffect, useState } from 'react'
import { formatLocalDate } from '../lib/date'

/** 오늘 날짜. 앱을 열어둔 채 날이 바뀔 수 있어 화면에 돌아올 때 다시 확인한다. */
export function useToday() {
  const [today, setToday] = useState(() => new Date())

  const refreshToday = useCallback(() => {
    setToday((prev) => {
      const now = new Date()
      return formatLocalDate(prev) === formatLocalDate(now) ? prev : now
    })
  }, [])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshToday()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refreshToday])

  return { today, refreshToday }
}
