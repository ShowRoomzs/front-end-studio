import { usePolicyValues } from "@/common/hooks/usePolicyValues"
import useDebounce from "@/common/hooks/useDebounce"
import Btn from "@/features/contracts/components/shared/Btn"
import {
  INPUT_CLASS,
  INPUT_ERROR_CLASS,
} from "@/features/contracts/components/shared/styles"
import {
  GbModal,
  MHint,
  MLabel,
  MTextarea,
} from "@/features/groupBuy/components/shared/GbParts"
import {
  B,
  MRow,
  MTable,
} from "@/features/settlement/components/detail/DetailParts"
import { ADJUSTMENT_REASON_MAX_LENGTH } from "@/features/settlement/constants/params"
import { useGetAdjustmentPreview } from "@/features/settlement/hooks/useSettlementQueries"
import type {
  AdjustmentRequestBody,
  SettlementDetail,
} from "@/features/settlement/types"
import {
  formatAmountInput,
  formatMinusWon,
  formatMonthDayTime,
  formatPlusWon,
  formatRatio,
  formatSignedWon,
  formatWon,
  parseAmountInput,
} from "@/features/settlement/utils/format"
import { cn } from "@/lib/utils"
import { useId, useState } from "react"

/** 서버가 돌려준 칸별 오류 — 금액(범위) · 사유(빈 값 · 길이) */
export interface AdjustmentFieldErrors {
  amount?: string
  reason?: string
}

/**
 * C1 — 정산 조정 요청. 입력은 조정할 리워드 금액(필수) · 사유(필수) 둘이다(근거 첨부는 스레드 말풍선으로).
 *
 * 금액을 넣으면 원천징수 · 실지급액이 바로 계산된다 — 인플루언서가 실제로 비교하는 값은 리워드가 아니라
 * 세후 통장 입금액이다(§44-1 #6). 계산은 서버 미리보기(`GET …/adjustment/preview`)가 한다 — 절사 규칙을
 * FE가 들면 정산 화면과 1원이 어긋난다. 요청 가능 여부도 미리보기 값이다.
 * 상한 값은 스튜디오에 내리지 않는다(12-09 · 브랜드 수취액이 드러난다) — 범위는 미리보기의 `inRange`로만
 * 안다. 범위 밖 · 원래 금액과 같음 · 사유 빈 값이면 에러 문구 없이 버튼만 비활성(서버도 다시 검증한다).
 * 보내면 전액 보류 + 이슈 스레드 자동 개설 · 차액 선지급 없음.
 */
export default function AdjustmentRequestModal(props: {
  detail: SettlementDetail
  isPending: boolean
  fieldErrors: AdjustmentFieldErrors
  onEditField: (field: keyof AdjustmentFieldErrors) => void
  onClose: () => void
  onSubmit: (body: AdjustmentRequestBody) => void
}) {
  const { detail, isPending, fieldErrors, onEditField, onClose, onSubmit } =
    props
  const settlementId = detail.settlement.settlementId
  const evidence = detail.settlement.evidenceType

  const policy = usePolicyValues()
  const [amountText, setAmountText] = useState("")
  const [reason, setReason] = useState("")
  const reasonId = useId()

  const amount = parseAmountInput(amountText)
  const debouncedAmount = useDebounce(amount, 300)
  const { data: preview, isError } = useGetAdjustmentPreview(
    settlementId,
    debouncedAmount
  )

  // 원래 금액은 미리보기가 정본 — 첫 응답 전에는 상세 값(같은 포트 계산)으로 그린다
  const originalReward =
    preview?.originalRewardAmount ?? detail.breakdown.rewardAmount
  const reviewEndsAt = preview?.reviewEndsAt ?? detail.timeline.reviewDueAt
  const canRequest =
    preview?.canRequest ?? detail.review?.canRequestAdjustment ?? false

  // 지금 입력에 대한 서버 범위 판정 — 디바운스 중이거나 미리보기가 실패하면 모른다(보내면 서버가 막는다)
  const outOfRange =
    amount !== null &&
    preview?.input?.rewardAmount === amount &&
    preview.inRange === false
  // 원래 금액과 같은 값은 조정이 아니다 — 서버도 범위 오류로 막는다
  const isValidAmount =
    amount !== null && amount >= 0 && !outOfRange && amount !== originalReward
  const canSubmit =
    canRequest && isValidAmount && reason.trim() !== "" && !isPending

  // 지금 입력에 맞는 계산만 쓴다 — 디바운스 중이거나 범위 밖이면 「—」
  const computed =
    amount !== null &&
    preview?.input?.rewardAmount === amount &&
    preview.inRange
      ? preview.preview
      : null
  const original = preview?.original ?? null
  const dash = "—"
  // 리워드 = 부가세 포함 정산(2026-11-10~)이면 부가세는 리워드 안에서 나뉜다 — 실지급액이 판매 리워드 그대로인지로 가린다
  const vatInclusive =
    evidence === "TAX_INVOICE" &&
    detail.breakdown.creatorPayoutAmount === detail.breakdown.rewardAmount

  return (
    <GbModal
      title="정산 조정을 요청할까요?"
      titleSize="lg"
      onClose={onClose}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>
            닫기
          </Btn>
          <Btn
            variant="primary"
            disabled={!canSubmit}
            isLoading={isPending}
            onClick={() =>
              amount !== null &&
              onSubmit({ rewardAmount: amount, reason: reason.trim() })
            }
          >
            정산 조정 요청
          </Btn>
        </>
      }
    >
      {/* 시안 `.mbox` */}
      <div className="rounded-[6px] border border-sz-n-200 bg-sz-n-50 px-3 py-2.5 leading-[1.6]">
        {detail.settlement.groupBuyTitle} · {detail.settlement.brandName}
        <br />
        계약 리워드 <B className="text-sz-n-900">
          {formatWon(originalReward)}
        </B>{" "}
        · 확인 기간{" "}
        <B className="text-sz-n-900">{formatMonthDayTime(reviewEndsAt)}</B>
        까지
      </div>

      <MLabel required>조정할 리워드 금액</MLabel>
      <div className="relative">
        <input
          className={cn(
            INPUT_CLASS,
            "h-9 w-full pr-[21px] text-right tabular-nums",
            fieldErrors.amount && INPUT_ERROR_CLASS
          )}
          inputMode="numeric"
          value={amountText}
          onChange={event => {
            setAmountText(formatAmountInput(event.target.value))
            if (fieldErrors.amount) onEditField("amount")
          }}
          aria-label="조정할 리워드 금액(원)"
          aria-required
          aria-invalid={!!fieldErrors.amount}
        />
        {amountText && (
          <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[13px] text-sz-n-900">
            원
          </span>
        )}
      </div>
      {/* 상한(브랜드 수취액) 안내는 두지 않는다(rev.5 ②) — 범위 밖이면 버튼만 비활성 */}
      {fieldErrors.amount && (
        <div role="alert" className="mt-[5px] text-[11px] text-sz-danger-text">
          {fieldErrors.amount}
        </div>
      )}

      <div className="mt-2.5">
        <MTable>
          {/* 현금영수증은 부가세 구분 없이 리워드 전액이라 나눌 줄이 없다 */}
          {evidence === "CASH_RECEIPT" ? null : evidence === "TAX_INVOICE" ? (
            <MRow
              label={`부가세 ${formatRatio(detail.breakdown.creatorVatRate)} · ${
                vatInclusive ? "리워드에 포함" : "세금계산서 별도"
              } · 자동 계산`}
            >
              {computed
                ? vatInclusive
                  ? `(포함) ${formatWon(computed.rewardVatAmount)}`
                  : formatPlusWon(computed.rewardVatAmount)
                : dash}
            </MRow>
          ) : (
            <MRow
              label={`원천징수 ${formatRatio(
                detail.breakdown.withholdingIncomeRate +
                  detail.breakdown.withholdingLocalRate
              )} · 자동 계산`}
            >
              {computed ? formatMinusWon(computed.withholdingAmount) : dash}
            </MRow>
          )}
          <MRow kind="tot" label="요청 시 실지급액">
            {computed ? formatWon(computed.creatorNetAmount) : dash}
          </MRow>
          <MRow label="지금 실지급액 대비">
            {computed && original
              ? formatSignedWon(
                  computed.creatorNetAmount - original.creatorNetAmount
                )
              : dash}
          </MRow>
        </MTable>
      </div>
      {isError && (
        <MHint>
          자동 계산을 불러오지 못했어요 — 요청은 보낼 수 있고, 실지급액은 합의
          후 정산 화면에서 확인할 수 있어요.
        </MHint>
      )}

      <label
        htmlFor={reasonId}
        className="mb-1 mt-[14px] block text-[12px] font-medium text-sz-n-600"
      >
        사유<span className="ml-0.5 text-sz-danger-text">*</span>
      </label>
      <MTextarea
        id={reasonId}
        aria-required
        aria-invalid={!!fieldErrors.reason}
        maxLength={ADJUSTMENT_REASON_MAX_LENGTH}
        className={cn(fieldErrors.reason && INPUT_ERROR_CLASS)}
        placeholder="금액을 조정해야 하는 사유를 적어 주세요."
        value={reason}
        onChange={event => {
          setReason(event.target.value)
          if (fieldErrors.reason) onEditField("reason")
        }}
      />
      {fieldErrors.reason && (
        <div role="alert" className="mt-[5px] text-[11px] text-sz-danger-text">
          {fieldErrors.reason}
        </div>
      )}

      <MHint className="mt-[14px]">
        근거 자료는 요청 후 이슈에 올려 주세요 · 요청하면 정산이{" "}
        <B>전액 보류</B>되고, 차액을 먼저 지급하지 않아요 · 브랜드가 동의하면
        바로 반영되고 <B>{policy.adjustmentDeadlineBusinessDays}영업일</B> 내에
        합의가 없으면 원래 금액으로 확정돼요
      </MHint>
    </GbModal>
  )
}
