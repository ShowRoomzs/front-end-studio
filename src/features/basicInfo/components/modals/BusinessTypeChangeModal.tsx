import { useState } from "react"

import { ModalShell } from "@/common/components/ModalShell/ModalShell"
import TaxTypeRadio from "@/common/components/TaxTypeRadio/TaxTypeRadio"
import { issuesCashReceipt, type TaxType } from "@/common/constants/taxType"
import DocumentUpload from "@/features/basicInfo/components/DocumentUpload"
import { CheckList, Field } from "@/features/basicInfo/components/parts"
import {
  isResidentBirthdayMismatch,
  RESIDENT_NUMBER_BIRTHDAY_MESSAGE,
} from "@/features/auth/utils/studioValidation"
import { useGetBasicInfoAccount } from "@/features/basicInfo/hooks/useBasicInfoQueries"
import { buttonClass, inputClass } from "@/features/basicInfo/components/styles"
import {
  BUSINESS_REGISTRATION_NUMBER_PATTERN,
  BUSINESS_TYPE_REVIEW_TEXT,
} from "@/features/basicInfo/constants/params"
import type {
  BusinessTypeChangeRequest,
  CreatorBusinessType,
  UploadedDocument,
} from "@/features/basicInfo/types"
import {
  digitsOnly,
  formatBusinessRegistrationNumber,
} from "@/features/basicInfo/utils/format"

interface BusinessTypeChangeModalProps {
  /** 바꿀 구분 — BUSINESS(T7) · INDIVIDUAL(T8). null이면 닫힘 */
  target: CreatorBusinessType | null
  onClose: () => void
  onSubmit: (body: BusinessTypeChangeRequest) => void
  isSubmitting: boolean
}

/**
 * T7 개인사업자로 · T8 비사업자로 변경 요청 — 같은 규격, 받는 값만 다르다.
 * T7: 사업자등록번호(하이픈 포함) · 사업자등록증 · 과세유형(12.10 · 필수) / T8: 주민등록번호 · 폐업사실증명원.
 * 미입력은 문구 없이 [변경 요청] 비활성만. 상호 · 대표자 · 업태는 등록증으로 확인해 받지 않는다.
 * 폼은 열 때마다 새로 그린다(닫았다 열면 빈 값).
 */
export default function BusinessTypeChangeModal(
  props: BusinessTypeChangeModalProps
) {
  if (!props.target) return null

  return props.target === "BUSINESS" ? (
    <ToBusinessForm {...props} />
  ) : (
    <ToIndividualForm {...props} />
  )
}

function Footer(props: {
  onClose: () => void
  canSubmit: boolean
  isSubmitting: boolean
  onSubmit: () => void
}) {
  return (
    <>
      <button
        type="button"
        onClick={props.onClose}
        className={buttonClass("ghost")}
      >
        닫기
      </button>
      <button
        type="button"
        disabled={!props.canSubmit || props.isSubmitting}
        onClick={props.onSubmit}
        className={buttonClass("primary")}
      >
        변경 요청
      </button>
    </>
  )
}

const BODY_CLASS = "max-h-[70vh] overflow-y-auto p-5"

function ToBusinessForm(props: BusinessTypeChangeModalProps) {
  const { onClose, onSubmit, isSubmitting } = props
  const [registrationNumber, setRegistrationNumber] = useState("")
  const [license, setLicense] = useState<UploadedDocument | null>(null)
  const [taxType, setTaxType] = useState<TaxType | null>(null)

  const canSubmit =
    BUSINESS_REGISTRATION_NUMBER_PATTERN.test(registrationNumber) &&
    !!license &&
    !!taxType

  const submit = () => {
    if (!license || !taxType) return
    onSubmit({
      targetType: "BUSINESS",
      businessRegistrationNumber: registrationNumber,
      evidenceFileUrl: license.url,
      evidenceFileName: license.name,
      evidenceFileSize: license.size,
      taxType,
    })
  }

  return (
    <ModalShell
      isOpen
      title="개인사업자로 변경할까요?"
      titleSize="lg"
      width={440}
      onClose={onClose}
      bodyClassName={BODY_CLASS}
      footer={
        <Footer
          onClose={onClose}
          canSubmit={canSubmit}
          isSubmitting={isSubmitting}
          onSubmit={submit}
        />
      }
    >
      <Field
        label="사업자등록번호"
        required
        htmlFor="basic-info-brn"
        hint="하이픈(-)을 포함해 입력해 주세요."
      >
        <input
          id="basic-info-brn"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="000-00-00000"
          value={registrationNumber}
          onChange={event =>
            setRegistrationNumber(
              formatBusinessRegistrationNumber(event.target.value)
            )
          }
          className={inputClass(false, "tabular-nums")}
        />
      </Field>
      <Field label="사업자등록증" required>
        <DocumentUpload
          emptyLabel="사업자등록증 사본을 올려주세요"
          value={license}
          onChange={setLicense}
        />
      </Field>
      <Field label="과세유형" required>
        <TaxTypeRadio
          variant="card"
          name="basicInfoBusinessTaxType"
          value={taxType}
          onChange={setTaxType}
        />
      </Field>
      <CheckList>
        <li>
          바로 반영되지 않아요 — <b>운영팀 확인({BUSINESS_TYPE_REVIEW_TEXT})</b>{" "}
          후 적용돼요
        </li>
        <li>
          <b>확인 중에는 비사업자(2.2% 원천징수)로 정산이 계속</b>돼요
        </li>
        <li>
          승인되면 <b>다음 정산부터</b> 원천징수 없이{" "}
          <b>리워드 전액(부가세 포함)</b>을 지급받고,{" "}
          {issuesCashReceipt(taxType) ? (
            <>
              <b>공구를 진행한 브랜드 앞으로 지출증빙용 현금영수증</b>을
              발급해요
            </>
          ) : (
            <>
              <b>공구를 진행한 브랜드 앞으로 세금계산서</b>(세금계산서 발급 불가
              간이과세자는 <b>지출증빙용 현금영수증</b>)를 발행해요
            </>
          )}
        </li>
        <li>
          지금 계좌로 <b>계속 지급</b>돼요 — 사업자는{" "}
          <b>대표자명 또는 상호(사업자 명의) 계좌</b>를 권장해요
        </li>
      </CheckList>
      <p className="mt-3.5 text-[12px] leading-[1.7] text-sz-n-600 [&_b]:font-semibold [&_b]:text-sz-n-900">
        상호 · 대표자 · 업태는 <b>등록증으로 확인</b>하니 따로 입력하지 않아요.
      </p>
    </ModalShell>
  )
}

function ToIndividualForm(props: BusinessTypeChangeModalProps) {
  const { onClose, onSubmit, isSubmitting } = props
  const [front, setFront] = useState("")
  const [back, setBack] = useState("")
  const [closure, setClosure] = useState<UploadedDocument | null>(null)

  // 본인 인증한 생년월일과 비교(AK-42) — 다르면 칸 아래 안내 · [변경 요청] 비활성
  const { data: account } = useGetBasicInfoAccount(true)
  const isMismatch = isResidentBirthdayMismatch(
    front + back,
    account?.identity.birthday
  )

  const canSubmit =
    front.length === 6 && back.length === 7 && !isMismatch && !!closure

  const submit = () => {
    if (!closure) return
    onSubmit({
      targetType: "INDIVIDUAL",
      residentRegistrationNumber: `${front}-${back}`,
      evidenceFileUrl: closure.url,
      evidenceFileName: closure.name,
      evidenceFileSize: closure.size,
    })
  }

  return (
    <ModalShell
      isOpen
      title="비사업자로 변경할까요?"
      titleSize="lg"
      width={440}
      onClose={onClose}
      bodyClassName={BODY_CLASS}
      footer={
        <Footer
          onClose={onClose}
          canSubmit={canSubmit}
          isSubmitting={isSubmitting}
          onSubmit={submit}
        />
      }
    >
      <Field
        label="주민등록번호"
        required
        htmlFor="basic-info-rrn-front"
        error={isMismatch ? RESIDENT_NUMBER_BIRTHDAY_MESSAGE : undefined}
        hint="소득세법에 따라 원천징수 신고에만 써요. 암호화해 보관하고, 신고하는 브랜드에게만 전달해요."
      >
        <div className="flex items-center gap-2">
          <input
            id="basic-info-rrn-front"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="앞 6자리"
            maxLength={6}
            value={front}
            onChange={event => setFront(digitsOnly(event.target.value, 6))}
            className={inputClass(isMismatch, "flex-1 tabular-nums")}
          />
          <span className="text-sz-n-400">–</span>
          {/* 뒤 7자리는 화면에 남기지 않는다(성별 자리 포함 전부 마스킹 — 시안 rule 10.14 ②) */}
          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            aria-label="주민등록번호 뒤 7자리"
            placeholder="뒤 7자리"
            maxLength={7}
            value={back}
            onChange={event => setBack(digitsOnly(event.target.value, 7))}
            className={inputClass(isMismatch, "flex-1 tabular-nums")}
          />
        </div>
      </Field>
      <Field label="폐업사실증명원" required>
        <DocumentUpload
          emptyLabel="홈택스에서 발급한 폐업사실증명원을 올려주세요"
          value={closure}
          onChange={setClosure}
        />
      </Field>
      <CheckList>
        <li>
          바로 반영되지 않아요 — <b>운영팀 확인({BUSINESS_TYPE_REVIEW_TEXT})</b>{" "}
          후 적용돼요
        </li>
        <li>
          <b>확인 중에는 개인사업자로 정산이 계속</b>돼요 — 그 사이 확정된
          정산은 <b>세금계산서를 발행</b>해야 지급돼요(현금영수증은 입금된 날
          발급하고 5일 안에 파일을 올려요)
        </li>
        <li>
          승인되면 <b>다음 정산부터</b> SHOWROOMZ가 <b>2.2%를 원천징수</b>한 뒤
          입금해요
        </li>
        {/*
          시안 4번째 줄 「지금 계좌(상호)는 상호 명의라 … 실명 계좌로 변경해야 지급됩니다」는 뺐다 —
          서버는 상호 명의 계좌를 받지 않아(50 설계서 1-4) 지금 계좌의 예금주가 늘 본인 실명이다.
        */}
      </CheckList>
    </ModalShell>
  )
}
