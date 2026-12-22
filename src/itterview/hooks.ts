import { useEffect, useState } from 'react'

/** 시작 시각부터 지난 초. 다시 그려져도 처음부터 세지 않도록 시각(Date.now())을 받습니다. */
export function useElapsedSeconds(startedAt: number): number {
  const read = () => Math.max(0, Math.floor((Date.now() - startedAt) / 1000))
  const [seconds, setSeconds] = useState(read)
  useEffect(() => {
    setSeconds(read())
    const id = setInterval(() => setSeconds(read()), 1000)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startedAt])
  return seconds
}

export interface KeyboardViewport {
  height: number
  top: number
}

/** 모바일에서 키보드가 올라와 있으면 보이는 영역의 높이와 위치, 아니면 null */
export function useKeyboardViewport(): KeyboardViewport | null {
  const [state, setState] = useState<KeyboardViewport | null>(null)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const update = () => {
      const narrow = window.matchMedia('(max-width: 1023px)').matches
      const typing = document.activeElement instanceof HTMLTextAreaElement
      const open = narrow && typing && vv.scale === 1 && window.innerHeight - vv.height > 150
      setState(open ? { height: vv.height, top: vv.offsetTop } : null)
    }
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  }, [])
  return state
}
