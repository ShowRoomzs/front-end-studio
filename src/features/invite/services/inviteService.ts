import { apiInstance } from "@/common/lib/apiInstance"
import { seenSnapshot } from "@/common/utils/proposalUpdate"
import { CONTACT_FORM_ENABLED } from "@/features/invite/constants/contact"
import type {
  InviteContactRequest,
  InviteProductDetailDto,
  InviteView,
  ProposalInviteClaimDto,
  ProposalInviteViewDto,
} from "@/features/invite/types/invite"
import { inviteFromDto } from "@/features/invite/utils/inviteView"

/*
  제안 링크(01m) — back-end `CommonProposalInviteController` · `UserProposalInviteController`(12.30 백엔드용 4장).
  실패는 화면이 상태로 그리므로 공용 오류 토스트를 끈다.
*/

const COMMON = "/common/proposal-invites"
const USER = "/user/proposal-invites"

const path = (base: string, code: string) =>
  `${base}/${encodeURIComponent(code)}`

export const inviteService = {
  /** 코드로 제안서 사본 조회(로그인 없음) */
  getInvite: async (code: string): Promise<InviteView> => {
    const { data } = await apiInstance.get<ProposalInviteViewDto>(
      path(COMMON, code),
      { suppressErrorToast: true }
    )
    return inviteFromDto(code, data)
  },

  /** I1c 상품 상세 — 사진 · 설명 · 고시(로그인 없음) */
  getProduct: async (
    code: string,
    productId: number
  ): Promise<InviteProductDetailDto> => {
    const { data } = await apiInstance.get<InviteProductDetailDto>(
      `${path(COMMON, code)}/products/${productId}`,
      { suppressErrorToast: true }
    )
    return data
  },

  /** [거절](로그인 없음) — 닫혔으면 409 */
  decline: async (code: string): Promise<void> => {
    await apiInstance.post(`${path(COMMON, code)}/decline`, undefined, {
      suppressErrorToast: true,
    })
  },

  /** 로그인 뒤 수락 — 입점한 사람이면 연결과 수락을 한 번에. 보던 사본이 바뀌었으면 I1e */
  claim: async (
    code: string,
    snapshotId: number | null
  ): Promise<ProposalInviteClaimDto> => {
    const { data } = await apiInstance.post<ProposalInviteClaimDto>(
      `${path(USER, code)}/claim`,
      seenSnapshot(snapshotId),
      { suppressErrorToast: true }
    )
    return data
  },

  /** 공구 전용 링크 수락(I6 · 로그인 없음) — 보던 사본이 바뀌었으면 I1e · 닫혔으면 409 */
  leaveContact: async (
    code: string,
    contact: InviteContactRequest,
    snapshotId: number | null
  ): Promise<void> => {
    if (!CONTACT_FORM_ENABLED) throw new Error("contact form is locked")
    await apiInstance.post(
      `${path(COMMON, code)}/contact`,
      { ...contact, ...seenSnapshot(snapshotId) },
      { suppressErrorToast: true }
    )
  },
}
