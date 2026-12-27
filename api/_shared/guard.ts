import type { VercelRequest } from '@vercel/node'

/**
 * 잇터뷰 화면에서 보낸 요청인지 확인한다. 브라우저는 POST에 Origin을 항상 붙인다.
 * 헤더는 브라우저 밖에서 꾸밀 수 있으므로, 다른 사이트의 도용과 단순 호출을 막는 용도다.
 */
export function isSameOrigin(req: VercelRequest): boolean {
  const { origin, host } = req.headers
  if (!origin || !host) return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

/** 비어 있지 않고 max자를 넘지 않는 문자열 */
export function isText(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.trim() !== '' && value.length <= max
}
