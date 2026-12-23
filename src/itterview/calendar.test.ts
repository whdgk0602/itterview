import { describe, expect, it } from 'vitest'
import { dateKey, dayLabel, lastFourWeeks, needsCategoryPick, parseDateKey, weekStart } from './calendar'

const day = (m: number, d: number, y = 2026) => new Date(y, m - 1, d, 23, 59)

describe('이번 주 분야 고르기', () => {
  it('고른 기록이 없으면 묻는다', () => expect(needsCategoryPick(undefined, day(12, 22))).toBe(true))
  it('같은 주 일요일까지는 묻지 않는다', () => expect(needsCategoryPick('2026-12-22', day(12, 27))).toBe(false))
  it('다음 월요일에 묻는다', () => expect(needsCategoryPick('2026-12-22', day(12, 28))).toBe(true))
  it('월요일을 건너뛰고 수요일에 와도 묻는다', () => expect(needsCategoryPick('2026-12-22', day(12, 30))).toBe(true))
  it('월요일에 골랐으면 그날 다시 묻지 않는다', () => expect(needsCategoryPick('2026-12-28', day(12, 28))).toBe(false))
  it('해가 바뀌어도 같은 주로 본다', () => {
    expect(dateKey(weekStart(day(1, 1, 2027)))).toBe('2026-12-28')
    expect(needsCategoryPick('2026-12-28', day(1, 3, 2027))).toBe(false)
  })
})

it('날짜 키를 기기 시간의 날짜로 되돌린다', () => expect(dateKey(parseDateKey('2026-01-05'))).toBe('2026-01-05'))

describe('4주 기록', () => {
  const grid = lastFourWeeks(day(12, 22), { '2026-12-21': 'unknown', '2026-12-20': 'correct', '2026-12-18': 'correct' })
  const at = (key: string) => grid.find((d) => dateKey(d.date) === key)!

  it('월요일에 시작해 이번 주 일요일에 끝난다', () => {
    expect(grid).toHaveLength(28)
    expect(dateKey(grid[0].date)).toBe('2026-11-30')
    expect(dateKey(grid[27].date)).toBe('2026-12-27')
  })
  it('기록이 없으면 지난 날을 쉰 날로 세지 않는다', () => {
    const states = lastFourWeeks(day(12, 22), {}).map((d) => d.state)
    expect(states).not.toContain('missed')
    expect(states.filter((s) => s === 'today')).toHaveLength(1)
  })
  it('상태를 구분한다', () => {
    expect(at('2026-12-20').state).toBe('correct')
    expect(at('2026-12-21').state).toBe('incorrect')
    expect(at('2026-12-19').state).toBe('missed')
    expect(at('2026-12-22').state).toBe('today')
    expect(at('2026-12-23').state).toBe('future')
    expect(at('2026-12-17').state).toBe('before')
    expect(dayLabel(at('2026-12-21'))).toBe('12월 21일 오답')
  })
})
