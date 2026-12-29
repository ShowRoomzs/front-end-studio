/**
 * 휴대폰 본인 인증 — 같은 탭이 인증 화면으로 바뀌었다가 `/identity/redirect`로 돌아온다(PC는 페이지 위 창으로 끝난다).
 * 돌아오면 앱이 처음부터 다시 떠서 가입용 토큰과 초대 코드가 없으므로, 창을 열기 전에 적어 두고 돌아와서 꺼낸다.
 *
 * 이 탭에만 남는 sessionStorage를 쓰고 꺼내는 즉시 지운다. 주소에는 싣지 않는다(방문 기록에 남는다).
 */
export const IDENTITY_REDIRECT_PATH = "/identity/redirect"

const STORAGE_KEY = "sz-studio-identity-redirect"

export type IdentityRedirectContext = {
  identityVerificationId: string
  registerToken: string
  /** 인증을 시작한 화면 — `/signup` 또는 `/invite/{code}` */
  returnTo: string
}

export function saveIdentityRedirect(context: IdentityRedirectContext) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(context))
  } catch {
    // 저장소를 막은 브라우저 — 창 안에서 끝나면 필요 없다
  }
}

/** 창 안에서 끝났으면 토큰을 남겨 두지 않는다 */
export function clearIdentityRedirect() {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // 위와 같음
  }
}

/** 돌아온 인증 id와 같은 건만 꺼낸다 */
export function takeIdentityRedirect(
  identityVerificationId: string | null
): IdentityRedirectContext | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    clearIdentityRedirect()
    if (!raw) return null
    const context = JSON.parse(raw) as IdentityRedirectContext
    return context.identityVerificationId === identityVerificationId
      ? context
      : null
  } catch {
    return null
  }
}
