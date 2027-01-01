import { statusText } from "@/common/utils/statusText"
import { useState } from "react"
import { Link } from "react-router-dom"

import Notice from "@/common/components/Notice/Notice"
import WithdrawalRequestModal from "@/features/basicInfo/components/modals/WithdrawalRequestModal"
import {
  Field,
  InfoCard,
  ReadonlyInput,
} from "@/features/basicInfo/components/parts"
import { WITHDRAWAL_CONDITION_VIEW } from "@/features/basicInfo/constants/params"
import {
  useAcknowledgeWithdrawalRejection,
  useCancelWithdrawal,
  useRequestWithdrawal,
} from "@/features/basicInfo/hooks/useBasicInfoQueries"
import type {
  AccountResponse,
  WithdrawalConditionCode,
} from "@/features/basicInfo/types"
import { cn } from "@/lib/utils"
import dayjs from "dayjs"

/** 조건 행의 짧은 이름 — 「끝나지 않은 정산」(서버 라벨 「미정산」을 시안 표기로) */
const CONDITION_SHORT_LABEL: Record<WithdrawalConditionCode, string> = {
  UNFINISHED_GROUP_BUYS: "남은 공구",
  UNFINISHED_CONTRACTS: "남은 계약",
  UNSETTLED: "남은 정산",
}

const isKnownCode = (code: string): code is WithdrawalConditionCode =>
  code in WITHDRAWAL_CONDITION_VIEW

/** 「09.05」 — 서버 이벤트 시각(UTC) · 날짜(KST) 모두 월.일만 */
const monthDay = (value: string) => dayjs(value).format("MM.DD")

/** 밑줄 텍스트 버튼(`.wd-btn`) — 위험색, 불가 시 회색 비활성, 요청 취소는 회색(neu) */
function WithdrawalButton(props: {
  label: string
  neutral?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      disabled={props.disabled}
      onClick={props.onClick}
      className={cn(
        "mt-0.5 shrink-0 cursor-pointer border-0 bg-transparent p-0 text-[12px] underline underline-offset-2",
        props.neutral ? "text-sz-n-600" : "text-sz-danger-text",
        "disabled:cursor-not-allowed disabled:text-sz-n-400 disabled:no-underline"
      )}
    >
      {props.label}
    </button>
  )
}

/**
 * 오른쪽 「계정」 카드 — 로그인 수단 + 맨 아래 별도 「탈퇴」 구역(시안 12 · 2026.12.08 정리).
 *
 * 탈퇴는 승인제(요청 → 운영자 승인 → 탈퇴). 구역 = 제목 + 한 줄 설명 + 오른쪽 밑줄 텍스트 버튼.
 * - 조건 미충족(S4): 남은 건만 숫자 · 바로가기 줄(아이콘 · 충족 카운터 없음)
 * - 충족(S5): 설명 한 줄
 * - 승인 대기(S7): 요청일 · 확인 기한 + [요청 취소]
 * - 반려(S8): 회색 상자에 운영자가 쓴 사유만
 * [로그아웃]은 상단 바 프로필 메뉴로 옮겼다.
 *
 * 반려는 서버가 안내를 [확인](acknowledge)해야 재요청을 받는다 — 시안은 [확인] 단계를 없앴으므로,
 * 자동 조건 3개가 다 충족된 반려 상태에서는 [탈퇴 요청]을 열어 두고 누르면 안내 확인을 먼저 보낸다.
 */
export default function StudioAccountCard(props: { account: AccountResponse }) {
  const { login, withdrawal } = props.account
  const [isRequestOpen, setIsRequestOpen] = useState(false)

  const requestWithdrawal = useRequestWithdrawal()
  const cancelWithdrawal = useCancelWithdrawal()
  const acknowledgeRejection = useAcknowledgeWithdrawalRejection()

  const { state, pendingRequest, rejection } = withdrawal
  const days = withdrawal.approvalDueBusinessDays
  const unmet = withdrawal.conditions.filter(condition => !condition.satisfied)
  const allSatisfied = unmet.length === 0

  const openRequest = () => {
    if (state === "REJECTED" && rejection) {
      acknowledgeRejection.mutate(rejection.requestId, {
        onSuccess: () => setIsRequestOpen(true),
      })
      return
    }
    setIsRequestOpen(true)
  }

  const renderSection = () => {
    if (state === "PENDING" && pendingRequest) {
      return (
        <WithdrawalRow
          title="탈퇴 요청 중"
          meta={`${monthDay(pendingRequest.requestedAt)} 요청 · ${monthDay(pendingRequest.dueDate)}까지 확인`}
          description="기다리는 동안 새 연결 수락과 계약 서명은 할 수 없어요. 승인되면 바로 탈퇴되고 알림을 보내드려요."
          button={
            <WithdrawalButton
              label="요청 취소"
              neutral
              disabled={cancelWithdrawal.isPending}
              onClick={() => cancelWithdrawal.mutate(pendingRequest.requestId)}
            />
          }
        />
      )
    }

    if (state === "REJECTED" && rejection) {
      return (
        <>
          <WithdrawalRow
            title="탈퇴 요청이 반려됐어요"
            meta={monthDay(rejection.rejectedAt)}
            description="자동 확인 조건(공구 · 계약 · 정산)은 충족했지만, 운영팀 확인에서 남은 건이 있어 반려됐어요. 정리되면 다시 요청할 수 있어요."
            button={
              <WithdrawalButton
                label="탈퇴 요청"
                disabled={
                  !allSatisfied ||
                  acknowledgeRejection.isPending ||
                  !!withdrawal.suspensionBlockedReason
                }
                onClick={openRequest}
              />
            }
          />
          <div className="mt-2.5 rounded-[6px] bg-sz-n-50 px-3 py-2.5 text-[12px] leading-[1.6] text-sz-n-700">
            <b className="mb-0.5 block text-[11px] font-medium text-sz-n-500">
              반려 사유 · 운영팀
            </b>
            {rejection.note ?? statusText(rejection.reasonLabel)}
          </div>
        </>
      )
    }

    return (
      <>
        <WithdrawalRow
          title="탈퇴"
          description={
            allSatisfied
              ? `남은 공구 · 계약 · 정산이 없어요. 요청하면 운영팀이 확인한 뒤 처리해요(영업일 ${days}일 이내).`
              : "공구 · 계약 · 정산이 모두 완료돼야 탈퇴를 요청할 수 있어요."
          }
          button={
            <WithdrawalButton
              label="탈퇴 요청"
              disabled={state !== "AVAILABLE"}
              onClick={openRequest}
            />
          }
        />
        {unmet.length > 0 && (
          <div className="mt-2.5 border-t border-sz-n-100">
            {unmet.map(condition => {
              const view = isKnownCode(condition.code)
                ? WITHDRAWAL_CONDITION_VIEW[condition.code]
                : null
              return (
                <div
                  key={condition.code}
                  className="flex items-center justify-between border-b border-sz-n-100 py-2 text-[12px] text-sz-n-700"
                >
                  <span>
                    {isKnownCode(condition.code)
                      ? CONDITION_SHORT_LABEL[condition.code]
                      : condition.label}
                    <b className="ml-1 font-semibold text-sz-n-900">
                      {condition.count}건
                    </b>
                  </span>
                  {view && (
                    <Link
                      to={view.linkTo}
                      className="text-sz-accent-600 hover:underline"
                    >
                      {view.linkLabel}
                    </Link>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </>
    )
  }

  return (
    <InfoCard title="계정">
      <Field label="로그인 수단">
        <ReadonlyInput value={`${login.providerLabel} (소셜 로그인)`} />
        <div className="mt-[5px] text-[11px] leading-[1.7] text-sz-n-500">
          비밀번호가 없어요 — 소비자 앱과 같은 계정으로 로그인해요.
        </div>
      </Field>

      {/* 시안 `.sec` — 구분선은 카드 끝에서 끝까지 */}
      <div className="-mx-[18px] mt-[18px] border-t border-sz-n-200 px-[18px] pt-[18px]">
        {renderSection()}
      </div>

      {withdrawal.suspensionBlockedReason && (
        <Notice tone="warn" className="mt-3.5">
          {withdrawal.suspensionBlockedReason}
        </Notice>
      )}

      <WithdrawalRequestModal
        isOpen={isRequestOpen}
        approvalDueBusinessDays={days}
        onClose={() => setIsRequestOpen(false)}
        onSubmit={reason =>
          requestWithdrawal.mutate(reason, {
            onSettled: () => setIsRequestOpen(false),
          })
        }
        isSubmitting={requestWithdrawal.isPending}
      />
    </InfoCard>
  )
}

/** `.wd-row` — 제목(+ 회색 보조) · 한 줄 설명 · 오른쪽 버튼 */
function WithdrawalRow(props: {
  title: string
  meta?: string
  description: string
  button: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <div className="text-[13px] font-semibold text-sz-n-900">
          {props.title}
          {props.meta && (
            <span className="ml-2 text-[12px] font-normal text-sz-n-500">
              {props.meta}
            </span>
          )}
        </div>
        <div className="mt-1 text-[12px] leading-[1.6] text-sz-n-600">
          {props.description}
        </div>
      </div>
      {props.button}
    </div>
  )
}
