import RejectReasonBox from "@/common/components/RejectReasonBox/RejectReasonBox"
import StatusBadge from "@/common/components/StatusBadge/StatusBadge"
import {
  BlockedReason,
  InfoCard,
  KvList,
  KvRow,
  NoteBox,
  PolicyTbdTag,
  RejectReasonText,
  RequestBox,
} from "@/features/basicInfo/components/parts"
import { buttonClass } from "@/features/basicInfo/components/styles"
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

interface AccountCardProps {
  settlement: SettlementInfoResponse
  onStartChange: () => void
  onCancelChange: () => void
  isCancelling: boolean
}

/**
 * 「정산 계좌」 카드 — 읽기 전용 + [계좌 변경](T1 · T5 · T10), 변경 확인 중(T2a · 기-22),
 * 12.10 계좌 변경 막힘(T2b · 지급 예정 금액 입금 전) · 계좌 변경 반려(T2c · 반려 사유 상자 + [다시 요청]).
 *
 * 확인이 끝난 값은 편집 필드가 아니다 — 바꾸려면 통장 사본을 다시 내고 운영자 확인을 거친다.
 * 확인 중에는 기존 계좌를 지우지 않고 새 계좌를 「확인 중」으로 따로 보인다(어느 계좌가 유효한지 헷갈리지 않게).
 */
export default function AccountCard(props: AccountCardProps) {
  const { settlement, onStartChange, onCancelChange, isCancelling } = props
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
          lock={settlement.accountChangeLock}
          blockedReason={
            settlement.actions.accountChange
              ? null
              : settlement.actions.accountChangeBlockedReason
          }
          onRequestAgain={onStartChange}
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
    ? "본인 명의 · 운영자 확인"
    : "본인 명의"
}

/**
 * T2b 이유 한 줄 — 시안 「지급 예정 1건(99,505원)이 09.09에 입금된 뒤 바꿀 수 있어요」.
 * 서버 날짜는 가장 이른 입금 예정일이라 여러 건이면 「입금이 끝난 뒤 · 첫 입금 예정」으로 쓴다(입금 뒤 저절로 풀린다).
 */
function lockReasonText(lock: AccountChangeLock) {
  const date = formatMonthDay(lock.earliestDueDate)
  const head = `지급 예정 ${lock.payoutCount}건(${formatWon(lock.payoutAmount)})`
  if (lock.payoutCount <= 1) {
    return (
      <>
        {head}이 <b>{date ? `${date}에 ` : ""}입금된 뒤</b> 바꿀 수 있어요
      </>
    )
  }
  return (
    <>
      {head}의 <b>입금이 끝난 뒤</b> 바꿀 수 있어요
      {date && ` · 첫 입금 예정 ${date}`}
    </>
  )
}

/**
 * 카드 아래쪽 — [계좌 변경] + 막힌 이유 한 줄 + 상태별 안내.
 * - 막힘: 12.10 지급 예정 잠금(T2b · `accountChangeLock`) 또는 서버 비활성 사유 — 버튼 비활성 + 바로 아래 회색 한 줄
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
          비사업자는 <b>본인 실명 계좌</b>만 쓸 수 있습니다 — 승인되면 이
          계좌(상호 명의)로는 지급되지 않으니{" "}
          <b>승인 안내를 받은 뒤 계좌를 변경</b>해 주세요.
        </NoteBox>
      ) : businessType.value === "BUSINESS" ? null : (
        <NoteBox>
          계좌를 바꾸면 <b>통장 사본을 다시 제출</b>하고 <b>운영자 확인</b>을
          거칩니다 — 확인이 끝나야 변경이 완료됩니다.{" "}
          <b>지급 예정 금액이 있으면 입금이 끝난 뒤에 바꿀 수 있습니다.</b>
        </NoteBox>
      )}
    </>
  )
}

/** [계좌 변경] · [다시 요청] — 막혔으면 비활성 + 바로 아래 이유 한 줄(툴팁에 숨기지 않는다) */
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
  const reason = lock ? lockReasonText(lock) : blockedReason

  return (
    <div className={className}>
      <div className="flex justify-end">
        <button
          type="button"
          disabled={!!reason}
          onClick={onClick}
          className={buttonClass(primary ? "primary" : "secondary")}
        >
          {label}
        </button>
      </div>
      {reason && <BlockedReason>{reason}</BlockedReason>}
    </div>
  )
}

/**
 * T2c — 12.10 공통 반려 사유 상자 + [다시 요청]. 지급은 지금 계좌로 계속.
 * 서버 반려 블록(`accountChangeRejection`)에는 반려된 계좌(은행 · 번호)가 없어 「반려된 계좌」 줄은 그리지 않는다.
 */
function RejectedChangeView(props: {
  account: AccountInfo
  rejected: AccountChangeRejection
  lock: AccountChangeLock | null
  blockedReason: string | null
  onRequestAgain: () => void
}) {
  const { account, rejected, lock, blockedReason, onRequestAgain } = props

  return (
    <>
      <RejectReasonBox
        title="계좌 변경 요청이 반려되었어요"
        meta={`운영자 · ${formatEventDateTime(rejected.processedAt) ?? "—"}`}
        footnote={
          <>
            지급은 지금 계좌(<b>{account.bankName}</b>)로 계속돼요.
          </>
        }
        action={
          <AccountChangeButton
            label="다시 요청"
            lock={lock}
            blockedReason={blockedReason}
            onClick={onRequestAgain}
          />
        }
      >
        <RejectReasonText
          rejectReason={rejected.rejectReason}
          rejectReasonDetail={rejected.rejectReasonDetail}
        />
      </RejectReasonBox>
      <KvList className="mt-3.5">
        <KvRow label="현재 계좌" sub="지금 지급받는 계좌">
          {account.bankName} ·{" "}
          <span className="tabular-nums">{account.accountNumber}</span>
        </KvRow>
        <KvRow label="예금주" sub={holderSubText(account)}>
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
    "운영자 확인 중",
  ]
    .filter(Boolean)
    .join(" · ")

  return (
    <>
      <RequestBox
        badge={<StatusBadge variant="info">확인 중</StatusBadge>}
        title="계좌 변경 요청을 운영자가 확인하고 있어요"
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
        요청일 <b>{requested}</b> · 운영자가{" "}
        <b>
          {pending.reviewBusinessDays != null
            ? `${pending.reviewBusinessDays}영업일`
            : "N영업일"}{" "}
          이내
        </b>{" "}
        확인합니다 {pending.reviewBusinessDays == null && <PolicyTbdTag />}
        <br />
        {/* 12.10 — 「지급이 보류돼요」 삭제(보류하지 않는다 · 지급 예정이 있으면 애초에 요청할 수 없다) */}
        확인 중에 지급 예정 금액이 생기면 <b>확인이 끝난 뒤 새 계좌로</b>
        입금됩니다 · 이미 지급이 끝난 건은 영향이 없습니다.
      </RequestBox>
      <KvList className="mt-3.5">
        <KvRow label="새 계좌" sub={newAccountSub}>
          {pending.bankName} ·{" "}
          <span className="tabular-nums">{pending.maskedAccountNumber}</span>
        </KvRow>
        <KvRow label="현재 계좌" sub="변경이 완료되면 새 계좌로 바뀝니다">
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
