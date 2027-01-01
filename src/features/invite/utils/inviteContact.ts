import type { ProposalInviteContactRequest } from "@/features/invite/types/invite"

/*
  01m I6 연락처 칸 검사 — 맞는 값은 서버(`ProposalContactService`)와 같고, 오류 글은 시안(I6d)을 따른다.
*/

/** 화면에 적은 그대로의 값 — 브라우저에 저장하지 않는다 */
export type ContactField = "name" | "phone" | "instagramId"
export type ContactValues = Record<ContactField, string>

/** 숫자만 적어도 -가 들어간다 */
export const formatPhone = (value: string) => {
  const digits = value.replace(/\D/g, "").slice(0, 11)
  if (digits.length < 4) return digits
  if (digits.length < 8) return `${digits.slice(0, 3)}-${digits.slice(3)}`
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
}

/** 맨 앞 @는 빼고 다룬다 */
const stripAt = (value: string) => value.trim().replace(/^@/, "")

/** 틀린 이유 — 맞거나 빈 칸이면 null */
export const contactErrors: Record<
  ContactField,
  (value: string) => string | null
> = {
  name: value => {
    const name = value.trim()
    if (!name) return null
    return /^[가-힣a-zA-Z ]{2,30}$/.test(name)
      ? null
      : "이름을 정확히 입력해 주세요."
  },
  phone: value => {
    if (!value.trim()) return null
    return /^010\d{8}$/.test(value.replace(/\D/g, ""))
      ? null
      : "올바른 휴대폰 번호 형식으로 입력해 주세요. (예: 010-1234-5678)"
  },
  instagramId: value => {
    if (!value.trim()) return null
    const id = stripAt(value)
    if (/[^a-zA-Z0-9._]/.test(id)) {
      return "영문, 숫자, 마침표(.), 밑줄(_)만 쓸 수 있어요."
    }
    const ok = id.length >= 1 && id.length <= 30 && !/^\.|\.$|\.\./.test(id)
    return ok ? null : "인스타그램 아이디를 확인해 주세요."
  },
}

/** 두 동의를 모두 누른 뒤에만 만든다 */
export const contactRequestOf = (
  values: ContactValues
): ProposalInviteContactRequest => ({
  name: values.name.trim(),
  phone: values.phone,
  instagramId: stripAt(values.instagramId),
  privacyAgreed: true,
  thirdPartyAgreed: true,
})
