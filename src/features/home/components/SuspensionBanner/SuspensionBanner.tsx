import { statusText } from "@/common/utils/statusText"
import { Button } from "@/components/ui/button"
import { SUSPENSION_BANNER_COPY as COPY } from "@/features/home/components/SuspensionBanner/bannerCopy"
import { useAccountStatus } from "@/features/home/hooks/useAccountStatus"
import type { MemberAccountSanction } from "@/features/home/types"
import { formatKstDate, formatKstDateTime } from "@/features/home/utils/date"
import { APPEAL_PATH } from "@/features/home/utils/navigation"
import { cn } from "@/lib/utils"
import { useState, type ReactNode } from "react"
import { useNavigate } from "react-router-dom"

/**
 * 정지 기간 — 「2026.10.08 ~ 10.21 (14일)」(시안 03 H5 · 13 S1).
 * 시작 = 정지 시각의 한국 날짜, 끝 = 종료일(포함 · LocalDate). 해가 바뀌면 끝도 연도까지 쓴다.
 * 기간 없는 정지면 「~ 해제 시까지」.
 */
function periodText(sanction: MemberAccountSanction) {
  const start = formatKstDate(sanction.suspendedAt)
  const endsOn = sanction.term?.endsOn
  if (!endsOn) {
    return `${start} ~ ${COPY.untilReleased}`
  }
  const end = formatKstDate(endsOn)
  const endText = end.slice(0, 4) === start.slice(0, 4) ? end.slice(5) : end
  const days = sanction.term?.periodDays
  return `${start} ~ ${endText}${days != null ? ` (${days}일)` : ""}`
}

/**
 * 계정 이용 정지 배너 — 한 줄(1220 · 시안 03 rev.7 H5 · 13 rev.4 · 파트너센터 15와 같은 `.sb` 마크업).
 * 아이콘 없음 · 닫기 없음 · 「계정 이용이 정지됐어요」 + 사유 · 기간 + [자세히] · [운영팀에 소명하기].
 * [자세히]를 누르면 아래로 펼쳐 정지 일시 · 자동 해제 · 이의 신청 · 운영팀 안내 · 못 하는 일 · 그대로 되는 일(S1).
 * 정산 사유 배너의 정산 줄은 없앴다(13 rev.4 ①) — 지급이 멈추는 건 정산 상세 패널 카드가 말한다.
 *
 * 계정 상태를 직접 읽어 정지가 아니면 아무것도 그리지 않는다 — 셸(MainLayout)에 그대로 꽂혀 모든 페이지에 뜬다.
 * `sanction`을 넘기면 그 값을 쓴다(홈 응답의 `account` 등). 13 이용 정지 묶음도 이 컴포넌트를 그대로 쓴다.
 */
export default function SuspensionBanner(props: {
  sanction?: MemberAccountSanction | null
  className?: string
}) {
  const { className } = props
  const { sanction: fetched } = useAccountStatus()
  const sanction = props.sanction === undefined ? fetched : props.sanction
  const navigate = useNavigate()
  const [expanded, setExpanded] = useState(false)

  if (!sanction) {
    return null
  }

  const term = sanction.term
  const rows: Array<[string, ReactNode]> = [
    [COPY.rows.suspendedAt, formatKstDateTime(sanction.suspendedAt)],
    [
      COPY.rows.autoRelease,
      term?.autoReleaseAt
        ? `${formatKstDate(term.autoReleaseAt)} · ${COPY.autoReleaseSuffix}`
        : COPY.noAutoRelease,
    ],
  ]
  if (term?.appealDeadlineAt) {
    rows.push([
      COPY.rows.appeal,
      `${formatKstDate(term.appealDeadlineAt)}까지 · ${COPY.appealSuffix}`,
    ])
  }
  if (sanction.reasonDetail) {
    rows.push([COPY.rows.operatorNote, sanction.reasonDetail])
  }
  rows.push([COPY.rows.blocked, COPY.blocked])
  rows.push([COPY.rows.continued, COPY.continued])

  return (
    <div
      role="alert"
      className={cn(
        "mb-4 flex min-h-12 flex-wrap items-center gap-x-2.5 gap-y-1 rounded-[8px] bg-sz-danger-bg py-[7px] pr-2 pl-4 text-left text-[12px] leading-[1.5] text-sz-n-700",
        className
      )}
    >
      <b className="text-[13px] font-semibold whitespace-nowrap text-sz-danger-text">
        {COPY.title}
      </b>
      <span className="whitespace-nowrap">
        {COPY.reasonLabel}{" "}
        <b className="font-medium text-sz-n-900">
          {statusText(sanction.reasonLabel)}
        </b>{" "}
        · {periodText(sanction)}
      </span>
      <span className="ml-auto flex flex-none items-center gap-2.5">
        <button
          type="button"
          onClick={() => setExpanded(value => !value)}
          aria-expanded={expanded}
          className="cursor-pointer px-1 text-[12px] whitespace-nowrap text-sz-n-700 underline underline-offset-2"
        >
          {expanded ? COPY.collapse : COPY.expand}
        </button>
        <Button
          type="button"
          variant="outline"
          onClick={() => navigate(APPEAL_PATH)}
        >
          {COPY.appeal}
        </Button>
      </span>
      {expanded && (
        <div className="mt-[7px] mr-2 grid basis-full grid-cols-[96px_1fr] gap-x-3 gap-y-1.5 border-t border-[#F0C9C9] pt-3 pb-[9px]">
          {rows.map(([label, value]) => (
            <Row key={label} label={label} value={value} />
          ))}
        </div>
      )}
    </div>
  )
}

function Row(props: { label: string; value: ReactNode }) {
  return (
    <>
      <span className="text-sz-n-600">{props.label}</span>
      <div className="text-sz-n-900">{props.value}</div>
    </>
  )
}
