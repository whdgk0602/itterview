import { Fragment } from 'react'

const inline = (text: string) =>
  text.split(/(\*\*[^*]+\*\*)/).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? <strong key={i} className="font-bold text-ink">{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>,
  )

/**
 * AI가 쓴 글을 문단, 목록("- "), 굵게(**)만 해석해 그립니다.
 * HTML은 글자 그대로 나오므로 안전합니다. 이미 마크다운 라이브러리를 쓴다면 바꿔도 됩니다.
 */
export function FeedbackText({ text }: { text: string }) {
  const blocks: (string | string[])[] = []
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    const last = blocks[blocks.length - 1]
    if (/^[-*] /.test(line)) {
      if (Array.isArray(last)) last.push(line.slice(2))
      else blocks.push([line.slice(2)])
    } else blocks.push(line)
  }
  return (
    <div className="flex flex-col gap-3.5 text-read text-pretty text-body lg:text-read-lg">
      {blocks.map((b, i) =>
        Array.isArray(b) ? (
          <ul key={i} className="flex list-disc flex-col gap-2.5 pl-5">
            {b.map((item, j) => <li key={j}>{inline(item)}</li>)}
          </ul>
        ) : (
          <p key={i}>{inline(b)}</p>
        ),
      )}
    </div>
  )
}
