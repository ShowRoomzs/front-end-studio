import type { CreatorContractDetailResponse } from "@/features/contracts/types"

/**
 * 상세 화면 9종(S3·S3a·S3b·S3c·S6·S7·S8·S9·S10)의 분기. 서버는 `viewPhase` 같은 값을 만들지 않고,
 * 근거는 `status` · `signature.brandSignedAt` · `signature.creatorSignedAt` 셋이다(§27 설계서 4-1).
 * 버튼은 `permissions`가 정한다 — 이 값은 배너·스텝퍼·메타 행·문구만 고른다.
 */
export type CreatorViewState =
  | "signingNone" // S3 — 양측 미서명
  | "signingTheirs" // S3a — 브랜드 서명 완료 · 내 서명 필요
  | "signingMine" // S3b — 내 서명 완료 · 브랜드 대기
  | "conclusionPending" // S3c — 공구 생성 대기
  | "concluded" // S6
  | "declined" // S7
  | "expired" // S8
  | "canceled" // S9
  | "terminated" // S10 — 성립 뒤 · 공구 오픈 전 해지(1021 기-05)

export function deriveCreatorView(
  detail: CreatorContractDetailResponse
): CreatorViewState {
  const { status, signature } = detail

  switch (status) {
    case "SIGNING":
      if (signature.brandSignedAt && signature.creatorSignedAt) {
        return "conclusionPending"
      }
      if (signature.creatorSignedAt) {
        return "signingMine"
      }
      if (signature.brandSignedAt) {
        return "signingTheirs"
      }
      return "signingNone"
    case "CONCLUSION_PENDING":
      return "conclusionPending"
    case "CONCLUDED":
      return "concluded"
    case "DECLINED":
      return "declined"
    case "EXPIRED":
      return "expired"
    case "CANCELED":
      return "canceled"
    case "TERMINATED":
      return "terminated"
    // 도착 전 상태는 서버가 404로 걸러 여기 오지 않는다 — 방어적으로 서명 진행중으로 그린다
    case "DRAFT":
    case "REVIEW_PENDING":
    case "REVIEW_REJECTED":
      return "signingNone"
  }
}

/** 종결 4종 — 계약 조건 · 상품 항목 · 콘텐츠 의무를 읽기 전용(효력 없음)으로 그린다 */
export const CLOSED_VIEWS: ReadonlyArray<CreatorViewState> = [
  "declined",
  "expired",
  "canceled",
  "terminated",
]

/**
 * 계약 성립 시각 = 양측 서명 완료(1021 기-05). 서버 `stepper.establishedAt`을 쓰고,
 * 옛 배포라 필드가 없으면 두 서명 시각 중 나중 값으로 대신한다(서버 백필과 같은 규칙).
 */
export function establishedAtOf(
  detail: CreatorContractDetailResponse
): string | null {
  if (detail.stepper.establishedAt) {
    return detail.stepper.establishedAt
  }
  const { brandSignedAt, creatorSignedAt } = detail.signature
  if (!brandSignedAt || !creatorSignedAt) {
    return null
  }
  return brandSignedAt > creatorSignedAt ? brandSignedAt : creatorSignedAt
}
