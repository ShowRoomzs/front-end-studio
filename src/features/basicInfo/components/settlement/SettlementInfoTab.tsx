import { useCallback, useState } from "react"

import SuspensionNotice from "@/common/components/Suspension/SuspensionNotice"
import {
  SETTLEMENT_MISMATCH_NOTICE,
  SETTLEMENT_MISMATCH_REASON,
} from "@/common/constants/suspension"
import AccountChangeConfirmModal from "@/features/basicInfo/components/modals/AccountChangeConfirmModal"
import BusinessTypeChangeModal from "@/features/basicInfo/components/modals/BusinessTypeChangeModal"
import TaxTypeChangeModal from "@/features/basicInfo/components/modals/TaxTypeChangeModal"
import { LoadingBlock, TwoColumns } from "@/features/basicInfo/components/parts"
import AccountCard from "@/features/basicInfo/components/settlement/AccountCard"
import AccountChangeForm, {
  type AccountChangeDraft,
} from "@/features/basicInfo/components/settlement/AccountChangeForm"
import BusinessTypeCard from "@/features/basicInfo/components/settlement/BusinessTypeCard"
import ResidentNumberCard from "@/features/basicInfo/components/settlement/ResidentNumberCard"
import ResultBanner, {
  TaxTypeResultBanner,
} from "@/features/basicInfo/components/settlement/ResultBanner"
import { notifySaveFailure, resetSaveFailure } from "@/common/utils/saveFailure"
import SettlementGuideCard from "@/features/basicInfo/components/settlement/SettlementGuideCard"
import {
  useAcknowledgeBusinessTypeChange,
  useCancelBusinessTypeChange,
  useCancelSettlementAccountChange,
  useChangeSettlementAccount,
  useGetBasicInfoSettlement,
  useRequestBusinessTypeChange,
  useRequestTaxTypeChange,
} from "@/features/basicInfo/hooks/useBasicInfoQueries"
import type {
  BusinessTypeChangeRequest,
  CreatorBusinessType,
  TaxTypeChangeRequest,
} from "@/features/basicInfo/types"
import { splitProfileChange } from "@/features/basicInfo/utils/taxType"
import { useAccountStatus } from "@/features/home/hooks/useAccountStatus"

/**
 * 정산 정보 탭(T1 ~ T12b · T2a ~ T2c) — 「어디로 · 어떤 세무 형태로」 받을지만 관리한다. 금액은 정산 관리가 단일 소스다.
 *
 * 흐름(기-22): [계좌 변경] → 입력(T2 · T3) → [변경 요청] → 확인 모달(T6) → 요청 접수 → 운영자 확인 중(T2a).
 * 사업자 구분: [개인사업자로 · 비사업자로 변경 요청] → 모달(T7 · T8) → 확인 대기(T4 · T9) → 승인(T5 · T10) / 반려(T4a · T9a).
 * 과세유형(12.10): [과세유형 변경 요청] → 모달(T11) → 확인 대기(T12) → 반려(T12a · 사유 상자 + [다시 요청]) / 완료(T12b · 배너 한 번).
 *   서버는 두 요청의 배너를 `businessTypeChange` 한 칸(최근 1건)에 싣는다 — `splitProfileChange`로 나눈다.
 * 계좌 변경 막힘(T2b · `accountChangeLock`) · 반려(T2c · `accountChangeRejection`).
 *
 * 계정 이용 정지(시안 13 S7) — 계좌 변경 · 사업자 구분 변경 요청은 정지 중에도 그대로 연다(막는 곳이 없다).
 * 정산 정보 불일치로 정지된 경우에만 맨 위에 회색 한 줄 안내를 붙인다(13 rev.4 ⑤ · 파트너센터 15 S7과 같음).
 */
export default function SettlementInfoTab() {
  const { data: settlement, isLoading } = useGetBasicInfoSettlement(true)
  const { sanction } = useAccountStatus()
  const isMismatchSuspension = sanction?.reason === SETTLEMENT_MISMATCH_REASON

  const [isEditingAccount, setIsEditingAccount] = useState(false)
  const [accountDraft, setAccountDraft] = useState<AccountChangeDraft | null>(
    null
  )
  const [businessTypeTarget, setBusinessTypeTarget] =
    useState<CreatorBusinessType | null>(null)
  const [isTaxTypeModalOpen, setIsTaxTypeModalOpen] = useState(false)

  const changeAccount = useChangeSettlementAccount()
  const cancelAccountChange = useCancelSettlementAccountChange()
  const requestBusinessType = useRequestBusinessTypeChange()
  const cancelBusinessType = useCancelBusinessTypeChange()
  const acknowledgeBusinessType = useAcknowledgeBusinessTypeChange()
  const requestTaxType = useRequestTaxTypeChange()

  const { mutate: acknowledge } = acknowledgeBusinessType
  const markApprovalSeen = useCallback(
    (requestId: number) => acknowledge({ requestId, refetch: false }),
    [acknowledge]
  )

  if (isLoading || !settlement) {
    return <LoadingBlock isLoading={isLoading} />
  }

  const { businessTypeChange: change, taxTypeChange } =
    splitProfileChange(settlement)
  const approvedChange = change?.status === "APPROVED" ? change : null
  // 과세유형(12.10) — 사업자만(비사업자는 응답 `taxType = null`) · 12.10 이전 가입 사업자는 값이 null
  const isBusiness = settlement.businessType.value === "BUSINESS"
  const taxType = isBusiness ? (settlement.taxType?.value ?? null) : null
  const approvedTaxTypeChange =
    isBusiness && taxTypeChange?.status === "APPROVED" ? taxTypeChange : null
  // 시안 T4 · T4a는 개인사업자 변경 요청 상자가 주민등록번호 카드 자리를 대신한다
  const hidesResidentCard =
    change?.type === "TO_BUSINESS" &&
    (change.status === "PENDING" || change.status === "REJECTED")
  // 요청이 접수돼 확인 중이면 입력 카드를 닫는다(다른 탭에서 요청한 경우 포함)
  const showsAccountForm = isEditingAccount && !settlement.pendingAccountChange

  const submitAccountChange = (draft: AccountChangeDraft) => {
    changeAccount.mutate(
      {
        bankCode: draft.bankCode,
        accountNumber: draft.accountNumber,
        bankbookImageUrl: draft.bankbook.url,
        bankbookFileName: draft.bankbook.name,
      },
      {
        onSuccess: () => {
          resetSaveFailure("정산 계좌를 저장하지")
          setAccountDraft(null)
          setIsEditingAccount(false)
        },
        // 실패(같은 계좌 · 열린 요청 등)는 토스트로 알리고 입력을 남긴다 — 고쳐서 다시 보낼 수 있게
        onError: error => {
          setAccountDraft(null)
          notifySaveFailure({
            what: "정산 계좌를 저장하지",
            error,
            onRetry: () => submitAccountChange(draft),
          })
        },
      }
    )
  }

  const submitBusinessType = (body: BusinessTypeChangeRequest) => {
    requestBusinessType.mutate(body, {
      onSuccess: () => setBusinessTypeTarget(null),
    })
  }

  const submitTaxType = (body: TaxTypeChangeRequest) => {
    requestTaxType.mutate(body, {
      onSuccess: () => setIsTaxTypeModalOpen(false),
    })
  }

  return (
    <>
      {isMismatchSuspension && (
        <SuspensionNotice tone="neutral" className="mb-4">
          {SETTLEMENT_MISMATCH_NOTICE}
        </SuspensionNotice>
      )}

      {approvedChange && (
        <ResultBanner
          settlement={settlement}
          change={approvedChange}
          onSeen={markApprovalSeen}
        />
      )}

      {approvedTaxTypeChange && (
        <TaxTypeResultBanner
          change={approvedTaxTypeChange}
          effectiveFrom={settlement.taxType?.effectiveFrom ?? null}
          onSeen={markApprovalSeen}
        />
      )}

      <TwoColumns
        left={
          <>
            <BusinessTypeCard
              settlement={settlement}
              onRequestChange={setBusinessTypeTarget}
              onCancelRequest={requestId =>
                cancelBusinessType.mutate(requestId)
              }
              onAcknowledge={requestId =>
                acknowledgeBusinessType.mutate({ requestId, refetch: true })
              }
              onRequestTaxTypeChange={() => setIsTaxTypeModalOpen(true)}
              isCancelling={cancelBusinessType.isPending}
              isAcknowledging={acknowledgeBusinessType.isPending}
            />
            {settlement.businessType.value === "INDIVIDUAL" &&
              settlement.residentNumber &&
              !hidesResidentCard && (
                <ResidentNumberCard
                  residentNumber={settlement.residentNumber}
                />
              )}
            {showsAccountForm ? (
              <AccountChangeForm
                account={settlement.account}
                onCancel={() => setIsEditingAccount(false)}
                onSubmit={setAccountDraft}
              />
            ) : (
              <AccountCard
                settlement={settlement}
                onStartChange={() => setIsEditingAccount(true)}
                onCancelChange={() => cancelAccountChange.mutate()}
                isCancelling={cancelAccountChange.isPending}
                onAcknowledge={requestId =>
                  acknowledgeBusinessType.mutate({ requestId, refetch: true })
                }
                isAcknowledging={acknowledgeBusinessType.isPending}
              />
            )}
          </>
        }
        right={
          <SettlementGuideCard
            businessType={settlement.businessType.value}
            cashReceipt={settlement.taxType?.evidenceType === "CASH_RECEIPT"}
          />
        }
      />

      <AccountChangeConfirmModal
        isOpen={!!accountDraft}
        onClose={() => setAccountDraft(null)}
        onConfirm={() => accountDraft && submitAccountChange(accountDraft)}
        isSubmitting={changeAccount.isPending}
      />

      <BusinessTypeChangeModal
        target={businessTypeTarget}
        onClose={() => setBusinessTypeTarget(null)}
        onSubmit={submitBusinessType}
        isSubmitting={requestBusinessType.isPending}
      />

      <TaxTypeChangeModal
        isOpen={isTaxTypeModalOpen}
        currentTaxType={taxType}
        onClose={() => setIsTaxTypeModalOpen(false)}
        onSubmit={submitTaxType}
        isSubmitting={requestTaxType.isPending}
      />
    </>
  )
}
