/**
 * 신청·온보딩 검증·정규화.
 *
 * 정규식은 백엔드 @Pattern과 **동일하게** 맞춘다.
 * 프론트만 느슨하면 제출 시점에 서버가 거부해 사용자가 원인을 알 수 없게 된다.
 */

/* ── 온보딩 (CreatorCompleteRegistrationRequest) ── */

/**
 * 쇼룸명 — 백엔드 `^[가-힣a-zA-Z0-9 ]+$`, @Size(2,20)과 동일.
 * 공백과 한/영 혼용이 **허용된다**("뷰티 소연" 같은 이름이 통과해야 한다).
 */
export const validateShowroomName = (value: string) => {
  const name = value.trim()
  if (!name) return true // 미입력은 required가 처리 — 문구 없이 버튼 비활성만
  if (name.length < 2 || name.length > 20)
    return "쇼룸명은 2~20자로 입력해 주세요."
  if (!/^[가-힣a-zA-Z0-9 ]+$/.test(name))
    return "한글·영문·숫자·공백만 쓸 수 있어요."
  return true
}

/**
 * 계좌번호 — 백엔드 `^[0-9]{10,16}$`.
 * 문구는 시안 state C의 err-msg와 동일하게 맞춘다.
 */
export const validateAccountNumber = (value: string) => {
  if (!value) return true // 미입력은 required가 처리 — 문구 없이 버튼 비활성만
  if (!/^[0-9]{10,16}$/.test(value))
    return "계좌번호는 10~16자리 숫자로 입력해 주세요."
  return true
}

/** 사업자등록번호 — 백엔드 `^\d{3}-\d{2}-\d{5}$` */
export const validateBusinessRegistrationNumber = (value: string) => {
  if (!value) return true
  if (!/^\d{3}-\d{2}-\d{5}$/.test(value))
    return "올바른 사업자등록번호 형식으로 입력해 주세요. (예: 000-00-00000)"
  return true
}

/** 주민등록번호가 본인 인증한 생년월일과 다를 때(AK-42 · 시안 12 T8) */
export const RESIDENT_NUMBER_BIRTHDAY_MESSAGE =
  "본인인증한 생년월일과 달라요. 주민등록번호를 다시 확인해 주세요."

/** 7번째 숫자 → 태어난 세기(서버 `CreatorChangeRequestDetailAssembler.birthdayCheck`와 같은 방식) */
const BIRTH_CENTURY: Record<string, string> = {
  "1": "19",
  "2": "19",
  "5": "19",
  "6": "19",
  "3": "20",
  "4": "20",
  "7": "20",
  "8": "20",
  "9": "18",
  "0": "18",
}

/**
 * 주민등록번호 13자리가 본인 인증한 생년월일과 다른지. 다 넣지 않았거나 생년월일을 모르면(8자리가 아니면)
 * 비교하지 않는다 — 그때는 서버가 저장할 때 판정한다.
 */
export const isResidentBirthdayMismatch = (
  residentNumber: string,
  birthday: string | null | undefined
) => {
  const birth = (birthday ?? "").replace(/\D/g, "")
  if (!/^\d{13}$/.test(residentNumber) || birth.length !== 8) return false
  return (
    BIRTH_CENTURY[residentNumber.charAt(6)] + residentNumber.slice(0, 6) !==
    birth
  )
}

/** 주민등록번호 앞자리 · 뒷자리 길이(온보딩 rev.3 — 앞 6 + 뒤 7 마스킹) */
export const RESIDENT_NUMBER_FRONT_LENGTH = 6
export const RESIDENT_NUMBER_BACK_LENGTH = 7

/** 서버 거절 문구(`CreatorAuthService#validateBusinessFields`)와 같은 문구 */
export const RESIDENT_NUMBER_INVALID_MESSAGE =
  "주민등록번호를 정확히 입력해 주세요."

/**
 * 주민등록번호 형식 — 백엔드 `ResidentRegistrationNumber.normalize`와 같은 규칙.
 * 13자리 숫자 · 앞 6자리의 월 1~12 · 일 1~31 · 뒷자리 첫 숫자 1~8. 체크섬은 보지 않는다
 * (2020.10 이후 발급분은 뒷자리가 임의 번호라 맞지 않는다).
 */
export const isValidResidentNumber = (digits: string) => {
  if (!/^\d{13}$/.test(digits)) return false
  const month = Number(digits.slice(2, 4))
  const day = Number(digits.slice(4, 6))
  const gender = digits.charAt(6)
  return (
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= 31 &&
    gender >= "1" &&
    gender <= "8"
  )
}

/** 백엔드 @Pattern ^[a-z0-9._]+$ 와 동일. 최대 30자(@Size). */
export const ACCOUNT_ID_MAX_LENGTH = 30

/**
 * §7-2: 계정 아이디는 브라우저 기본 검증이 아니라 **입력 즉시** 걸러야 한다.
 * 대문자는 막는 게 아니라 소문자로 변환한다(인스타그램 아이디 규칙과 동일).
 */
export const normalizeAccountId = (raw: string) =>
  raw
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, "")
    .slice(0, ACCOUNT_ID_MAX_LENGTH)

export const validateAccountId = (value: string) => {
  if (!value) return true
  if (!/^[a-z0-9._]+$/.test(value))
    return "영문 소문자·숫자·마침표(.)·밑줄(_)만 쓸 수 있어요."
  return true
}

export const validateChannelUrl = (value: string) => {
  if (!value) return true
  if (!/^https:\/\/.+/.test(value))
    return "https://로 시작하는 올바른 URL을 입력해 주세요."
  return true
}

export const validateBusinessEmail = (value: string) => {
  if (!value) return true
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
    return "올바른 이메일 형식으로 입력해 주세요."
  return true
}

/**
 * 인스타그램 채널 주소에서 핸들을 뽑는다.
 * `https://www.instagram.com/showroomz/?hl=ko` → `showroomz`
 * 추출에 실패하면 빈 문자열 — 호출부가 기존 값을 덮어쓰지 않도록 판단한다.
 */
export function extractInstagramHandle(url: string): string {
  const match = url.match(/^https?:\/\/(?:www\.)?instagram\.com\/([^/?#]+)/i)
  if (!match) return ""
  return normalizeAccountId(match[1])
}
