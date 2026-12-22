import { useEffect, useRef, useState, type ReactNode } from 'react'
import { weekdayName } from './calendar'
import { FourWeeks, MarkedDate } from './marks'
import type { Level, Progress, Result } from './types'
import { CloseIcon, Modal, Notice, SettingsIcon, useFilePicker } from './ui'

export interface BackupActions {
  onExport: () => void
  onImport: (file: File) => void
  /** 불러오기에 실패하면 true. 메뉴가 열린 채로 안내가 나옵니다. */
  importFailed?: boolean
}

const Logo = () => <div className="font-serif text-xl font-bold text-pine lg:text-[26px]">잇터뷰</div>
const RuleText = {
  streak: '틀려도 참여로 세요. 하루는 쉬어도 이어지고, 이틀 연속 쉬면 다음 참여 때 1일부터 시작해요.',
  level: '2번 연속 정답이면 올라가고, 2번 연속 오답이면 내려가요.',
}

function SettingsMenu({ onExport, onImport, importFailed = false }: BackupActions) {
  const [open, setOpen] = useState(importFailed)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const picker = useFilePicker(onImport)

  useEffect(() => { if (importFailed) setOpen(true) }, [importFailed])
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      trigger.current?.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const item = (title: string, desc: string, onClick: () => void) => (
    <button type="button" onClick={onClick} className="flex min-h-16 w-full flex-col justify-center gap-0.5 px-4 py-2.5 text-left hover:bg-pale focus-visible:-outline-offset-3">
      <span className="text-base leading-6 font-bold">{title}</span>
      <span className="text-sm leading-5 text-sub">{desc}</span>
    </button>
  )
  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-label="설정"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`flex h-11 min-w-11 items-center justify-center gap-2 rounded-sheet text-base font-semibold text-pine lg:px-3.5 ${open ? 'bg-paper' : ''}`}
      >
        <SettingsIcon />
        <span className="hidden lg:inline">설정</span>
      </button>
      {open && (
        <div className="absolute top-12 right-0 z-10 w-75 rounded-sheet border-[1.5px] border-pine bg-paper py-1.5 lg:w-85">
          {item('백업 저장', '지금 기록을 파일로 내려받아요', () => { onExport(); setOpen(false) })}
          {item(importFailed ? '다른 백업 파일 고르기' : '백업 불러오기', '저장해둔 파일로 기록을 바꿔요', picker.open)}
          {importFailed && (
            <div role="alert" className="px-2 pb-1">
              <Notice title="백업을 불러오지 못했어요">잇터뷰에서 저장한 백업 파일인지 확인해주세요. 지금 기록은 그대로예요.</Notice>
            </div>
          )}
          {picker.input}
        </div>
      )}
    </div>
  )
}

function LevelScale({ level }: { level: Level }) {
  return (
    <ol aria-label={`난이도 단계, 지금은 ${level}`} className="flex border-b-[1.5px] border-line">
      {(['기초', '보통', '심화'] as const).map((l) => (
        <li key={l} aria-current={l === level ? 'step' : undefined} className={`-mb-[1.5px] flex-1 py-1.5 text-center text-[15px] leading-6 ${l === level ? 'border-b-5 border-pine font-bold text-pine' : 'text-sub'}`}>
          {l}{l === level && ' (지금)'}
        </li>
      ))}
    </ol>
  )
}

const H2 = ({ children }: { children: ReactNode }) => <h2 className="font-serif text-xl leading-[30px] font-bold text-pine">{children}</h2>

/** 모바일에서 4주 기록 버튼을 눌렀을 때 */
function RecordPanel({ progress, open, onClose }: { progress: Progress; open: boolean; onClose: () => void }) {
  const block = 'mt-1.5 flex flex-col gap-2.5 border-t-[1.5px] border-pine pt-4.5 text-[15px] leading-6'
  return (
    <Modal open={open} onClose={onClose} label="4주 기록" className="m-0 h-dvh max-h-none w-full max-w-none bg-paper open:animate-panel">
      <div className="mx-auto flex max-w-160 flex-col gap-3.5 border-t-14 border-pine px-5 pt-1.5 pb-7">
        <div className="-mr-3 flex items-center justify-between">
          <H2>지난 4주</H2>
          <button type="button" aria-label="닫기" onClick={onClose} className="flex size-11 items-center justify-center rounded-sheet text-pine"><CloseIcon /></button>
        </div>
        <FourWeeks today={progress.today} history={progress.history} />
        <div className={block}><H2>{progress.streak}일 연속 참여</H2><p>{RuleText.streak}</p></div>
        <div className={block}><H2>난이도 {progress.level}</H2><LevelScale level={progress.level} /><p>{RuleText.level}</p></div>
      </div>
    </Modal>
  )
}

function Stats({ progress }: { progress: Progress }) {
  const row = (k: string, v: string) => (<><dt className="text-sub">{k}</dt><dd className="font-bold">{v}</dd></>)
  return (
    <dl className="grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5 text-sm leading-6 lg:text-base lg:leading-[26px]">
      {row('연속 참여', `${progress.streak}일`)}
      {row('난이도', progress.level)}
      {progress.category && row('분야', progress.category)}
    </dl>
  )
}

/** 채점 전 모바일 종이 윗부분: 날짜와 참여 현황 */
export function SheetHead({ progress }: { progress: Progress }) {
  const { today } = progress
  return (
    <div className="flex items-center justify-between border-b-[1.5px] border-pine px-4.5 pt-3 pb-2.5 lg:hidden">
      <div className="flex items-center gap-3.5">
        <span className="font-serif text-date font-bold tracking-[-0.05em] text-pine">{today.getDate()}</span>
        <span className="text-[15px] leading-[23px] font-medium text-pine">{today.getMonth() + 1}월<br />{weekdayName(today)}</span>
      </div>
      <Stats progress={progress} />
    </div>
  )
}

function DesktopAside({ progress, result, animate }: { progress: Progress; result?: Result; animate?: boolean }) {
  const { today } = progress
  return (
    <aside aria-label="참여 기록" className="hidden w-85 shrink-0 flex-col gap-5.5 bg-paper px-7 pt-6 pb-8 lg:flex">
      <div className="flex items-center gap-4">
        {result ? <MarkedDate date={today.getDate()} result={result} animate={animate} /> : <span className="font-serif text-date-lg font-bold tracking-[-0.05em] text-pine">{today.getDate()}</span>}
        <span className="text-lg leading-7 font-medium text-pine">{today.getMonth() + 1}월<br />{weekdayName(today)}</span>
      </div>
      <Stats progress={progress} />
      <div className="flex flex-col gap-3 border-t-[1.5px] border-pine pt-5">
        <H2>지난 4주</H2>
        <FourWeeks today={today} history={progress.history} />
      </div>
      <div className="flex flex-col gap-3.5 text-[15px] leading-6">
        <p><strong className="font-bold">연속 참여</strong><br />{RuleText.streak}</p>
        <p><strong className="font-bold">난이도</strong><br />{RuleText.level}</p>
      </div>
    </aside>
  )
}

export const PageStack = () => (
  <div aria-hidden>
    <div className="mx-1 mt-0.5 h-1.5 bg-paper" />
    <div className="mx-2 mt-0.5 h-1.5 bg-paper" />
  </div>
)

/** 메인 화면의 틀. children은 오른쪽(모바일에서는 전체) 종이입니다. */
export function Shell({ progress, backup, result, animate, compact = false, stack = true, children }: {
  progress: Progress
  backup: BackupActions
  result?: Result
  animate?: boolean
  /** 키보드가 올라와 머리글을 숨길 때 */
  compact?: boolean
  stack?: boolean
  children: ReactNode
}) {
  const [recordOpen, setRecordOpen] = useState(false)
  return (
    <div className={compact ? 'flex h-full flex-col' : 'mx-auto flex min-h-dvh max-w-166 flex-col px-3 pb-3.5 lg:max-w-302 lg:px-6 lg:pb-10'}>
      {!compact && (
        <header className="flex h-14 shrink-0 items-center justify-between pl-2 lg:h-20 lg:pl-0">
          <Logo />
          <div className="flex items-center">
            <button type="button" onClick={() => setRecordOpen(true)} className="h-11 rounded-sheet px-3 text-[15px] font-semibold text-pine lg:hidden">4주 기록</button>
            <SettingsMenu {...backup} />
          </div>
        </header>
      )}
      <main className={`flex min-h-0 flex-1 gap-1 border-pine lg:flex-none ${compact ? 'border-t-8' : 'border-t-14 lg:border-t-18'}`}>
        <DesktopAside progress={progress} result={result} animate={animate} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">{children}</div>
      </main>
      {!compact && <div className={stack ? '' : 'hidden lg:block'}><PageStack /></div>}
      <RecordPanel progress={progress} open={recordOpen} onClose={() => setRecordOpen(false)} />
    </div>
  )
}
