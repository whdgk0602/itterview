function daysBetween(fromDate: string, toDate: string): number {
  const from = new Date(`${fromDate}T00:00:00Z`).getTime()
  const to = new Date(`${toDate}T00:00:00Z`).getTime()
  return Math.round((to - from) / (1000 * 60 * 60 * 24))
}

/** 화면에 보여줄 연속 일수. 이미 끊겨서 오늘 답해도 1일부터 시작한다면 0. */
export function visibleStreak(streak: number, lastCheckIn: string, today: string): number {
  return lastCheckIn && daysBetween(lastCheckIn, today) <= 2 ? streak : 0
}

export function calculateStreak(
  currentStreak: number,
  lastCheckIn: string,
  today: string,
): number {
  if (!lastCheckIn) return 1

  const diff = daysBetween(lastCheckIn, today)

  if (diff <= 0) return currentStreak
  if (diff === 1) return currentStreak + 1
  if (diff === 2) return currentStreak + 1
  return 1
}
