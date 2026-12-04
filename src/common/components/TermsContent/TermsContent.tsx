import { useMemo } from "react"
import type { TermsContentFormat } from "@/common/services/termsService"
import { isTermsHtml, sanitizeTermsHtml } from "@/common/utils/termsHtml"

/**
 * 약관 · 정책 원문 본문 — 평문은 줄바꿈을 살려 그대로, HTML은 정제(sanitizeTermsHtml)해서 그린다.
 * 형식은 서버 `contentFormat`(TEXT · HTML)이 정하고, 값이 없을 때만 본문 모양으로 추정한다.
 * HTML 스타일은 index.css의 `.terms-html` 범위 안에만 건다(원문에는 style · class가 남지 않는다).
 */
export function TermsContent(props: {
  content: string
  contentFormat?: TermsContentFormat | null
}) {
  const { content, contentFormat } = props
  const html = useMemo(
    () =>
      isTermsHtml(content, contentFormat) ? sanitizeTermsHtml(content) : null,
    [content, contentFormat]
  )

  if (html === null) {
    return <div className="whitespace-pre-line">{content}</div>
  }
  return (
    <div className="terms-html" dangerouslySetInnerHTML={{ __html: html }} />
  )
}
