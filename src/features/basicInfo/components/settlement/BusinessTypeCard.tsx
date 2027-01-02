import { Link } from "react-router-dom"

import StatusBadge from "@/common/components/StatusBadge/StatusBadge"
import {
  issuesCashReceipt,
  TAX_TYPE_LABEL,
  type TaxType,
} from "@/common/constants/taxType"
import { operatorChannelPath } from "@/common/utils/operatorRequest"
import {
  BlockedReason,
  Field,
  FileBox,
  Hint,
  InfoCard,
  KvList,
  KvRow,
  NoteBox,
  ReadonlyInput,
  RejectReasonText,
  RequestBox,
} from "@/features/basicInfo/components/parts"
import { buttonClass } from "@/features/basicInfo/components/styles"
import {
  BUSINESS_TYPE_REVIEW_TEXT,
  TAX_TYPE_EVIDENCE_SHORT,
  TAX_TYPE_REVIEW_TEXT,
} from "@/features/basicInfo/constants/params"
import type {
  BusinessTypeChangeBanner,
  CreatorBusinessType,
  DocumentFile,
  SettlementInfoResponse,
  TaxTypeInfo,
} from "@/features/basicInfo/types"
import {
  documentMetaText,
  documentSubText,
  fileBadge,
  fileNameFromUrl,
  formatEventDate,
  formatEventDateTime,
} from "@/features/basicInfo/utils/format"
import TaxTypeEffectText from "@/features/basicInfo/components/TaxTypeEffectText"
import {
  splitProfileChange,
  taxTypeInSentence,
  taxTypeLabel,
  taxTypeWithEvidence,
  UNSET_TAX_TYPE_FALLBACK,
} from "@/features/basicInfo/utils/taxType"

interface BusinessTypeCardProps {
  settlement: SettlementInfoResponse
  onRequestChange: (target: CreatorBusinessType) => void
  /** 사업자 여부 · 과세유형 [요청 취소] — 서버 API가 같다 */
  onCancelRequest: (requestId: number) => void
  onAcknowledge: (requestId: number) => void
  /** [과세유형 변경 요청] · 반려 상자의 [다시 요청] → T11 모달 */
  onRequestTaxTypeChange: () => void
  isCancelling: boolean
  isAcknowledging: boolean
}

/**
 * 「사업자 여부」 카드(T1 · T4 · T4a · T5 · T9 · T9a · T10 · 12.10 T11 ~ T12b).
 *
 * 사업자 구분 확인 대기 · 반려 배너가 있으면 카드 본문이 그 상자가 된다(시안 T4 · T4a · T9 · T9a — 헤더 자물쇠 배지도 없다).
 * 과세유형 요청(T12 · T12a)은 사업자 정보 아래에 상자로 붙는다(행 · 안내는 그대로).
 *
 * 변경 요청은 한 번에 하나(12.10) — 확인 대기 · 반려 안내가 떠 있는 동안에는 두 [변경 요청] 버튼이 없다(T9 · T9a · T12 · T12a).
 * 그 밖에 서버가 막으면 비활성 + 버튼 바로 아래 이유 한 줄(`actions.*BlockedReason`). 계좌 변경과는 병행할 수 있다.
 */
export default function BusinessTypeCard(props: BusinessTypeCardProps) {
  const {
    settlement,
    onRequestChange,
    onCancelRequest,
    onAcknowledge,
    onRequestTaxTypeChange,
    isCancelling,
    isAcknowledging,
  } = props
  const { businessType, business, actions } = settlement
  const { businessTypeChange: change, taxTypeChange } =
    splitProfileChange(settlement)
  const showsRequest =
    change && (change.status === "PENDING" || change.status === "REJECTED")

  const isBusiness = businessType.value === "BUSINESS"
  const taxInfo = isBusiness ? settlement.taxType : null
  const currentTaxType = taxInfo?.value ?? null
  const taxChange = isBusiness ? taxTypeChange : null
  const taxRequestOpen =
    taxChange?.status === "PENDING" || taxChange?.status === "REJECTED"

  /** [과세유형 변경 요청] — 서버가 REQUEST를 줄 때(사업자 · 열린 요청 없음) */
  const taxButton: ActionButton | null =
    actions.taxTypeChange === "REQUEST"
      ? {
          label: "과세유형 변경 요청",
          onClick: onRequestTaxTypeChange,
          blockedReason: actions.taxTypeChangeBlockedReason,
        }
      : null
  const businessTypeButton: ActionButton | null =
    actions.businessTypeChange === "CANCEL"
      ? null
      : {
          label:
            actions.businessTypeChange === "REQUEST_TO_BUSINESS"
              ? "개인사업자로 변경 요청"
              : "비사업자로 변경 요청",
          onClick: () =>
            onRequestChange(
              actions.businessTypeChange === "REQUEST_TO_BUSINESS"
                ? "BUSINESS"
                : "INDIVIDUAL"
            ),
          blockedReason: actions.businessTypeChangeBlockedReason,
        }

  return (
    <InfoCard
      title="사업자 여부"
      badge={
        showsRequest ? undefined : (
          <StatusBadge variant="neutral" hideDot>
            변경 시 운영팀 확인
          </StatusBadge>
        )
      }
    >
      {showsRequest ? (
        <>
          <ChangeRequestPanel
            change={change}
            canCancel={actions.businessTypeChange === "CANCEL"}
            onCancel={() => onCancelRequest(change.requestId)}
            onAcknowledge={() => onAcknowledge(change.requestId)}
            isCancelling={isCancelling}
            isAcknowledging={isAcknowledging}
          />
        </>
      ) : businessType.value === "INDIVIDUAL" ? (
        <>
          <Field label="구분">
            <ReadonlyInput value={businessType.label} />
            <Hint>
              리워드는 <b>브랜드가 지급</b>하고 SHOWROOMZ가 위임받아 대신
              입금해요. 비사업자는 <b>2.2%</b>(사업소득 · 소득세 · 지방소득세)를
              원천징수한 뒤 입금돼요.
            </Hint>
            <Hint>
              {businessType.confirmedAt
                ? `${formatEventDate(businessType.confirmedAt)} 운영팀 확인 · 개인사업자에서 변경됐어요.`
                : "가입 · 온보딩에서 선택한 값이에요."}
            </Hint>
          </Field>
          <ActionRow buttons={[businessTypeButton]} />
        </>
      ) : (
        <>
          <KvList>
            <KvRow
              label="구분"
              sub={
                businessType.confirmedAt
                  ? `${formatEventDate(businessType.confirmedAt)} 확인 완료`
                  : undefined
              }
            >
              {businessType.label}
            </KvRow>
            {taxInfo && <TaxTypeRow taxInfo={taxInfo} />}
            {business && (
              <>
                <KvRow label="사업자등록번호" tabular>
                  {business.registrationNumber}
                </KvRow>
                {business.license && (
                  <KvRow
                    label="사업자등록증"
                    sub={documentSubText(business.license)}
                  >
                    제출 완료
                  </KvRow>
                )}
              </>
            )}
          </KvList>
          <BusinessNote
            cashReceipt={taxInfo?.evidenceType === "CASH_RECEIPT"}
          />
          {taxChange?.status === "PENDING" && (
            <TaxTypePendingPanel
              change={taxChange}
              currentTaxType={currentTaxType}
              canCancel={actions.taxTypeChange === "CANCEL"}
              onCancel={() => onCancelRequest(taxChange.requestId)}
              isCancelling={isCancelling}
            />
          )}
          {taxChange?.status === "REJECTED" && (
            <TaxTypeRejectedBox
              change={taxChange}
              currentTaxType={currentTaxType}
              onAcknowledge={() => onAcknowledge(taxChange.requestId)}
              isAcknowledging={isAcknowledging}
            />
          )}
          {/* 과세유형 요청을 확인하는 중(T12)이거나 반려 안내를 [확인]하기 전(T12a)에는 변경 버튼이 없다 */}
          {!taxRequestOpen && (
            <ActionRow
              buttons={[taxButton, businessTypeButton]}
              className="mt-3.5"
            />
          )}
        </>
      )}
    </InfoCard>
  )
}

/** 사업자 안내(시안 T5 · T12b) — 사업자등록번호 · 상호 변경은 버튼 없이 운영팀 채널로(12.10) */
function BusinessNote(props: { cashReceipt: boolean }) {
  return (
    <NoteBox>
      {props.cashReceipt ? (
        <>
          원천징수 없이 <b>리워드 전액</b>을 지급받고, 대신{" "}
          <b>
            공구를 진행한 브랜드 사업자등록번호로 지출증빙용 현금영수증을 발급
          </b>
          해요. 발급 정보(브랜드 사업자등록번호 · 금액) 복사와 파일 올리기는{" "}
          <b>정산 관리</b>에서 공구별로 해요.
        </>
      ) : (
        <>
          원천징수 없이 <b>리워드 전액(부가세 포함)</b>을 지급받고, 대신{" "}
          <b>공구를 진행한 브랜드 앞으로 세금계산서를 발행</b>해요. 발행
          정보(브랜드 · 공급가 · 부가세) 복사와 파일 올리기는 <b>정산 관리</b>
          에서 공구별로 해요.
        </>
      )}{" "}
      사업자등록번호 · 상호가 바뀌었다면{" "}
      {/* 시안 T5 — 본문과 같은 검정 굵은 글씨. 눌러 갈 수 있는 것은 그대로 */}
      <Link
        to={operatorChannelPath("BUSINESS_INFO_CHANGE")}
        className="font-semibold text-sz-n-900 hover:underline"
      >
        운영팀 채널
      </Link>
      로 알려 주세요.
    </NoteBox>
  )
}

/**
 * 과세유형 행(시안 T5 · T12b) — 「2026.09.09 운영팀 확인 · 세금계산서 발행」.
 * 12.10 이전 가입 사업자는 값이 없다(null) — 서버는 일반과세자로 보고 세금계산서로 정산하므로 그 증빙을 함께 적는다.
 */
function TaxTypeRow(props: { taxInfo: TaxTypeInfo }) {
  const { taxInfo } = props
  const taxType = taxInfo.value
  const evidence = TAX_TYPE_EVIDENCE_SHORT[taxType ?? UNSET_TAX_TYPE_FALLBACK]

  if (!taxType) {
    return (
      <KvRow
        label="과세유형"
        sub={`지금은 ${evidence}로 정산돼요 — [과세유형 변경 요청]으로 알려 주세요`}
      >
        미등록
      </KvRow>
    )
  }

  if (taxInfo.status === "REJECTED") {
    return (
      <KvRow
        label="과세유형"
        subTone="warning"
        sub={`운영팀 홈택스 확인에서 맞지 않았어요${
          taxInfo.rejectNote ? ` · ${taxInfo.rejectNote}` : ""
        } — [과세유형 변경 요청]으로 다시 알려 주세요`}
      >
        {TAX_TYPE_LABEL[taxType]}
      </KvRow>
    )
  }

  const verifiedAt = formatEventDate(taxInfo.verifiedAt)
  return (
    <KvRow
      label="과세유형"
      sub={
        taxInfo.status === "PENDING"
          ? `운영팀 확인 중 · ${evidence}`
          : [verifiedAt && `${verifiedAt} 운영팀 확인`, evidence]
              .filter(Boolean)
              .join(" · ")
      }
    >
      {TAX_TYPE_LABEL[taxType]}
    </KvRow>
  )
}

/**
 * T12 과세유형 변경 확인 대기 — T4와 같은 규격(정보색 · 요청 취소) + 제출한 근거 파일.
 * 서버 배너에는 요청 값(`requestedTaxType`)만 있고, 확인 중에는 `taxType.value`가 아직 지금 값이라 그것을 「이전」으로 쓴다.
 */
function TaxTypePendingPanel(props: {
  change: BusinessTypeChangeBanner
  currentTaxType: TaxType | null
  canCancel: boolean
  onCancel: () => void
  isCancelling: boolean
}) {
  const { change, currentTaxType, canCancel, onCancel, isCancelling } = props
  const requested = change.requestedTaxType

  return (
    <>
      <RequestBox
        className="mt-3.5"
        badge={<StatusBadge variant="info">확인 대기</StatusBadge>}
        title="과세유형 변경 요청 중"
        action={
          canCancel && (
            <button
              type="button"
              disabled={isCancelling}
              onClick={onCancel}
              className={buttonClass("secondary", undefined, "sm")}
            >
              요청 취소
            </button>
          )
        }
      >
        요청일 <b>{formatEventDate(change.requestedAt)}</b> ·{" "}
        {taxTypeLabel(currentTaxType)} → <b>{taxTypeInSentence(requested)}</b>
        <br />
        운영팀이 <b>{TAX_TYPE_REVIEW_TEXT}</b> 홈택스에서 확인해요 · 승인되면{" "}
        <b>다음 정산부터</b>{" "}
        {requested ? (
          <TaxTypeEffectText from={currentTaxType} to={requested} brief />
        ) : (
          "새 과세유형이 적용돼요"
        )}
        .
        <br />
        <b>
          확인이 완료될 때까지는 {taxTypeWithEvidence(currentTaxType)}로 정산이
          계속
        </b>
        돼요.
        <br />
        확인이 완료될 때까지 다른 변경 요청(사업자 여부)은 할 수 없어요.
      </RequestBox>
      {change.evidence && (
        <Field label="제출한 근거 파일" className="mt-3.5">
          <EvidenceBox doc={change.evidence} />
        </Field>
      )}
    </>
  )
}

/** T12a 과세유형 변경 반려 — 안내 + [확인](닫으면 [과세유형 변경 요청]이 다시 나온다). 반려되면 지금 값 그대로다 */
function TaxTypeRejectedBox(props: {
  change: BusinessTypeChangeBanner
  currentTaxType: TaxType | null
  onAcknowledge: () => void
  isAcknowledging: boolean
}) {
  const { change, currentTaxType, onAcknowledge, isAcknowledging } = props

  return (
    <RequestBox
      tone="warn"
      className="mt-3.5"
      title="과세유형 변경 요청이 반려됐어요"
      action={
        <button
          type="button"
          disabled={isAcknowledging}
          onClick={onAcknowledge}
          className={buttonClass("secondary", undefined, "sm")}
        >
          확인
        </button>
      }
    >
      반려일 <b>{formatEventDateTime(change.processedAt) ?? "—"}</b> · 운영팀
      <br />
      사유 —{" "}
      <RejectReasonText
        rejectReason={change.rejectReason}
        rejectReasonDetail={change.rejectReasonDetail}
      />
      <br />
      정산은 지금처럼 <b>{taxTypeWithEvidence(currentTaxType)}로 계속</b>돼요.
    </RequestBox>
  )
}

interface ActionButton {
  label: string
  onClick: () => void
  /** 막힌 이유 — 있으면 비활성 + 버튼 줄 바로 아래 한 줄 */
  blockedReason: string | null
}

/** 오른쪽 정렬 버튼 줄 + 막힌 이유(12.10 「막힌 버튼 + 이유 한 줄」). 버튼이 없으면 그리지 않는다 */
function ActionRow(props: {
  buttons: Array<ActionButton | null>
  className?: string
}) {
  const buttons = props.buttons.filter(
    (button): button is ActionButton => !!button
  )
  if (buttons.length === 0) return null
  const reasons = [
    ...new Set(buttons.map(button => button.blockedReason).filter(Boolean)),
  ]

  return (
    <div className={props.className}>
      <div className="flex justify-end gap-2">
        {buttons.map(button => (
          <button
            key={button.label}
            type="button"
            disabled={!!button.blockedReason}
            onClick={button.onClick}
            className={buttonClass("secondary", undefined, "sm")}
          >
            {button.label}
          </button>
        ))}
      </div>
      {reasons.map(reason => (
        <BlockedReason key={reason}>{reason}</BlockedReason>
      ))}
    </div>
  )
}

/** 확인 대기(T4 · T9 · 정보) · 반려(T4a · T9a · 경고) 상자 + 제출한 증빙 */
function ChangeRequestPanel(props: {
  change: BusinessTypeChangeBanner
  canCancel: boolean
  onCancel: () => void
  onAcknowledge: () => void
  isCancelling: boolean
  isAcknowledging: boolean
}) {
  const {
    change,
    canCancel,
    onCancel,
    onAcknowledge,
    isCancelling,
    isAcknowledging,
  } = props
  const toBusiness = change.type === "TO_BUSINESS"
  const evidenceLabel = toBusiness ? "사업자등록증" : "폐업사실증명원"
  // 함께 낸 과세유형(12.10) — TO_BUSINESS 요청에만 있다
  const requestedTaxType = change.requestedTaxType

  return (
    <>
      {change.status === "PENDING" ? (
        <RequestBox
          badge={<StatusBadge variant="info">확인 대기</StatusBadge>}
          title={
            toBusiness ? "개인사업자 변경 요청 중" : "비사업자 변경 요청 중"
          }
          action={
            canCancel && (
              <button
                type="button"
                disabled={isCancelling}
                onClick={onCancel}
                className={buttonClass("secondary", undefined, "sm")}
              >
                요청 취소
              </button>
            )
          }
        >
          {toBusiness ? (
            <>
              요청일 <b>{formatEventDate(change.requestedAt)}</b> ·
              사업자등록번호 <b>{change.businessRegistrationNumber ?? "—"}</b>
              {requestedTaxType && (
                <>
                  {" "}
                  · 과세유형 <b>{TAX_TYPE_LABEL[requestedTaxType]}</b>
                </>
              )}
              <br />
              운영팀이 <b>{BUSINESS_TYPE_REVIEW_TEXT}</b> 확인해요 · 승인되면{" "}
              <b>다음 정산부터</b> 원천징수 없이 <b>리워드 전액(부가세 포함)</b>
              을 지급받고,{" "}
              {issuesCashReceipt(requestedTaxType) ? (
                <>
                  <b>공구를 진행한 브랜드 앞으로 지출증빙용 현금영수증</b>을
                  발급해요.
                </>
              ) : (
                <>
                  <b>공구를 진행한 브랜드 앞으로 세금계산서</b>를 발행해요.
                </>
              )}
              <br />
              <b>
                확인이 완료될 때까지는 비사업자(2.2% 원천징수)로 정산이 계속
              </b>
              돼요 — 정산이 멈추지는 않아요.
            </>
          ) : (
            <>
              요청일 <b>{formatEventDate(change.requestedAt)}</b> · 주민등록번호{" "}
              <b>{change.maskedResidentNumber ?? "—"}</b>
              <br />
              운영팀이 <b>{BUSINESS_TYPE_REVIEW_TEXT}</b> 확인해요 · 승인되면{" "}
              <b>다음 정산부터</b> SHOWROOMZ가 <b>2.2%를 원천징수</b>한 뒤
              입금해요.
              <br />
              <b>확인이 완료될 때까지는 개인사업자로 정산이 계속</b>돼요 — 그
              사이 확정된 정산은 세금계산서를 발행해야 지급돼요(현금영수증은
              입금된 날 발급하고 5일 안에 파일을 올려요).
            </>
          )}
        </RequestBox>
      ) : (
        <RequestBox
          tone="warn"
          title={
            toBusiness
              ? "개인사업자 변경 요청이 반려됐어요"
              : "비사업자 변경 요청이 반려됐어요"
          }
          action={
            <button
              type="button"
              disabled={isAcknowledging}
              onClick={onAcknowledge}
              className={buttonClass("secondary", undefined, "sm")}
            >
              확인
            </button>
          }
        >
          반려일 <b>{formatEventDateTime(change.processedAt) ?? "—"}</b> ·
          운영팀
          <br />
          사유 —{" "}
          <RejectReasonText
            rejectReason={change.rejectReason}
            rejectReasonDetail={change.rejectReasonDetail}
          />
          <br />
          {toBusiness ? (
            <>
              정산은 지금처럼 <b>비사업자(2.2% 원천징수)로 계속</b>돼요.
            </>
          ) : (
            <>
              정산은 지금처럼 <b>개인사업자(세금계산서 발행)로 계속</b>돼요.
            </>
          )}
        </RequestBox>
      )}

      {change.evidence && (
        <Field
          label={`${change.status === "PENDING" ? "제출한" : "반려된"} ${evidenceLabel}`}
          className="mt-3.5"
        >
          <EvidenceBox doc={change.evidence} />
          {toBusiness && (
            <Hint>
              상호 · 대표자 · 업태는 <b>등록증으로 확인</b>해요 — 따로 입력받지
              않아요.
            </Hint>
          )}
        </Field>
      )}
    </>
  )
}

function EvidenceBox(props: { doc: DocumentFile }) {
  const { doc } = props
  const name = doc.fileName ?? fileNameFromUrl(doc.url) ?? "제출 완료"

  return (
    <FileBox
      badge={fileBadge(doc.fileName ?? fileNameFromUrl(doc.url))}
      name={name}
      meta={documentMetaText(doc)}
    />
  )
}
