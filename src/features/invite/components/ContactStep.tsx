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
import { InviteSheet } from "@/features/invite/components/InviteShell"
import { inviteButtonClass } from "@/features/invite/styles"
import type { InviteContactRequest } from "@/features/invite/types/invite"
import { withSubjectParticle } from "@/features/invite/utils/formatInvite"
import {
  contactErrors,
  formatPhone,
  stripAt,
} from "@/features/invite/utils/inviteContact"

type Field = keyof typeof contactErrors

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
  onSubmit: (contact: InviteContactRequest) => void
}) {
  const [values, setValues] = useState<Record<Field, string>>({
    name: "",
    phone: "",
    instagram: "",
  })
  /** 칸을 벗어난 때 틀려 있던 칸 */
  const [flagged, setFlagged] = useState<Partial<Record<Field, boolean>>>({})
  const [agreed, setAgreed] = useState<Record<string, boolean>>({})
  const [viewing, setViewing] = useState<"collect" | "provide" | null>(null)

  const errorOf = (field: Field) => contactErrors[field](values[field])
  const valid = (Object.keys(values) as Field[]).every(
    field => values[field].trim() !== "" && errorOf(field) === null
  )
  const ready = valid && !!agreed.collect && !!agreed.provide && !sending

  const change = (field: Field, value: string) => {
    setValues(prev => ({ ...prev, [field]: value }))
    if (contactErrors[field](value) === null) {
      setFlagged(prev => ({ ...prev, [field]: false }))
    }
  }

  const inputProps = (field: Field) => {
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
  const fieldProps = (field: Field, label: string) => ({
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
          if (!ready) return
          onSubmit({
            name: values.name.trim(),
            phone: values.phone.replace(/\D/g, ""),
            instagramHandle: stripAt(values.instagram),
            agreeCollect: true,
            agreeProvide: true,
          })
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
        <FormField {...fieldProps("instagram", "인스타그램 아이디")}>
          <input
            {...inputProps("instagram")}
            type="text"
            autoComplete="off"
            placeholder="@ 아이디"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            onChange={e => change("instagram", e.target.value)}
          />
        </FormField>

        <TermsAgreement
          hideAll
          terms={[
            {
              key: "collect",
              label: "개인정보 수집 및 이용 동의",
              onView: () => setViewing("collect"),
            },
            {
              key: "provide",
              label: `${brandName}에 개인정보 제공 동의`,
              onView: () => setViewing("provide"),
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

/** I6b 동의 내용 — [보기] */
function ConsentSheet(props: {
  kind: "collect" | "provide"
  brandName: string
  onClose: () => void
}) {
  const { kind, brandName, onClose } = props
  const rows =
    kind === "provide"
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
    <InviteSheet
      title={
        kind === "provide" ? "개인정보 제공 동의" : "개인정보 수집 및 이용 동의"
      }
      onDismiss={onClose}
    >
      <dl className="grid grid-cols-[76px_1fr] gap-x-2.5 gap-y-2 pt-1.5 text-[13.5px] leading-5">
        {rows.map(row => (
          <div key={row.label} className="contents">
            <dt className="text-sz-n-500">{row.label}</dt>
            <dd className="min-w-0 font-medium break-keep">{row.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3.5 mb-3.5 text-[12.5px] leading-[1.6] break-keep text-sz-n-600">
        동의하지 않을 수 있어요. 동의하지 않으면 연락처를 남길 수 없어요.
      </p>
      <button
        type="button"
        autoFocus
        onClick={onClose}
        className={inviteButtonClass("line")}
      >
        닫기
      </button>
    </InviteSheet>
  )
}
