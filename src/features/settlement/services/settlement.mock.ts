import { notify } from "@/common/lib/notify"
import { mockDelay } from "@/common/utils/devMock"
import type {
  CashReceiptSubmitBody,
  SettlementCashReceipt,
  SettlementDetail,
} from "@/features/settlement/types"

/*
  개발 서버(`pnpm dev`) 전용 목업 — 시안 10 rev.6 D6 ~ D6c(간이과세자 · 지출증빙용 현금영수증 갈래).
  서버에 증빙 유형(`evidenceType`) · 현금영수증 블록(`cashReceipt`) · 제출 · 파일 API가 아직 없어서
  화면을 확인할 수 있게 한다. `settlementService`가 동적 import로만 부르므로 배포 번들에 들어가지 않고,
  배포본은 이 값을 쓰지 않는다(가짜 금액을 보이지 않는다).

  주소: `/settlement/:id?mock=d6`(발급 필요) · `d6a`(브랜드 확인 중) · `d6b`(반려) · `d6c`(확인됨)
  · `d6c-auto`(자동 확인됨). 값은 시안 데일리 선크림 공구(리워드 548,000원 전액) 그대로다.
  d6 · d6b에서 [제출]하면 같은 창 안에서는 d6a처럼 「확인하고 있어요」로 넘어간다.
*/

export const CASH_RECEIPT_MOCK_SCENARIOS = [
  "d6",
  "d6a",
  "d6b",
  "d6c",
  "d6c-auto",
] as const

export type CashReceiptMockScenario =
  (typeof CASH_RECEIPT_MOCK_SCENARIOS)[number]

export const isCashReceiptMockScenario = (
  value: string | null
): value is CashReceiptMockScenario =>
  !!value &&
  (CASH_RECEIPT_MOCK_SCENARIOS as ReadonlyArray<string>).includes(value)

const BRAND = "데일리랩"
const REWARD = 548_000

/** 한국 시각 → 서버 UTC 순간("…Z") */
const kst = (date: string, time = "00:00:00") =>
  new Date(`${date}T${time}+09:00`).toISOString().replace(".000Z", "Z")

/** 같은 창에서 [제출]한 정산 — 다시 읽으면 「확인하고 있어요」로 보인다 */
const submitted = new Map<number, { fileName: string; at: string }>()

function cashReceipt(
  scenario: CashReceiptMockScenario,
  settlementId: number
): SettlementCashReceipt {
  const base: SettlementCashReceipt = {
    status: "REQUIRED",
    recipientName: BRAND,
    recipientRegistrationNumber: "123-45-67890",
    amount: REWARD,
    attachmentName: null,
    submittedAt: null,
    autoConfirmDueDate: null,
    confirmedBy: null,
    confirmedAt: null,
    rejectReason: null,
    rejectedAt: null,
  }
  const mine = submitted.get(settlementId)
  if (mine && (scenario === "d6" || scenario === "d6b")) {
    return {
      ...base,
      status: "SUBMITTED",
      attachmentName: mine.fileName,
      submittedAt: mine.at,
      // 목업 — 실제로는 서버가 영업일(주말 · 공휴일 제외) 2일로 계산한다
      autoConfirmDueDate: "2026-09-01",
      ...(scenario === "d6b"
        ? {
            rejectReason:
              "금액이 548,000원이어야 하는데 540,000원으로 발급됐어요.",
            rejectedAt: kst("2026-08-31", "10:05:00"),
          }
        : {}),
    }
  }
  switch (scenario) {
    case "d6":
      return base
    case "d6a":
      return {
        ...base,
        status: "SUBMITTED",
        attachmentName: "현금영수증_데일리랩_0829.pdf",
        submittedAt: kst("2026-08-29", "14:20:00"),
        autoConfirmDueDate: "2026-09-01",
      }
    case "d6b":
      return {
        ...base,
        status: "REJECTED",
        attachmentName: "현금영수증_데일리랩_0829.pdf",
        submittedAt: kst("2026-08-29", "14:20:00"),
        autoConfirmDueDate: "2026-09-01",
        rejectReason: "금액이 548,000원이어야 하는데 540,000원으로 발급됐어요.",
        rejectedAt: kst("2026-08-31", "10:05:00"),
      }
    case "d6c":
      return {
        ...base,
        status: "CONFIRMED",
        attachmentName: "현금영수증_데일리랩_0901.pdf",
        submittedAt: kst("2026-09-01", "09:10:00"),
        autoConfirmDueDate: "2026-09-03",
        confirmedBy: "BRAND",
        confirmedAt: kst("2026-09-01", "16:40:00"),
        rejectReason: "금액이 548,000원이어야 하는데 540,000원으로 발급됐어요.",
        rejectedAt: kst("2026-08-31", "10:05:00"),
      }
    case "d6c-auto":
      return {
        ...base,
        status: "CONFIRMED",
        attachmentName: "현금영수증_데일리랩_0829.pdf",
        submittedAt: kst("2026-08-29", "14:20:00"),
        autoConfirmDueDate: "2026-09-01",
        confirmedBy: "AUTO",
        confirmedAt: kst("2026-09-01", "23:59:59"),
      }
  }
}

/** 시안 D6 ~ D6c 상세 — 데일리 선크림 공구 · 간이과세자(세금계산서 발급 불가) */
export function mockCashReceiptDetail(
  settlementId: number,
  scenario: CashReceiptMockScenario
): Promise<SettlementDetail> {
  const receipt = cashReceipt(scenario, settlementId)
  const confirmed = receipt.status === "CONFIRMED"
  const myStatusLabel = confirmed
    ? "09.04 지급 예정"
    : receipt.status === "SUBMITTED"
      ? "확인 중"
      : "발급 필요"

  const detail: SettlementDetail = {
    settlement: {
      settlementId,
      settlementNumber: "STL-20260828-0007",
      groupBuyId: 24,
      groupBuyTitle: "데일리 선크림 공구",
      brandName: BRAND,
      marketId: 7,
      periodStartAt: kst("2026-08-01"),
      periodEndAt: kst("2026-08-07", "23:59:59"),
      status: "PAYOUT_SCHEDULED",
      statusLabel: "지급 예정",
      statusTone: "NEUTRAL",
      creatorBusinessType: "BUSINESS",
      taxInvoiceRequired: false,
      evidenceType: "CASH_RECEIPT",
      payoutHold: null,
    },
    timeline: {
      createdAt: kst("2026-08-25", "09:00:00"),
      ordersClosedAt: kst("2026-08-25", "08:30:00"),
      reviewDueAt: kst("2026-08-27", "23:59:59"),
      confirmedAt: kst("2026-08-28"),
      confirmReason: "AUTO",
      confirmReasonLabel: "자동 확정",
      payoutDueDate: confirmed ? "2026-09-04" : null,
      payoutDueNote: confirmed ? "확인일 + 3영업일" : "확인 후 다음 지급일",
      paidAt: null,
    },
    review: null,
    breakdown: {
      grossOrderAmount: 6_020_000,
      cancel: { amount: 160_000, count: 8 },
      return: { amount: 350_000, count: 13 },
      deliveryException: { amount: 30_000, count: 1 },
      confirmedSalesAmount: 5_480_000,
      rewardRateLabel: "10%",
      rewardRates: [],
      originalRewardAmount: REWARD,
      rewardAmount: REWARD,
      rewardClawbackAmount: 0,
      rewardAfterClawback: REWARD,
      withholdingIncomeRate: 0.03,
      withholdingLocalRate: 0.003,
      withholdingAmount: 0,
      creatorVatRate: 0.1,
      creatorVatAmount: 0,
      creatorPayoutAmount: REWARD,
    },
    payouts: {
      shownAfterConfirm: false,
      rows: [
        {
          payee: "CREATOR",
          payeeLabel: "인플루언서",
          name: "뷰티_소연",
          amount: REWARD,
          note: null,
          status: confirmed ? "SCHEDULED" : "BLOCKED",
          statusLabel: myStatusLabel,
          date: confirmed ? "2026-09-04" : null,
          hold: null,
        },
      ],
    },
    payment: {
      bankName: "OO은행",
      accountNumberMasked: "123-****-**89",
      accountHolder: "김소연",
      dueDate: confirmed ? "2026-09-04" : null,
      dueNote: confirmed ? "확인일 + 3영업일" : "확인 후 다음 지급일",
      paidAt: null,
      pgReference: null,
    },
    adjustment: null,
    withholding: null,
    taxInvoice: null,
    cashReceipt: receipt,
    items: {
      preview: [
        item("ORD-24118", "데일리 선크림 50ml", 1, 19_800, "CONFIRMED"),
        item("ORD-24117", "데일리 선크림 리필", 2, 25_600, "CONFIRMED"),
        item("ORD-24115", "데일리 선크림 50ml", 1, 19_800, "CANCELLED"),
        item("ORD-24114", "데일리 선크림 50ml", 1, 19_800, "RETURNED"),
        item("ORD-24112", "데일리 선크림 50ml", 3, 59_400, "CONFIRMED"),
      ],
      totalCount: 5,
      downloadAvailable: true,
    },
  }
  return mockDelay(detail)
}

const ITEM_STATUS_LABEL = {
  CONFIRMED: "확정",
  CANCELLED: "취소",
  RETURNED: "반품",
} as const

function item(
  orderNumber: string,
  productName: string,
  quantity: number,
  paidAmount: number,
  status: keyof typeof ITEM_STATUS_LABEL
) {
  const settled = status === "CONFIRMED"
  return {
    orderNumber,
    productName,
    optionName: "단품",
    quantity,
    settledQuantity: settled ? quantity : 0,
    paidAmount,
    status,
    statusLabel: ITEM_STATUS_LABEL[status],
    settledAmount: settled ? paidAmount : 0,
    rewardRate: 10,
    rewardAmount: settled ? Math.floor(paidAmount / 10) : 0,
  }
}

/** [제출] 목업 — 서버 API가 생기면 settlementService가 실제 호출로 바꾼다 */
export async function mockSubmitCashReceipt(
  settlementId: number,
  body: CashReceiptSubmitBody
) {
  submitted.set(settlementId, {
    fileName: body.attachment.name,
    at: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
  })
  return mockDelay({ settlementId }, 400)
}

/** [현금영수증 파일] 목업 — 파일 API가 없어 안내만 띄운다 */
export async function mockDownloadCashReceipt(fileName: string) {
  await mockDelay(null, 200)
  notify.info("현금영수증 파일을 내려받았어요(목업)", {
    message: `${fileName} · 개발 서버 전용 — 파일 API가 생기면 실제 파일을 내려받아요.`,
  })
}
