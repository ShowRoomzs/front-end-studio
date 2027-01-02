import {
  Em,
  K3Card,
  K3Note,
} from "@/common/components/DetailLayout/DetailLayout"
import Pagination from "@/common/components/Pagination/Pagination"
import { usePaginationInfo } from "@/common/hooks/usePaginationInfo"
import {
  FootLink,
  InfGrid,
  InfRow,
  TB_CELL,
  TB_HEAD,
  TB_NUM,
  TbEx,
  TbTable,
  WfRow,
  WfTable,
} from "@/features/settlement/components/detail/K3Parts"
import {
  CONFIRM_REASON_TEXT,
  WITHHOLDING_FILING_TEXT,
} from "@/features/settlement/constants/params"
import { PAYOUT_SANCTION_HOLD } from "@/common/constants/suspension"
import { useGetSettlementItems } from "@/features/settlement/hooks/useSettlementQueries"
import type {
  AmountCount,
  SettlementDetail,
  SettlementPayoutRow,
} from "@/features/settlement/types"
import {
  isBusiness,
  isCashReceipt,
  isVatInclusive,
  myPayoutRow,
  payoutBasisText,
  payoutDue,
  payoutFailureOf,
  supplyAndVat,
  withholdingRatio,
  withholdingSplit,
} from "@/features/settlement/utils/detail"
import {
  formatFullDate,
  formatMinusWon,
  formatMonthDay,
  formatMonthDayTime,
  formatPercent,
  formatRatio,
  formatSignedNumber,
  formatWon,
  nextDay,
} from "@/features/settlement/utils/format"
import { cn } from "@/lib/utils"
import { useState } from "react"

/*
  정산 상세 왼쪽 카드(시안 10 rev.6) — 순서: (조정 내역 · 세금계산서 | 현금영수증 발급 정보) → 금액 → 지급 경로 →
  명세 → 지급 정보. 카드마다 제목 · 결론 문장(핵심 값만 인디고) · 회색 한 줄. 행동 버튼은 오른쪽 패널에만 둔다.
*/

type Props = { detail: SettlementDetail }

/** 원천징수 설명 — 「소득세 3% + 지방소득세 0.3%」(서버 소수 율) */
const withholdingRateText = (detail: SettlementDetail) =>
  `소득세 ${formatRatio(detail.breakdown.withholdingIncomeRate)} + 지방소득세 ${formatRatio(detail.breakdown.withholdingLocalRate)}`

/** 상세 안내 고정 문구(12-09 · 계약서 제6조⑤ v1.2 · 스튜디오 약관 제21조⑥) */
const NO_CLAWBACK_TEXT =
  "지급 완료 후 환불이 생겨도 받은 리워드는 차감하지 않아요"

// ── 조정 내역(D2) ────────────────────────────────────

/**
 * 조정 내역 — 스레드를 열지 않고도 어디까지 왔는지(요청 · 최근 제안 · 합의). 서버는 협의가 끝난 뒤에도
 * 이력으로 내린다. 응답 버튼은 두지 않는다(응답은 이슈 스레드에서만).
 */
export function AdjustmentCard({ detail }: Props) {
  const adjustment = detail.adjustment
  if (!adjustment) return null
  const original = adjustment.originalRewardAmount
  const open = adjustment.status === "OPEN"
  const proposals = adjustment.proposals
  const first = proposals.find(item => item.seq === 1) ?? null
  const latest = proposals.length > 1 ? proposals[proposals.length - 1] : null
  const lastProposal = latest ?? first

  const conclusion = (() => {
    if (!open) {
      if (
        adjustment.status === "AGREED" &&
        adjustment.agreedRewardAmount !== null
      ) {
        return (
          <>
            <Em>{formatWon(adjustment.agreedRewardAmount)}</Em>으로 합의했어요
          </>
        )
      }
      return (
        <>
          {adjustment.status === "WITHDRAWN"
            ? "요청이 철회돼"
            : "합의 기한이 지나"}{" "}
          원래 금액 <Em>{formatWon(original)}</Em>으로 확정됐어요
        </>
      )
    }
    if (!lastProposal) return null
    if (lastProposal.mine) {
      return (
        <>
          <Em>{formatWon(lastProposal.rewardAmount)}</Em>을 요청했어요 · 브랜드
          응답을 기다리고 있어요
        </>
      )
    }
    const mineAmount = adjustment.myLatestAmount
    const gap =
      mineAmount === null ? null : lastProposal.rewardAmount - mineAmount
    return (
      <>
        브랜드가 <Em>{formatWon(lastProposal.rewardAmount)}</Em>을
        {latest ? " 제안했어요" : " 요청했어요"}
        {gap !== null &&
          gap !== 0 &&
          ` · 내 요청보다 ${formatWon(Math.abs(gap))} ${gap < 0 ? "적어요" : "많아요"}`}
      </>
    )
  })()

  const amountCell = (amount: number) => (
    <td className={cn(TB_CELL, TB_NUM)}>
      <b className="font-semibold text-sz-n-900">{formatWon(amount)}</b>
      {amount !== original && (
        <span className="ml-1.5 text-[12px] font-normal text-sz-n-500">
          {formatSignedNumber(amount - original)}
        </span>
      )}
    </td>
  )

  return (
    <K3Card
      title="조정 내역"
      aside={open ? "조회 전용" : adjustment.statusLabel}
      conclusion={conclusion ?? undefined}
    >
      <TbTable>
        <tbody>
          <tr>
            <td className={TB_CELL}>원래 리워드</td>
            <td className={cn(TB_CELL, TB_NUM)}>
              <b className="font-semibold text-sz-n-900">
                {formatWon(original)}
              </b>
            </td>
          </tr>
          {first && (
            <tr>
              <td className={TB_CELL}>
                {first.mine ? "내 요청" : "브랜드 요청"}
                <TbEx>{formatMonthDayTime(first.proposedAt)}</TbEx>
              </td>
              {amountCell(first.rewardAmount)}
            </tr>
          )}
          {latest && (
            <tr>
              <td className={TB_CELL}>
                {latest.mine ? "내 제안" : "브랜드 제안"} · 최근
                <TbEx>{formatMonthDayTime(latest.proposedAt)}</TbEx>
              </td>
              {amountCell(latest.rewardAmount)}
            </tr>
          )}
          {adjustment.agreedRewardAmount !== null && (
            <tr>
              <td className={TB_CELL}>합의 금액</td>
              {amountCell(adjustment.agreedRewardAmount)}
            </tr>
          )}
        </tbody>
      </TbTable>
      {open && (
        <K3Note>
          동의 · 다른 금액 제안 · 요청 철회는 이슈에서만 할 수 있어요 · 철회하면
          원래 금액으로 바로 확정돼요 · 운영팀은 열람만 해요
        </K3Note>
      )}
    </K3Card>
  )
}

// ── 금액 ─────────────────────────────────────────────

function MinusRow(props: { label: string; value: AmountCount }) {
  if (props.value.count === 0) return null
  return (
    <WfRow kind="minus" label={`${props.label} ${props.value.count}건`}>
      {formatMinusWon(props.value.amount)}
    </WfRow>
  )
}

/**
 * 금액 — 확정 거래액 → 1개당 리워드 × 확정 수량(옛 계약은 × 리워드율) → 판매 리워드 → 원천징수 | 부가세 → 실지급액.
 * 플랫폼 · PG 수수료 행은 서버가 내리지 않는다. 「차감 반영」 행 · 카드는 없다(지급 후 환불 차감 폐지 · rev.5 ⑥).
 */
export function AmountCard({ detail }: Props) {
  const b = detail.breakdown
  const status = detail.settlement.status
  const business = isBusiness(detail)
  const cash = isCashReceipt(detail)
  const inclusive = isVatInclusive(detail)
  const reviewing = status === "REVIEWING"
  const adjusting = status === "ADJUSTING"
  const paid = status === "PAID"
  // 합의 확정이면 판매 리워드가 원래 금액과 다르다
  const changed = b.rewardAmount !== b.originalRewardAmount
  const { supply, vat } = supplyAndVat(detail)
  const withholding = withholdingSplit(detail)

  const failure = payoutFailureOf(detail)
  const conclusion = failure ? (
    // D7 — 입금이 돌아와 같은 금액을 다시 보낸다
    business ? (
      <>
        <Em>{formatWon(b.creatorPayoutAmount)}</Em>을 다시 보내요
      </>
    ) : (
      <>
        판매 리워드 {formatWon(b.rewardAmount)}에서 원천징수를 뺀{" "}
        <Em>{formatWon(b.creatorPayoutAmount)}</Em>을 다시 보내요
      </>
    )
  ) : reviewing ? (
    <>
      모든 주문이 구매확정되거나 취소 · 환불돼{" "}
      <Em>{formatWon(b.rewardAmount)}</Em>으로 확정됐어요 ·{" "}
      {business ? "원천징수 없이 받아요" : "원천징수만 빠져요"}
    </>
  ) : adjusting ? (
    <>
      원래 금액은 <Em>{formatWon(b.rewardAmount)}</Em>이고, 합의하면 그 금액으로
      바뀌어요
    </>
  ) : cash ? (
    <>
      사업자라 원천징수 없이 <Em>{formatWon(b.creatorPayoutAmount)}</Em> 전액을{" "}
      {detail.settlement.status === "PAID" || detail.timeline.paidAt
        ? "받았어요"
        : "받아요"}
    </>
  ) : business ? (
    inclusive ? (
      <>
        사업자라 원천징수 없이 <Em>{formatWon(b.creatorPayoutAmount)}</Em>
        (부가세 포함) 전액을 받아요
      </>
    ) : (
      <>
        사업자라 원천징수 없이 부가세를 더해{" "}
        <Em>{formatWon(b.creatorPayoutAmount)}</Em>을 받아요
      </>
    )
  ) : (
    <>
      판매 리워드 <Em>{formatWon(b.rewardAmount)}</Em>에서 원천징수만{" "}
      {paid ? "빠졌어요" : "빠져요"}
    </>
  )

  /*
    리워드 계산 줄 — %로 서명한 계약의 정산은 서명한 그대로 「× 리워드율」, 1개당 금액으로 서명했으면
    「1개당 리워드 × 확정 수량」(시안 10 rev.19). 금액이 여럿이면 값은 「상품별」, 상세는 아래 줄에 적는다.
  */
  const rates = b.rewardRates.filter(
    (item): item is typeof item & { rate: number } => item.rate !== null
  )
  // 상품이 여럿이어도 1개당 금액이 모두 같으면 수량을 더해 한 줄로(시안 D1 「3,000원 × 306개」)
  const allUnits = b.unitRewards ?? []
  const units =
    allUnits.length > 1 &&
    allUnits.every(item => item.unitReward === allUnits[0].unitReward)
      ? [
          {
            ...allUnits[0],
            quantity: allUnits.reduce((sum, item) => sum + item.quantity, 0),
          },
        ]
      : allUnits
  const byRate = rates.length > 0 || b.rewardRateLabel !== null
  const unitText = (item: (typeof units)[number]) =>
    `${formatWon(item.unitReward)} × ${item.quantity.toLocaleString("ko-KR")}개`
  const rewardRow = byRate
    ? {
        label: "× 리워드율",
        note:
          rates.length > 1
            ? `${rates
                .map(item => `${item.productName} ${formatPercent(item.rate)}`)
                .join(" · ")} · 계약 확정값`
            : "계약 확정값 · 상품별로 다를 수 있어요",
        value: b.rewardRateLabel ?? "—",
      }
    : {
        label: "1개당 리워드 × 확정 수량",
        note:
          units.length > 1
            ? units
                .map(item =>
                  [item.productName, item.optionName, unitText(item)]
                    .filter(Boolean)
                    .join(" ")
                )
                .join(" · ")
            : "취소 · 반품을 뺀 수량",
        value:
          units.length > 1
            ? "상품별"
            : units.length === 1
              ? unitText(units[0])
              : "—",
      }

  const rewardNote = adjusting
    ? "원래 금액 · 합의 결과에 따라 바뀌어요"
    : changed
      ? `조정 합의 반영 · 원래 ${formatWon(b.originalRewardAmount)}`
      : undefined

  return (
    <K3Card
      title="금액"
      aside={
        reviewing ? "확정 · 확인 기간 중" : adjusting ? "원래 금액" : "확정"
      }
      conclusion={conclusion}
    >
      <WfTable>
        <WfRow label="총 주문 금액">{formatWon(b.grossOrderAmount)}</WfRow>
        <MinusRow label="취소" value={b.cancel} />
        <MinusRow label="반품" value={b.return} />
        <MinusRow label="배송 예외" value={b.deliveryException} />
        <WfRow kind="sub" label="확정 거래액">
          {formatWon(b.confirmedSalesAmount)}
        </WfRow>
        <WfRow label={rewardRow.label} note={rewardRow.note}>
          {rewardRow.value}
        </WfRow>
        <WfRow kind="sub" label="판매 리워드" note={rewardNote}>
          {formatWon(b.rewardAmount)}
        </WfRow>
        {cash ? (
          // 간이(발급 불가) — 공급가 · 부가세를 나누지 않는다(시안 D6 ~ D6c)
          <WfRow
            label="부가세"
            note="간이과세(세금계산서 발급 불가) · 사업자는 원천징수 없음"
          >
            구분 없음
          </WfRow>
        ) : business ? (
          <WfRow
            label="부가세"
            note={
              inclusive
                ? `공급가 ${supply.toLocaleString("ko-KR")} + 부가세 ${vat.toLocaleString("ko-KR")} · 사업자는 원천징수 없음`
                : `부가세 ${formatRatio(b.creatorVatRate)} 별도 · 사업자는 원천징수 없음`
            }
          >
            {inclusive ? "포함" : `+${formatWon(b.creatorVatAmount)}`}
          </WfRow>
        ) : (
          // 원천징수 두 줄(12.10) — 소득세 · 지방소득세 각각 원 단위 내림 후 합산(한 줄 합계 행 삭제)
          <>
            <WfRow
              kind="minus"
              label="원천징수 · 소득세"
              note={`${formatRatio(b.withholdingIncomeRate)} · 비사업자`}
            >
              {formatMinusWon(withholding.income)}
            </WfRow>
            <WfRow
              kind="minus"
              label="원천징수 · 지방소득세"
              note={`${formatRatio(b.withholdingLocalRate)} · 소득세의 10%`}
            >
              {formatMinusWon(withholding.local)}
            </WfRow>
          </>
        )}
        <WfRow
          kind="tot"
          label="실지급액"
          note={
            adjusting
              ? "원래 금액 기준"
              : cash
                ? "판매 리워드 = 현금영수증 금액"
                : business
                  ? inclusive
                    ? "판매 리워드 = 세금계산서 합계"
                    : "판매 리워드 + 부가세 = 세금계산서 합계"
                  : undefined
          }
        >
          {formatWon(b.creatorPayoutAmount)}
        </WfRow>
      </WfTable>
      <K3Note>
        플랫폼 · 결제 수수료는 내 리워드에서 빠지지 않아요 ·{" "}
        {cash
          ? "사업자는 원천징수 없이 리워드 전액을 받아요"
          : business
            ? inclusive
              ? "사업자는 원천징수 없이 리워드 전액(부가세 포함)을 받아요"
              : "사업자는 원천징수 없이 부가세를 더해 받아요"
            : "교환 · 반려 재발송비는 리워드 계산에 넣지 않아요"}{" "}
        · {NO_CLAWBACK_TEXT}
      </K3Note>
    </K3Card>
  )
}

// ── 지급 경로 ────────────────────────────────────────

/** 내 행 상태 색 — 지급 실패만 위험색 굵게(D7 · 내가 계좌를 확인할 일) · 보류 · 발행 필요는 검정(시안 D2 · D5) */
function myRowToneClass(row: SettlementPayoutRow) {
  return row.status === "FAILED"
    ? "font-semibold text-sz-danger-text"
    : undefined
}

/**
 * 내 행 상태 글 — 시안 D1 「확인 기간 후」 · D5b 「재제출 필요」(서버 글은 「확인 기간 후 지급」 · 「반려 · 재제출 필요」).
 * 나머지는 서버 글 그대로다.
 */
function myRowStatusText(row: SettlementPayoutRow) {
  if (row.hold?.sanction) return PAYOUT_SANCTION_HOLD.rowStatus
  if (row.status === "WAITING") return "확인 기간 후"
  return row.statusLabel.replace(/^반려 · (?=재제출)/, "")
}

/**
 * 지급 경로(rev.5 ② · 옛 「3자 분배 내역」) — 내 몫 · 원천징수만 금액을 보이고 브랜드 몫 · 결제 수수료는
 * 「표시 안 함」. 응답의 브랜드 · 플랫폼 행 금액은 그리지 않는다.
 */
export function PayoutRouteCard({ detail }: Props) {
  const business = isBusiness(detail)
  const cash = isCashReceipt(detail)
  const inclusive = isVatInclusive(detail)
  const adjusting = detail.settlement.status === "ADJUSTING"
  const mine = myPayoutRow(detail)
  const amount = mine?.amount ?? detail.breakdown.creatorPayoutAmount
  const failed = !!payoutFailureOf(detail)

  return (
    <K3Card
      title="지급 경로"
      aside="지급 대행 SHOWROOMZ"
      conclusion={
        failed ? (
          // D7
          <>
            내 몫 <Em>{formatWon(amount)}</Em>이 은행에서 돌아왔어요 · 운영팀이
            다시 보내요
          </>
        ) : (
          <>
            소비자 결제금은 PG에서 나뉘고, <Em>내 몫만</Em> 내 계좌로 들어와요
          </>
        )
      }
    >
      <TbTable>
        <thead>
          <tr>
            <th className={TB_HEAD}>받는 쪽</th>
            <th className={cn(TB_HEAD, "text-right")}>금액</th>
            <th className={cn(TB_HEAD, "text-right")}>상태</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className={TB_CELL}>
              나 · 내 계좌
              <TbEx>
                {adjusting
                  ? "원래 금액 기준"
                  : cash
                    ? "판매 리워드 · 전액"
                    : business
                      ? inclusive
                        ? "판매 리워드 · 부가세 포함"
                        : "판매 리워드 + 부가세"
                      : "판매 리워드 − 원천징수"}
              </TbEx>
            </td>
            <td className={cn(TB_CELL, TB_NUM)}>
              <b className="font-semibold text-sz-n-900">{formatWon(amount)}</b>
            </td>
            <td className={cn(TB_CELL, TB_NUM, mine && myRowToneClass(mine))}>
              {mine ? myRowStatusText(mine) : "—"}
            </td>
          </tr>
          {!business && (
            <tr>
              <td className={TB_CELL}>
                원천징수
                <TbEx>{withholdingRateText(detail)}</TbEx>
              </td>
              <td className={cn(TB_CELL, TB_NUM)}>
                {formatWon(detail.breakdown.withholdingAmount)}
              </td>
              {/* 12.28 — 원천징수한 세금은 브랜드가 신고 · 납부한다(AK-40) */}
              <td className={cn(TB_CELL, TB_NUM)}>{WITHHOLDING_FILING_TEXT}</td>
            </tr>
          )}
          <tr>
            <td className={TB_CELL}>
              브랜드 몫 · 결제 수수료
              <TbEx>PG에서 따로 나뉘어 지급돼요</TbEx>
            </td>
            <td className={cn(TB_CELL, TB_NUM, "text-sz-n-500")}>표시 안 함</td>
            <td className={cn(TB_CELL, TB_NUM, "text-sz-n-500")}>—</td>
          </tr>
        </tbody>
      </TbTable>
      <K3Note>
        리워드는 브랜드가 지급하고 SHOWROOMZ가 위임받아 대신 입금해요
      </K3Note>
    </K3Card>
  )
}

// ── 정산 명세 ────────────────────────────────────────

/**
 * 정산 명세 — 소비자 열 없음 · 「내 리워드」 열로 주문 단위 검산. 미리보기 뒤 전체는 이 자리에서 펼친다
 * (명세 조회는 확인 기간에도 열려 있고 파일은 확정 후).
 */
export function StatementCard(
  props: Props & { onDownload: () => void; isDownloading: boolean }
) {
  const { detail, onDownload, isDownloading } = props
  const { preview, totalCount, downloadAvailable } = detail.items
  const [expanded, setExpanded] = useState(false)
  const [page, setPage] = useState(1)
  const { data: itemPage } = useGetSettlementItems(
    detail.settlement.settlementId,
    page,
    expanded
  )
  const pageInfo = usePaginationInfo({
    data: itemPage?.pageInfo,
    onPageChange: setPage,
  })
  const rows = expanded && itemPage ? itemPage.content : preview
  // 전체 명세 파일을 받을 수 있으면 [전체 명세 다운로드]만 둔다(시안 10 D3 ~ D7). 확정 전에는 화면에서 펼치는 것이 유일한 길이라 남긴다
  const canExpand = !downloadAvailable && totalCount > preview.length

  return (
    <K3Card
      title="정산 명세"
      aside={
        expanded
          ? `주문 단위 · 전체 ${totalCount}건`
          : `주문 단위 · 미리보기 ${preview.length}건`
      }
    >
      {rows.length === 0 ? (
        <div className="py-2 text-[13px] text-sz-n-500">
          명세에 들어간 주문이 없어요
        </div>
      ) : (
        <TbTable>
          <thead>
            <tr>
              <th className={TB_HEAD}>주문번호</th>
              <th className={TB_HEAD}>상품 · 옵션</th>
              <th className={cn(TB_HEAD, "text-right")}>수량</th>
              <th className={cn(TB_HEAD, "text-right")}>결제 금액</th>
              <th className={cn(TB_HEAD, "text-right")}>상태</th>
              <th className={cn(TB_HEAD, "text-right")}>내 리워드</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              // 한 주문에 상품이 여럿이면 주문번호가 겹친다
              <tr key={`${row.orderNumber}-${index}`}>
                <td className={cn(TB_CELL, "tabular-nums")}>
                  {row.orderNumber}
                </td>
                <td className={TB_CELL}>
                  {row.productName}
                  {row.optionName && ` / ${row.optionName}`}
                </td>
                <td className={cn(TB_CELL, TB_NUM)}>{row.quantity}</td>
                <td className={cn(TB_CELL, TB_NUM)}>
                  {formatWon(row.paidAmount)}
                </td>
                <td className={cn(TB_CELL, TB_NUM)}>{row.statusLabel}</td>
                <td className={cn(TB_CELL, TB_NUM)}>
                  <b className="font-semibold text-sz-n-900">
                    {formatWon(row.rewardAmount)}
                  </b>
                </td>
              </tr>
            ))}
          </tbody>
        </TbTable>
      )}
      {expanded && pageInfo.totalPages > 1 && (
        <div className="mt-3 flex justify-center">
          <Pagination {...pageInfo} />
        </div>
      )}
      <K3Note>
        결제 금액 = 상품 결제 금액 기준(재발송비 제외) · 소비자 정보는 표시되지
        않아요
        {canExpand && (
          <>
            {" · "}
            <FootLink
              onClick={() => {
                setExpanded(value => !value)
                setPage(1)
              }}
            >
              {expanded ? "미리보기로 접기" : `전체 ${totalCount}건 보기`}
            </FootLink>
          </>
        )}
        {" · "}
        {downloadAvailable ? (
          <FootLink onClick={onDownload} disabled={isDownloading}>
            {isDownloading ? "다운로드하는 중…" : "전체 명세 다운로드"}
          </FootLink>
        ) : (
          "전체 명세 파일은 정산이 확정된 뒤 다운로드할 수 있어요"
        )}
      </K3Note>
    </K3Card>
  )
}

// ── 지급 정보 ────────────────────────────────────────

/** 지급 정보 — 지급 예정일 옆에 계산 근거(서버 문장)를 함께 적는다 */
export function PayoutInfoCard(props: Props & { onOpenAccount: () => void }) {
  const { detail, onOpenAccount } = props
  const { status } = detail.settlement
  const payment = detail.payment
  const timeline = detail.timeline
  const business = isBusiness(detail)
  const cash = isCashReceipt(detail)
  const hold = detail.settlement.payoutHold
  const paidAt = payment?.paidAt ?? timeline.paidAt
  const reviewing = status === "REVIEWING"
  const adjusting = status === "ADJUSTING"
  const failure = payoutFailureOf(detail)
  const basis = payoutBasisText(detail)

  const aside = failure
    ? "입금 실패 · 재지급 예정"
    : reviewing
      ? `확인 기간 ${formatMonthDay(timeline.createdAt)} – ${formatMonthDay(timeline.reviewDueAt)}`
      : adjusting
        ? "지급 보류"
        : paidAt
          ? `${formatMonthDay(paidAt)} 입금`
          : business && !cash && !hold?.sanction
            ? "세금계산서 확인 후 지급"
            : timeline.payoutDueDate
              ? `${formatMonthDay(timeline.payoutDueDate)} 입금 예정`
              : hold
                ? hold.sanction
                  ? PAYOUT_SANCTION_HOLD.aside
                  : hold.label
                : business && !cash
                  ? "세금계산서 확인 후 지급"
                  : undefined

  const serverDue = payoutDue(detail)
  /**
   * 날짜가 정해졌으면 날짜만(시안 D3 · D5c), 세금계산서를 기다리면 서버 기준 문장(「발행 확인일 + 3영업일」 · D5 ~ D5b).
   * 그 밖의 보류(정지 등)는 서버 보류 문구 그대로다.
   */
  const due = timeline.payoutDueDate
    ? { value: serverDue.value, basis: null }
    : basis && (!hold || (business && !cash && !hold.sanction))
      ? { value: basis, basis: null }
      : serverDue
  // Z-11 — 확인 중에는 서버가 자동 확정일 + 3영업일로 미리 센 날을 따로 준다
  const forecastDate = detail.payoutForecast?.date ?? timeline.payoutDueDate
  const receipt = detail.withholding

  return (
    <K3Card title="지급 정보" aside={aside}>
      <InfGrid>
        <InfRow label="입금 계좌">
          {payment?.accountNumberMasked ? (
            <>
              {payment.bankName} {payment.accountNumberMasked}
              {payment.accountHolder && ` · ${payment.accountHolder}`}
            </>
          ) : (
            <span className="text-sz-n-500">등록된 계좌 없음</span>
          )}
        </InfRow>
        {reviewing && (
          <>
            <InfRow label="정산 생성">
              {formatFullDate(timeline.createdAt)} · 모든 주문 완료{" "}
              {formatMonthDay(timeline.ordersClosedAt)}
            </InfRow>
            <InfRow label="자동 확정">
              {formatFullDate(nextDay(timeline.reviewDueAt))} · 요청이 없을 때
            </InfRow>
            {/* Z-11 — 「YYYY.MM.DD · 자동 확정일 + 3영업일」 */}
            <InfRow label="지급 예정일">
              {[forecastDate && formatFullDate(forecastDate), basis]
                .filter(Boolean)
                .join(" · ")}
            </InfRow>
          </>
        )}
        {adjusting && (
          <>
            <InfRow label="정산 생성">
              {formatFullDate(timeline.createdAt)}
            </InfRow>
            {/* 합의 기한은 오른쪽 패널이 말한다 */}
            <InfRow label="확인 기간">
              ~ {formatMonthDayTime(timeline.reviewDueAt)} · 기간 내 조정 요청
            </InfRow>
            <InfRow label="지급 예정일">{basis}</InfRow>
          </>
        )}
        {!reviewing && !adjusting && (
          <>
            <InfRow
              label={
                timeline.confirmReason === "AUTO" || !timeline.confirmReason
                  ? "자동 확정"
                  : "확정"
              }
            >
              {formatFullDate(timeline.confirmedAt)}
              {timeline.confirmReason &&
                ` · ${CONFIRM_REASON_TEXT[timeline.confirmReason]}`}
            </InfRow>
            {failure ? (
              // D7 — 보낸 날 · 돌아온 이유
              <>
                <InfRow label="지급한 날">
                  {failure.failedAt
                    ? `${formatFullDate(failure.failedAt)} · 은행에서 돌아옴`
                    : "은행에서 돌아옴"}
                </InfRow>
                {failure.reason && (
                  <InfRow label="실패 사유">{failure.reason}</InfRow>
                )}
              </>
            ) : paidAt ? (
              <InfRow label="지급일">{formatFullDate(paidAt)}</InfRow>
            ) : (
              <InfRow label="지급 예정일">
                {due.value}
                {due.basis && (
                  <span className="mt-0.5 block text-[12px] font-normal text-sz-n-500">
                    {due.basis}
                  </span>
                )}
              </InfRow>
            )}
            <InfRow label="PG 거래번호">
              {failure
                ? "다시 보낼 때 생성"
                : (payment?.pgReference ?? "지급 시 생성")}
            </InfRow>
          </>
        )}
        <InfRow label="세금 처리">
          {cash
            ? "사업자 · 간이과세(세금계산서 발급 불가) · 지출증빙용 현금영수증"
            : business
              ? "사업자 · 세금계산서 발행"
              : `원천징수 ${formatRatio(withholdingRatio(detail))} · 비사업자`}
        </InfRow>
        {/* 협의 중(D2) · 지급 예정(D3)에는 아직 말할 증빙이 없다 */}
        {!business && (reviewing || !!paidAt || !!failure) && (
          <InfRow label="증빙">
            {/* 12.10 — 원천징수의무자 = 브랜드(소득세법 제127조②) · 발급은 위임받은 SHOWROOMZ */}
            {failure
              ? "원천징수영수증 · 다시 보낸 뒤 발급"
              : status === "PAID" && receipt
                ? `원천징수영수증 · 원천징수의무자 ${detail.settlement.brandName} · SHOWROOMZ가 위임받아 발급${receipt.receiptAvailable ? "" : " · 만드는 중"}`
                : "원천징수영수증 · 지급 완료 시 발급"}
          </InfRow>
        )}
      </InfGrid>
      <K3Note>
        {payment?.accountNumberMasked ? (
          <>
            입금 계좌 변경은{" "}
            <FootLink onClick={onOpenAccount}>기본정보 관리</FootLink>에서
          </>
        ) : (
          <>
            <FootLink onClick={onOpenAccount}>기본정보 관리</FootLink>에서 입금
            계좌를 등록해 주세요
          </>
        )}
      </K3Note>
    </K3Card>
  )
}
