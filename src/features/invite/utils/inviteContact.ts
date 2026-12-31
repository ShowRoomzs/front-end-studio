import dayjs from "dayjs"

/*
  01m I6 연락처 — 칸 검사(프론트엔드용 5장 「연락처 칸 검사」)와 「이 브라우저에서 이미 남겼는지」.
*/

export const formatPhone = (value: string) => {
  const digits = value.replace(/\D/g, "").slice(0, 11)
  if (digits.length < 4) return digits
  if (digits.length < 8) return `${digits.slice(0, 3)}-${digits.slice(3)}`
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
}

/** 맨 앞 @는 빼고 다룬다 */
export const stripAt = (value: string) => value.trim().replace(/^@/, "")

/** 틀린 이유 — 맞거나 빈 칸이면 null */
export const contactErrors = {
  name: (value: string) => {
    const name = value.trim()
    if (!name) return null
    // 낱자(ㅇ)는 이름이 아니다. 영문 이름은 띄어쓰기 · 점 · 하이픈을 쓴다
    const ok =
      name.length >= 2 &&
      name.length <= 30 &&
      /^[가-힣a-zA-Z][가-힣a-zA-Z .'-]*$/.test(name)
    return ok ? null : "이름을 정확히 입력해 주세요."
  },
  phone: (value: string) => {
    if (!value.trim()) return null
    return /^010\d{8}$/.test(value.replace(/\D/g, ""))
      ? null
      : "올바른 휴대폰 번호 형식으로 입력해 주세요. (예: 010-1234-5678)"
  },
  instagram: (value: string) => {
    const handle = stripAt(value)
    if (!value.trim()) return null
    if (/[^a-zA-Z0-9._]/.test(handle)) {
      return "영문, 숫자, 마침표(.), 밑줄(_)만 쓸 수 있어요."
    }
    const ok =
      handle.length >= 1 && handle.length <= 30 && !/^\.|\.$|\.\./.test(handle)
    return ok ? null : "인스타그램 아이디를 확인해 주세요."
  },
}

/** 연락처를 남긴 브라우저는 링크를 다시 열면 완료 화면(I6c)이다 — 서버가 지우는 6개월 뒤에는 여기서도 지운다 */
const KEEP_MONTHS = 6
const storageKey = (code: string) => `sz-invite-contact:${code}`

export function saveContactPhone(code: string, phone: string) {
  try {
    localStorage.setItem(
      storageKey(code),
      JSON.stringify({ phone, savedAt: Date.now() })
    )
  } catch {
    // 저장을 막아 둔 브라우저 — 다시 열면 첫 화면부터 보인다
  }
}

export function loadContactPhone(code: string): string | null {
  try {
    const raw = localStorage.getItem(storageKey(code))
    if (!raw) return null
    const saved = JSON.parse(raw) as { phone?: unknown; savedAt?: unknown }
    if (
      typeof saved.phone === "string" &&
      typeof saved.savedAt === "number" &&
      dayjs(saved.savedAt).add(KEEP_MONTHS, "month").isAfter(dayjs())
    ) {
      return saved.phone
    }
    localStorage.removeItem(storageKey(code))
  } catch {
    // 읽지 못하면 남기지 않은 것으로 본다
  }
  return null
}
