import WarnBox from "@/common/components/WarnBox/WarnBox"
import Btn from "@/features/contracts/components/shared/Btn"
import type { ReactNode } from "react"

/**
 * 반려 사유 상자(12.10 프론트엔드용 1. 공통 컴포넌트 「사유 박스(반려)」) — T2c 계좌 변경 반려 · T12a 과세유형
 * 반려 · D6b 현금영수증 반려가 같은 상자다: 「반려 사유」 라벨 + 사유 본문 + (누가 · 언제) + 다시 요청 버튼.
 *
 * 색은 시안 10 rev.6 D6b `.why`와 DS v1.4 「경고 · 반려 상자」(warning-bg · 제목 warning-text · 본문 n-700)를
 * 따라 공용 `WarnBox` 위에 얹었다(문서 본문의 「회색 바탕」과 시안이 다르다 — 시안 · DS 우선).
 *
 * TODO(공용 리프트): 12 기본정보(T2c · T12a)도 같은 상자를 쓰므로 `common/components`로 올려야 한다 —
 * 공용 폴더는 다른 세션 담당이라 지금은 정산 화면 안에만 둔다.
 */
export default function RejectReasonBox(props: {
  /** 사유 본문(그대로 · 굵게) */
  reason: ReactNode
  /** 사유 아래 한 줄 — 「데일리랩 · 08.31 10:05」 */
  meta?: ReactNode
  /** 다시 요청 버튼 문구 — [다시 올리기] · [다시 요청] */
  actionLabel?: string
  onAction?: () => void
  actionDisabled?: boolean
  className?: string
}) {
  const { reason, meta, actionLabel, onAction, actionDisabled, className } =
    props
  return (
    <WarnBox title="반려 사유" className={className}>
      <b>{reason}</b>
      {meta && (
        <>
          <br />
          {meta}
        </>
      )}
      {actionLabel && onAction && (
        <div className="mt-2.5">
          <Btn
            variant="secondary"
            className="w-full"
            disabled={actionDisabled}
            onClick={onAction}
          >
            {actionLabel}
          </Btn>
        </div>
      )}
    </WarnBox>
  )
}
