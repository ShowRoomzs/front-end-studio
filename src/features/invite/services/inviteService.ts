import { apiInstance } from "@/common/lib/apiInstance"
import { seenSnapshot } from "@/common/utils/proposalUpdate"
import type {
  InviteView,
  ProposalInviteClaimDto,
  ProposalInviteContactRequest,
  ProposalInviteProductDto,
  ProposalInviteViewDto,
} from "@/features/invite/types/invite"
import { inviteFromDto } from "@/features/invite/utils/inviteView"

/*
  제안 초대(01m) — back-end `CommonProposalInviteController` · `UserProposalInviteController`(2027-01-01 운영 배포).
  서버가 링크를 연 브라우저를 쿠키로 구분해(연 사람 수 · 내가 한 답) 모든 요청에 `withCredentials`를 넣는다.
  실패는 화면이 상태로 그리므로 공용 오류 토스트를 끈다.
*/

const OPTIONS = { suppressErrorToast: true, withCredentials: true }

const COMMON = "/common/proposal-invites"
const USER = "/user/proposal-invites"

const path = (base: string, code: string) =>
  `${base}/${encodeURIComponent(code)}`

export const inviteService = {
  /** 코드로 제안서 사본 조회(로그인 없음) */
  getInvite: async (code: string): Promise<InviteView> => {
    const { data } = await apiInstance.get<ProposalInviteViewDto>(
      path(COMMON, code),
      OPTIONS
    )
    return inviteFromDto(data)
  },

  /** I1c 상품 상세(로그인 없음) — 진열을 내렸거나 지운 상품은 404 */
  getProduct: async (
    code: string,
    productId: number
  ): Promise<ProposalInviteProductDto> => {
    const { data } = await apiInstance.get<ProposalInviteProductDto>(
      `${path(COMMON, code)}/products/${productId}`,
      OPTIONS
    )
    return data
  },

  /** [거절](로그인 없음) — 닫혔으면 409 PROPOSAL_INVITE_CLOSED */
  decline: async (code: string): Promise<void> => {
    await apiInstance.post(`${path(COMMON, code)}/decline`, undefined, OPTIONS)
  },

  /**
   * 연락처로 수락(I6 · 로그인 없음) — 공구 전용 링크로 판매하는 제안만(204).
   * 409: PROPOSAL_CONTENT_CHANGED(내용이 바뀜) · PROPOSAL_INVITE_CLOSED(닫힌 링크) · PROPOSAL_CONTACT_CLOSED(연락처를 받지 않음)
   */
  leaveContact: async (
    code: string,
    contact: ProposalInviteContactRequest,
    snapshotId: number | null
  ): Promise<void> => {
    await apiInstance.post(
      `${path(COMMON, code)}/contact`,
      { ...contact, ...seenSnapshot(snapshotId) },
      OPTIONS
    )
  },

  /**
   * 로그인 뒤 수락 — 멱등. 입점한 사람이면 연결과 수락이 여기서 끝난다.
   * 보고 있던 내용과 지금 내용이 다르면 409 PROPOSAL_CONTENT_CHANGED
   */
  claim: async (
    code: string,
    snapshotId: number | null
  ): Promise<ProposalInviteClaimDto> => {
    const { data } = await apiInstance.post<ProposalInviteClaimDto>(
      `${path(USER, code)}/claim`,
      seenSnapshot(snapshotId),
      OPTIONS
    )
    return data
  },
}
