import { useEffect, useId, useRef, useState } from 'react'
import { MAX_ANSWER_LENGTH } from '../../api/_shared/limits'
import { FeedbackText } from './FeedbackText'
import { useElapsedSeconds, useKeyboardViewport } from './hooks'
import { Logo, Shell, type BackupActions, type JobSetting } from './layout'
import { ThisWeek } from './marks'
import { Mug } from './Mug'
import { AnsweredDetails, FOLLOW_NOTE, MyAnswer } from './record'
import { CATEGORIES, JOBS, type Category, type Feedback, type Job, type Progress, type Result } from './types'
import { Button, CheckIcon, Fold, Modal, Notice, OptionGroup, TriangleIcon, useFilePicker } from './ui'

interface MainProps {
  progress: Progress
  backup: BackupActions
  job: JobSetting
}

const PAD = 'px-5 lg:px-0'
const TITLE = 'text-2xl leading-8.5 font-extrabold tracking-[-0.03em] lg:text-[30px] lg:leading-[43px]'
const WIDE_BUTTON = 'h-14 rounded-button px-5.5 text-[17px]'
const TEXT_LINK = 'h-12 rounded-button px-5.5 text-[15px]'

function Tags({ progress }: { progress: Progress }) {
  const tag = 'rounded-lg bg-fill px-2.5 text-sm leading-7 font-semibold text-body'
  return (
    <div className="flex flex-wrap gap-1.5">
      {progress.category && <span className={tag}>{progress.category}</span>}
      <span className={tag}>난이도 {progress.level}</span>
    </div>
  )
}

const ImportError = () => <Notice title="백업을 불러오지 못했어요">잇터뷰에서 저장한 파일인지 확인해주세요.</Notice>

/* A. 온보딩 */
export function OnboardingScreen({ onStart, onImport, importFailed }: {
  onStart: (v: { job: Job; category: Category }) => void
  onImport: (file: File) => void
  importFailed?: boolean
}) {
  const [job, setJob] = useState<Job>()
  const [category, setCategory] = useState<Category>()
  const picker = useFilePicker(onImport)
  return (
    <main className="mx-auto flex min-h-dvh max-w-160 flex-col gap-8 px-5 pt-11 pb-4 lg:max-w-272 lg:flex-row lg:items-center lg:gap-22 lg:px-6 lg:py-18">
      <div className="flex flex-col gap-4.5 lg:flex-1 lg:gap-7">
        <Mug className="w-26 lg:w-47.5" />
        <div className="flex flex-col gap-2 lg:gap-3.5">
          <h1 className="text-[28px] leading-[39px] font-extrabold tracking-[-0.03em] lg:text-[44px] lg:leading-15">하루 한 문제,<br />깐깐한 선배와 면접 연습</h1>
          <p className="text-base leading-[25px] text-sub lg:text-lg lg:leading-7.5">잇터뷰가 매일 기술 면접 질문을 하나씩 드려요. 틀려도 괜찮아요.</p>
        </div>
      </div>
      <form
        className="flex flex-1 flex-col gap-8 lg:gap-9"
        onSubmit={(e) => {
          e.preventDefault()
          if (job && category) onStart({ job, category })
        }}
      >
        <OptionGroup legend="어떤 직무를 준비하세요?" options={JOBS} value={job} onChange={setJob} />
        <OptionGroup legend="이번 주에는 무엇을 연습할까요?" options={CATEGORIES} value={category} onChange={setCategory} />
        <div className="mt-auto flex flex-col gap-1 lg:mt-2">
          {importFailed && <div className="mb-3"><ImportError /></div>}
          <Button type="submit" disabled={!job || !category} className={WIDE_BUTTON}>시작하기</Button>
          <Button variant="text" onClick={picker.open} className={`self-center ${TEXT_LINK}`}>백업 불러오기</Button>
          {picker.input}
        </div>
      </form>
    </main>
  )
}

/* A. 매주 분야 고르기. needsCategoryPick()이 true일 때 질문을 만들기 전에 보여줍니다. */
export function WeeklyCategoryScreen({ lastCategory, onPick, ...props }: MainProps & { lastCategory: Category; onPick: (c: Category) => void }) {
  const [category, setCategory] = useState<Category>(lastCategory)
  return (
    <Shell {...props}>
      <form className={`flex flex-1 flex-col gap-7 pt-5 pb-4 lg:pt-0 ${PAD}`} onSubmit={(e) => { e.preventDefault(); onPick(category) }}>
        <div className="flex flex-col gap-5">
          <Mug className="w-23 lg:w-28" />
          <div className="flex flex-col gap-1.5">
            <h1 className={TITLE}>이번 주는 무엇을 연습할까요?</h1>
            <p className="leading-6.5 text-sub">고른 분야에서 일요일까지 하루 한 문제씩 드려요.</p>
          </div>
        </div>
        <OptionGroup legend="이번 주 분야" options={CATEGORIES} value={category} onChange={setCategory} suffix={(c) => (c === lastCategory ? ' (지난주)' : '')} />
        <Button type="submit" className={`mt-auto lg:mt-0 lg:min-w-55 lg:self-start ${WIDE_BUTTON}`}>오늘의 질문 받기</Button>
      </form>
    </Shell>
  )
}

/* B-1. 질문 불러오는 중 */
export function QuestionLoadingScreen(props: MainProps) {
  return (
    <Shell {...props}>
      <div role="status" className={`flex items-end gap-4 pt-3.5 lg:pt-0 ${PAD}`}>
        <Mug steam className="w-23 lg:w-26" />
        <div className="pb-2.5">
          <h1 className="text-xl leading-7.5 font-bold tracking-[-0.02em] lg:text-[22px]">오늘의 질문을 고르고 있어요</h1>
          <p className="text-note text-sub">보통 4초쯤 걸려요</p>
        </div>
      </div>
    </Shell>
  )
}

/* B-7. 질문 생성 실패 */
export function QuestionErrorScreen({ message, onRetry, ...props }: MainProps & { message: string; onRetry: () => void }) {
  return (
    <Shell {...props}>
      <div role="alert" className={`flex flex-1 flex-col justify-center gap-4.5 pb-24 lg:justify-start lg:pb-0 ${PAD}`}>
        <Mug mood="soft" className="w-26 lg:w-28" />
        <div className="flex flex-col gap-1.5 leading-6.5">
          <h1 className={TITLE}>질문을 가져오지 못했어요</h1>
          <p className="text-body">{message}</p>
          <p className="text-sub">연속 참여와 기록은 그대로예요.</p>
        </div>
        <Button onClick={onRetry} className="mt-1 h-13.5 rounded-button px-5.5 text-[17px] lg:min-w-40 lg:self-start">다시 시도</Button>
      </div>
    </Shell>
  )
}

/* B-2. 답변 작성 / B-8. 채점 실패(error를 넘기면) */
export function AnswerScreen({ question, value, onChange, onSubmit, onDontKnow, onReplace, replaceError, error, ...props }: MainProps & {
  question: string
  /** 작성 중인 답변. 바뀔 때마다 localStorage에 저장하세요. */
  value: string
  onChange: (v: string) => void
  onSubmit: () => void
  onDontKnow: () => void
  /** 다른 문제로 바꾸기. 오늘 이미 바꿨으면 넘기지 않습니다. */
  onReplace?: () => void
  /** 문제 바꾸기 실패 문구 */
  replaceError?: string
  /** 채점 실패 문구 */
  error?: string
}) {
  const id = useId()
  const keyboard = useKeyboardViewport()
  const [expanded, setExpanded] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const compact = keyboard !== null
  const empty = value.trim() === ''
  useEffect(() => { if (!compact) setExpanded(false) }, [compact])
  const round = 'h-12 rounded-full px-6 text-[17px]'

  return (
    <div className={compact ? 'fixed inset-x-0 z-20 bg-white' : ''} style={compact ? { top: keyboard.top, height: keyboard.height } : undefined}>
      <Shell {...props} compact={compact}>
        {compact ? (
          <div className="flex shrink-0 items-center gap-2.5 py-2.5 pr-2 pl-4">
            <Mug className="w-9" />
            <p className={`min-w-0 flex-1 text-[15px] leading-5.5 font-semibold ${expanded ? 'max-h-33 overflow-y-auto' : 'line-clamp-2'}`}>{question}</p>
            <button type="button" aria-expanded={expanded} onPointerDown={(e) => e.preventDefault()} onClick={() => setExpanded(!expanded)} className="h-11 shrink-0 rounded-full px-3 text-[15px] font-bold text-brand">
              {expanded ? '접기' : '펼치기'}
            </button>
          </div>
        ) : (
          <div className="px-5 pt-3.5 pb-6 lg:flex lg:gap-4 lg:px-0 lg:pt-0 lg:pb-7">
            <Mug className="hidden w-13 self-start lg:block" />
            <div className="flex flex-col gap-3.5 lg:flex-col-reverse lg:gap-2.5 lg:pt-1">
              <div className="flex items-center gap-3"><Mug className="w-12 lg:hidden" /><Tags progress={props.progress} /></div>
              <h1 className="text-question font-bold tracking-[-0.02em] lg:text-question-lg">{question}</h1>
            </div>
          </div>
        )}
        {replaceError && !compact && <div className="px-4 pb-3 lg:px-0"><Notice title="문제를 바꾸지 못했어요">{replaceError} 지금 문제와 답변은 그대로 있어요.</Notice></div>}
        <div className={`flex min-h-0 flex-1 flex-col lg:flex-none ${compact ? 'px-3 pb-2.5' : 'px-4 pb-4 lg:px-0'}`}>
          <div className="flex min-h-0 flex-1 flex-col rounded-card border-2 border-line pt-4 pr-3 pb-3 pl-5 transition-colors focus-within:border-brand">
            <div className="flex flex-wrap justify-between gap-x-3 pr-2 text-sm leading-5 text-sub">
              <label htmlFor={id} className="font-semibold text-body">내 답변</label>
              {/* 한도의 90%부터 남은 양을 알려준다 */}
              <span>{value.length >= MAX_ANSWER_LENGTH * 0.9 ? `${value.length.toLocaleString('ko-KR')} / ${MAX_ANSWER_LENGTH.toLocaleString('ko-KR')}자` : '하루 한 번만 낼 수 있어요'}</span>
            </div>
            <textarea
              id={id}
              value={value}
              maxLength={MAX_ANSWER_LENGTH}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing && !empty) onSubmit()
              }}
              placeholder="아는 만큼만 편하게 써보세요"
              className={`mt-1.5 field-sizing-content w-full flex-1 resize-none pr-2 text-[17px] leading-7 caret-brand outline-none placeholder:text-sub lg:max-h-[56dvh] lg:min-h-65 ${compact ? 'min-h-0' : 'min-h-50'}`}
            />
            {error && !compact && <Notice title="채점하지 못했어요" className="mt-2.5 mr-2 -ml-2">{error} 답변은 그대로 남아 있어요.</Notice>}
            <div className={`mt-2.5 -ml-2.5 flex items-center ${error && !empty ? 'justify-end' : 'justify-between'}`}>
              {error ? (
                <>
                  {/* 빈 칸에서 "모르겠어요"를 눌러 실패했을 때도 다시 보낼 수 있어야 한다 */}
                  {empty && <Button variant="text" onClick={onDontKnow} className="h-12 rounded-full px-3 text-base">모르겠어요</Button>}
                  <Button onClick={onSubmit} disabled={empty} className={round}>다시 보내기</Button>
                </>
              ) : (
                <>
                  <Button variant="text" onClick={onDontKnow} className="h-12 rounded-full px-3 text-base">모르겠어요</Button>
                  <Button onClick={onSubmit} disabled={empty} className={round}>제출하기</Button>
                </>
              )}
            </div>
          </div>
          {onReplace && !compact && <Button variant="text" onClick={() => setConfirming(true)} className="mt-1.5 h-11 self-center rounded-full px-4 text-sm lg:self-start">문제가 이상해요</Button>}
        </div>
        <Modal open={confirming} onClose={() => setConfirming(false)} label="다른 문제로 바꿀까요?" className="m-auto w-[calc(100%-40px)] max-w-100 rounded-panel open:animate-fade">
          <div className="flex flex-col gap-2 px-5 pt-7 pb-5">
            <h2 className="text-[21px] leading-[31px] font-extrabold tracking-[-0.02em]">다른 문제로 바꿀까요?</h2>
            <p className="leading-6.5 text-body">하루에 한 번만 바꿀 수 있어요.{!empty && ' 새 문제를 받으면 쓰던 답변은 지워져요.'}</p>
            <div className="mt-3.5 flex gap-2">
              <Button variant="secondary" autoFocus onClick={() => setConfirming(false)} className="h-13 flex-1 rounded-button px-3 text-base">취소</Button>
              <Button onClick={() => { setConfirming(false); onReplace?.() }} className="h-13 flex-2 rounded-button px-3 text-base">문제 바꾸기</Button>
            </div>
          </div>
        </Modal>
      </Shell>
    </div>
  )
}

/* B-3. 채점 중 */
export function GradingScreen({ question, answer, startedAt, ...props }: MainProps & { question: string; answer: string; /** 제출한 시각, Date.now() */ startedAt: number }) {
  const seconds = useElapsedSeconds(startedAt)
  const status = useRef<HTMLDivElement>(null)
  useEffect(() => { status.current?.scrollIntoView({ block: 'nearest' }) }, [])
  return (
    <Shell {...props}>
      <div className={`flex flex-col gap-6 pt-3.5 pb-10 lg:gap-7 lg:pt-0 ${PAD}`}>
        <div className="flex gap-3 lg:gap-4">
          <Mug className="w-10.5 self-start lg:w-13" />
          <h1 className="pt-0.5 text-[17px] leading-[27px] font-bold tracking-[-0.02em]">{question}</h1>
        </div>
        <p className="max-w-75 self-end rounded-[22px] rounded-br-md bg-brand-soft px-4.5 py-3.5 leading-6.5 whitespace-pre-line lg:max-w-[82%]">
          <span className="sr-only">내 답변: </span>{answer}
        </p>
        <div ref={status} className="mt-3 flex animate-fade scroll-mb-10 items-end gap-4 lg:mt-0">
          <Mug mood="read" steam className="w-23 lg:w-26" />
          <div className="pb-1.5">
            <div role="status">
              <h2 className="text-xl leading-7.5 font-bold tracking-[-0.02em] lg:text-[22px]">답변을 읽고 있어요</h2>
              <p className="text-note text-sub">{seconds > 20 ? '평소보다 조금 더 걸리네요' : '보통 10~20초 걸려요'}</p>
            </div>
            <p aria-hidden className="text-note font-semibold text-brand tabular-nums">{seconds}초째</p>
          </div>
        </div>
      </div>
    </Shell>
  )
}

function HighlightCard({ label, text, note, tone }: { label: string; text: string; note?: string; tone: 'brand' | 'warm' }) {
  return (
    <section className={`flex flex-col gap-2 rounded-card px-5 py-5.5 lg:px-7 lg:py-6.5 ${tone === 'brand' ? 'bg-brand-soft' : 'bg-warm-soft'}`}>
      <h2 className={`text-[15px] leading-5.5 font-bold ${tone === 'brand' ? 'text-brand' : 'text-warm'}`}>{label}</h2>
      <p className="text-lg leading-[29px] font-semibold tracking-[-0.01em] text-pretty lg:text-[19px] lg:leading-[31px]">{text}</p>
      {note && <p className="text-note text-body">{note}</p>}
    </section>
  )
}
const Closing = ({ feedback }: { feedback: Feedback }) => (
  <>
    {feedback.followUp && <HighlightCard tone="brand" label="혼자 생각해볼 꼬리질문" text={feedback.followUp} note={FOLLOW_NOTE} />}
    {feedback.encouragement && <HighlightCard tone="warm" label="선배의 한마디" text={feedback.encouragement} />}
  </>
)

const VERDICT: Record<Result, [string, string]> = {
  correct: ['정답이에요', '핵심을 잘 짚었어요'],
  incorrect: ['아쉽지만 오답이에요', '해설을 읽어두면 다음엔 맞힐 수 있어요'],
  unknown: ['괜찮아요, 같이 봐요', '모르겠어요로 냈어요. 오늘도 참여예요'],
}

export interface AnsweredProps extends MainProps {
  question: string
  answer: string
  feedback: Feedback
}

/* B-4, B-5. 막 채점이 끝난 화면. progress에는 오늘 결과가 반영된 값을 넘깁니다. */
export function ResultScreen({ question, answer, feedback, levelMessage, ...props }: AnsweredProps & { /** README의 levelMessage 문구 */ levelMessage: string }) {
  const { today, streak, history } = props.progress
  const { result } = feedback
  const ok = result === 'correct'
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [])
  return (
    <Shell {...props}>
      <div className={`flex flex-col gap-6.5 pt-2.5 pb-10 lg:gap-7 lg:pt-0 ${PAD}`}>
        <div className="flex items-center gap-3.5 lg:gap-4.5">
          <Mug mood={ok ? 'happy' : 'soft'} className="w-18 animate-pop lg:w-22" />
          <div className="flex flex-col gap-1">
            <h1 ref={heading} tabIndex={-1} className={`flex items-center gap-2 outline-none ${TITLE} ${ok ? 'text-brand' : 'text-warm'}`}>
              <span className={`flex size-6.5 shrink-0 items-center justify-center rounded-full text-white ${ok ? 'bg-brand' : 'bg-warm'}`}>{ok ? <CheckIcon /> : <TriangleIcon />}</span>
              {VERDICT[result][0]}
            </h1>
            <p className="text-sub">{VERDICT[result][1]}</p>
          </div>
        </div>
        <section className="animate-fade">
          <h2 className="mb-1.5 text-[15px] leading-5.5 font-bold">{question}</h2>
          <FeedbackText text={feedback.feedback} />
        </section>
        {feedback.modelAnswer && <Fold open title="모범답안"><FeedbackText text={feedback.modelAnswer} /></Fold>}
        <Closing feedback={feedback} />
        {result !== 'unknown' && <Fold title="내가 쓴 답변"><MyAnswer>{answer}</MyAnswer></Fold>}
        <section className="flex flex-col gap-4.5 pt-2 lg:pt-0">
          <div>
            <h2 className="mb-1 text-[22px] leading-8 font-extrabold tracking-[-0.02em] lg:hidden">{streak}일 연속으로 답했어요</h2>
            <p className="leading-[25px] text-sub">{levelMessage}</p>
          </div>
          <div className="lg:hidden"><ThisWeek today={today} history={history} /></div>
        </section>
      </div>
    </Shell>
  )
}

/* B-6. 완료 후 재방문. 새로고침하거나 같은 날 다시 왔을 때 */
export function DoneScreen({ question, answer, feedback, ...props }: AnsweredProps) {
  const { today, streak, history } = props.progress
  return (
    <Shell {...props}>
      <div className={`flex flex-col gap-7 pt-5 pb-8 lg:pt-0 ${PAD}`}>
        <div className="flex flex-col items-center gap-3.5 text-center lg:flex-row lg:gap-6 lg:text-left">
          <Mug mood="happy" className="w-29 lg:w-30" />
          <div>
            <h1 className="text-[27px] leading-[38px] font-extrabold tracking-[-0.03em] lg:text-[32px] lg:leading-[45px]">오늘 면접 끝!<br />{streak <= 1 ? '첫날을 채웠어요' : `${streak}일 연속으로 답했어요`}</h1>
            <p className="mt-1.5 leading-[25px] text-sub">내일 새 질문으로 만나요</p>
          </div>
        </div>
        <div className="lg:hidden"><ThisWeek today={today} history={history} /></div>
        <AnsweredDetails question={question} answer={answer} feedback={feedback} />
      </div>
    </Shell>
  )
}

/* D. 데이터 손상 복구 */
export function RecoveryScreen({ onImport, onReset, importFailed }: { onImport: (file: File) => void; onReset: () => void; importFailed?: boolean }) {
  const [confirming, setConfirming] = useState(false)
  const picker = useFilePicker(onImport)
  const half = 'h-13 rounded-button px-3 text-base'
  return (
    <div className="mx-auto max-w-160 pb-10 lg:max-w-[1128px] lg:px-6">
      <header className="flex h-15 items-center px-5 lg:h-19 lg:px-0"><Logo /></header>
      <main className="flex flex-col gap-5 p-5 lg:mx-auto lg:mt-7 lg:max-w-140 lg:gap-6 lg:p-0">
        <Mug mood="soft" className="w-25 lg:w-30" />
        <div className="flex flex-col gap-1.5">
          <h1 className={TITLE}>저장된 기록을 열 수 없어요</h1>
          <p className="leading-6.5 text-body">이 브라우저에 저장된 기록이 손상됐어요. 백업 파일이 있다면 저장했던 때로 되돌릴 수 있어요.</p>
        </div>
        <Button onClick={picker.open} className={`lg:min-w-55 lg:self-start ${WIDE_BUTTON}`}>백업 불러오기</Button>
        {picker.input}
        {importFailed && <ImportError />}
        <section className="mt-2 flex flex-col gap-3.5 rounded-card bg-warm-soft p-5">
          <div>
            <h2 className="mb-1 font-bold text-warm">백업 파일이 없다면</h2>
            <p className="leading-6.5"><strong className="font-bold">초기화하면 연속 참여, 난이도, 4주 기록이 모두 지워져요.</strong> 지운 기록은 되돌릴 수 없어요.</p>
          </div>
          <Button variant="dangerSoft" onClick={() => setConfirming(true)} className="h-13 rounded-button px-5 text-base lg:self-start">초기화하고 다시 시작하기</Button>
        </section>
      </main>
      <Modal open={confirming} onClose={() => setConfirming(false)} label="기록을 모두 지울까요?" className="m-auto w-[calc(100%-40px)] max-w-100 rounded-panel open:animate-fade">
        <div className="flex flex-col gap-2 px-5 pt-7 pb-5">
          <h2 className="text-[21px] leading-[31px] font-extrabold tracking-[-0.02em]">기록을 모두 지울까요?</h2>
          <p className="leading-6.5 text-body">연속 참여, 난이도, 4주 기록이 지워지고 처음부터 다시 시작해요. 되돌릴 수 없어요.</p>
          <div className="mt-3.5 flex gap-2">
            <Button variant="secondary" autoFocus onClick={() => setConfirming(false)} className={`flex-1 ${half}`}>취소</Button>
            <Button variant="danger" onClick={onReset} className={`flex-2 ${half}`}>지우고 다시 시작하기</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
