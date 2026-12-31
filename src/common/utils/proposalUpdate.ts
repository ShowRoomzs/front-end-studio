import { isAxiosError } from "axios"

/*
  보낸 제안서 수정(12.31 · AK-120 · AK-121) — 브랜드가 고치면 답하기 전 제안서와 열린 링크의 사본이 새 것으로 바뀐다.
  수락할 때 「보고 있던 사본 번호」를 보내고, 그사이 바뀌었으면 서버가 수락하지 않고 오류를 준다(거절은 검사하지 않는다).

  서버 이름은 아직 확정 전이라 여기 가정한 이름을 한곳에 모아 둔다 — 서버가 정해지면 이 파일과 응답 타입의 칸만 고친다.
  - 응답: `snapshotId`(지금 사본 번호) · `contentModifiedAt`(마지막 수정 시각 · UTC Z)
  - 요청 본문: `snapshotId`(보고 있던 사본 번호)
*/

/** 수락 409 — 보던 내용과 지금 내용이 다르다 */
export const PROPOSAL_CHANGED_CODE = "PROPOSAL_CONTENT_CHANGED"

/** 스레드 회색 한 줄 「브랜드가 제안서를 수정했어요」 */
export const PROPOSAL_UPDATED_CARD = "PROPOSAL_MODIFIED"

export const PROPOSAL_CHANGED_TITLE = "제안 내용이 바뀌었어요"
export const PROPOSAL_CHANGED_TEXT =
  "브랜드가 조금 전에 제안서를 수정했어요. 새 내용을 확인하고 답해 주세요."

export function isProposalChanged(error: unknown): boolean {
  return (
    isAxiosError<{ code?: string }>(error) &&
    error.response?.data?.code === PROPOSAL_CHANGED_CODE
  )
}

/** 수락 요청에 싣는 보고 있던 사본 번호 — 서버가 번호를 주지 않았으면 싣지 않는다 */
export function seenSnapshot(snapshotId: number | null | undefined): {
  snapshotId?: number
} {
  return snapshotId == null ? {} : { snapshotId }
}
