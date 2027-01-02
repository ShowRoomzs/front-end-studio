import {
  ModalShell,
  ModalLabel,
} from "@/common/components/ModalShell/ModalShell"
import Btn from "@/features/contracts/components/shared/Btn"
import {
  SELECT_CLASS,
  TEXTAREA_CLASS,
} from "@/features/contracts/components/shared/styles"
import { TermRow, Terms } from "@/features/contracts/components/shared/Terms"
import {
  DECLINE_MEMO_MAX_LENGTH,
  DECLINE_REASONS,
  FORM_SELECT_CHEVRON_STYLE,
} from "@/features/contracts/constants/params"
import type {
  ContractDeclineReason,
  CreatorContractDetailResponse,
} from "@/features/contracts/types"
import { formatKRW } from "@/features/contracts/utils/format"
import { cn } from "@/lib/utils"
import { useRef, useState } from "react"

interface DeclineModalProps {
  detail: CreatorContractDetailResponse
  isPending: boolean
  onClose: () => void
  onConfirm: (reasonCode: ContractDeclineReason, memo: string) => void
}

/**
 * 시안 S5 — 거절 확인. 되돌릴 수 없는 액션이라 요약 → 사유(필수) · 메모(선택) → 고지 순이고
 * 확정 버튼은 위험색이다. 사유는 브랜드에게 그대로 전달된다.
 * 사유를 고르기 전에도 [거절]은 빨간 그대로다 — 누르면 보내지 않고 사유 칸으로 옮긴다.
 */
export default function DeclineModal(props: DeclineModalProps) {
  const { detail, isPending, onClose, onConfirm } = props
  const [reasonCode, setReasonCode] = useState<ContractDeclineReason | "">("")
  const [memo, setMemo] = useState("")
  const reasonRef = useRef<HTMLSelectElement>(null)

  const handleConfirm = () => {
    if (reasonCode === "") {
      reasonRef.current?.focus()
      return
    }
    onConfirm(reasonCode, memo)
  }

  return (
    <ModalShell
      isOpen
      title="이 계약을 거절할까요?"
      width={480}
      onClose={onClose}
      bodyClassName="max-h-[70vh] overflow-y-auto p-5 text-[12px] leading-[1.7] text-sz-n-700"
      footer={
        <>
          <Btn variant="secondary" onClick={onClose}>
            닫기
          </Btn>
          <Btn variant="danger" isLoading={isPending} onClick={handleConfirm}>
            거절
          </Btn>
        </>
      }
    >
      <Terms className="mb-4 px-3">
        <TermRow label="공구명" labelWidth={96} className="py-2">
          {detail.title}
        </TermRow>
        <TermRow label="브랜드" labelWidth={96} className="py-2">
          {detail.brand.name}
        </TermRow>
        <TermRow
          label="원고료(고정 지급)"
          labelWidth={96}
          className="py-2 tabular-nums"
        >
          {formatKRW(detail.fixedFee.amount ?? 0)}
        </TermRow>
      </Terms>

      <ModalLabel required>사유 구분</ModalLabel>
      <select
        ref={reasonRef}
        aria-required
        className={cn(SELECT_CLASS, "w-full")}
        style={FORM_SELECT_CHEVRON_STYLE}
        value={reasonCode}
        onChange={event =>
          setReasonCode(event.target.value as ContractDeclineReason | "")
        }
      >
        <option value="">사유를 선택해 주세요</option>
        {DECLINE_REASONS.map(reason => (
          <option key={reason.code} value={reason.code}>
            {reason.label}
          </option>
        ))}
      </select>

      <div className="mt-4">
        <ModalLabel optionalText="선택">브랜드에게 남길 메모</ModalLabel>
        <textarea
          className={TEXTAREA_CLASS}
          placeholder="조정이 필요한 부분을 적으면 브랜드가 조건을 고쳐 다시 보낼 수 있어요."
          maxLength={DECLINE_MEMO_MAX_LENGTH}
          value={memo}
          onChange={event => setMemo(event.target.value)}
        />
      </div>

      <div className="mt-4 flex gap-2 rounded-[6px] border border-sz-n-200 bg-sz-n-50 px-3 py-[9px] text-[11px] leading-[1.7] text-sz-n-600">
        <div>
          <b className="font-semibold text-sz-n-900">
            거절하면 이 계약은 종료되고 되돌릴 수 없어요.
          </b>{" "}
          연결은 그대로라 브랜드가 조건을 고쳐 새 계약을 다시 보낼 수 있어요.
          사유는 브랜드에게 그대로 전달돼요.
        </div>
      </div>
    </ModalShell>
  )
}
