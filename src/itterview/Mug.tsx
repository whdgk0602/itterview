export type Mood = 'calm' | 'read' | 'happy' | 'soft'

const BROW: Record<Mood, string> = {
  calm: 'M37 48.5l11 1.2M77 48.5l-11 1.2',
  read: 'M37 49l11 2M77 49l-11 2',
  happy: 'M37 47.5q5.5-4 11-1M77 47.5q-5.5-4-11-1',
  soft: 'M37 50q5-3.5 11-3.5M77 50q-5-3.5-11-3.5',
}
const MOUTH: Record<Mood, string> = {
  calm: 'M52 86.5q5 1.5 10 0',
  read: 'M53 87h7',
  happy: 'M49 84.5q8 8 16 0',
  soft: 'M51 85.5q6 4 12 0',
}

/**
 * 머그 선배. 장식이므로 스크린 리더에는 읽히지 않습니다. 뜻은 항상 옆의 글로도 전달하세요.
 * calm 질문·로고 / read 채점 중 / happy 정답·완료 / soft 오답·오류·복구
 * 너비는 className의 w-* 로 정합니다.
 */
export function Mug({ mood = 'calm', steam = false, className = 'w-11' }: { mood?: Mood; steam?: boolean; className?: string }) {
  const [dx, dy] = mood === 'read' ? [-2.5, 3.5] : [0, 0]
  return (
    <svg viewBox={steam ? '14 2 100 106' : '12 28 102 80'} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`h-auto shrink-0 ${className}`}>
      <path d="M88 54h5a13.5 13.5 0 0 1 0 27h-6" stroke="#147a58" strokeWidth="9" />
      <path d="M22 45q0-9 9-9h52q9 0 9 9v31a27 27 0 0 1-27 27H49a27 27 0 0 1-27-27z" fill="#1d9a70" />
      <g stroke="#1c2420" strokeWidth="3.4">
        <circle cx="45" cy="65" r="12" fill="#fff" />
        <circle cx="69" cy="65" r="12" fill="#fff" />
        <path d={BROW[mood]} />
        <path d={MOUTH[mood]} />
        {mood === 'happy' && <path d="M39.5 66.5q4.5-5.5 9 0M64.5 66.5q4.5-5.5 9 0" />}
      </g>
      {mood !== 'happy' && (
        <g fill="#1c2420">
          <circle cx={45 + dx} cy={65 + dy} r="3.6" />
          <circle cx={69 + dx} cy={65 + dy} r="3.6" />
        </g>
      )}
      {steam && (
        <g stroke="#a9bbb2" strokeWidth="4.5">
          <path className="animate-steam" d="M46 27q-5-5 0-10.5t0-10.5" />
          <path className="animate-steam [animation-delay:0.6s]" d="M66 27q-5-5 0-10.5t0-10.5" />
        </g>
      )}
    </svg>
  )
}
