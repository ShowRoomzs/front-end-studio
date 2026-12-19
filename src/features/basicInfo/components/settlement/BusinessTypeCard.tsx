import RejectReasonBox from "@/common/components/RejectReasonBox/RejectReasonBox"
import { Link } from "react-router-dom"

import StatusBadge from "@/common/components/StatusBadge/StatusBadge"
import {
  issuesCashReceipt,
  TAX_TYPE_LABEL,
  type TaxType,
} from "@/common/constants/taxType"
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
  RequestBox,
} from "@/features/basicInfo/components/parts"
import { buttonClass } from "@/features/basicInfo/components/styles"
import {
  BLOCKED_BY_BUSINESS_TYPE_REQUEST,
  BLOCKED_BY_TAX_TYPE_REQUEST,
  BUSINESS_TYPE_REVIEW_TEXT,
  OPERATOR_CHANNEL_PATH,
  TAX_TYPE_EVIDENCE_SHORT,
  TAX_TYPE_REVIEW_TEXT,
} from "@/features/basicInfo/constants/params"
import { isTaxTypeUiEnabled } from "@/features/basicInfo/services/basicInfoService"
import type {
  BusinessInfo,
  BusinessTypeChangeBanner,
  CreatorBusinessType,
  DocumentFile,
  PendingChangeRequestType,
  RejectReason,
  SettlementInfoResponse,
  TaxTypeChangeBanner,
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
import { taxTypeWithEvidence } from "@/features/basicInfo/utils/taxType"

interface BusinessTypeCardProps {
  settlement: SettlementInfoResponse
  onRequestChange: (target: CreatorBusinessType) => void
  onCancelRequest: (requestId: number) => void
  onAcknowledge: (requestId: number) => void
  /** [과세유형 변경 요청] · 반려 상자의 [다시 요청] → T11 모달 */
  onRequestTaxTypeChange: () => void
  onCancelTaxTypeRequest: (requestId: number) => void
  isCancelling: boolean
  isAcknowledging: boolean
  isCancellingTaxType: boolean
}

/**
 * 「사업자 여부」 카드(T1 · T4 · T4a · T5 · T9 · T9a · T10 · 12.10 T11 ~ T12b).
 *
 * 사업자 구분 확인 대기 · 반려 배너가 있으면 카드 본문이 그 상자가 된다(시안 T4 · T4a · T9 · T9a — 헤더 자물쇠 배지도 없다).
 * 과세유형 요청(T12 · T12a)은 사업자 정보 아래에 상자로 붙는다(행 · 안내는 그대로).
 *
 * 변경 요청은 한 번에 하나(12.10) — 사업자 여부 · 과세유형 중 하나가 확인 대기면 다른 쪽 [변경 요청]은
 * 비활성 + 버튼 바로 아래 이유 한 줄. 계좌 변경은 별개 절차라 여기서 막지 않는다(서버가 막는 사유는 그대로 싣는다).
 *
 * 과세유형은 서버에 아직 없어(1210) DEV 목업으로 그릴 때만 보인다(`isTaxTypeUiEnabled`) — 배포본은 12.09 화면 그대로.
 */
export default function BusinessTypeCard(props: BusinessTypeCardProps) {
  const {
    settlement,
    onRequestChange,
    onCancelRequest,
    onAcknowledge,
    onRequestTaxTypeChange,
    onCancelTaxTypeRequest,
    isCancelling,
    isAcknowledging,
    isCancellingTaxType,
  } = props
  const { businessType, business, actions } = settlement
  const change = settlement.businessTypeChange
  const showsRequest =
    change && (change.status === "PENDING" || change.status === "REJECTED")

  const taxUi = isTaxTypeUiEnabled()
  const currentTaxType =
    taxUi && businessType.value === "BUSINESS"
      ? (business?.taxType ?? null)
      : null
  const taxChange = currentTaxType ? (settlement.taxTypeChange ?? null) : null
  const taxRequestOpen =
    taxChange?.status === "PENDING" || taxChange?.status === "REJECTED"

  const pendingKind = pendingRequestKind(settlement, taxChange)
  const businessTypeBlockedReason =
    actions.businessTypeChangeBlockedReason ??
    (pendingKind === "TAX_TYPE" ? BLOCKED_BY_TAX_TYPE_REQUEST : null)
  /** [과세유형 변경 요청] — 사업자 · 과세유형 값이 있고 요청 상자가 없을 때 */
  const taxButton: ActionButton | null =
    currentTaxType && !taxRequestOpen
      ? {
          label: "과세유형 변경 요청",
          onClick: onRequestTaxTypeChange,
          blockedReason:
            pendingKind === "BUSINESS_TYPE"
              ? BLOCKED_BY_BUSINESS_TYPE_REQUEST
              : null,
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
          blockedReason: businessTypeBlockedReason,
        }

  return (
    <InfoCard
      title="사업자 여부"
      badge={
        showsRequest ? undefined : (
          <StatusBadge variant="neutral" hideDot>
            🔒 변경 시 운영자 확인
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
          {/* 비사업자 변경 확인 대기(T9) 중에도 과세유형 버튼 자리는 남겨 막힌 이유를 보인다 */}
          <ActionRow buttons={[taxButton]} className="mt-3.5" />
        </>
      ) : businessType.value === "INDIVIDUAL" ? (
        <>
          <Field label="구분">
            <ReadonlyInput value={businessType.label} lock="🔒" />
            <Hint>
              리워드는 <b>브랜드가 지급</b>하고 SHOWROOMZ가 위임받아 대신
              입금해요. 비사업자는 <b>3.3%</b>(사업소득 · 소득세 · 지방소득세)를
              원천징수한 뒤 입금돼요.
            </Hint>
            <Hint>
              {businessType.confirmedAt
                ? `${formatEventDate(businessType.confirmedAt)} 운영자 확인 · 개인사업자에서 변경되었습니다.`
                : "가입 · 온보딩에서 선택한 값입니다."}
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
            {business && (
              <>
                {currentTaxType && (
                  <TaxTypeRow business={business} taxType={currentTaxType} />
                )}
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
          <BusinessNote cashReceipt={issuesCashReceipt(currentTaxType)} />
          {taxChange?.status === "PENDING" && (
            <TaxTypePendingPanel
              change={taxChange}
              onCancel={() => onCancelTaxTypeRequest(taxChange.requestId)}
              isCancelling={isCancellingTaxType}
            />
          )}
          {taxChange?.status === "REJECTED" && (
            <TaxTypeRejectedBox
              change={taxChange}
              onRequestAgain={onRequestTaxTypeChange}
            />
          )}
          <ActionRow
            buttons={[taxButton, businessTypeButton]}
            className="mt-3.5"
          />
        </>
      )}
    </InfoCard>
  )
}

/**
 * 대기 중인 변경 요청 종류 — 서버가 내려 주면 그 값(1210 요청), 없으면 배너 상태로 센다.
 * 과세유형 배너는 DEV 목업으로 그릴 때만 본다(`taxChange`가 그때만 채워진다).
 */
function pendingRequestKind(
  settlement: SettlementInfoResponse,
  taxChange: TaxTypeChangeBanner | null
): PendingChangeRequestType | null {
  if (settlement.actions.pendingChangeRequestType) {
    return settlement.actions.pendingChangeRequestType
  }
  if (settlement.businessTypeChange?.status === "PENDING") {
    return "BUSINESS_TYPE"
  }
  return taxChange?.status === "PENDING" ? "TAX_TYPE" : null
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
          합니다. 발급 정보(브랜드 사업자등록번호 · 금액) 복사와 파일 올리기는{" "}
          <b>정산 관리</b>에서 공구별로 해요.
        </>
      ) : (
        <>
          원천징수 없이 <b>리워드 전액(부가세 포함)</b>을 지급받고, 대신{" "}
          <b>공구를 진행한 브랜드 앞으로 세금계산서를 발행</b>합니다. 발행
          정보(브랜드 · 공급가 · 부가세) 복사와 파일 올리기는 <b>정산 관리</b>
          에서 공구별로 해요.
        </>
      )}{" "}
      사업자등록번호 · 상호가 바뀌었다면{" "}
      <Link
        to={OPERATOR_CHANNEL_PATH}
        className="font-semibold text-sz-accent-600 hover:underline"
      >
        운영팀 채널
      </Link>
      로 요청해 주세요.
    </NoteBox>
  )
}

/** 과세유형 행(시안 T5 · T12b) — 「2026.09.09 운영팀 확인 · 세금계산서 발행」 */
function TaxTypeRow(props: { business: BusinessInfo; taxType: TaxType }) {
  const { business, taxType } = props
  const evidence = TAX_TYPE_EVIDENCE_SHORT[taxType]
  const verifiedAt = formatEventDate(business.taxTypeVerifiedAt)

  if (business.taxTypeStatus === "REJECTED") {
    return (
      <KvRow
        label="과세유형"
        subTone="warning"
        sub="운영팀 홈택스 확인에서 맞지 않았어요 — [과세유형 변경 요청]으로 다시 알려 주세요"
      >
        {TAX_TYPE_LABEL[taxType]}
      </KvRow>
    )
  }

  return (
    <KvRow
      label="과세유형"
      sub={
        business.taxTypeStatus === "PENDING"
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

/** T12 과세유형 변경 확인 대기 — T4와 같은 규격(정보색 · 요청 취소) + 제출한 근거 파일 */
function TaxTypePendingPanel(props: {
  change: TaxTypeChangeBanner
  onCancel: () => void
  isCancelling: boolean
}) {
  const { change, onCancel, isCancelling } = props

  return (
    <>
      <RequestBox
        className="mt-3.5"
        badge={<StatusBadge variant="info">확인 대기</StatusBadge>}
        title="과세유형 변경 요청 중"
        action={
          <button
            type="button"
            disabled={isCancelling}
            onClick={onCancel}
            className={buttonClass("secondary")}
          >
            요청 취소
          </button>
        }
      >
        요청일 <b>{formatEventDate(change.requestedAt)}</b> ·{" "}
        {TAX_TYPE_LABEL[change.fromTaxType]} →{" "}
        <b>{TAX_TYPE_LABEL[change.taxType]}</b>
        <br />
        운영팀이 <b>{TAX_TYPE_REVIEW_TEXT}</b> 홈택스에서 확인합니다 · 승인되면{" "}
        <b>다음 정산부터</b>{" "}
        <TaxTypeEffectText from={change.fromTaxType} to={change.taxType} />.
        <br />
        <b>
          확인이 끝날 때까지는 {taxTypeWithEvidence(change.fromTaxType)}로
          정산이 계속
        </b>
        됩니다.
      </RequestBox>
      {change.evidence && (
        <Field label="제출한 근거 파일" className="mt-3.5">
          <EvidenceBox doc={change.evidence} />
        </Field>
      )}
    </>
  )
}

/** T12a 과세유형 변경 반려 — 12.10 공통 반려 사유 상자 + [다시 요청](T11) */
function TaxTypeRejectedBox(props: {
  change: TaxTypeChangeBanner
  onRequestAgain: () => void
}) {
  const { change, onRequestAgain } = props

  return (
    <RejectReasonBox
      className="mt-3.5"
      title="과세유형 변경 요청이 반려되었어요"
      meta={`운영팀 · ${formatEventDateTime(change.processedAt) ?? "—"}`}
      footnote={
        <>
          정산은 지금처럼{" "}
          <b>{taxTypeWithEvidence(change.fromTaxType)}로 계속</b>
          돼요.
        </>
      }
      action={
        <button
          type="button"
          onClick={onRequestAgain}
          className={buttonClass("secondary")}
        >
          다시 요청
        </button>
      }
    >
      <RejectReasonText
        rejectReason={change.rejectReason}
        rejectReasonDetail={change.rejectReasonDetail}
      />
    </RejectReasonBox>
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
            className={buttonClass("secondary")}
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
  // 함께 낸 과세유형(1210) — 서버에 없어 DEV 목업에서만 채워진다
  const requestedTaxType = isTaxTypeUiEnabled()
    ? (change.taxType ?? null)
    : null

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
                className={buttonClass("secondary")}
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
              운영자가 <b>{BUSINESS_TYPE_REVIEW_TEXT}</b> 확인합니다 · 승인되면{" "}
              <b>다음 정산부터</b> 원천징수 없이 <b>리워드 전액(부가세 포함)</b>
              을 지급받고,{" "}
              {issuesCashReceipt(requestedTaxType) ? (
                <>
                  <b>공구를 진행한 브랜드 앞으로 지출증빙용 현금영수증</b>을
                  발급합니다.
                </>
              ) : (
                <>
                  <b>공구를 진행한 브랜드 앞으로 세금계산서</b>를 발행합니다.
                </>
              )}
              <br />
              <b>확인이 끝날 때까지는 비사업자(3.3% 원천징수)로 정산이 계속</b>
              됩니다 — 정산이 멈추지는 않습니다.
            </>
          ) : (
            <>
              요청일 <b>{formatEventDate(change.requestedAt)}</b> · 주민등록번호{" "}
              <b>{change.maskedResidentNumber ?? "—"}</b>
              <br />
              운영자가 <b>{BUSINESS_TYPE_REVIEW_TEXT}</b> 확인합니다 · 승인되면{" "}
              <b>다음 정산부터</b> SHOWROOMZ가 <b>3.3%를 원천징수</b>한 뒤
              입금합니다.
              <br />
              <b>확인이 끝날 때까지는 개인사업자로 정산이 계속</b>됩니다 — 그
              사이 확정된 정산은 세금계산서(간이과세자는 현금영수증)를 발행해야
              지급됩니다.
            </>
          )}
        </RequestBox>
      ) : (
        <RequestBox
          tone="warn"
          title={
            toBusiness
              ? "개인사업자 변경 요청이 반려되었습니다"
              : "비사업자 변경 요청이 반려되었습니다"
          }
          action={
            <button
              type="button"
              disabled={isAcknowledging}
              onClick={onAcknowledge}
              className={buttonClass("secondary")}
            >
              확인
            </button>
          }
        >
          반려일 <b>{formatEventDateTime(change.processedAt) ?? "—"}</b> ·
          운영자
          <br />
          사유 —{" "}
          <RejectReasonText
            rejectReason={change.rejectReason}
            rejectReasonDetail={change.rejectReasonDetail}
          />
          <br />
          {toBusiness ? (
            <>
              정산은 지금처럼 <b>비사업자(3.3% 원천징수)로 계속</b>됩니다.
            </>
          ) : (
            <>
              정산은 지금처럼 <b>개인사업자(세금계산서 발행)로 계속</b>됩니다.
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
              상호 · 대표자 · 업태는 <b>등록증으로 확인</b>합니다 — 따로
              입력받지 않습니다.
            </Hint>
          )}
        </Field>
      )}
    </>
  )
}

/** 정형 사유 라벨 + 상세(기타일 때 운영자 입력). 기타는 상세가 곧 사유다 */
function RejectReasonText(props: {
  rejectReason: RejectReason | null
  rejectReasonDetail: string | null
}) {
  const { rejectReason, rejectReasonDetail } = props
  if (rejectReason?.code === "OTHER" && rejectReasonDetail) {
    return <b>{rejectReasonDetail}</b>
  }
  return (
    <>
      <b>{rejectReason?.label ?? "—"}</b>
      {rejectReasonDetail && <> · {rejectReasonDetail}</>}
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
