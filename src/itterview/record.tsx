import type { ReactNode } from 'react'
import { parseDateKey, weekdayName } from './calendar'
import { FeedbackText } from './FeedbackText'
import type { AnswerRecord, Result } from './types'
import { Button, CloseIcon, Fold, Modal } from './ui'

export const FOLLOW_NOTE = '답은 보내지 않아요. 머릿속으로 설명해보세요.'
export const MyAnswer = ({ children }: { children: ReactNode }) => <p className="text-base leading-6.5 whitespace-pre-line text-body">{children}</p>

/** 채점이 끝난 질문을 다시 볼 때의 본문. 완료 화면과 지난 기록 창이 함께 씁니다. */
export function AnsweredDetails({ question, answer, feedback }: Omit<AnswerRecord, 'date'>) {
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="mb-1 text-lg leading-7 font-bold lg:text-xl lg:leading-7.5">{question}</h2>
      <Fold large open title={feedback.result === 'correct' ? '받은 피드백' : '정답 해설'}><FeedbackText text={feedback.feedback} /></Fold>
      {feedback.modelAnswer && <Fold large title="모범답안"><FeedbackText text={feedback.modelAnswer} /></Fold>}
      {feedback.followUp && <Fold large title="꼬리질문"><FeedbackText text={feedback.followUp} /><p className="mt-1.5 text-note text-sub">{FOLLOW_NOTE}</p></Fold>}
      {feedback.encouragement && <Fold large title="선배의 한마디"><FeedbackText text={feedback.encouragement} /></Fold>}
      {feedback.result !== 'unknown' && answer && <Fold large title="내가 쓴 답변"><MyAnswer>{answer}</MyAnswer></Fold>}
    </section>
  )
}

const RESULT: Record<Result, [string, string]> = {
  correct: ['정답', 'bg-brand-soft text-brand'],
  incorrect: ['오답', 'bg-warm-soft text-warm'],
  unknown: ['모르겠어요', 'bg-warm-soft text-warm'],
}

/** 지난 기록 창. records는 오래된 날부터 넘깁니다. 이전/다음으로 4주보다 오래된 기록도 볼 수 있습니다. */
export function PastRecord({ records, date, onChange, onClose }: { records: AnswerRecord[]; date: string | null; onChange: (date: string) => void; onClose: () => void }) {
  const index = records.findIndex((r) => r.date === date)
  const record = records[index]
  const older = records[index - 1]
  const newer = records[index + 1]
  const nav = 'h-13 flex-1 rounded-button px-3 text-base disabled:opacity-40'
  return (
    <Modal open={!!record} onClose={onClose} label="지난 기록" className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-150 rounded-t-panel open:animate-sheet lg:m-auto lg:rounded-panel lg:open:animate-fade">
      {record && (
        <div className="flex max-h-[92dvh] flex-col lg:max-h-[80dvh]">
          <div className="flex shrink-0 items-center justify-between pt-3.5 pr-2.5 pb-2 pl-5">
            <div aria-live="polite" className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h2 className="text-[19px] leading-7 font-extrabold tracking-[-0.02em]">{dateTitle(record.date)}</h2>
              <span className={`rounded-lg px-2.5 text-sm leading-7 font-semibold ${RESULT[record.feedback.result][1]}`}>{RESULT[record.feedback.result][0]}</span>
            </div>
            <button type="button" aria-label="기록 닫기" onClick={onClose} className="flex size-11 shrink-0 items-center justify-center rounded-full text-body hover:bg-fill"><CloseIcon /></button>
          </div>
          {/* key: 다른 날로 넘어가면 스크롤과 펼침 상태를 처음으로 되돌린다 */}
          <div key={record.date} className="min-h-0 flex-1 overflow-y-auto px-5 pt-2 pb-4"><AnsweredDetails {...record} /></div>
          <div className="flex shrink-0 gap-2 border-t border-line px-5 py-3.5">
            <Button variant="secondary" disabled={!older} onClick={() => older && onChange(older.date)} className={nav}>이전 기록</Button>
            <Button variant="secondary" disabled={!newer} onClick={() => newer && onChange(newer.date)} className={nav}>다음 기록</Button>
          </div>
        </div>
      )}
    </Modal>
  )
}

function dateTitle(key: string): string {
  const d = parseDateKey(key)
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${weekdayName(d)}`
}
