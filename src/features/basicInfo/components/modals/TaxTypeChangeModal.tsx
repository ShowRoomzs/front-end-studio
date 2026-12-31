import { useState } from "react"

import { ModalShell } from "@/common/components/ModalShell/ModalShell"
import TaxTypeRadio from "@/common/components/TaxTypeRadio/TaxTypeRadio"
import { TAX_TYPE_HELP_SHORT, type TaxType } from "@/common/constants/taxType"
import DocumentUpload from "@/features/basicInfo/components/DocumentUpload"
import {
  CheckList,
  Field,
  ReadonlyInput,
} from "@/features/basicInfo/components/parts"
import { buttonClass } from "@/features/basicInfo/components/styles"
import { TAX_TYPE_REVIEW_TEXT } from "@/features/basicInfo/constants/params"
import type {
  TaxTypeChangeRequest,
  UploadedDocument,
} from "@/features/basicInfo/types"
import TaxTypeEffectText from "@/features/basicInfo/components/TaxTypeEffectText"
import {
  taxTypeLabel,
  taxTypeWithDocument,
} from "@/features/basicInfo/utils/taxType"

interface TaxTypeChangeModalProps {
  isOpen: boolean
  /** 지금 과세유형 — 12.10 이전 가입 사업자는 미등록(null) */
  currentTaxType: TaxType | null
  onClose: () => void
  onSubmit: (body: TaxTypeChangeRequest) => void
  isSubmitting: boolean
}

/**
 * T11 과세유형 변경 요청 — 사업자 여부 변경(T7)과 같은 규격(`POST …/tax-type-change-requests`).
 * 간이 ↔ 일반은 매년 7.1에 바뀔 수 있는데 국세청 조회를 쓰지 않아 인플루언서가 직접 알리고, 운영팀이 홈택스에서 확인한다.
 * 받는 값 = 새 과세유형(지금 값은 고를 수 없음 · 서버도 같으면 409) + 근거 파일.
 * 미선택 · 미첨부는 문구 없이 [변경 요청] 비활성만. 폼은 열 때마다 새로 그린다.
 */
export default function TaxTypeChangeModal(props: TaxTypeChangeModalProps) {
  if (!props.isOpen) return null
  return <TaxTypeChangeForm {...props} />
}

function TaxTypeChangeForm(props: TaxTypeChangeModalProps) {
  const { currentTaxType, onClose, onSubmit, isSubmitting } = props
  const [taxType, setTaxType] = useState<TaxType | null>(null)
  const [evidence, setEvidence] = useState<UploadedDocument | null>(null)

  const canSubmit = !!taxType && taxType !== currentTaxType && !!evidence

  const submit = () => {
    if (!taxType || !evidence) return
    onSubmit({
      targetTaxType: taxType,
      evidenceFileUrl: evidence.url,
      evidenceFileName: evidence.name,
      evidenceFileSize: evidence.size,
    })
  }

  return (
    <ModalShell
      isOpen
      title="과세유형을 바꿀까요?"
      titleSize="lg"
      width={440}
      onClose={onClose}
      bodyClassName="max-h-[70vh] overflow-y-auto p-5"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className={buttonClass("ghost")}
          >
            닫기
          </button>
          <button
            type="button"
            disabled={!canSubmit || isSubmitting}
            onClick={submit}
            className={buttonClass("primary")}
          >
            변경 요청
          </button>
        </>
      }
    >
      <Field label="지금 과세유형">
        <ReadonlyInput value={taxTypeLabel(currentTaxType)} />
      </Field>
      <Field label="바꿀 과세유형" required>
        <TaxTypeRadio
          variant="card"
          name="basicInfoTaxType"
          value={taxType}
          onChange={setTaxType}
          disabledValues={currentTaxType ? [currentTaxType] : []}
          help={TAX_TYPE_HELP_SHORT}
        />
      </Field>
      <Field label="근거 파일" required>
        <DocumentUpload
          emptyLabel="과세유형이 보이는 사업자등록증명 · 홈택스 화면을 올려주세요"
          value={evidence}
          onChange={setEvidence}
        />
      </Field>
      <CheckList>
        <li>
          바로 반영되지 않아요 —{" "}
          <b>운영팀이 홈택스에서 확인({TAX_TYPE_REVIEW_TEXT})</b>한 뒤 적용돼요
        </li>
        <li>
          <b>
            확인 중에는 지금 과세유형({taxTypeWithDocument(currentTaxType)})으로
            정산이 계속
          </b>
          돼요
        </li>
        <li>
          승인되면 <b>다음 정산부터</b>{" "}
          {taxType && taxType !== currentTaxType ? (
            <TaxTypeEffectText from={currentTaxType} to={taxType} />
          ) : (
            "새 과세유형이 적용돼요"
          )}
        </li>
      </CheckList>
    </ModalShell>
  )
}
