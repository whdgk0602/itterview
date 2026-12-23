// src/hooks/useLocalStorage.ts
import { useCallback, useState } from 'react'
import type { AppState, HistoryEntry, UserProfile } from '../../types'
import {
  appendHistoryEntry,
  clearState,
  createInitialState,
  hasAnsweredToday,
  loadState,
  parseBackup,
  saveState,
} from '../lib/storage'
import { calculateDifficulty } from '../lib/difficulty'
import { calculateStreak } from '../lib/streak'
import { todayString } from '../lib/date'

export function useLocalStorage() {
  const [initialResult] = useState(loadState)
  const [state, setState] = useState<AppState | null>(
    initialResult.status === 'ok' ? initialResult.state : null,
  )
  const [isCorrupted, setIsCorrupted] = useState(initialResult.status === 'corrupted')

  const resetCorrupted = useCallback(() => {
    clearState()
    setIsCorrupted(false)
    setState(null)
  }, [])

  const completeOnboarding = useCallback((profile: UserProfile) => {
    const initial = { ...createInitialState(profile), categoryPickedAt: todayString() }
    saveState(initial)
    setState(initial)
  }, [])

  const pickCategory = useCallback((focusTopic: string) => {
    setState((prev) => {
      if (!prev) return prev
      const next: AppState = {
        ...prev,
        userProfile: { ...prev.userProfile, focusTopic },
        categoryPickedAt: todayString(),
      }
      saveState(next)
      return next
    })
  }, [])

  const changeJob = useCallback((targetJob: string) => {
    setState((prev) => {
      if (!prev) return prev
      const next: AppState = { ...prev, userProfile: { ...prev.userProfile, targetJob } }
      saveState(next)
      return next
    })
  }, [])

  const recordAnswer = useCallback((entry: HistoryEntry) => {
    setState((prev) => {
      if (!prev || hasAnsweredToday(prev, entry.date)) return prev

      const withHistory = appendHistoryEntry(prev, entry)
      const newStreak = calculateStreak(prev.streak, prev.lastCheckIn, entry.date)
      const recentResults = withHistory.history.slice(-2).map((h) => h.isCorrect)
      const newDifficulty = calculateDifficulty(prev.userProfile.difficultyLevel, recentResults)

      const next: AppState = {
        ...withHistory,
        streak: newStreak,
        lastCheckIn: entry.date,
        userProfile: { ...prev.userProfile, difficultyLevel: newDifficulty },
      }

      saveState(next)
      return next
    })
  }, [])

  const importBackup = useCallback((raw: string) => {
    const parsed = parseBackup(raw)
    if (!parsed) return false
    saveState(parsed)
    setState(parsed)
    setIsCorrupted(false)
    return true
  }, [])

  return { state, isCorrupted, resetCorrupted, completeOnboarding, pickCategory, changeJob, recordAnswer, importBackup }
}
