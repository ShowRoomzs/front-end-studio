import { useMemo } from "react"
import { isTermsHtml, sanitizeTermsHtml } from "@/common/utils/termsHtml"

/**
 * 약관 · 정책 원문 본문 — 평문은 줄바꿈을 살려 그대로, HTML은 정제(sanitizeTermsHtml)해서 그린다.
 * HTML 스타일은 index.css의 `.terms-html` 범위 안에만 건다(원문에는 style · class가 남지 않는다).
 */
export function TermsContent(props: { content: string }) {
  const { content } = props
  const html = useMemo(
    () => (isTermsHtml(content) ? sanitizeTermsHtml(content) : null),
    [content]
  )

  if (html === null) {
    return <div className="whitespace-pre-line">{content}</div>
  }
  return (
    <div className="terms-html" dangerouslySetInnerHTML={{ __html: html }} />
  )
}
