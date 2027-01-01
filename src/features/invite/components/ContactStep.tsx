import { useState } from "react"

import {
  AuthActions,
  AuthHeading,
  AuthShell,
} from "@/common/components/Auth/AuthShell"
import {
  authButtonClass,
  authInputClass,
} from "@/common/components/Auth/authStyles"
import { FormField, RequiredMark } from "@/common/components/Auth/FormField"
import { TermsAgreement } from "@/common/components/Auth/TermsAgreement"
import { AlertModal, ModalButton } from "@/features/auth/components/AlertModal"
import type { ProposalInviteContactRequest } from "@/features/invite/types/invite"
import { withSubjectParticle } from "@/features/invite/utils/formatInvite"
import {
  contactErrors,
  contactRequestOf,
  formatPhone,
  type ContactField,
  type ContactValues,
} from "@/features/invite/utils/inviteContact"

type ConsentKey = "privacy" | "thirdParty"

const CONTACT_ITEMS = "이름, 휴대폰 번호, 인스타그램 아이디"

/**
 * I6 · I6d 연락처 — 공구 전용 링크 제안을 로그인하지 않고 수락한다. 번호 인증은 없다.
 * 틀린 칸은 칸을 벗어날 때 알리고, 맞게 고치면 바로 지운다. 빈 칸에는 알리지 않는다.
 */
export function ContactStep({
  banner,
  brandName,
  sending,
  onPrev,
  onSubmit,
}: {
  banner: React.ReactNode
  brandName: string
  sending: boolean
  onPrev: () => void
  onSubmit: (contact: ProposalInviteContactRequest) => void
}) {
  const [values, setValues] = useState<ContactValues>({
    name: "",
    phone: "",
    instagramId: "",
  })
  /** 칸을 벗어난 때 틀려 있던 칸 */
  const [flagged, setFlagged] = useState<
    Partial<Record<ContactField, boolean>>
  >({})
  const [agreed, setAgreed] = useState<Record<string, boolean>>({})
  const [viewing, setViewing] = useState<ConsentKey | null>(null)

  const errorOf = (field: ContactField) => contactErrors[field](values[field])
  const valid = (Object.keys(values) as ContactField[]).every(
    field => values[field].trim() !== "" && errorOf(field) === null
  )
  const ready = valid && !!agreed.privacy && !!agreed.thirdParty && !sending

  const change = (field: ContactField, value: string) => {
    setValues(prev => ({ ...prev, [field]: value }))
    if (contactErrors[field](value) === null) {
      setFlagged(prev => ({ ...prev, [field]: false }))
    }
  }

  const inputProps = (field: ContactField) => {
    const hasError = !!flagged[field] && errorOf(field) !== null
    return {
      id: `contact-${field}`,
      value: values[field],
      disabled: sending,
      "aria-invalid": hasError,
      className: authInputClass(hasError),
      onBlur: () =>
        setFlagged(prev => ({ ...prev, [field]: errorOf(field) !== null })),
    }
  }
  const fieldProps = (field: ContactField, label: string) => ({
    htmlFor: `contact-${field}`,
    label: (
      <>
        {label}
        <RequiredMark />
      </>
    ),
    error: errorOf(field) ?? undefined,
    showError: !!flagged[field],
  })

  return (
    <AuthShell variant="form" mobile>
      {banner}
      <form
        noValidate
        onSubmit={event => {
          event.preventDefault()
          if (ready) onSubmit(contactRequestOf(values))
        }}
      >
        <AuthHeading
          title="연락처를 남겨 주세요"
          lead={`${withSubjectParticle(brandName)} 직접 연락해요.`}
        />
        <div className="-mt-1.5">
          <FormField {...fieldProps("name", "이름")}>
            <input
              {...inputProps("name")}
              type="text"
              autoComplete="name"
              maxLength={30}
              placeholder="이름"
              onChange={e => change("name", e.target.value)}
            />
          </FormField>
        </div>
        <FormField {...fieldProps("phone", "휴대폰 번호")}>
          <input
            {...inputProps("phone")}
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="010-0000-0000"
            onChange={e => change("phone", formatPhone(e.target.value))}
          />
        </FormField>
        <FormField {...fieldProps("instagramId", "인스타그램 아이디")}>
          <input
            {...inputProps("instagramId")}
            type="text"
            autoComplete="off"
            placeholder="@ 아이디"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            onChange={e => change("instagramId", e.target.value)}
          />
        </FormField>

        <TermsAgreement
          hideAll
          terms={[
            {
              key: "privacy",
              label: "개인정보 수집 및 이용 동의",
              onView: () => setViewing("privacy"),
            },
            {
              key: "thirdParty",
              label: `${brandName}에 개인정보 제공 동의`,
              onView: () => setViewing("thirdParty"),
            },
          ]}
          checked={agreed}
          onChange={setAgreed}
        />

        <AuthActions>
          <button
            type="button"
            onClick={onPrev}
            className={authButtonClass("line", "w-28 shrink-0")}
          >
            이전
          </button>
          <button
            type="submit"
            disabled={!ready}
            className={authButtonClass("primary", "flex-1")}
          >
            수락하기
          </button>
        </AuthActions>
      </form>

      {viewing && (
        <ConsentSheet
          kind={viewing}
          brandName={brandName}
          onClose={() => setViewing(null)}
        />
      )}
    </AuthShell>
  )
}

/**
 * I6b 동의 내용 — [보기]. 목적 · 항목 · 기간은 개인정보 처리방침(2027.1.11 시행) 1 · 3 · 5 · 6장과 같아야 한다.
 * 글을 바꾸면 서버의 동의 글 판 번호(`contactConsentVersion`)도 올린다.
 */
function ConsentSheet(props: {
  kind: ConsentKey
  brandName: string
  onClose: () => void
}) {
  const { kind, brandName, onClose } = props
  const isProvide = kind === "thirdParty"
  const rows = isProvide
    ? [
        { label: "받는 곳", value: brandName },
        { label: "목적", value: "공동구매 제안 관련 연락" },
        { label: "항목", value: CONTACT_ITEMS },
        { label: "기간", value: "제공한 날부터 6개월" },
      ]
    : [
        { label: "목적", value: "공동구매 제안 수락 접수와 브랜드 전달" },
        { label: "항목", value: CONTACT_ITEMS },
        { label: "기간", value: "수집한 날부터 6개월" },
      ]
  return (
    <AlertModal
      sheet
      title={isProvide ? "개인정보 제공 동의" : "개인정보 수집 및 이용 동의"}
      actions={
        <ModalButton variant="line" onClick={onClose}>
          닫기
        </ModalButton>
      }
    >
      <dl className="mt-3 mb-3.5 grid grid-cols-[76px_1fr] gap-x-2.5 gap-y-[7px] leading-normal">
        {rows.map(row => (
          <div key={row.label} className="contents">
            <dt className="text-sz-n-500">{row.label}</dt>
            <dd className="min-w-0 font-medium text-sz-n-900">{row.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-[13px]">
        동의하지 않을 수 있어요. 동의하지 않으면 연락처를 남길 수 없어요.
      </p>
    </AlertModal>
  )
}
