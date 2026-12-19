import {
  DueBadge,
  PanelActions,
  PanelAmount,
  PanelCard,
  PanelFine,
  PanelHistory,
  PanelStatus,
  PanelSteps,
} from "@/common/components/DetailLayout/DetailLayout"
import WarnBox from "@/common/components/WarnBox/WarnBox"
import Btn from "@/features/contracts/components/shared/Btn"
import {
  DownloadIcon,
  InfoDueBadge,
  ReadBox,
  UploadIcon,
} from "@/features/settlement/components/detail/K3Parts"
import RejectReasonBox from "@/common/components/RejectReasonBox/RejectReasonBox"
import {
  CASH_RECEIPT_ACCEPT,
  CASH_RECEIPT_API_READY,
  CASH_RECEIPT_ATTACHMENT_MAX_BYTES,
  CASH_RECEIPT_EXTENSIONS,
  CASH_RECEIPT_FORMAT_LABEL,
  PAYOUT_HOLD_SANCTION_LABEL,
  TAX_INVOICE_ACCEPT,
  TAX_INVOICE_APPROVAL_NUMBER_PATTERN,
  TAX_INVOICE_FORMAT_LABEL,
  TAX_INVOICE_ATTACHMENT_MAX_BYTES,
  TAX_INVOICE_EXTENSIONS,
} from "@/features/settlement/constants/params"
import type { SettlementDetail } from "@/features/settlement/types"
import {
  buildHistory,
  buildSteps,
  cashReceiptRecipient,
  confirmSentence,
  isBusiness,
  isCashReceipt,
  isVatInclusive,
  myPayoutRow,
  supplyAndVat,
  withSubject,
  withholdingSplit,
} from "@/features/settlement/utils/detail"
import {
  daysUntil,
  formatMinusWon,
  formatMonthDay,
  formatMonthDayTime,
  formatRatio,
  formatWon,
} from "@/features/settlement/utils/format"
import { cn } from "@/lib/utils"
import { X } from "lucide-react"
import { useId, useRef, useState, type ReactNode, type RefObject } from "react"

/**
 * 정산 상세 오른쪽 고정 패널(K3 · 시안 10 rev.6) — 상태 문장 → (할 일 입력) → 실지급액 → 진행 단계 →
 * 버튼 → 이력. 이 화면의 행동 버튼은 모두 여기 있다.
 *
 * 헤더 배지는 목록과 같은 4상태이고, 사업자 세금계산서 세부 상태(발행 필요 · 확인 중 · 반려 · 확인 완료)와
 * 간이(발급 불가) 현금영수증 세부 상태(D6 발급 필요 · D6a 브랜드 확인 중 · D6b 반려 · D6c 확인됨 / 자동
 * 확인됨)는 이 패널의 상태 문장 · 할 일로 보인다.
 */
export default function SettlementPanel(props: {
  detail: SettlementDetail
  onRequestAdjustment: () => void
  onOpenThread: () => void
  onOpenPerformance: () => void
  onDownloadReceipt: () => void
  isDownloadingReceipt: boolean
  onDownloadInvoiceFile: () => void
  isDownloadingInvoiceFile: boolean
  onSubmitInvoice: (file: File, approvalNumber: string) => void
  isSubmittingInvoice: boolean
  /** 서버가 돌려준 제출 오류 — 파일을 다시 고르면 호출부가 지운다 */
  invoiceError: string | null
  onClearInvoiceError: () => void
  /** 현금영수증(D6 · D6b) 제출 — 서버 API가 없어 개발 서버만 목업으로 동작한다 */
  onSubmitCashReceipt: (file: File) => void
  isSubmittingCashReceipt: boolean
  /** 현금영수증 파일(D6c) */
  onDownloadCashReceiptFile: () => void
}) {
  const { detail } = props
  const { settlement, timeline, adjustment, taxInvoice, review } = detail
  const status = settlement.status
  const business = isBusiness(detail)
  const cash = isCashReceipt(detail)
  const cashReceipt = cash ? (detail.cashReceipt ?? null) : null
  const brand = cashReceiptRecipient(detail)
  const inclusive = isVatInclusive(detail)
  const b = detail.breakdown
  const hold = settlement.payoutHold
  const paid = status === "PAID" || !!timeline.paidAt
  const recipient = taxInvoice?.supplier.name ?? settlement.brandName
  const cashPickerRef = useRef<HTMLInputElement>(null)

  // ── 상태 문장 ─────────────────────────────────────
  let due: ReactNode
  let title: ReactNode
  let sub: ReactNode

  if (status === "REVIEWING") {
    const deadline = review?.requestDeadlineAt ?? timeline.reviewDueAt
    const days = daysUntil(deadline)
    if (review?.canRequestAdjustment) {
      due = <InfoDueBadge>{days <= 0 ? "D-DAY" : `D-${days}`}</InfoDueBadge>
      title = "리워드를 확인해 주세요"
      sub = `${formatMonthDayTime(deadline)}까지 조정 요청할 수 있어요 · 요청이 없으면 다음 날 자동 확정돼요`
    } else {
      title = "자동 확정을 기다리고 있어요"
      sub = "확인 기간이 끝났어요 · 곧 원래 금액으로 확정돼요"
    }
  } else if (status === "ADJUSTING") {
    const remaining = adjustment?.remainingBusinessDays ?? null
    due =
      remaining !== null ? (
        <DueBadge tone={remaining <= 0 ? "danger" : "warning"}>
          {remaining <= 0 ? "D-DAY" : `D-${remaining}`}
        </DueBadge>
      ) : undefined
    title =
      adjustment?.turn === "MY_TURN"
        ? "브랜드 제안에 답해 주세요"
        : adjustment?.turn === "THEIR_TURN"
          ? "브랜드 응답을 기다리고 있어요"
          : "브랜드와 조정 협의 중이에요"
    sub = adjustment
      ? `합의 전까지 지급이 보류돼요 · ${formatMonthDay(adjustment.deadlineAt)}까지 합의가 없으면 원래 금액으로 확정돼요`
      : "합의 전까지 지급이 보류돼요"
  } else if (cash && !paid) {
    // 간이(발급 불가) 현금영수증 D6 ~ D6c — 확인은 브랜드 · 제출 후 2영업일이 지나면 자동 확인
    switch (cashReceipt?.status) {
      case "REQUIRED":
        title = "현금영수증을 발급해 주세요"
        sub = `${brand} 사업자등록번호로 지출증빙용 현금영수증을 발급하고 파일을 올려 주세요 · ${withSubject(brand)} 확인하면 지급돼요`
        break
      case "SUBMITTED":
        title = `${withSubject(brand)} 확인하고 있어요`
        sub = `${
          cashReceipt.autoConfirmDueDate
            ? `${formatMonthDay(cashReceipt.autoConfirmDueDate)}까지 확인이 없으면 자동으로 확인돼요`
            : "확인 기한이 지나면 자동으로 확인돼요"
        } · 확인되면 알림으로 알려드려요`
        break
      case "REJECTED":
        title = "현금영수증을 다시 발급해 주세요"
        sub = "잘못 발급한 현금영수증을 취소하고 다시 발급해 파일을 올려 주세요"
        break
      case "CONFIRMED":
        title = timeline.payoutDueDate
          ? `${formatMonthDay(timeline.payoutDueDate)}에 들어와요`
          : "현금영수증이 확인됐어요"
        sub =
          cashReceipt.confirmedBy === "AUTO"
            ? `확인 기한이 지나 자동으로 확인됐어요 · ${formatMonthDay(cashReceipt.confirmedAt)}`
            : `${withSubject(brand)} 현금영수증을 확인했어요 · ${formatMonthDay(cashReceipt.confirmedAt)}`
        break
      default:
        // 서버가 증빙 유형만 주고 현금영수증 블록을 아직 주지 않을 때(배포본)
        title = "현금영수증 확인을 준비 중이에요"
        sub = `${brand} 사업자등록번호로 지출증빙용 현금영수증을 발급해 두세요 · 제출 기능이 열리면 알려드려요`
    }
  } else if (business && taxInvoice && !paid) {
    switch (taxInvoice.cardStatus) {
      case "PENDING_INPUT":
        title = "세금계산서를 발행해 주세요"
        sub = `홈택스에서 ${recipient} 앞으로 발행하고 파일을 올려 주세요 · 확인 후 지급돼요`
        break
      case "SUBMITTED":
        title = "운영팀이 확인하고 있어요"
        sub =
          "국세청 발급 사실을 조회하고 있어요 · 확인되면 알림으로 알려드려요"
        break
      case "REJECTED":
        title = "세금계산서를 다시 발행해 주세요"
        sub = "홈택스에서 수정세금계산서를 발행하고 파일을 다시 올려 주세요"
        break
      case "VERIFIED":
        title = timeline.payoutDueDate
          ? `${formatMonthDay(timeline.payoutDueDate)}에 들어와요`
          : "세금계산서가 승인됐어요"
        sub = `세금계산서가 승인됐어요 · ${formatMonthDay(taxInvoice.verifiedAt)}`
        break
    }
  } else if (status === "PAYOUT_FAILED" && !paid) {
    title = "지급을 다시 진행하고 있어요"
    sub = `지급 중 문제가 생겨 다시 지급할 예정이에요 · 내 몫 ${myPayoutRow(detail)?.statusLabel ?? "확인 중"}`
  } else if (paid) {
    title = "지급이 끝났어요"
    sub = [
      `${formatMonthDay(timeline.paidAt)}에 입금됐어요`,
      timeline.confirmReason === "AUTO" && "확인 기간 중 조정 요청 없음",
    ]
      .filter(Boolean)
      .join(" · ")
  } else if (hold && !timeline.payoutDueDate) {
    // 13 S6 · 1017 8-8 — 정산 상태는 「지급 예정」 그대로, 내 몫만 멈췄다
    title = hold.sanction
      ? "계정 이용 정지로 지급이 멈췄어요"
      : "내 몫 지급이 멈춰 있어요"
    sub = [
      hold.sanction ? PAYOUT_HOLD_SANCTION_LABEL : hold.label,
      hold.scheduleLabel,
    ].join(" · ")
  } else {
    title = timeline.payoutDueDate
      ? `${formatMonthDay(timeline.payoutDueDate)}에 들어와요`
      : "지급일을 기다리고 있어요"
    sub = confirmSentence(detail) ?? undefined
  }

  // ── 실지급액 ──────────────────────────────────────
  const amountLabel =
    status === "REVIEWING"
      ? "실지급액 · 확정 후 지급"
      : status === "ADJUSTING"
        ? "실지급액 · 원래 금액 기준"
        : business && !cash && inclusive
          ? "실지급액 · 부가세 포함"
          : "실지급액"

  const amountRows: Array<[string, string]> = (() => {
    if (status === "ADJUSTING" && adjustment) {
      const rows: Array<[string, string]> = []
      if (adjustment.myLatestAmount !== null) {
        rows.push(["내 요청", formatWon(adjustment.myLatestAmount)])
      }
      if (adjustment.counterpartLatestAmount !== null) {
        rows.push([
          "브랜드 제안",
          formatWon(adjustment.counterpartLatestAmount),
        ])
      }
      if (rows.length > 0) return rows
    }
    // 현금영수증은 부가세 구분 없이 리워드 전액 한 값이라 나눌 줄이 없다(시안 D6 ~ D6c)
    if (cash) return []
    if (business) {
      const { supply, vat } = supplyAndVat(detail)
      return inclusive
        ? [
            ["공급가액", formatWon(supply)],
            ["부가세", formatWon(vat)],
          ]
        : [
            ["판매 리워드", formatWon(b.rewardAmount)],
            [`부가세 ${formatRatio(b.creatorVatRate)}`, `+${formatWon(vat)}`],
          ]
    }
    // 원천징수 두 줄(12.10) — 소득세 · 지방소득세 각각 원 단위 내림
    const { income, local } = withholdingSplit(detail)
    return [
      ["판매 리워드", formatWon(b.rewardAmount)],
      [
        `소득세 ${formatRatio(b.withholdingIncomeRate)}`,
        formatMinusWon(income),
      ],
      [
        `지방소득세 ${formatRatio(b.withholdingLocalRate)}`,
        formatMinusWon(local),
      ],
    ]
  })()

  // ── 현금영수증 할 일(D6 ~ D6c) ───────────────────
  const cashEditable =
    !paid &&
    !!cashReceipt &&
    (cashReceipt.status === "REQUIRED" || cashReceipt.status === "REJECTED")

  const cashTask = (() => {
    if (!cashReceipt) return null
    switch (cashReceipt.status) {
      case "REQUIRED":
      case "REJECTED":
        if (paid) return null
        return (
          <>
            {cashReceipt.status === "REJECTED" && (
              <RejectReasonBox
                className="mt-3.5"
                meta={`${brand} · ${formatMonthDayTime(cashReceipt.rejectedAt)}`}
                action={
                  <Btn
                    variant="secondary"
                    className="w-full"
                    disabled={
                      !CASH_RECEIPT_API_READY || props.isSubmittingCashReceipt
                    }
                    onClick={() => cashPickerRef.current?.click()}
                  >
                    다시 올리기
                  </Btn>
                }
              >
                <b>
                  {cashReceipt.rejectReason ??
                    `${withSubject(brand)} 반려했어요`}
                </b>
              </RejectReasonBox>
            )}
            <FileUpload
              key={cashReceipt.status}
              label="현금영수증 파일"
              accept={CASH_RECEIPT_ACCEPT}
              extensions={CASH_RECEIPT_EXTENSIONS}
              formatLabel={CASH_RECEIPT_FORMAT_LABEL}
              maxBytes={CASH_RECEIPT_ATTACHMENT_MAX_BYTES}
              pickerRef={cashPickerRef}
              submitDisabled={!CASH_RECEIPT_API_READY}
              isSubmitting={props.isSubmittingCashReceipt}
              serverError={null}
              onClearServerError={() => {}}
              onSubmit={file => props.onSubmitCashReceipt(file)}
            />
          </>
        )
      case "SUBMITTED":
        return (
          <ReadBox
            label="제출한 파일"
            value={cashReceipt.attachmentName ?? "—"}
            meta={`${formatMonthDayTime(cashReceipt.submittedAt)} 제출`}
          />
        )
      case "CONFIRMED": {
        const auto = cashReceipt.confirmedBy === "AUTO"
        return (
          <ReadBox
            ok
            label="현금영수증"
            // 12.10 — 브랜드가 확인한 것과 기한이 지나 자동 확인된 것을 구분해 적는다
            value={auto ? "자동 확인됨" : "확인됨"}
            meta={`${formatMonthDay(cashReceipt.confirmedAt)} · ${
              auto ? "확인 기한 경과" : brand
            }`}
          />
        )
      }
    }
  })()

  // ── 세금계산서 할 일 ──────────────────────────────
  const invoiceEditable =
    business &&
    !!taxInvoice &&
    (taxInvoice.cardStatus === "PENDING_INPUT" ||
      taxInvoice.cardStatus === "REJECTED")
  const taskEditable = invoiceEditable || cashEditable

  const invoiceTask = (() => {
    if (cash || !business || !taxInvoice) return null
    switch (taxInvoice.cardStatus) {
      case "PENDING_INPUT":
      case "REJECTED":
        return (
          <>
            {taxInvoice.cardStatus === "REJECTED" && (
              <WarnBox title="반려 사유" className="mt-3.5">
                <b>{taxInvoice.rejectReasonLabel ?? "운영팀이 반려했어요"}</b>
                <br />
                운영팀 · {formatMonthDayTime(taxInvoice.rejectedAt)}
              </WarnBox>
            )}
            {/* 반려 → 다시 올리기는 새 파일이라 상태가 바뀌면 고른 파일을 비운다 */}
            <FileUpload
              key={taxInvoice.cardStatus}
              label="세금계산서 파일"
              accept={TAX_INVOICE_ACCEPT}
              extensions={TAX_INVOICE_EXTENSIONS}
              formatLabel={TAX_INVOICE_FORMAT_LABEL}
              maxBytes={TAX_INVOICE_ATTACHMENT_MAX_BYTES}
              requireApprovalNumber
              isSubmitting={props.isSubmittingInvoice}
              serverError={props.invoiceError}
              onClearServerError={props.onClearInvoiceError}
              onSubmit={props.onSubmitInvoice}
            />
          </>
        )
      case "SUBMITTED":
        return (
          <ReadBox
            label="제출한 파일"
            value={taxInvoice.attachmentName ?? "—"}
            meta={`${formatMonthDayTime(taxInvoice.submittedAt)} 제출`}
          />
        )
      case "VERIFIED":
        return (
          <ReadBox
            ok
            label="세금계산서"
            value="승인"
            meta={`${formatMonthDay(taxInvoice.verifiedAt)} · 운영팀`}
          />
        )
    }
  })()

  // ── 버튼 ──────────────────────────────────────────
  const actions: ReactNode = (() => {
    if (status === "REVIEWING") {
      return (
        <Btn
          variant="secondary"
          className="w-full"
          disabled={!review?.canRequestAdjustment}
          onClick={props.onRequestAdjustment}
        >
          정산 조정 요청
        </Btn>
      )
    }
    if (status === "ADJUSTING") {
      return (
        <Btn
          variant="primary"
          className="w-full"
          disabled={!adjustment}
          onClick={props.onOpenThread}
        >
          협의 스레드 열기
        </Btn>
      )
    }
    if (cash) {
      // 확인됨(D6c)만 제출한 파일을 내려받는다 — 파일 API가 없어 배포본은 잠근다
      if (cashReceipt?.status === "CONFIRMED") {
        return (
          <Btn
            variant="secondary"
            className="w-full"
            disabled={!CASH_RECEIPT_API_READY || !cashReceipt.attachmentName}
            onClick={props.onDownloadCashReceiptFile}
          >
            <DownloadIcon />
            현금영수증 파일
          </Btn>
        )
      }
      if (!paid) return null
    }
    if (business && !cash && taxInvoice) {
      // 확인 완료(D5c)만 제출한 파일을 내려받는다 · 첨부 없이 낸 옛 건은 내려받을 파일이 없다
      if (taxInvoice.cardStatus === "VERIFIED" && taxInvoice.attachmentName) {
        return (
          <Btn
            variant="secondary"
            className="w-full"
            isLoading={props.isDownloadingInvoiceFile}
            onClick={props.onDownloadInvoiceFile}
          >
            {!props.isDownloadingInvoiceFile && <DownloadIcon />}
            세금계산서 파일
          </Btn>
        )
      }
      if (taxInvoice.cardStatus !== "VERIFIED") return null
    }
    const receipt = !business && paid ? detail.withholding : null
    return (
      <>
        {receipt && (
          <Btn
            variant="primary"
            className="w-full"
            disabled={!receipt.receiptAvailable}
            isLoading={props.isDownloadingReceipt}
            onClick={props.onDownloadReceipt}
          >
            {!props.isDownloadingReceipt && <DownloadIcon />}
            원천징수영수증
          </Btn>
        )}
        <Btn
          variant="secondary"
          className="w-full"
          onClick={props.onOpenPerformance}
        >
          성과 관리에서 보기
        </Btn>
      </>
    )
  })()

  const fine: ReactNode = (() => {
    if (status === "REVIEWING") {
      return review?.canRequestAdjustment
        ? "요청하면 이 공구 정산이 전액 보류되고 브랜드와 이슈 스레드가 열려요"
        : null
    }
    if (status === "ADJUSTING") {
      return "동의 · 다른 금액 제안 · 요청 철회는 협의 스레드에서 해요"
    }
    if (cash) {
      if (
        !CASH_RECEIPT_API_READY &&
        (cashEditable || cashReceipt?.status === "CONFIRMED")
      ) {
        return cashEditable
          ? "현금영수증 제출은 준비 중이에요 · 열리면 알려드려요"
          : "현금영수증 파일 내려받기는 준비 중이에요"
      }
      return null
    }
    if (business) return null
    if (paid) {
      return detail.withholding && !detail.withholding.receiptAvailable
        ? "원천징수영수증을 만드는 중이에요 · 잠시 후 내려받을 수 있어요"
        : "고정 지급비는 브랜드가 직접 지급해 여기 포함되지 않아요"
    }
    return "원천징수영수증은 지급이 끝나면 발급돼요"
  })()

  return (
    <>
      <PanelCard>
        <PanelStatus due={due} title={title} sub={sub} />
        {invoiceTask}
        {cashTask}
        <PanelAmount
          label={amountLabel}
          amount={formatWon(b.creatorPayoutAmount)}
          sub={
            amountRows.length > 0 ? (
              <span className="flex flex-col gap-0.5">
                {amountRows.map(([label, value]) => (
                  <span key={label} className="flex justify-between gap-3">
                    <span>{label}</span>
                    <b className="font-medium tabular-nums">{value}</b>
                  </span>
                ))}
              </span>
            ) : undefined
          }
        />
        <PanelSteps steps={buildSteps(detail)} />
        {actions && !taskEditable && <PanelActions>{actions}</PanelActions>}
        {fine && <PanelFine>{fine}</PanelFine>}
      </PanelCard>
      <PanelHistory items={buildHistory(detail)} />
    </>
  )
}

const hasAllowedExtension = (file: File, extensions: ReadonlyArray<string>) => {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? ""
  return extensions.includes(ext)
}

const fileSizeText = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)}MB`
    : `${Math.max(1, Math.round(bytes / 1024))}KB`

/**
 * 증빙 파일 올리기(시안 D5 · D5b · D6 · D6b `.fld` · `.upz`) — 파일을 고르기 전에는 [제출] 비활성(에러 문구
 * 없음). 형식 · 크기가 맞지 않으면 칸 아래 빨간 한 줄. 끌어다 놓아도 된다.
 * - 세금계산서: PDF · 10MB(서버가 아직 PDF만 받음) + **국세청 승인번호(서버가 아직 필수 — 임시 칸)**
 * - 현금영수증: PDF · JPG · PNG · 10MB · 승인번호 칸 없음(서버 API가 없어 배포본은 [제출] 잠금)
 */
function FileUpload(props: {
  label: string
  accept: string
  extensions: ReadonlyArray<string>
  formatLabel: string
  maxBytes: number
  /** 세금계산서 — 서버(`requireApprovalNumber`)가 아직 승인번호를 필수로 받는다 */
  requireApprovalNumber?: boolean
  /** 반려 상자의 [다시 올리기]가 같은 파일 선택 창을 연다 */
  pickerRef?: RefObject<HTMLInputElement | null>
  /** 제출 API가 아직 없으면 고를 수는 있어도 [제출]은 잠근다 */
  submitDisabled?: boolean
  isSubmitting: boolean
  serverError: string | null
  onClearServerError: () => void
  onSubmit: (file: File, approvalNumber: string) => void
}) {
  const {
    label,
    accept,
    extensions,
    formatLabel,
    maxBytes,
    requireApprovalNumber = false,
    pickerRef,
    submitDisabled = false,
    isSubmitting,
    serverError,
    onClearServerError,
    onSubmit,
  } = props
  const [file, setFile] = useState<File | null>(null)
  const [approvalNumber, setApprovalNumber] = useState("")
  const approvalValid =
    !requireApprovalNumber ||
    TAX_INVOICE_APPROVAL_NUMBER_PATTERN.test(approvalNumber)
  const [localError, setLocalError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const ownRef = useRef<HTMLInputElement>(null)
  const inputRef = pickerRef ?? ownRef
  const labelId = useId()
  const errorId = `${labelId}-error`
  const error = localError ?? serverError
  const maxMb = maxBytes / (1024 * 1024)

  const pick = (selected: File | undefined) => {
    if (!selected) return
    onClearServerError()
    if (!hasAllowedExtension(selected, extensions)) {
      setLocalError(`${formatLabel} 파일만 올릴 수 있어요`)
      return
    }
    if (selected.size > maxBytes) {
      setLocalError(`${maxMb}MB 이하 파일만 올릴 수 있어요`)
      return
    }
    setLocalError(null)
    setFile(selected)
  }

  return (
    <>
      <div className="mt-3.5">
        <div
          id={labelId}
          className="mb-1.5 text-[12px] font-medium text-sz-n-700"
        >
          {label}
          <span className="ml-0.5 text-sz-danger-text">*</span>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          aria-labelledby={labelId}
          onChange={event => {
            pick(event.target.files?.[0])
            event.target.value = ""
          }}
        />
        {file ? (
          <div className="flex items-center gap-2 rounded-[6px] border border-sz-n-200 bg-white px-3 py-2.5 text-[12px] text-sz-n-900">
            <span className="min-w-0 flex-1 truncate" title={file.name}>
              {file.name}
            </span>
            <span className="shrink-0 text-[11px] tabular-nums text-sz-n-500">
              {fileSizeText(file.size)}
            </span>
            <button
              type="button"
              aria-label="고른 파일 빼기"
              disabled={isSubmitting}
              onClick={() => {
                setFile(null)
                onClearServerError()
              }}
              className="shrink-0 cursor-pointer text-sz-n-400 hover:text-sz-n-700 disabled:cursor-not-allowed"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </div>
        ) : (
          <button
            type="button"
            aria-labelledby={labelId}
            aria-describedby={error ? errorId : undefined}
            onClick={() => inputRef.current?.click()}
            onDragOver={event => {
              event.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={event => {
              event.preventDefault()
              setDragging(false)
              pick(event.dataTransfer.files?.[0])
            }}
            className={cn(
              "flex w-full cursor-pointer flex-col items-center gap-1 rounded-[6px] border border-dashed px-3 py-3.5 text-sz-n-500",
              dragging
                ? "border-sz-accent-500 bg-sz-accent-50"
                : error
                  ? "border-sz-danger-text bg-sz-n-50"
                  : "border-sz-n-300 bg-sz-n-50"
            )}
          >
            <UploadIcon />
            <b className="text-[12px] font-semibold text-sz-n-900">
              파일 올리기
            </b>
            <span className="text-[11px]">
              {formatLabel} · {maxMb}MB 이하 · 승인번호가 보이게
            </span>
          </button>
        )}
        {error && (
          <div
            id={errorId}
            role="alert"
            className="mt-1.5 text-[11px] leading-[1.5] text-sz-danger-text"
          >
            {error}
          </div>
        )}
      </div>
      {/* 세금계산서만 — 서버가 승인번호를 아직 필수로 받는다(2026-12-19 origin/main 재확인). 서버가 선택으로
          바꾸면 이 칸을 지운다(시안 rev.5 · rev.6는 삭제) */}
      {requireApprovalNumber && (
        <div className="mt-3">
          <label
            htmlFor={`${labelId}-approval`}
            className="mb-1.5 block text-[12px] font-medium text-sz-n-700"
          >
            국세청 승인번호
            <span className="ml-0.5 text-sz-danger-text">*</span>
          </label>
          <input
            id={`${labelId}-approval`}
            inputMode="numeric"
            placeholder="20260901-12345678-12345678"
            value={approvalNumber}
            disabled={isSubmitting}
            onChange={event => {
              onClearServerError()
              setApprovalNumber(
                event.target.value.replace(/[^0-9-]/g, "").slice(0, 26)
              )
            }}
            className="h-8 w-full rounded-[6px] border border-sz-n-300 bg-white px-2.5 text-[13px] text-sz-n-900 tabular-nums outline-none placeholder:text-sz-n-400 focus:border-sz-accent-500 focus:ring-[3px] focus:ring-sz-accent-50"
          />
          <div className="mt-1 text-[11px] text-sz-n-500">
            홈택스 발행 화면의 승인번호 24자리(8-8-8)
          </div>
        </div>
      )}
      <PanelActions>
        <Btn
          variant="primary"
          className="w-full"
          disabled={!file || !approvalValid || submitDisabled}
          isLoading={isSubmitting}
          onClick={() =>
            file &&
            approvalValid &&
            !submitDisabled &&
            onSubmit(file, approvalNumber)
          }
        >
          제출
        </Btn>
      </PanelActions>
    </>
  )
}
