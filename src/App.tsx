// src/App.tsx
import { useCallback, useEffect, useState } from 'react'
import type { DifficultyLevel } from '../types'
import { useDailyQuestion } from './hooks/useDailyQuestion'
import { useLocalStorage } from './hooks/useLocalStorage'
import { useSubmitAnswer } from './hooks/useSubmitAnswer'
import { useToday } from './hooks/useToday'
import {
  AnswerScreen,
  CATEGORIES,
  DoneScreen,
  GradingScreen,
  OnboardingScreen,
  QuestionErrorScreen,
  QuestionLoadingScreen,
  RecoveryScreen,
  ResultScreen,
  WeeklyCategoryScreen,
  needsCategoryPick,
} from './itterview'
import { track } from './lib/analytics'
import { formatLocalDate, todayString } from './lib/date'
import { downloadBackup } from './lib/storage'
import { calculateStreak } from './lib/streak'
import { levelMessage, stripBold, toCategory, toFeedback, toJob, toProgress } from './lib/view'

const DONT_KNOW = '모르겠어요'

function App() {
  const { state, isCorrupted, resetCorrupted, completeOnboarding, pickCategory, changeJob, recordAnswer, importBackup } =
    useLocalStorage()
  const { today, refreshToday } = useToday()
  const { pending, error: questionError, replacing, replaceError, fetchQuestion, setAnswer, clearQuestion } =
    useDailyQuestion(today)
  const { submission, error: gradingError, submitAnswer, cancelGrading } = useSubmitAnswer()
  // 방금 채점이 끝났을 때만 있다. 새로고침하면 사라져 완료 화면으로 넘어간다.
  const [justGraded, setJustGraded] = useState<{ date: string; previousLevel: DifficultyLevel } | null>(null)
  const [importFailed, setImportFailed] = useState(false)
  const [importCount, setImportCount] = useState(0)

  const todayKey = formatLocalDate(today)
  const todayEntry = state?.history.find((entry) => entry.date === todayKey)
  // 쓰던 답변이 남아 있으면 그 질문부터 마치고, 분야는 다음 질문을 만들기 전에 묻는다
  const needsPick = !!state && !pending && needsCategoryPick(state.categoryPickedAt, today)
  const needsQuestion = !!state && !isCorrupted && !todayEntry && !pending && !needsPick && !questionError

  const requestQuestion = useCallback(() => {
    if (state) fetchQuestion(state.userProfile, state.history.slice(-10).map((entry) => entry.question))
  }, [state, fetchQuestion])

  function replaceQuestion() {
    if (!state || !pending) return
    const recent = [...state.history.map((entry) => entry.question), pending.question].slice(-10)
    fetchQuestion(state.userProfile, recent, true)
  }

  useEffect(() => {
    if (needsQuestion) requestQuestion()
  }, [needsQuestion, requestQuestion])

  async function handleImport(file: File) {
    setImportFailed(false)
    const raw = await file.text().catch(() => '')
    if (!importBackup(raw)) {
      setImportFailed(true)
      return
    }
    cancelGrading()
    clearQuestion({ keepDraft: true })
    setJustGraded(null)
    setImportCount((n) => n + 1)
  }

  function handleReset() {
    clearQuestion()
    setImportFailed(false)
    resetCorrupted()
  }

  async function handleSubmit(answer: string, isUnknown: boolean) {
    if (!state || !pending) return
    const { question } = pending
    const previousLevel = state.userProfile.difficultyLevel
    const result = await submitAnswer(question, answer)
    if (!result) return
    const date = todayString()
    recordAnswer({ ...result, date, question, answer, isUnknown, isCorrect: result.isCorrect && !isUnknown })
    track('answer_completed', {
      result: isUnknown ? 'unknown' : result.isCorrect ? 'correct' : 'incorrect',
      level: previousLevel,
      streak: calculateStreak(state.streak, state.lastCheckIn, date),
    })
    setJustGraded({ date, previousLevel })
    clearQuestion()
    refreshToday()
  }

  function renderScreen() {
    if (isCorrupted) {
      return <RecoveryScreen onImport={handleImport} onReset={handleReset} importFailed={importFailed} />
    }
    if (!state) {
      return (
        <OnboardingScreen
          onStart={({ job, category }) => {
            completeOnboarding({ targetJob: job, focusTopic: category, difficultyLevel: '보통' })
            track('started', {})
          }}
          onImport={handleImport}
          importFailed={importFailed}
        />
      )
    }

    const main = {
      progress: toProgress(state, today),
      backup: { onExport: () => downloadBackup(state), onImport: handleImport, importFailed },
      job: { current: toJob(state.userProfile.targetJob), onChange: changeJob },
    }

    if (todayEntry) {
      const answered = {
        ...main,
        question: stripBold(todayEntry.question),
        answer: todayEntry.answer ?? '',
        feedback: toFeedback(todayEntry),
      }
      if (justGraded?.date !== todayKey) return <DoneScreen {...answered} />
      const level = state.userProfile.difficultyLevel
      return (
        <ResultScreen {...answered} levelMessage={levelMessage(justGraded.previousLevel, level, todayEntry.isCorrect)} />
      )
    }
    if (submission) return <GradingScreen {...main} {...submission} question={stripBold(submission.question)} />
    if (needsPick) {
      return (
        <WeeklyCategoryScreen
          {...main}
          lastCategory={toCategory(state.userProfile.focusTopic) ?? CATEGORIES[0]}
          onPick={pickCategory}
        />
      )
    }
    if (pending && replacing) return <QuestionLoadingScreen {...main} />
    if (pending) {
      return (
        <AnswerScreen
          {...main}
          question={stripBold(pending.question)}
          value={pending.answer}
          onChange={setAnswer}
          onSubmit={() => handleSubmit(pending.answer.trim(), false)}
          onDontKnow={() => handleSubmit(DONT_KNOW, true)}
          onReplace={pending.replaced ? undefined : replaceQuestion}
          replaceError={replaceError ?? undefined}
          error={gradingError?.question === pending.question ? gradingError.message : undefined}
        />
      )
    }
    if (questionError) {
      return <QuestionErrorScreen {...main} message={questionError} onRetry={requestQuestion} />
    }
    return <QuestionLoadingScreen {...main} />
  }

  // 불러오기에 성공하면 화면을 새로 그려 열려 있던 설정 메뉴를 닫는다
  return <div key={importCount}>{renderScreen()}</div>
}

export default App
