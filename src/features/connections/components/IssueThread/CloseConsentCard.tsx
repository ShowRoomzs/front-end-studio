import { statusText } from "@/common/utils/statusText"
import {
  ResCard,
  ResRow,
  Sub,
} from "@/features/connections/components/IssueThread/cardParts"
import type { MessageCard } from "@/features/connections/services/threadService"
import { parseServerDateTime } from "@/common/utils/formatDate"
import {
  formatDateTime,
  formatMonthDay,
} from "@/features/connections/utils/format"
import { HOME_PATHS } from "@/features/home/constants/params"
import dayjs from "dayjs"
import { Link } from "react-router-dom"

/**
 * 04b W3a — 운영팀 채널의 「계약 해지 동의 확인」 카드(서버 CONTRACT_CLOSE_CONSENT_REQUEST · 경고색).
 * 체결 전 운영팀 취소도 같은 카드(제목 「계약 취소 동의 확인」 · notice.kind = CANCEL).
 * 틀은 13 S8 정지 카드와 같다 — 머리 「{브랜드} 요청 · 일시」 / 계약 / 사유 / 브랜드 메모 / 처리. 버튼 없이 카드 아래 답글로 의견.
 * 계약 줄 아래 「08.14 체결 · 공구 준비완료(08.24 오픈 예정)」 — 체결일은 카드 스냅샷, 공구 상태는 조회 때 지금 값(61 7-4).
 */
export default function CloseConsentCard(props: {
  card: MessageCard
  createdAt: string
}) {
  const { card, createdAt } = props
  const detail = card.detail ?? {}
  const isCancel = detail.notice?.kind === "CANCEL"
  const requestedAt = detail.requestedAt ?? createdAt
  const head = [
    detail.requesterName ? `${detail.requesterName} 요청` : null,
    formatDateTime(requestedAt),
  ]
    .filter(Boolean)
    .join(" · ")
  const contract = [card.groupBuyTitle, card.contractNumber]
    .filter(Boolean)
    .join(" · ")
  const memo = detail.notice?.body?.trim()
  const notice = detail.notice
  const startAt = notice?.groupBuyStartAt
  const contractSub = [
    notice?.contractEstablishedAt
      ? `${formatMonthDay(notice.contractEstablishedAt)} 계약 성립`
      : null,
    notice?.groupBuyStatusLabel
      ? `공구 ${statusText(notice.groupBuyStatusLabel)}${
          startAt && parseServerDateTime(startAt).isAfter(dayjs())
            ? `(${formatMonthDay(startAt)} 오픈 예정)`
            : ""
        }`
      : null,
  ]
    .filter(Boolean)
    .join(" · ")

  return (
    <div className="w-full max-w-[620px] self-center">
      <ResCard
        badge={card.title}
        badgeVariant="warning"
        head={head}
        footerSpread
        footer={
          <>
            <span className="text-[11px] text-sz-n-500">
              이 카드 아래에 답글로 의견을 남겨 주세요
            </span>
            {card.contractId !== null && (
              <Link
                to={HOME_PATHS.contract(card.contractId)}
                className="text-[11px] text-sz-n-600 underline underline-offset-2"
              >
                계약 보기
              </Link>
            )}
          </>
        }
      >
        {contract && (
          <ResRow label="계약">
            {contract}
            {contractSub && <Sub>{contractSub}</Sub>}
          </ResRow>
        )}
        {detail.reasonLabel && (
          <ResRow label="사유">{statusText(detail.reasonLabel)}</ResRow>
        )}
        {memo && <ResRow label="브랜드 메모">{memo}</ResRow>}
        <ResRow label="처리">
          운영팀이 내 의견을 확인하고 {isCancel ? "취소" : "해지"}하거나
          반려해요 · 결과는 알림으로 와요
          <Sub>
            처리되기 전까지 계약은 그대로예요 ·{" "}
            {isCancel
              ? "취소되면 계약이 종료돼요"
              : "해지되면 공구는 열리지 않고 계약이 종료돼요"}
          </Sub>
        </ResRow>
      </ResCard>
    </div>
  )
}
