import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { addDays, weekdayName } from './calendar'
import { FeedbackText } from './FeedbackText'
import { useElapsedSeconds, useKeyboardViewport } from './hooks'
import { PageStack, SheetHead, Shell, type BackupActions } from './layout'
import { FourWeeks, MarkedDate, ThisWeek } from './marks'
import { CATEGORIES, JOBS, type Category, type Feedback, type Job, type Progress, type Result } from './types'
import { Button, Fold, Modal, Notice, OptionGroup, PenLine, useFilePicker } from './ui'

interface MainProps {
  progress: Progress
  backup: BackupActions
}

const PAD = 'px-4.5 lg:px-12'
const TITLE = 'font-serif text-[21px] leading-8 font-semibold tracking-[-0.02em] lg:text-[26px] lg:leading-10'
const Label = ({ children }: { children: ReactNode }) => <h2 className="text-label font-bold text-pine">{children}</h2>
const Question = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <h1 className={`font-serif text-question font-semibold tracking-[-0.02em] lg:text-question-lg ${className}`}>{children}</h1>
)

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
    <div className="mx-auto flex min-h-dvh max-w-166 flex-col px-3 pt-5 pb-3.5 lg:max-w-302 lg:px-6 lg:pt-20 lg:pb-10">
      <main className="flex flex-1 flex-col border-t-14 border-pine lg:flex-none lg:flex-row lg:gap-1 lg:border-t-18">
        <section className="flex flex-col justify-between gap-12 border-b-[1.5px] border-pine bg-paper px-4.5 pt-6.5 pb-5.5 lg:w-100 lg:shrink-0 lg:border-0 lg:bg-pine lg:px-11 lg:py-12 lg:text-paper">
          <div className="flex flex-col gap-2.5 lg:gap-5">
            <h1 className="font-serif text-[58px] leading-[70px] font-bold tracking-[-0.04em] text-pine lg:text-[112px] lg:leading-[128px] lg:tracking-[-0.05em] lg:text-paper">잇터뷰</h1>
            <p className="text-lg leading-[29px] font-medium lg:font-serif lg:text-[25px] lg:leading-[42px] lg:tracking-[-0.02em]">하루 한 문제, 깐깐한 시니어 개발자에게 답해보는 기술 면접 연습</p>
          </div>
          <p className="hidden text-base leading-7 text-mint lg:block">매일 한 문제에 글로 답하면 바로 피드백을 드려요.<br />틀린 날도 참여한 날로 남아요.</p>
        </section>
        <form
          className="flex flex-1 flex-col gap-6.5 bg-paper p-4.5 pt-5.5 lg:gap-9 lg:p-12"
          onSubmit={(e) => {
            e.preventDefault()
            if (job && category) onStart({ job, category })
          }}
        >
          <OptionGroup legend="목표 직무" options={JOBS} value={job} onChange={setJob} />
          <OptionGroup legend="이번 주 집중 카테고리" options={CATEGORIES} value={category} onChange={setCategory} columns={3} />
          <div className="mt-auto flex flex-col gap-1.5 lg:mt-3 lg:flex-row lg:items-center lg:gap-3">
            <Button type="submit" disabled={!job || !category} className="lg:h-14 lg:min-w-60 lg:text-[17px]">시작하기</Button>
            <button type="button" onClick={picker.open} className="h-12 rounded-sheet px-3 text-[15px] font-semibold text-pine underline underline-offset-4 lg:text-base">백업 불러오기</button>
            {picker.input}
          </div>
          {importFailed && <div role="alert"><Notice title="백업을 불러오지 못했어요">잇터뷰에서 저장한 백업 파일인지 확인해주세요.</Notice></div>}
        </form>
      </main>
      <PageStack />
    </div>
  )
}

/* A. 매주 분야 고르기. needsCategoryPick()이 true일 때 질문을 만들기 전에 보여줍니다. */
export function WeeklyCategoryScreen({ progress, backup, lastCategory, onPick }: MainProps & { lastCategory: Category; onPick: (c: Category) => void }) {
  const [category, setCategory] = useState<Category>(lastCategory)
  return (
    <Shell progress={{ ...progress, category: undefined }} backup={backup}>
      <form className="flex flex-1 flex-col bg-paper" onSubmit={(e) => { e.preventDefault(); onPick(category) }}>
        <SheetHead progress={{ ...progress, category: undefined }} />
        <div className={`flex flex-1 flex-col gap-6 pt-6 pb-4.5 lg:gap-8 lg:pt-9 lg:pb-10 ${PAD}`}>
          <div className="flex flex-col gap-2">
            <h1 className="font-serif text-[25px] leading-[38px] font-bold tracking-[-0.03em] text-pine lg:text-[34px] lg:leading-[50px]">이번 주는 무엇을 연습할까요?</h1>
            <p className="text-base leading-[27px] lg:text-lg lg:leading-[30px]">새로운 한 주예요. 고른 분야에서 일요일까지 하루 한 문제씩 나와요.</p>
          </div>
          <OptionGroup legend="이번 주 집중 카테고리" options={CATEGORIES} value={category} onChange={setCategory} columns={3} suffix={(c) => (c === lastCategory ? ' (지난주)' : '')} />
          <Button type="submit" className="mt-auto lg:mt-0 lg:h-14 lg:min-w-60 lg:self-start lg:text-[17px]">오늘의 질문 받기</Button>
        </div>
      </form>
    </Shell>
  )
}

/* B-1. 질문 불러오는 중 */
export function QuestionLoadingScreen(props: MainProps) {
  return (
    <Shell {...props}>
      <section className="flex-1 bg-paper">
        <SheetHead progress={props.progress} />
        <div role="status" className={`flex flex-col gap-2.5 py-6.5 lg:py-9 ${PAD}`}>
          <h1 className={TITLE}>오늘의 질문을 가져오고 있어요</h1>
          <PenLine className="text-pine" />
          <p className="text-[15px] leading-6 text-sub">보통 4초쯤 걸려요</p>
        </div>
      </section>
    </Shell>
  )
}

/* B-7. 질문 생성 실패 */
export function QuestionErrorScreen({ message, onRetry, ...props }: MainProps & { message: string; onRetry: () => void }) {
  return (
    <Shell {...props}>
      <section className="flex-1 bg-paper">
        <SheetHead progress={props.progress} />
        <div role="alert" className={`flex flex-col gap-3.5 py-6.5 lg:items-start lg:py-9 ${PAD}`}>
          <h1 className={TITLE}>오늘의 질문을 가져오지 못했어요</h1>
          <Notice className="text-base leading-[26px]">{message}</Notice>
          <p className="text-[15px] leading-6">연속 참여와 4주 기록은 그대로예요.</p>
          <Button onClick={onRetry} className="lg:min-w-50">다시 시도</Button>
        </div>
      </section>
    </Shell>
  )
}

/* B-2. 답변 작성 / B-8. 채점 실패(error를 넘기면) */
export function AnswerScreen({ question, value, onChange, onSubmit, onDontKnow, error, ...props }: MainProps & {
  question: string
  /** 작성 중인 답변. 바뀔 때마다 localStorage에 저장하세요. */
  value: string
  onChange: (v: string) => void
  onSubmit: () => void
  onDontKnow: () => void
  /** 채점 실패 문구 */
  error?: string
}) {
  const id = useId()
  const keyboard = useKeyboardViewport()
  const [expanded, setExpanded] = useState(false)
  const compact = keyboard !== null
  const empty = value.trim() === ''
  useEffect(() => { if (!compact) setExpanded(false) }, [compact])

  return (
    <div className={compact ? 'fixed inset-x-0 z-20 bg-paper' : ''} style={compact ? { top: keyboard.top, height: keyboard.height } : undefined}>
      <Shell {...props} compact={compact}>
        <section className="flex min-h-0 flex-1 flex-col bg-paper">
          {!compact && <SheetHead progress={props.progress} />}
          {compact ? (
            <button
              type="button"
              aria-expanded={expanded}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => setExpanded(!expanded)}
              className="flex shrink-0 items-center gap-3 border-b-[1.5px] border-pine px-4.5 py-2.5 text-left"
            >
              <span className="font-serif text-[38px] leading-12 font-bold tracking-[-0.05em] text-pine">{props.progress.today.getDate()}</span>
              <span className={`min-w-0 flex-1 font-serif text-[15px] leading-6 font-semibold tracking-[-0.02em] ${expanded ? 'max-h-36 overflow-y-auto' : 'line-clamp-2'}`}>{question}</span>
              <span className="shrink-0 text-sm font-bold text-pine">{expanded ? '접기' : '펼치기'}</span>
            </button>
          ) : (
            <Question className={`py-4.5 lg:pt-9 lg:pb-7 ${PAD}`}>{question}</Question>
          )}
          <div className={`flex min-h-0 flex-1 flex-col lg:flex-none ${PAD} ${compact ? 'pt-2.5' : ''}`}>
            <label htmlFor={id} className="mb-2 self-start text-sm leading-6 font-bold text-pine">내 답변</label>
            <textarea
              id={id}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing && !empty) onSubmit()
              }}
              placeholder="아는 만큼만 써도 괜찮아요"
              className={`ruled field-sizing-content w-full flex-1 resize-none rounded-[2px] text-answer caret-pen placeholder:text-future lg:max-h-[60dvh] lg:min-h-80 lg:text-[17px] ${compact ? 'min-h-0' : 'min-h-40'}`}
            />
          </div>
          {error ? (
            <div className={`flex flex-col gap-2.5 pt-4 pb-4.5 lg:gap-3 lg:pt-5 lg:pb-10 ${PAD}`}>
              {!compact && <div role="alert"><Notice title="채점하지 못했어요"><span>{error}</span><span>답변은 그대로 남아 있어요.</span></Notice></div>}
              <div className="flex gap-2">
                {/* 빈 칸에서 "모르겠어요"를 눌러 실패했을 때도 다시 보낼 수 있어야 한다 */}
                {empty && <Button variant="secondary" onClick={onDontKnow}>모르겠어요</Button>}
                <Button onClick={onSubmit} disabled={empty} className="flex-1 lg:min-w-50 lg:flex-none">답변 다시 보내기</Button>
              </div>
            </div>
          ) : (
            <div className={`flex flex-col gap-2 ${compact ? 'py-2.5' : 'pt-3 pb-4.5 lg:pb-10'} ${PAD}`}>
              {!compact && <p className="text-sm leading-5 text-sub">하루 한 번만 제출할 수 있어요</p>}
              <div className="flex gap-2">
                <Button variant="secondary" onClick={onDontKnow} className={compact ? 'h-12' : ''}>모르겠어요</Button>
                <Button onClick={onSubmit} disabled={empty} className={`flex-1 lg:min-w-50 lg:flex-none ${compact ? 'h-12' : ''}`}>답변 제출</Button>
              </div>
            </div>
          )}
        </section>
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
      <section className="flex-1 bg-paper lg:flex-none">
        <SheetHead progress={props.progress} />
        <Question className={`py-4.5 lg:pt-9 lg:pb-7 ${PAD}`}>{question}</Question>
        <div className={`pb-5.5 lg:pb-10 ${PAD}`}>
          <h2 className="text-sm leading-6 font-bold text-pine">내 답변</h2>
          <p className="ruled text-answer whitespace-pre-line lg:text-[17px]">{answer}</p>
        </div>
      </section>
      <div ref={status} className={`-mt-1 flex animate-fade flex-col gap-2 bg-pale pt-4.5 pb-5.5 lg:mt-0 ${PAD}`}>
        <div role="status" className="contents">
          <h2 className="font-serif text-xl leading-[30px] font-bold text-pine">답변을 채점하고 있어요</h2>
          <PenLine />
          <p className="text-[15px] leading-6">{seconds > 20 ? '평소보다 조금 더 걸리고 있어요' : '보통 10~20초 걸려요'}</p>
        </div>
        <p aria-hidden className="-mt-8 self-end text-[15px] leading-6 text-sub tabular-nums">{seconds}초 지남</p>
      </div>
      <div className="hidden flex-1 bg-paper lg:block" />
    </Shell>
  )
}

const FollowUp = ({ text }: { text: string }) => (
  <section className={`flex flex-col gap-2.5 bg-pine pt-5.5 pb-6 text-paper ${PAD}`}>
    <h2 className="text-label font-bold text-mint">혼자 생각해볼 꼬리질문</h2>
    <p className="font-serif text-follow font-medium tracking-[-0.02em] lg:text-follow-lg">{text}</p>
    <p className="text-note text-mint">답변은 제출하지 않아요. 머릿속으로 설명해보세요.</p>
  </section>
)
const Encouragement = ({ text }: { text: string }) => (
  <section className={`flex flex-col gap-2 bg-pale pt-5.5 pb-6 ${PAD}`}>
    <Label>면접관의 한마디</Label>
    <p className="font-serif text-follow font-semibold tracking-[-0.02em] lg:text-follow-lg">{text}</p>
  </section>
)
const Closing = ({ feedback }: { feedback: Feedback }) => (
  <>
    {feedback.followUp && <FollowUp text={feedback.followUp} />}
    {feedback.encouragement && <Encouragement text={feedback.encouragement} />}
  </>
)

const RESULT_TEXT: Record<Result, string> = { correct: '정답', incorrect: '오답', unknown: '모르겠어요' }

export interface AnsweredProps extends MainProps {
  question: string
  answer: string
  feedback: Feedback
}

/* B-4, B-5. 막 채점이 끝난 화면. progress에는 오늘 결과가 반영된 값을 넘깁니다. */
export function ResultScreen({ question, answer, feedback, levelMessage, ...props }: AnsweredProps & { /** "구현 자료"의 참여와 난이도 문구 */ levelMessage: string }) {
  const { today, streak, history } = props.progress
  const { result } = feedback
  const mobileHeading = useRef<HTMLHeadingElement>(null)
  const desktopHeading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    const heading = [mobileHeading, desktopHeading].find((r) => r.current?.offsetParent)
    heading?.current?.focus({ preventScroll: true })
  }, [])
  const color = result === 'correct' ? 'text-pen' : 'text-pine'
  const wrote = result !== 'unknown'
  const [wide] = useState(() => window.matchMedia('(min-width: 1024px)').matches)

  return (
    <Shell {...props} result={result} animate stack={false}>
      <section className="flex animate-fade flex-col bg-paper lg:flex-1">
        <div className="flex items-center justify-between gap-2 border-b-[1.5px] border-pine py-3.5 pr-4.5 pl-2.5 lg:hidden">
          <MarkedDate date={today.getDate()} result={result} animate />
          <div className="flex flex-col gap-0.5 text-right">
            <h2 ref={mobileHeading} tabIndex={-1} className={`font-serif font-bold tracking-[-0.03em] outline-none ${wrote ? 'text-verdict' : 'text-[25px] leading-11'} ${color}`}>{RESULT_TEXT[result]}</h2>
            <p className="text-[15px] leading-[23px] font-medium text-pine">{today.getMonth() + 1}월 {today.getDate()}일 {weekdayName(today)}<br />{streak}일 연속 참여</p>
          </div>
        </div>
        <div className="mx-12 mt-9 hidden flex-wrap items-baseline justify-between gap-x-5 gap-y-1 border-b-[1.5px] border-pine pb-5 lg:flex">
          <h2 ref={desktopHeading} tabIndex={-1} className={`font-serif text-verdict-lg font-bold tracking-[-0.03em] outline-none ${color}`}>{RESULT_TEXT[result]}</h2>
          <p className="text-[15px] leading-6">{levelMessage}</p>
        </div>
        <div className={`flex flex-col gap-2 pt-5 pb-6 lg:gap-2.5 lg:pb-7 ${PAD}`}>
          <Question className="mb-1.5 lg:mb-2.5">{question}</Question>
          <Label>{result === 'correct' ? '피드백' : '정답 해설'}</Label>
          <FeedbackText text={feedback.feedback} />
        </div>
        {wrote && <div className={PAD}><Fold title="내가 쓴 답변" open={wide}><p className="text-base leading-7 whitespace-pre-line lg:text-[17px] lg:leading-[30px]">{answer}</p></Fold></div>}
      </section>
      <Closing feedback={feedback} />
      <section className="flex flex-col gap-3.5 bg-paper px-4.5 pt-5.5 pb-5 lg:hidden">
        <div className="flex flex-col gap-1">
          <h2 className="font-serif text-xl leading-[30px] font-bold text-pine">지난 4주</h2>
          <p className="text-[15px] leading-6">{levelMessage}</p>
        </div>
        <FourWeeks today={today} history={history} />
      </section>
    </Shell>
  )
}

/* B-6. 완료 후 재방문. 새로고침하거나 같은 날 다시 왔을 때 */
export function DoneScreen({ question, answer, feedback, ...props }: AnsweredProps) {
  const { today, streak, history } = props.progress
  const tomorrow = addDays(today, 1)
  return (
    <Shell {...props} result={feedback.result} stack={false}>
      <section className="flex flex-col bg-paper lg:flex-1">
        <div className="flex flex-col items-center gap-1.5 border-b-[1.5px] border-pine px-4.5 pt-4.5 pb-5 text-center lg:mx-12 lg:mt-9 lg:items-start lg:px-0 lg:pt-0 lg:pb-7 lg:text-left">
          <div className="lg:hidden"><MarkedDate date={today.getDate()} result={feedback.result} /></div>
          <h1 className="font-serif text-[29px] leading-[42px] font-bold tracking-[-0.03em] text-pine lg:text-[44px] lg:leading-[60px]">{streak === 1 ? '오늘 첫날을 채웠어요' : `${streak}일째 이어왔어요`}</h1>
          <p className="text-base leading-[26px] lg:text-lg lg:leading-[30px]">오늘 면접은 끝났습니다. 내일 새 질문이 열려요.</p>
          <div className="mt-2.5 w-full lg:hidden"><ThisWeek today={today} history={history} /></div>
        </div>
        <div className={`flex flex-col gap-1.5 pt-5 pb-4.5 lg:pt-7 lg:pb-6 ${PAD}`}>
          <Label>오늘의 질문</Label>
          <p className="font-serif text-question font-semibold tracking-[-0.02em] lg:text-question-lg">{question}</p>
        </div>
        <div className={PAD}>
          <Fold title={feedback.result === 'correct' ? '받은 피드백' : '정답 해설'} open><FeedbackText text={feedback.feedback} /></Fold>
          {feedback.result !== 'unknown' && answer && <Fold title="내가 쓴 답변"><p className="text-base leading-7 whitespace-pre-line lg:text-[17px] lg:leading-[30px]">{answer}</p></Fold>}
        </div>
      </section>
      <Closing feedback={feedback} />
      <div className="mx-1 flex items-center gap-3.5 bg-paper px-4.5 py-3.5 lg:mx-0 lg:px-12 lg:py-5.5">
        <span className="font-serif text-[32px] leading-11 font-bold tracking-[-0.05em] text-sub lg:text-[40px]">{tomorrow.getDate()}</span>
        <p className="text-[15px] leading-6"><strong className="font-bold">내일의 질문</strong><br />{tomorrow.getMonth() + 1}월 {tomorrow.getDate()}일 {weekdayName(tomorrow)}에 열려요</p>
      </div>
    </Shell>
  )
}

/* D. 데이터 손상 복구 */
export function RecoveryScreen({ onImport, onReset, importFailed }: { onImport: (file: File) => void; onReset: () => void; importFailed?: boolean }) {
  const [confirming, setConfirming] = useState(false)
  const picker = useFilePicker(onImport)
  return (
    <div className="mx-auto flex min-h-dvh max-w-166 flex-col px-3 pb-3.5 lg:max-w-302 lg:px-6">
      <header className="flex h-14 items-center pl-2 lg:h-20 lg:pl-0"><div className="font-serif text-xl font-bold text-pine lg:text-[26px]">잇터뷰</div></header>
      <div className="flex flex-1 flex-col lg:mx-auto lg:mt-6 lg:w-180 lg:flex-none">
        <main className="flex flex-1 flex-col gap-5 border-t-14 border-pine bg-paper px-4.5 pt-7 pb-6.5 lg:gap-6 lg:border-t-18 lg:px-12 lg:pt-11 lg:pb-12">
          <div className="flex flex-col gap-3">
            <h1 className="font-serif text-[25px] leading-[38px] font-bold tracking-[-0.03em] text-pine lg:text-[34px] lg:leading-[50px]">저장된 기록을 열 수 없어요</h1>
            <p className="text-[17px] leading-[29px]">이 브라우저에 저장된 기록이 손상됐어요. 백업 파일이 있다면 저장했던 때의 기록으로 되돌릴 수 있어요.</p>
          </div>
          <Button onClick={picker.open} className="lg:min-w-60 lg:self-start">백업 불러오기</Button>
          {picker.input}
          {importFailed && <div role="alert"><Notice title="백업을 불러오지 못했어요">잇터뷰에서 저장한 백업 파일인지 확인해주세요.</Notice></div>}
          <section className="mt-2 flex flex-col gap-3.5 border-t-[1.5px] border-pine pt-6">
            <h2 className="text-[17px] leading-[26px] font-bold">백업 파일이 없다면</h2>
            <Notice><p className="text-base leading-[26px]"><strong className="font-bold">초기화하면 연속 참여, 난이도, 4주 기록이 모두 지워져요.</strong> 지운 기록은 되돌릴 수 없어요.</p></Notice>
            <Button variant="dangerOutline" onClick={() => setConfirming(true)} className="lg:self-start">초기화하고 다시 시작하기</Button>
          </section>
        </main>
        <PageStack />
      </div>
      <Modal open={confirming} onClose={() => setConfirming(false)} label="기록을 모두 지울까요?" className="m-auto w-[calc(100%-32px)] max-w-110 rounded-sheet bg-paper">
        <div className="flex flex-col gap-3 px-5.5 pt-6.5 pb-5.5">
          <h2 className="font-serif text-[23px] leading-[34px] font-bold tracking-[-0.02em]">기록을 모두 지울까요?</h2>
          <p className="text-base leading-[27px]">연속 참여, 난이도, 4주 기록이 지워지고 처음 화면부터 다시 시작해요. 되돌릴 수 없어요.</p>
          <div className="mt-2 flex gap-2">
            <Button variant="secondary" autoFocus onClick={() => setConfirming(false)} className="flex-1">취소</Button>
            <Button variant="danger" onClick={onReset} className="flex-2">지우고 다시 시작하기</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
