/** 공식 채널 링크 — 웹 주소(http · https)일 때만. 그 밖의 값은 링크 없이 글자로 보인다 */
export function channelHref(url: string | null | undefined) {
  const value = url?.trim()
  if (!value || /\s/.test(value)) return null
  try {
    const { protocol, hostname, href } = new URL(
      /^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`
    )
    const isWeb = protocol === "http:" || protocol === "https:"
    return isWeb && hostname.includes(".") ? href : null
  } catch {
    return null
  }
}
