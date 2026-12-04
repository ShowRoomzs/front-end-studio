import DOMPurify from "dompurify"

/**
 * 약관 · 정책 원문 HTML 처리 (요청서 2026-12-03 §D-5) — 세 앱 공통 규칙.
 *
 * 서버는 개인정보처리방침의 표를 살리려고 원문을 HTML로 저장하기로 했다. 전환 전 문서는 평문이라
 * 평문은 그대로(줄바꿈 보존) 그리고 HTML일 때만 정제해서 그린다.
 */

/** 허용 블록 태그 중 하나라도 있어야 HTML로 본다 — 「<」로 시작하는 평문 오판 방지 */
const HTML_BLOCK_TAG = /<(p|h[1-4]|ul|table|br|strong)[\s>/]/i

/**
 * 원문이 HTML인지 — 서버 형식 값(`contentFormat` · BE bbdaec6a)이 있으면 그 값을 따른다(TEXT면 「<」로 시작해도 글자 그대로).
 * 값이 없을 때(형식 필드 배포 전 서버)만 앞뒤 공백을 뺀 글이 「<」로 시작하고 허용 블록 태그가 있는지로 추정한다.
 */
export function isTermsHtml(
  content: string,
  contentFormat?: "TEXT" | "HTML" | null
) {
  if (contentFormat === "HTML") return true
  if (contentFormat === "TEXT") return false
  const trimmed = content.trim()
  return trimmed.startsWith("<") && HTML_BLOCK_TAG.test(trimmed)
}

/** 문서 구조 태그만 — 링크 · style/class · 이벤트 속성 · script/style은 모두 버린다 */
const ALLOWED_TAGS = [
  "h1",
  "h2",
  "h3",
  "h4",
  "p",
  "ul",
  "li",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "br",
  "strong",
]
const ALLOWED_ATTR = ["colspan", "rowspan"]

/** 표 가로 스크롤 감싸개 — 스타일은 index.css의 `.terms-html` 아래에 있다 */
export const TERMS_TABLE_SCROLL_CLASS = "terms-html-table-scroll"

/**
 * DOMPurify로 정제한 뒤 모든 표를 가로 스크롤 감싸개로 싼다.
 * 다섯 칸짜리 표도 좁은 모달에서 글자가 세로로 쪼개지지 않고 옆으로 밀리게 하기 위해서다.
 */
export function sanitizeTermsHtml(html: string) {
  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
  })
  const doc = new DOMParser().parseFromString(clean, "text/html")
  doc.body.querySelectorAll("table").forEach(table => {
    const wrapper = doc.createElement("div")
    wrapper.className = TERMS_TABLE_SCROLL_CLASS
    table.replaceWith(wrapper)
    wrapper.appendChild(table)
  })
  return doc.body.innerHTML
}
