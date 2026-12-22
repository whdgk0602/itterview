import type { ReactNode } from 'react'
import { dayLabel, lastFourWeeks, WEEKDAYS, type Day } from './calendar'
import type { History, Result } from './types'

const CELL = 'absolute inset-0 size-10 fill-none'

function CellMark({ state }: { state: Day['state'] }) {
  const pen = { viewBox: '0 0 40 40', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round', className: `${CELL} stroke-pen`, 'aria-hidden': true } as const
  if (state === 'correct') return <svg {...pen}><path d="M25 4C13 1 4 9 4 20C4 31 12 37 21 36C31 35 37 28 36 19C35 9 28 3 18 5" /></svg>
  if (state === 'incorrect') return <svg {...pen}><path d="M20 2L38 35H2Z" /></svg>
  if (state === 'missed') return <svg {...pen} strokeWidth={2} className={`${CELL} stroke-sub`}><path d="M15 32h10" /></svg>
  if (state === 'today') return <span className="absolute inset-1 rounded-sheet bg-pine" />
  return null
}

export function DayCell({ day }: { day: Day }) {
  const color = day.state === 'today' ? 'text-paper' : day.state === 'future' ? 'text-future' : day.state === 'missed' ? 'text-sub' : ''
  return (
    <div role="img" aria-label={dayLabel(day)} className={`relative flex size-10 items-center justify-center text-[15px] ${day.isToday ? 'font-bold' : 'font-medium'} ${color}`}>
      <CellMark state={day.state} />
      <span className={`relative ${day.state === 'incorrect' ? 'top-[5px]' : ''}`}>{day.date.getDate()}</span>
    </div>
  )
}

export function FourWeeks({ today, history }: { today: Date; history: History }) {
  const days = lastFourWeeks(today, history)
  return (
    <div className="flex flex-col gap-3">
      <div aria-hidden className="grid grid-cols-7 justify-items-center text-[13px] leading-5 text-sub">
        {WEEKDAYS.map((d) => <span key={d}>{d}</span>)}
      </div>
      <div className="grid grid-cols-7 justify-items-center gap-y-1">
        {days.map((d) => <DayCell key={d.date.getTime()} day={d} />)}
      </div>
      <Legend showToday={days.some((d) => d.state === 'today')} />
    </div>
  )
}

export function ThisWeek({ today, history }: { today: Date; history: History }) {
  return (
    <div className="grid w-full grid-cols-7 justify-items-center">
      {lastFourWeeks(today, history).slice(21).map((d) => <DayCell key={d.date.getTime()} day={d} />)}
    </div>
  )
}

function Legend({ showToday }: { showToday: boolean }) {
  const icon = 'size-3.5 fill-none stroke-2'
  const item = (mark: ReactNode, text: string) => <span className="flex items-center gap-1.5">{mark}{text}</span>
  return (
    <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-note">
      {item(<svg viewBox="0 0 14 14" className={`${icon} stroke-pen`} aria-hidden><circle cx="7" cy="7" r="5.5" /></svg>, '정답')}
      {item(<svg viewBox="0 0 14 14" className={`${icon} stroke-pen`} strokeLinejoin="round" aria-hidden><path d="M7 1.5L13 12.5H1Z" /></svg>, '오답')}
      {item(<svg viewBox="0 0 14 14" className={`${icon} stroke-sub`} strokeLinecap="round" aria-hidden><path d="M2 7h10" /></svg>, '미참여')}
      {showToday && item(<span className="size-3.5 rounded-[3px] bg-pine" />, '오늘')}
      <span className="text-future">표시 없음: 아직</span>
    </div>
  )
}

/** 채점 표시가 그려진 큰 날짜. animate는 결과가 막 도착했을 때만 켭니다. */
export function MarkedDate({ date, result, animate = false }: { date: number; result: Result; animate?: boolean }) {
  const path = `pen-stroke stroke-pen ${animate ? 'animate-mark' : ''}`
  const text = 'font-serif font-bold tracking-[-0.05em] text-pine'
  if (result === 'correct')
    return (
      <div className="relative flex h-[140px] w-44 shrink-0 items-center justify-center">
        <span className={`${text} text-[100px] leading-[100px]`}>{date}</span>
        <svg viewBox="0 0 176 140" strokeWidth="5" className="absolute inset-0 fill-none" aria-hidden>
          <path pathLength={1} className={path} d="M112 9C66 -1 12 20 7 66C3 110 46 134 92 133C140 131 170 104 168 66C166 30 132 8 84 13" />
        </svg>
      </div>
    )
  return (
    <div className="relative flex h-[146px] w-44 shrink-0 items-end justify-center pb-3.5">
      <span className={`${text} text-[74px] leading-[74px]`}>{date}</span>
      <svg viewBox="0 0 176 146" strokeWidth="5" strokeLinejoin="round" className="absolute inset-0 fill-none" aria-hidden>
        <path pathLength={1} className={path} d="M90 5L172 138C120 141 60 140 5 139C30 96 60 48 93 4" />
      </svg>
    </div>
  )
}
