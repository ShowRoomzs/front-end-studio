import DOMPurify from "dompurify"

const ALLOWED_TAGS = [
  ..."h1 h2 h3 h4 p div span ul ol li table thead tbody tr th td".split(" "),
  ..."br strong b em i u img".split(" "),
]

/** 상품 설명(HTML) — 글 · 표 · 사진만 남긴다. 링크 · 스타일 · 스크립트는 버린다 */
export const sanitizeProductHtml = (html: string) =>
  DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR: ["src", "alt", "colspan", "rowspan"],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
  })
