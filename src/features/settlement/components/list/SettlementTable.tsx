import StatusBadge from "@/common/components/StatusBadge/StatusBadge"
import { LIST_TD_CLASS, LIST_TH_CLASS } from "@/common/styles/table"
import { SubBadge } from "@/features/settlement/components/detail/DetailParts"
import {
  PAYOUT_HOLD_SANCTION_LABEL,
  TONE_VARIANT,
} from "@/features/settlement/constants/params"
import type { SettlementListItem } from "@/features/settlement/types"
import { listCashReceiptDueOf } from "@/features/settlement/utils/cashReceiptDue"
import { formatMonthDay, formatWon } from "@/features/settlement/utils/format"
import { cn } from "@/lib/utils"

const HEAD_CLASS = LIST_TH_CLASS
const CELL_CLASS = LIST_TD_CLASS
const NUM_CELL = cn(CELL_CLASS, "text-center tabular-nums")

/**
 * 지급(예정)일 칸 — 서버가 내 행 기준으로 준다: PAID = 「09.02」 · SCHEDULED = 「09.09 예정」.
 * 확인 중 · 협의 · 보류(사업자 발행 확인 전 · 계정 이용 정지 · 계좌 확인 중) · 지급 확인 중이면 날짜가 없다.
 */
function payoutDateCell(row: SettlementListItem) {
  // 시안 10 L3 — 입금이 돌아온 건은 운영팀이 다시 보낸다(날짜 없음)
  if (row.status === "PAYOUT_FAILED") return "재지급 예정"
  // 시안 10 L4(12.22 S-4) — 지급 뒤 현금영수증을 아직 올리지 않은 건 · 상태 칩은 「지급 완료」 그대로
  const due = listCashReceiptDueOf(row)
  if (due?.overdue) return "현금영수증 미제출"
  if (due) return `${formatMonthDay(due.dueDate)}까지 제출`
  if (!row.payoutDate) return null
  if (row.payoutDateKind === "SCHEDULED") {
    return `${formatMonthDay(row.payoutDate)} 예정`
  }
  return formatMonthDay(row.payoutDate)
}

/**
 * 시안 L1 표 7열 — 공구명 · 브랜드 · 확정 거래액 · 판매 리워드 · 실지급액 · 상태 · 지급(예정)일.
 * 「내가 얼마를 언제 받나」만 남겼다 — 리워드율 · 원천징수 · 정산 대상 기간 열은 2026-12-09 삭제(상세 「금액」
 * 카드에서 본다). 상태 열 128px은 배지(+ 정지 보조 배지)가 넘치지 않는 폭이다.
 * 조회 전용이라 체크박스 · 관리 열이 없고 행 클릭으로만 상세에 들어간다.
 */
export default function SettlementTable(props: {
  rows: Array<SettlementListItem>
  onRowClick: (row: SettlementListItem) => void
}) {
  const { rows, onRowClick } = props

  return (
    <table className="w-full table-fixed border-collapse">
      <colgroup>
        <col />
        <col style={{ width: 112 }} />
        <col style={{ width: 116 }} />
        <col style={{ width: 110 }} />
        <col style={{ width: 112 }} />
        <col style={{ width: 128 }} />
        {/* 「현금영수증 미제출」 · 「09.07까지 제출」이 한 줄에 들어가는 폭(시안 10 rev.11) */}
        <col style={{ width: 132 }} />
      </colgroup>
      <thead>
        <tr>
          <th className={HEAD_CLASS}>공구명</th>
          <th className={HEAD_CLASS}>브랜드</th>
          <th className={cn(HEAD_CLASS, "text-center")}>확정 거래액</th>
          <th className={cn(HEAD_CLASS, "text-center")}>판매 리워드</th>
          <th className={cn(HEAD_CLASS, "text-center")}>실지급액</th>
          <th className={cn(HEAD_CLASS, "text-center")}>상태</th>
          <th className={cn(HEAD_CLASS, "text-center")}>지급(예정)일</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(row => {
          const dateText = payoutDateCell(row)
          const receiptDue = listCashReceiptDueOf(row)
          return (
            <tr
              key={row.settlementId}
              tabIndex={0}
              aria-label={`${row.groupBuyTitle} 정산 상세`}
              onClick={() => onRowClick(row)}
              onKeyDown={event => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault()
                  onRowClick(row)
                }
              }}
              className="group cursor-pointer border-t border-sz-n-100 outline-none first:border-t-0 hover:bg-sz-accent-50 focus-visible:bg-sz-accent-50 focus-visible:shadow-[inset_0_0_0_2px_var(--color-sz-accent-500)]"
            >
              <td className={CELL_CLASS}>
                <span className="block truncate font-medium text-sz-n-900 group-hover:text-sz-accent-600">
                  {row.groupBuyTitle}
                </span>
              </td>
              <td className={cn(CELL_CLASS, "truncate")}>{row.brandName}</td>
              <td className={NUM_CELL}>
                {formatWon(row.confirmedSalesAmount)}
              </td>
              <td className={NUM_CELL}>{formatWon(row.rewardAmount)}</td>
              <td className={NUM_CELL}>
                <b className="font-semibold">
                  {formatWon(row.creatorPayoutAmount)}
                </b>
              </td>
              <td className={cn(CELL_CLASS, "text-center")}>
                {/* 13 S6 — 상태는 그대로 · 정지 보류면 보조 배지를 아래에 붙인다 */}
                <div className="inline-flex flex-col items-center gap-1">
                  <StatusBadge variant={TONE_VARIANT[row.statusTone]}>
                    {row.statusLabel}
                  </StatusBadge>
                  {/* 보조 배지는 128px 칸에서 두 줄로 꺾는다(한 줄이면 칸을 넘친다) */}
                  {row.payoutHold?.sanction && (
                    <SubBadge className="h-auto whitespace-normal py-0.5 text-center leading-[1.4]">
                      {PAYOUT_HOLD_SANCTION_LABEL}
                    </SubBadge>
                  )}
                </div>
              </td>
              <td
                className={cn(
                  NUM_CELL,
                  "whitespace-nowrap",
                  receiptDue?.overdue
                    ? "text-sz-warning-text"
                    : dateText
                      ? "text-sz-n-500"
                      : "text-sz-n-400"
                )}
                title={
                  receiptDue?.overdue && row.payoutDate
                    ? `지급 ${formatMonthDay(row.payoutDate)} · 현금영수증 제출 기한 ${formatMonthDay(receiptDue.dueDate)} 지남`
                    : undefined
                }
              >
                {dateText ?? "—"}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
