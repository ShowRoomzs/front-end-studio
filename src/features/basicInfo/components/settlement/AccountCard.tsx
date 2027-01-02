import { useAccountStatus } from "@/features/home/hooks/useAccountStatus"
import StatusBadge from "@/common/components/StatusBadge/StatusBadge"
import {
  BlockedReason,
  InfoCard,
  KvList,
  KvRow,
  NoteBox,
  RejectReasonText,
  RequestBox,
} from "@/features/basicInfo/components/parts"
import { buttonClass } from "@/features/basicInfo/components/styles"
import { useLatestPayoutDueDate } from "@/features/basicInfo/hooks/useLatestPayoutDueDate"
import {
  ACCOUNT_VERIFICATION_LABEL,
  VERIFICATION_TONE_VARIANT,
} from "@/features/basicInfo/constants/params"
import type {
  AccountChangeLock,
  AccountChangeRejection,
  AccountInfo,
  PendingAccountChange,
  SettlementInfoResponse,
} from "@/features/basicInfo/types"
import { splitProfileChange } from "@/features/basicInfo/utils/taxType"
import {
  documentSubText,
  formatEventDate,
  formatEventDateTime,
  formatMonthDay,
  formatWon,
} from "@/features/basicInfo/utils/format"
import { cn } from "@/lib/utils"

interface AccountCardProps {
  settlement: SettlementInfoResponse
  onStartChange: () => void
  onCancelChange: () => void
  isCancelling: boolean
  /** 반려 안내 [확인] */
  onAcknowledge: (requestId: number) => void
  isAcknowledging: boolean
}

/**
 * 「정산 계좌」 카드 — 읽기 전용 + [계좌 변경](T1 · T5 · T10), 변경 확인 중(T2a · 기-22),
 * 12.10 계좌 변경 막힘(T2b · 지급 예정 금액 입금 전) · 계좌 변경 반려(T2c · 반려 안내 + [확인]).
 *
 * 확인이 끝난 값은 편집 필드가 아니다 — 바꾸려면 통장 사본을 다시 내고 운영자 확인을 거친다.
 * 확인 중에는 기존 계좌를 지우지 않고 새 계좌를 「확인 중」으로 따로 보인다(어느 계좌가 유효한지 헷갈리지 않게).
 */
export default function AccountCard(props: AccountCardProps) {
  const {
    settlement,
    onStartChange,
    onCancelChange,
    isCancelling,
    onAcknowledge,
    isAcknowledging,
  } = props
  const { account, pendingAccountChange } = settlement

  if (pendingAccountChange) {
    return (
      <InfoCard
        title="정산 계좌"
        badge={<StatusBadge variant="info">변경 확인 중</StatusBadge>}
      >
        <PendingChangeView
          account={account}
          pending={pendingAccountChange}
          onCancel={onCancelChange}
          isCancelling={isCancelling}
        />
      </InfoCard>
    )
  }

  const { verification } = account
  const rejected = settlement.accountChangeRejection

  return (
    <InfoCard
      title="정산 계좌"
      badge={
        <StatusBadge variant={VERIFICATION_TONE_VARIANT[verification.tone]}>
          {ACCOUNT_VERIFICATION_LABEL[verification.status] ??
            verification.label}
        </StatusBadge>
      }
    >
      {rejected ? (
        <RejectedChangeView
          account={account}
          rejected={rejected}
          onAcknowledge={() => onAcknowledge(rejected.requestId)}
          isAcknowledging={isAcknowledging}
        />
      ) : (
        <ConfirmedAccountView
          settlement={settlement}
          onStartChange={onStartChange}
        />
      )}
    </InfoCard>
  )
}

/** 확인된 계좌(T1 · T2b · T5 · T10) — 읽기 전용 줄 + 아래쪽 버튼 · 안내 */
function ConfirmedAccountView(props: {
  settlement: SettlementInfoResponse
  onStartChange: () => void
}) {
  const { settlement, onStartChange } = props
  const { account } = settlement
  const { verification } = account

  return (
    <>
      <KvList>
        <KvRow label="은행">{account.bankName}</KvRow>
        <KvRow label="계좌번호" tabular>
          {account.accountNumber}
        </KvRow>
        <KvRow
          label="예금주"
          sub={holderSubText(account)}
          subTone={
            verification.status === "CHANGE_REQUIRED" ? "warning" : "default"
          }
        >
          {account.holderName}
        </KvRow>
        {account.bankbook && (
          <KvRow label="통장 사본" sub={documentSubText(account.bankbook)}>
            제출 완료
          </KvRow>
        )}
        {verification.status === "FAILED" && verification.failReason && (
          <KvRow label="확인 결과" subTone="warning">
            <span className="text-sz-warning-text">
              {verification.failReason}
            </span>
          </KvRow>
        )}
        {verification.verifiedAt && (
          <KvRow label="확인일" tabular>
            {formatEventDate(verification.verifiedAt)}
          </KvRow>
        )}
      </KvList>
      <AccountFooter settlement={settlement} onStartChange={onStartChange} />
    </>
  )
}

/** 예금주 보조문 — 예금주는 본인 인증 실명 고정이라 입력받지 않는다 */
function holderSubText(account: AccountInfo) {
  if (account.verification.status === "CHANGE_REQUIRED") {
    return "상호 명의 · 비사업자는 본인 실명 계좌만 가능"
  }
  if (account.holderRule === "REAL_NAME_OR_COMPANY") {
    // 12.10 — 사업자 전환 후 계좌 명의는 막지 않고 안내만
    return "본인 명의 · 사업자는 대표자명 또는 상호(사업자 명의) 계좌를 권장해요"
  }
  return account.verification.status === "VERIFIED"
    ? "본인 명의 · 운영팀 확인"
    : "본인 명의"
}

/**
 * T2b 이유 한 줄 — 시안 「지급 예정 1건(99,505원)이 09.09에 입금된 뒤 바꿀 수 있어요」.
 * 서버 날짜는 가장 이른 입금 예정일뿐이라 여러 건이면 정산 목록에서 고른 가장 늦은 입금일(`latestDueDate`)로
 * 「MM.DD까지 입금된 뒤」라 쓴다. 그 날을 모르면 「입금이 끝난 뒤 · 첫 입금 예정」(입금 뒤 저절로 풀린다).
 */
function lockReasonText(lock: AccountChangeLock, latestDueDate: string | null) {
  const date = formatMonthDay(lock.earliestDueDate)
  const head = `지급 예정 ${lock.payoutCount}건(${formatWon(lock.payoutAmount)})`
  if (lock.payoutCount <= 1) {
    return (
      <>
        {head}이 <b>{date ? `${date}에 ` : ""}입금된 뒤</b> 바꿀 수 있어요
      </>
    )
  }
  const latest = formatMonthDay(latestDueDate)
  if (latest) {
    return (
      <>
        {head}이 <b>{latest}까지 입금된 뒤</b> 바꿀 수 있어요
      </>
    )
  }
  return (
    <>
      {head}의 <b>입금 완료 후</b> 바꿀 수 있어요
      {date && ` · 첫 입금 예정 ${date}`}
    </>
  )
}

/**
 * 카드 아래쪽 — [계좌 변경] + 막힌 이유 한 줄 + 상태별 안내.
 * - 막힘: 12.10 지급 예정 잠금(T2b · `accountChangeLock`) 또는 서버 비활성 사유 — 버튼 비활성 + 왼쪽 회색 한 줄
 * - 개인사업자 변경 확인 대기 · 반려(T4 · T4a): 사업자 명의 계좌 권장 안내만(12.10 — 막지 않는다) · 사업자는 예금주 보조문
 * - 비사업자 변경 확인 대기 · 반려(T9 · T9a): 서버가 「승인 후 계좌 변경 필요」를 알릴 때만 경고 안내
 * - 변경 필요(T10)면 버튼을 주 버튼으로 올린다
 */
function AccountFooter(props: {
  settlement: SettlementInfoResponse
  onStartChange: () => void
}) {
  const { settlement, onStartChange } = props
  const { actions, account, businessType } = settlement
  const change = splitProfileChange(settlement).businessTypeChange
  const isOpenOrRejected =
    change && (change.status === "PENDING" || change.status === "REJECTED")
  const lock = settlement.accountChangeLock
  const changeRequired = account.verification.status === "CHANGE_REQUIRED"
  const { isPayoutHeld } = useAccountStatus()

  return (
    <>
      <AccountChangeButton
        label="계좌 변경"
        primary={changeRequired}
        lock={lock}
        blockedReason={
          actions.accountChange ? null : actions.accountChangeBlockedReason
        }
        onClick={onStartChange}
        className="mt-3.5"
      />
      {isOpenOrRejected && change.type === "TO_BUSINESS" ? (
        <NoteBox>
          사업자로 바뀌어도 <b>지금 계좌로 계속 지급</b>돼요 — 사업자는{" "}
          <b>대표자명 또는 상호(사업자 명의) 계좌</b>를 권장해요.
        </NoteBox>
      ) : isOpenOrRejected &&
        change.type === "TO_INDIVIDUAL" &&
        change.accountChangeRequiredOnApproval ? (
        <NoteBox>
          비사업자는 <b>본인 실명 계좌</b>만 쓸 수 있어요 — 승인되면 이
          계좌(상호 명의)로는 지급되지 않으니{" "}
          <b>승인 안내를 받은 뒤 계좌를 변경</b>해 주세요.
        </NoteBox>
      ) : businessType.value === "BUSINESS" ? null : (
        <NoteBox>
          계좌를 바꾸면 <b>통장 사본을 다시 제출</b>하고 <b>운영팀 확인</b>을
          거쳐요 — 확인이 완료돼야 변경이 완료돼요.{" "}
          <b>
            {isPayoutHeld && !lock
              ? "정지 중에도 바꿀 수 있어요 — 확인이 완료되면 멈춘 지급이 다음 영업일에 들어와요."
              : "지급 예정 금액이 있으면 입금 완료 후에 바꿀 수 있어요."}
          </b>
        </NoteBox>
      )}
    </>
  )
}

/** [계좌 변경] — 막혔으면 비활성 + 버튼 왼쪽에 이유 한 줄(시안 T2b · 툴팁에 숨기지 않는다) */
function AccountChangeButton(props: {
  label: string
  primary?: boolean
  lock: AccountChangeLock | null
  blockedReason: string | null
  onClick: () => void
  className?: string
}) {
  const { label, primary, lock, blockedReason, onClick, className } = props
  // 잠금이면 서버 사유(`accountChangeBlockedReason` = `lock.message`) 대신 시안 문장으로 그린다
  // 여러 건이면 가장 늦은 입금일을 정산 목록에서 찾는다(서버 잠금 블록엔 가장 이른 날만 있다)
  const latestDueDate = useLatestPayoutDueDate(!!lock && lock.payoutCount > 1)
  const reason = lock ? lockReasonText(lock, latestDueDate) : blockedReason

  return (
    <div className={cn("flex items-center justify-end gap-2.5", className)}>
      {reason && <BlockedReason inline>{reason}</BlockedReason>}
      <button
        type="button"
        disabled={!!reason}
        onClick={onClick}
        className={buttonClass(
          primary ? "primary" : "secondary",
          undefined,
          "sm"
        )}
      >
        {label}
      </button>
    </div>
  )
}

/**
 * 예금주 불일치 사유 — 서버 공통 이름 「예금주와 사업자 명의 불일치」는 브랜드 기준이라, 인플루언서 계좌에는
 * 알림 · 어드민과 같은 글을 쓴다(서버 `ChangeRequestRejectReason.descriptionFor`).
 */
function accountRejectReason({ rejectReason }: AccountChangeRejection) {
  return rejectReason?.code === "HOLDER_NAME_MISMATCH"
    ? { ...rejectReason, label: "예금주가 본인 명의와 일치하지 않음" }
    : rejectReason
}

/**
 * T2c — 반려 안내 + [확인](`…/{requestId}/acknowledge` — 계좌 변경 반려도 받는다). 닫으면 T1로 돌아가 [계좌 변경]으로 다시 요청한다.
 * 지급은 지금 계좌로 계속. 「반려된 계좌」 줄은 서버가 은행 · 번호를 줄 때만 그린다.
 */
function RejectedChangeView(props: {
  account: AccountInfo
  rejected: AccountChangeRejection
  onAcknowledge: () => void
  isAcknowledging: boolean
}) {
  const { account, rejected, onAcknowledge, isAcknowledging } = props

  return (
    <>
      <RequestBox
        tone="warn"
        title="계좌 변경 요청이 반려됐어요"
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
        반려일 <b>{formatEventDateTime(rejected.processedAt) ?? "—"}</b> ·
        운영팀
        <br />
        사유 —{" "}
        <RejectReasonText
          rejectReason={accountRejectReason(rejected)}
          rejectReasonDetail={rejected.rejectReasonDetail}
        />
        <br />
        지급은 지금 계좌(<b>{account.bankName}</b>)로 계속돼요.
      </RequestBox>
      <KvList className="mt-3.5">
        {rejected.bankName && rejected.maskedAccountNumber && (
          <KvRow label="반려된 계좌" sub="반려">
            {rejected.bankName} ·{" "}
            <span className="tabular-nums">{rejected.maskedAccountNumber}</span>
          </KvRow>
        )}
        <KvRow label="현재 계좌" sub="지금 지급받는 계좌">
          {account.bankName} ·{" "}
          <span className="tabular-nums">{account.accountNumber}</span>
        </KvRow>
        <KvRow
          label="예금주"
          sub={
            account.holderRule === "REAL_NAME_OR_COMPANY"
              ? holderSubText(account)
              : "본인 명의"
          }
        >
          {account.holderName}
        </KvRow>
      </KvList>
    </>
  )
}

/** T2a — 요청 상자 + 새 계좌 · 현재 계좌 · 예금주 */
function PendingChangeView(props: {
  account: AccountInfo
  pending: PendingAccountChange
  onCancel: () => void
  isCancelling: boolean
}) {
  const { account, pending, onCancel, isCancelling } = props
  const requested = formatEventDate(pending.requestedAt)
  const newAccountSub = [
    pending.bankbookFileName,
    requested ? `${requested} 제출` : null,
    "운영팀 확인 중",
  ]
    .filter(Boolean)
    .join(" · ")

  return (
    <>
      <RequestBox
        badge={<StatusBadge variant="info">확인 중</StatusBadge>}
        title="계좌 변경 요청을 운영팀이 확인하고 있어요"
        action={
          <button
            type="button"
            disabled={isCancelling}
            onClick={onCancel}
            className={buttonClass("secondary", undefined, "sm")}
          >
            요청 취소
          </button>
        }
      >
        {/*
          시안 12 rev.3 ⑤ — 확인 기간은 쓰지 않는다(서버에 값 없음 · 끝나면 알림).
          서버는 요청 중 새로 생긴 지급 예정을 확인이 끝날 때까지 보류했다가(CREATOR_ACCOUNT_UNVERIFIED) 새 계좌로 보낸다 —
          시안 문장 「확인이 끝난 뒤 새 계좌로 입금돼요」가 그 동작과 같다(「보류하지 않는다」고 쓰지 않는다).
        */}
        요청일 <b>{requested}</b> · 운영팀이 확인하면 알림으로 알려 드려요
        <br />
        확인 중에 지급 예정 금액이 생기면 <b>확인 완료 후 새 계좌로</b> 입금돼요
        · 이미 지급이 완료된 건은 영향이 없어요.
      </RequestBox>
      <KvList className="mt-3.5">
        <KvRow label="새 계좌" sub={newAccountSub}>
          {pending.bankName} ·{" "}
          <span className="tabular-nums">{pending.maskedAccountNumber}</span>
        </KvRow>
        <KvRow label="현재 계좌" sub="변경이 완료되면 새 계좌로 바뀌어요">
          {account.bankName} ·{" "}
          <span className="tabular-nums">{account.accountNumber}</span>
        </KvRow>
        <KvRow label="예금주" sub="본인 명의">
          {pending.holderName}
        </KvRow>
      </KvList>
    </>
  )
}
