import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ANALYTICS_ENABLED } from '../lib/analytics'
import { FourWeeks, LevelBar } from './marks'
import { Mug } from './Mug'
import { PastRecord } from './record'
import { JOBS, type Job, type Progress } from './types'
import { Button, CloseIcon, Modal, Notice, OptionGroup, SettingsIcon, useFilePicker } from './ui'

export interface BackupActions {
  onExport: () => void
  onImport: (file: File) => void
  /** 불러오기에 실패하면 true. 메뉴가 열린 채로 안내가 나옵니다. */
  importFailed?: boolean
}

export interface JobSetting {
  /** 저장된 직무가 지금 목록에 없으면 비워둡니다. */
  current?: Job
  onChange: (job: Job) => void
}

export const Logo = () => (
  <div className="flex items-center gap-2 text-[19px] font-extrabold tracking-[-0.03em] lg:text-[22px]">
    <Mug className="w-7.5 lg:w-8.5" />
    잇터뷰
  </div>
)

const streakTitle = (n: number) => (n > 0 ? `${n}일 연속으로 답했어요` : '오늘부터 시작해볼까요?')
const LEVEL_RULE = '2번 연속 정답이면 올라가고, 2번 연속 오답이면 내려가요'

function JobForm({ job, onClose }: { job: JobSetting; onClose: () => void }) {
  const [value, setValue] = useState(job.current)
  const half = 'h-13 rounded-button px-3 text-base'
  return (
    <form
      className="flex flex-col gap-5 px-5 pt-7 pb-5"
      onSubmit={(e) => {
        e.preventDefault()
        if (value) job.onChange(value)
        onClose()
      }}
    >
      <OptionGroup legend="어떤 직무를 준비하세요?" options={JOBS} value={value} onChange={setValue} />
      <p className="text-note text-sub">다음에 받는 질문부터 바뀌어요. 이미 받은 질문과 연속 참여, 난이도, 기록은 그대로예요.</p>
      <div className="flex gap-2">
        <Button variant="secondary" onClick={onClose} className={`flex-1 ${half}`}>취소</Button>
        <Button type="submit" disabled={!value || value === job.current} className={`flex-2 ${half}`}>직무 바꾸기</Button>
      </div>
    </form>
  )
}

function SettingsMenu({ onExport, onImport, importFailed = false, job }: BackupActions & { job: JobSetting }) {
  const [editingJob, setEditingJob] = useState(false)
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
    <button type="button" onClick={onClick} className="flex min-h-16 w-full flex-col justify-center rounded-button px-3.5 py-2.5 text-left hover:bg-fill">
      <span className="text-base font-semibold">{title}</span>
      <span className="text-sm text-sub">{desc}</span>
    </button>
  )
  return (
    <div ref={root} className="relative">
      <button ref={trigger} type="button" aria-label="설정" aria-expanded={open} onClick={() => setOpen(!open)} className="flex size-11 items-center justify-center rounded-full text-body hover:bg-fill">
        <SettingsIcon />
      </button>
      {open && (
        <div className="absolute top-12 right-0 z-10 w-74 animate-fade rounded-card bg-white p-2 shadow-menu lg:w-82">
          {item('직무 바꾸기', job.current ? `지금은 ${job.current}예요` : '준비하는 직무를 골라요', () => {
            // 창을 닫으면 브라우저가 이 버튼으로 포커스를 되돌린다
            trigger.current?.focus()
            setOpen(false)
            setEditingJob(true)
          })}
          {item('백업 저장', '지금 기록을 파일로 내려받아요', () => { onExport(); setOpen(false) })}
          {item(importFailed ? '다른 백업 파일 고르기' : '백업 불러오기', '저장해둔 파일로 기록을 바꿔요', picker.open)}
          {importFailed && <Notice title="백업을 불러오지 못했어요" className="m-1">잇터뷰에서 저장한 파일인지 확인해주세요. 지금 기록은 그대로예요.</Notice>}
          {picker.input}
          {ANALYTICS_ENABLED && <p className="mx-3.5 mt-1 border-t border-line pt-3 pb-2 text-[13px] leading-5 text-sub">서비스 개선을 위해 익명 사용 기록을 모아요. 질문과 답변 내용은 모으지 않아요.</p>}
        </div>
      )}
      <Modal open={editingJob} onClose={() => setEditingJob(false)} label="직무 바꾸기" className="m-auto w-[calc(100%-40px)] max-w-110 rounded-panel open:animate-fade">
        <JobForm job={job} onClose={() => setEditingJob(false)} />
      </Modal>
    </div>
  )
}

/** 모바일에서 연속 참여 버튼을 눌렀을 때 아래에서 올라오는 창 */
function RecordSheet({ progress, open, onClose, onPick }: { progress: Progress; open: boolean; onClose: () => void; onPick: (date: string) => void }) {
  return (
    <Modal open={open} onClose={onClose} label="참여 기록" className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-150 rounded-t-panel open:animate-sheet">
      <div className="flex flex-col gap-5.5 px-5 pt-3.5 pb-7">
        <div className="-mr-2.5 flex items-center justify-between">
          <h2 className="text-[22px] leading-8 font-extrabold tracking-[-0.02em]">{streakTitle(progress.streak)}</h2>
          <button type="button" aria-label="닫기" onClick={onClose} className="flex size-11 items-center justify-center rounded-full text-body hover:bg-fill"><CloseIcon /></button>
        </div>
        <FourWeeks today={progress.today} history={progress.history} onPick={onPick} />
        <p className="text-note text-sub">틀려도 참여로 세요. 하루는 쉬어도 이어지고, 이틀 연속 쉬면 다음 참여 때 1일부터 시작해요.</p>
        <div className="flex flex-col gap-3">
          <div><h2 className="text-[17px] leading-6.5 font-bold">지금 난이도</h2><p className="text-note text-sub">{LEVEL_RULE}</p></div>
          <LevelBar level={progress.level} />
        </div>
      </div>
    </Modal>
  )
}

function DesktopAside({ progress, onPick }: { progress: Progress; onPick: (date: string) => void }) {
  return (
    <aside aria-label="참여 기록" className="hidden w-[300px] shrink-0 flex-col gap-7 rounded-panel bg-fill px-6.5 py-7 lg:flex">
      <div className="flex flex-col gap-4">
        <div><h2 className="text-[22px] leading-8 font-extrabold tracking-[-0.02em]">{streakTitle(progress.streak)}</h2><p className="text-note text-sub">하루는 쉬어도 이어져요</p></div>
        <FourWeeks today={progress.today} history={progress.history} onPick={onPick} />
      </div>
      <div className="flex flex-col gap-3.5">
        <div><h2 className="text-[17px] leading-6.5 font-bold">지금 난이도</h2><p className="text-note text-sub">{LEVEL_RULE}</p></div>
        <LevelBar level={progress.level} />
      </div>
    </aside>
  )
}

/** 메인 화면의 틀. compact는 모바일 키보드가 올라와 머리글을 숨길 때 켭니다. */
export function Shell({ progress, backup, job, compact = false, children }: { progress: Progress; backup: BackupActions; job: JobSetting; compact?: boolean; children: ReactNode }) {
  const [recordOpen, setRecordOpen] = useState(false)
  const [pastDate, setPastDate] = useState<string | null>(null)
  return (
    <div className={compact ? 'flex h-full flex-col' : 'mx-auto flex min-h-dvh max-w-160 flex-col lg:max-w-[1128px] lg:px-6 lg:pb-14'}>
      {!compact && (
        <header className="flex h-15 shrink-0 items-center justify-between pr-2 pl-5 lg:h-19 lg:px-0">
          <Logo />
          <div className="flex items-center gap-1">
            <button type="button" aria-label={`연속 ${progress.streak}일, 기록 보기`} onClick={() => setRecordOpen(true)} className="h-11 rounded-full bg-brand-soft px-4 text-[15px] font-bold text-brand lg:hidden">
              연속 {progress.streak}일
            </button>
            <SettingsMenu {...backup} job={job} />
          </div>
        </header>
      )}
      <div className="flex min-h-0 flex-1 lg:flex-none lg:items-start lg:gap-14 lg:pt-7">
        <main className="flex min-w-0 flex-1 flex-col">{children}</main>
        <DesktopAside progress={progress} onPick={setPastDate} />
      </div>
      <RecordSheet progress={progress} open={recordOpen} onClose={() => setRecordOpen(false)} onPick={setPastDate} />
      <PastRecord records={progress.records} date={pastDate} onChange={setPastDate} onClose={() => setPastDate(null)} />
    </div>
  )
}
