import { DetailLayout } from "@/common/components/DetailLayout/DetailLayout"
import EmptyState from "@/common/components/EmptyState/EmptyState"
import BackButton from "@/common/components/BackButton/BackButton"
import StatusBadge from "@/common/components/StatusBadge/StatusBadge"
import { notify } from "@/common/lib/notify"
import { errorInquiryAction } from "@/common/utils/operatorRequest"
import Btn from "@/features/contracts/components/shared/Btn"
import CashReceiptInfoCard from "@/features/settlement/components/detail/CashReceiptInfoCard"
import {
  AdjustmentCard,
  AmountCard,
  PayoutInfoCard,
  PayoutRouteCard,
  StatementCard,
} from "@/features/settlement/components/detail/SettlementCards"
import SettlementPanel from "@/features/settlement/components/detail/SettlementPanel"
import TaxInvoiceInfoCard from "@/features/settlement/components/detail/TaxInvoiceInfoCard"
import { SETTLEMENT_PAGE_CLASS } from "@/features/settlement/components/list/SettlementListParts"
import AdjustmentRequestModal, {
  type AdjustmentFieldErrors,
} from "@/features/settlement/components/modals/AdjustmentRequestModal"
import {
  BASIC_INFO_SETTLEMENT_PATH,
  CONNECTIONS_PATH,
  SETTLEMENT_LIST_PATH,
  TONE_VARIANT,
} from "@/features/settlement/constants/params"
import {
  settlementErrorCode,
  settlementErrorText,
  useSettlementDownload,
} from "@/features/settlement/hooks/useSettlementDownload"
import {
  useGetSettlementDetail,
  useInvalidateSettlement,
  useRequestAdjustment,
  useSubmitCashReceipt,
  useSubmitTaxInvoice,
} from "@/features/settlement/hooks/useSettlementQueries"
import { settlementService } from "@/features/settlement/services/settlementService"
import type { AdjustmentRequestBody } from "@/features/settlement/types"
import {
  evidenceRecipientName,
  withSubject,
} from "@/features/settlement/utils/detail"
import { formatPeriod } from "@/features/settlement/utils/format"
import axios from "axios"
import { Loader2 } from "lucide-react"
import { useState } from "react"
import {
  useLocation,
  useNavigate,
  useParams as useRouteParams,
} from "react-router-dom"

/** 공구 성과 상세 */
const performancePath = (groupBuyId: number) => `/performance/${groupBuyId}`
const threadPath = (threadId: number) =>
  `${CONNECTIONS_PATH}?threadId=${threadId}`

/** 상태가 이미 바뀐 409 — 문구를 띄우고 화면을 새로 읽는다(버튼이 서버 판정대로 바뀐다) */
const ADJUSTMENT_STALE_CODES = new Set([
  "SETTLEMENT_ADJUSTMENT_WINDOW_CLOSED",
  "SETTLEMENT_ADJUSTMENT_ALREADY_EXISTS",
  "SETTLEMENT_NOT_FOUND",
])

const TAX_INVOICE_STALE_CODES = new Set([
  "SETTLEMENT_TAX_INVOICE_NOT_OPEN",
  "SETTLEMENT_TAX_INVOICE_NOT_REQUIRED",
  "SETTLEMENT_TAX_DOCUMENT_STATE_CHANGED",
  "SETTLEMENT_NOT_FOUND",
])

const CASH_RECEIPT_STALE_CODES = new Set([
  "SETTLEMENT_TAX_INVOICE_NOT_OPEN",
  "SETTLEMENT_CASH_RECEIPT_NOT_REQUIRED",
  "SETTLEMENT_TAX_DOCUMENT_STATE_CHANGED",
  "SETTLEMENT_NOT_FOUND",
])

/**
 * `/settlement/:settlementId` — 상세 D1 ~ D6c(시안 ui-studio-10 rev.6)가 모두 이 한 화면이다.
 *
 * K3 틀: 왼쪽 카드(조정 내역 · 세금계산서 | 현금영수증 발급 정보 → 금액 → 지급 경로 → 명세 → 지급 정보) +
 * 오른쪽 고정 패널 320(상태 문장 → 할 일 → 실지급액 → 진행 단계 → 버튼 → 이력). 행동 버튼은 패널에만 있다 —
 * [정산 조정 요청] · [이슈 스레드 열기] · [정산 계좌 확인](D7) · 세금계산서 · 현금영수증 파일 [제출] · [원천징수영수증] ·
 * [세금계산서 파일] · [현금영수증 파일] · [성과 관리에서 보기]. 블록은 서버가 상태에 따라 null로 내리고,
 * null인 블록은 그리지 않는다. 증빙 갈래(원천징수 · 세금계산서 D5 · 현금영수증 D6)는 서버 `evidenceType`으로 가른다.
 */
export default function SettlementDetailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { settlementId } = useRouteParams<{ settlementId: string }>()
  const id = Number(settlementId)

  const goList = () =>
    navigate({ pathname: SETTLEMENT_LIST_PATH, search: location.search })

  return (
    <SettlementDetailView
      id={id}
      onList={goList}
      onOpenThread={threadId => navigate(threadPath(threadId))}
      onOpenAccount={() => navigate(BASIC_INFO_SETTLEMENT_PATH)}
      onOpenPerformance={groupBuyId => navigate(performancePath(groupBuyId))}
    />
  )
}

function SettlementDetailView(props: {
  id: number
  onList: () => void
  /** 이슈 스레드 — 연결·소통에서 그 스레드를 연다 */
  onOpenThread: (threadId: number) => void
  /** 정산 정보 확인 — 기본정보 관리 정산 탭 */
  onOpenAccount: () => void
  /** 이 공구의 성과 상세 */
  onOpenPerformance: (groupBuyId: number) => void
}) {
  const { id, onList, onOpenThread, onOpenAccount, onOpenPerformance } = props
  const {
    data: detail,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetSettlementDetail(id)
  const [isAdjustOpen, setIsAdjustOpen] = useState(false)
  const [adjustErrors, setAdjustErrors] = useState<AdjustmentFieldErrors>({})
  const [invoiceError, setInvoiceError] = useState<string | null>(null)
  const [cashReceiptError, setCashReceiptError] = useState<string | null>(null)
  const { mutate: requestAdjustment, isPending: isRequesting } =
    useRequestAdjustment()
  const { mutate: submitTaxInvoice, isPending: isSubmittingInvoice } =
    useSubmitTaxInvoice()
  const { mutate: submitCashReceipt, isPending: isSubmittingCashReceipt } =
    useSubmitCashReceipt()
  const invalidate = useInvalidateSettlement()
  const { run: runDownload, pendingKey } = useSettlementDownload()

  if (isLoading) {
    return (
      <div className="flex justify-center py-[120px]">
        <Loader2 className="size-5 animate-spin text-sz-n-400" />
      </div>
    )
  }

  if (isError || !detail) {
    // 남의 정산 · 없음은 404(서버가 403을 쓰지 않는다) — 그 밖의 실패는 다시 시도할 수 있다
    const notFound =
      !isError || (axios.isAxiosError(error) && error.response?.status === 404)
    return (
      <div className="overflow-hidden rounded-[8px] border border-sz-n-200 bg-white">
        <EmptyState
          title={
            notFound
              ? "정산 내역을 찾을 수 없어요"
              : "정산 내역을 불러오지 못했어요"
          }
          description={
            notFound
              ? "삭제됐거나 내 정산이 아니에요."
              : "잠시 후 다시 시도해 주세요."
          }
          action={
            notFound ? (
              <Btn variant="secondary" onClick={onList}>
                목록
              </Btn>
            ) : (
              <Btn variant="primary" onClick={() => refetch()}>
                다시 시도
              </Btn>
            )
          }
        />
      </div>
    )
  }

  const { settlement } = detail
  const settlementNumber = settlement.settlementNumber
  const openThread = () => {
    if (detail.adjustment) onOpenThread(detail.adjustment.threadId)
  }

  const handleAdjustmentSubmit = (body: AdjustmentRequestBody) => {
    setAdjustErrors({})
    requestAdjustment(
      { settlementId: settlement.settlementId, body },
      {
        onSuccess: response => {
          setIsAdjustOpen(false)
          notify.success("정산 조정을 요청했어요", {
            message: "정산이 보류되고 이슈에서 브랜드와 금액을 맞춰요.",
            actions: [
              {
                label: "이슈 열기",
                onClick: () => onOpenThread(response.threadId),
              },
            ],
          })
        },
        onError: error => {
          const code = settlementErrorCode(error)
          const text = settlementErrorText(error, "잠시 후 다시 시도해 주세요.")
          if (code === "SETTLEMENT_ADJUSTMENT_AMOUNT_OUT_OF_RANGE") {
            setAdjustErrors({ amount: text })
            return
          }
          // 사유 빈 값 · 길이 초과(INVALID_INPUT_VALUE)는 사유 칸의 오류다
          if (
            code === "SETTLEMENT_ADJUSTMENT_REASON_REQUIRED" ||
            code === "INVALID_INPUT_VALUE"
          ) {
            setAdjustErrors({ reason: text })
            return
          }
          notify.danger("정산 조정을 요청하지 못했어요", {
            message: text,
            actions: [
              errorInquiryAction("정산 조정을 요청하지 못했어요", code),
            ],
          })
          if (code && ADJUSTMENT_STALE_CODES.has(code)) {
            setIsAdjustOpen(false)
            invalidate()
          }
        },
      }
    )
  }

  const handleTaxInvoiceSubmit = (file: File) => {
    setInvoiceError(null)
    submitTaxInvoice(
      { settlementId: settlement.settlementId, body: { attachment: file } },
      {
        onSuccess: () =>
          notify.success("세금계산서를 제출했어요", {
            message: "운영팀이 확인하면 알림으로 알려드려요.",
          }),
        onError: error => {
          const code = settlementErrorCode(error)
          const text = settlementErrorText(error, "잠시 후 다시 시도해 주세요.")
          if (code && TAX_INVOICE_STALE_CODES.has(code)) {
            notify.danger("세금계산서를 제출하지 못했어요", {
              message: text,
              actions: [
                errorInquiryAction("세금계산서를 제출하지 못했어요", code),
              ],
            })
            invalidate()
            return
          }
          // 형식 · 크기 · 그 밖의 거절 — 파일 칸 아래에 적는다(D5b와 같은 자리)
          setInvoiceError(text)
        },
      }
    )
  }

  const handleCashReceiptSubmit = (file: File) => {
    setCashReceiptError(null)
    submitCashReceipt(
      { settlementId: settlement.settlementId, body: { attachment: file } },
      {
        onSuccess: () =>
          notify.success("현금영수증을 제출했어요", {
            message: `${withSubject(evidenceRecipientName(detail))} 확인하면 알림으로 알려드려요.`,
          }),
        onError: error => {
          const code = settlementErrorCode(error)
          const text = settlementErrorText(error, "잠시 후 다시 시도해 주세요.")
          if (code && CASH_RECEIPT_STALE_CODES.has(code)) {
            notify.danger("현금영수증을 제출하지 못했어요", {
              message: text,
              actions: [
                errorInquiryAction("현금영수증을 제출하지 못했어요", code),
              ],
            })
            invalidate()
            return
          }
          // 형식 · 크기 · 그 밖의 거절 — 파일 칸 아래에 적는다(D6b와 같은 자리)
          setCashReceiptError(text)
        },
      }
    )
  }

  return (
    <div className={SETTLEMENT_PAGE_CLASS}>
      {/* 시안 `.ph` — 제목 + 목록과 같은 상태 배지 하나(사업자 세부 상태는 패널) */}
      <div className="mb-4 flex items-center">
        <BackButton label="정산 목록으로" onClick={onList} />
        <div className="min-w-0 flex-1">
          <h1 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[20px] font-semibold text-sz-n-900">
            <span className="min-w-0 break-words">
              {settlement.groupBuyTitle}
            </span>
            <StatusBadge variant={TONE_VARIANT[settlement.statusTone]}>
              {settlement.statusLabel}
            </StatusBadge>
            {/* 13 rev.4 S6 — 상태는 「지급 예정」 그대로 · 머리 보조 배지 없이 패널 「지급이 멈춰 있어요」가 말한다 */}
          </h1>
          <div className="mt-1 text-[12px] text-sz-n-500">
            {settlement.brandName} · 정산 대상 기간{" "}
            {formatPeriod(
              settlement.periodStartAt,
              settlement.periodEndAt,
              true
            )}
          </div>
        </div>
      </div>

      <DetailLayout
        panel={
          <SettlementPanel
            detail={detail}
            onRequestAdjustment={() => {
              setAdjustErrors({})
              setIsAdjustOpen(true)
            }}
            onOpenThread={openThread}
            onOpenPerformance={() => onOpenPerformance(settlement.groupBuyId)}
            onOpenAccount={onOpenAccount}
            onDownloadReceipt={() =>
              runDownload("receipt", () =>
                settlementService.downloadWithholdingReceipt(
                  settlement.settlementId,
                  settlementNumber
                )
              )
            }
            isDownloadingReceipt={pendingKey === "receipt"}
            onDownloadInvoiceFile={() =>
              runDownload(
                "taxInvoice",
                () =>
                  settlementService.downloadTaxInvoiceAttachment(
                    settlement.settlementId,
                    detail.taxInvoice?.attachmentName ?? "tax-invoice.pdf"
                  ),
                { notFoundText: "제출한 세금계산서 파일이 없어요." }
              )
            }
            isDownloadingInvoiceFile={pendingKey === "taxInvoice"}
            onSubmitInvoice={handleTaxInvoiceSubmit}
            isSubmittingInvoice={isSubmittingInvoice}
            invoiceError={invoiceError}
            onClearInvoiceError={() => setInvoiceError(null)}
            onSubmitCashReceipt={handleCashReceiptSubmit}
            isSubmittingCashReceipt={isSubmittingCashReceipt}
            cashReceiptError={cashReceiptError}
            onClearCashReceiptError={() => setCashReceiptError(null)}
            onDownloadCashReceiptFile={() =>
              runDownload(
                "cashReceipt",
                () =>
                  settlementService.downloadCashReceiptAttachment(
                    settlement.settlementId,
                    detail.cashReceipt?.attachmentName ?? "cash-receipt.pdf"
                  ),
                { notFoundText: "제출한 현금영수증 파일이 없어요." }
              )
            }
            isDownloadingCashReceiptFile={pendingKey === "cashReceipt"}
          />
        }
      >
        <AdjustmentCard detail={detail} />
        <TaxInvoiceInfoCard detail={detail} />
        <CashReceiptInfoCard detail={detail} />
        <AmountCard detail={detail} />
        <PayoutRouteCard detail={detail} />
        <StatementCard
          detail={detail}
          isDownloading={pendingKey === "statement"}
          onDownload={() =>
            runDownload("statement", () =>
              settlementService.downloadItems(
                settlement.settlementId,
                settlementNumber
              )
            )
          }
        />
        <PayoutInfoCard detail={detail} onOpenAccount={onOpenAccount} />
      </DetailLayout>

      {isAdjustOpen && (
        <AdjustmentRequestModal
          detail={detail}
          isPending={isRequesting}
          fieldErrors={adjustErrors}
          onEditField={field =>
            setAdjustErrors(prev => ({ ...prev, [field]: undefined }))
          }
          onClose={() => setIsAdjustOpen(false)}
          onSubmit={handleAdjustmentSubmit}
        />
      )}
    </div>
  )
}
