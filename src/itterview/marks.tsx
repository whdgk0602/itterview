import type { ReactNode } from 'react'
import { dateKey, dayLabel, lastFourWeeks, WEEKDAYS, type Day, type DayState } from './calendar'
import type { History, Level } from './types'
import { CheckIcon, TriangleIcon } from './ui'

const STYLE: Record<DayState, [string, ReactNode]> = {
  correct: ['bg-brand text-white', <CheckIcon key="c" />],
  incorrect: ['bg-warm-mark text-warm', <TriangleIcon key="t" />],
  missed: ['bg-fill-strong', <span key="m" className="h-[3px] w-2 rounded-full bg-sub" />],
  before: ['', <span key="b" className="size-1.5 rounded-full bg-fill-strong" />],
  today: ['border-2 border-brand bg-white', <span key="d" className="size-2 rounded-full bg-brand" />],
  future: ['border-2 border-dashed border-[#c3ccc7]', null],
}

function Dot({ state, className }: { state: DayState; className: string }) {
  const [style, mark] = STYLE[state]
  return <span className={`flex items-center justify-center rounded-full ${style} ${className}`}>{mark}</span>
}
const DayDot = ({ day, className }: { day: Day; className: string }) => <div role="img" aria-label={dayLabel(day)}><Dot state={day.state} className={className} /></div>

/** onPick을 넘기면 답변한 날을 눌러 그날 기록을 열 수 있습니다. */
export function FourWeeks({ today, history, onPick }: { today: Date; history: History; onPick: (date: string) => void }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-7 justify-items-center gap-y-1.5">
        {WEEKDAYS.map((d) => <span key={d} aria-hidden className="text-[13px] leading-5 text-sub">{d}</span>)}
        {lastFourWeeks(today, history).map((d) => {
          const key = dateKey(d.date)
          if (!history[key]) return <DayDot key={key} day={d} className="size-8" />
          return (
            <button key={key} type="button" aria-label={`${dayLabel(d)}, 기록 보기`} onClick={() => onPick(key)} className="-m-1 rounded-full p-1 transition hover:bg-fill-strong active:scale-95">
              <Dot state={d.state} className="size-8" />
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm leading-5.5 text-body">
        {([['correct', '정답'], ['incorrect', '오답'], ['missed', '쉰 날'], ['future', '아직']] as const).map(([state, text]) => (
          <span key={state} className="flex items-center gap-1.5"><Dot state={state} className="size-5 [&>svg]:size-3" />{text}</span>
        ))}
      </div>
      {Object.keys(history).length > 0 && <p className="text-sm leading-5.5 text-sub">답한 날을 누르면 그날 문제를 다시 볼 수 있어요</p>}
    </div>
  )
}

export function ThisWeek({ today, history }: { today: Date; history: History }) {
  return (
    <div className="grid grid-cols-7 justify-items-center">
      {lastFourWeeks(today, history).slice(21).map((d, i) => (
        <div key={d.date.getTime()} className="flex flex-col items-center gap-1.5">
          <span aria-hidden className={`text-[13px] leading-4.5 ${d.isToday ? 'font-bold' : 'font-medium text-sub'}`}>{WEEKDAYS[i]}</span>
          <DayDot day={d} className="size-9" />
        </div>
      ))}
    </div>
  )
}

const LEVELS: Level[] = ['기초', '보통', '심화']

export function LevelBar({ level }: { level: Level }) {
  const now = LEVELS.indexOf(level)
  return (
    <div role="img" aria-label={`난이도 세 단계 중 ${level}`} className="flex gap-1.5">
      {LEVELS.map((l, i) => (
        <div key={l} className="flex flex-1 flex-col gap-1.5">
          <span className={`h-2 rounded-full ${i <= now ? 'bg-brand' : 'bg-fill-strong'}`} />
          <span className={`text-sm leading-5 ${i === now ? 'font-bold text-brand' : 'font-medium text-sub'}`}>{l}</span>
        </div>
      ))}
    </div>
  )
}
