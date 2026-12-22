import SuspendedTooltip from "@/common/components/Suspension/SuspendedTooltip"
import { copyText } from "@/common/utils/copyText"
import { parseServerDateTime } from "@/common/utils/formatDate"
import { Button } from "@/components/ui/button"
import BrandAvatar from "@/features/connections/components/BrandAvatar/BrandAvatar"
import ProposalDocModal from "@/features/connections/components/Proposal/ProposalDocModal"
import {
  AcceptRequestModal,
  RejectRequestModal,
} from "@/features/connections/components/Proposal/ProposalModals"
import {
  ProposalBox,
  ProposalFileChip,
} from "@/features/connections/components/Proposal/ProposalParts"
import { CONNECTION_QUERY_KEYS } from "@/features/connections/constants/queryKeys"
import { useRequestDetail } from "@/features/connections/hooks/useProposals"
import { useRespondToRequest } from "@/features/connections/hooks/useRespondToRequest"
import {
  connectionService,
  type ConnectionRequestItem,
} from "@/features/connections/services/connectionService"
import { formatMonthDay } from "@/features/connections/utils/format"
import { useAccountStatus } from "@/features/home/hooks/useAccountStatus"
import { cn } from "@/lib/utils"
import { useQuery } from "@tanstack/react-query"
import dayjs from "dayjs"
import { useState, type ReactNode } from "react"

interface RequestInboxPanelProps {
  /** 왼쪽 목록에서 고른 요청 — 없으면 빈 안내 */
  request: ConnectionRequestItem | null
  /** 답한 뒤 — 수락이면 그 대화방으로, 거절이면 다음 요청으로 옮긴다 */
  onResponded: (
    request: ConnectionRequestItem,
    action: "accept" | "reject"
  ) => void
}

/** 요청 브랜드가 정지된 요청(시안 13 R · 1017 설계서 8-6) — 상대의 정지 사실은 말하지 않는다 */
const UNACCEPTABLE_REQUEST_TEXT = "현재 수락할 수 없는 요청"

type Confirm = "accept" | "reject" | null

/** 시안 `.rq-lb` */
function Label(props: { children: ReactNode }) {
  return (
    <div className="mt-[18px] mb-1.5 text-[12px] font-semibold text-sz-n-900">
      {props.children}
    </div>
  )
}

/**
 * 연결 요청함 상세(시안 04 S12 ~ S12d · S19a) — 왼쪽에서 고른 요청 하나.
 *
 * 머리 = 브랜드 이미지 · 브랜드명 · 「MM.DD 받음 · MM.DD까지 답해 주세요」(기한은 제안서가 붙은 요청만) /
 * 본문 = 브랜드 소개(3줄 + [더 보기] · 사이트 새 탭) → 메시지 → 제안서(없으면 「붙어 온 제안서가 없어요」) → 첨부 /
 * 아래 고정 줄 = 안내 + [거절] [수락]. 처리한 요청은 버튼 자리에 상태 글자만.
 *
 * 제안서가 붙은 요청의 [수락]은 S12b 확인 창, 제안서 없는 요청의 [수락]은 확인 창 없이 바로(S12a · 12.20 확정) · [거절]은 늘 S12d 확인 창.
 *
 * 서버에는 아직 요청 메시지 · 브랜드 소개 · 제안서 · 첨부가 없다(요청서 AB) — 배포본은 머리(브랜드 · 받은 날)와 버튼만 그리고
 * 제안서 없는 요청 흐름이다. 개발 서버는 목업 상세로 전부 그린다.
 *
 * 계정 이용 정지(시안 13 S2) — [수락]만 비활성 + 툴팁, [거절]은 허용. 요청 브랜드가 정지면 서버가 `acceptable = false`.
 */
export default function RequestInboxPanel(props: RequestInboxPanelProps) {
  const { request } = props
  if (!request) {
    return <EmptyInbox />
  }
  return (
    <RequestDetailView
      key={request.connectionId}
      {...props}
      request={request}
    />
  )
}

function RequestDetailView(
  props: RequestInboxPanelProps & { request: ConnectionRequestItem }
) {
  const { request, onResponded } = props
  const { respond, respondingId } = useRespondToRequest()
  const { isSuspended } = useAccountStatus()
  const { data: detail, isLoading: isDetailLoading } = useRequestDetail(request)
  const [confirm, setConfirm] = useState<Confirm>(null)
  const [isDocOpen, setDocOpen] = useState(false)
  const [isIntroOpen, setIntroOpen] = useState(false)

  const proposal = detail?.proposal ?? null
  const isPending = request.status === "REQUESTED"
  const isExpired =
    isPending &&
    detail?.replyDueAt != null &&
    parseServerDateTime(detail.replyDueAt).isBefore(dayjs())
  const canRespond = isPending && !isExpired
  const isUnacceptable = request.acceptable === false
  const acceptBlocked = isSuspended || isUnacceptable
  const isResponding = respondingId === request.connectionId

  const statusText = (() => {
    if (isExpired) return "회신 기한이 지났어요"
    const at = detail?.respondedAt ? formatMonthDay(detail.respondedAt) : null
    if (request.status === "CONNECTED" || request.status === "DISCONNECTED") {
      return at ? `${at}에 수락했어요` : "수락했어요"
    }
    if (request.status === "REJECTED") {
      return at ? `${at}에 거절했어요` : "거절했어요"
    }
    return null
  })()

  const subText = [
    `${formatMonthDay(request.requestedAt)} 받음`,
    isPending &&
      detail?.replyDueAt &&
      `${formatMonthDay(detail.replyDueAt)}까지 답해 주세요`,
  ]
    .filter(Boolean)
    .join(" · ")

  const run = async (action: "accept" | "reject", acceptProposal?: boolean) => {
    const done = await respond(request.connectionId, action, {
      proposalId: proposal?.proposalId ?? null,
      acceptProposal,
    })
    setConfirm(null)
    if (done) {
      setDocOpen(false)
      onResponded(request, action)
    }
  }

  const clickAccept = () => {
    if (proposal) {
      setConfirm("accept")
      return
    }
    void run("accept")
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col bg-white">
      <div className="flex shrink-0 items-center gap-3 border-b border-sz-n-200 px-6 py-4">
        <BrandAvatar
          imageUrl={request.marketImageUrl}
          name={request.marketName}
        />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-semibold text-sz-n-900">
            {request.marketName}
          </div>
          <div className="mt-0.5 text-[11px] text-sz-n-500">{subText}</div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="max-w-[680px] px-6 pt-1 pb-6">
          {detail?.brandIntro && (
            <>
              <Label>브랜드 소개</Label>
              <p
                className={cn(
                  "m-0 text-[13px] leading-[1.65] text-sz-n-700",
                  !isIntroOpen && "line-clamp-3"
                )}
              >
                {detail.brandIntro}
              </p>
              <div className="mt-1 flex items-center gap-2.5 text-[12px]">
                {!isIntroOpen && detail.brandIntro.length > 120 && (
                  <button
                    type="button"
                    onClick={() => setIntroOpen(true)}
                    className="cursor-pointer font-semibold text-sz-n-700"
                  >
                    더 보기
                  </button>
                )}
                {!isIntroOpen &&
                  detail.brandIntro.length > 120 &&
                  detail.siteUrl && <span className="text-sz-n-300">·</span>}
                {detail.siteUrl && (
                  <a
                    href={detail.siteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sz-accent-600 underline underline-offset-2"
                  >
                    브랜드 사이트 바로가기 ↗
                  </a>
                )}
              </div>
            </>
          )}

          {detail?.message && (
            <>
              <Label>메시지</Label>
              <div className="rounded-[6px] border border-sz-n-200 bg-sz-n-50 px-3.5 py-3 text-[13px] leading-[1.65] whitespace-pre-wrap text-sz-n-900">
                {detail.message}
              </div>
            </>
          )}

          {/* 상세를 읽은 때만 — 배포본은 서버에 제안서가 없어 「없어요」로 단정하지 않는다 */}
          {detail && (
            <>
              <Label>제안서</Label>
              {proposal ? (
                <ProposalBox
                  proposal={proposal}
                  variant="request"
                  onView={() => setDocOpen(true)}
                />
              ) : (
                <div className="text-[12px] text-sz-n-500">
                  붙어 온 제안서가 없어요
                </div>
              )}
            </>
          )}

          {detail && detail.files.length > 0 && (
            <>
              <Label>첨부 파일 {detail.files.length}</Label>
              <div className="flex flex-wrap gap-2">
                {detail.files.map(file => (
                  <ProposalFileChip
                    key={file.fileId}
                    file={file}
                    className="w-[260px]"
                  />
                ))}
              </div>
            </>
          )}

          {!detail && !isDetailLoading && (
            <p className="mt-[18px] text-[12px] leading-[1.7] text-sz-n-500">
              {isPending
                ? `${request.marketName}에서 연결을 요청했어요. 수락하면 대화방이 열리고, 대화에서 조건을 이야기할 수 있어요.`
                : `${request.marketName}에서 보낸 연결 요청이에요.`}
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 border-t border-sz-n-200 bg-white px-6 py-3">
        {canRespond ? (
          <>
            <span className="flex-1 text-[12px] text-sz-n-600">
              {isUnacceptable
                ? UNACCEPTABLE_REQUEST_TEXT
                : proposal
                  ? "수락하면 대화가 열려요. 제안서는 대화에서 따로 답하거나 지금 함께 수락할 수 있어요."
                  : "수락하면 대화가 열려요."}
            </span>
            <Button
              type="button"
              variant="outline"
              disabled={respondingId !== null}
              onClick={() => setConfirm("reject")}
            >
              거절
            </Button>
            <SuspendedTooltip
              active={acceptBlocked}
              message={isSuspended ? undefined : UNACCEPTABLE_REQUEST_TEXT}
            >
              <Button
                type="button"
                disabled={respondingId !== null || acceptBlocked}
                isLoading={isResponding && confirm === null}
                onClick={clickAccept}
              >
                수락
              </Button>
            </SuspendedTooltip>
          </>
        ) : (
          <span
            className={cn(
              "flex-1 text-[12px]",
              request.status === "CONNECTED"
                ? "font-semibold text-sz-success-text"
                : "text-sz-n-500"
            )}
          >
            {statusText}
          </span>
        )}
      </div>

      {confirm === "accept" && proposal && (
        <AcceptRequestModal
          brandName={request.marketName}
          proposal={proposal}
          isPending={isResponding}
          onClose={() => setConfirm(null)}
          onSubmit={acceptProposal => void run("accept", acceptProposal)}
        />
      )}
      {confirm === "reject" && (
        <RejectRequestModal
          brandName={request.marketName}
          proposal={proposal}
          isPending={isResponding}
          onClose={() => setConfirm(null)}
          onSubmit={() => void run("reject")}
        />
      )}
      {isDocOpen && proposal && (
        <ProposalDocModal
          proposal={proposal}
          statusOverride={canRespond ? null : statusText}
          isSuspended={acceptBlocked}
          onReject={() => setConfirm("reject")}
          onAccept={clickAccept}
          onClose={() => setDocOpen(false)}
        />
      )}
    </div>
  )
}

/**
 * 받은 요청이 없을 때(시안 04 S13 · 1220 §5) — 연결코드 대신 「내 쇼룸 아이디 @… [복사]」.
 * 브랜드는 쇼룸명 · @아이디로 찾아 요청한다. 아이디는 `GET /v1/creator/profile`의 `accountId`.
 */
function EmptyInbox() {
  const { data: accountId } = useQuery({
    queryKey: [CONNECTION_QUERY_KEYS.MY_ACCOUNT_ID],
    queryFn: connectionService.getMyAccountId,
    staleTime: 5 * 60_000,
  })
  const handle = accountId ? `@${accountId}` : null

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-1.5 bg-white p-10 text-center">
      <div className="text-[13px] font-semibold text-sz-n-900">
        받은 연결 요청이 없어요
      </div>
      <div className="text-[12px] leading-[1.7] text-sz-n-500">
        브랜드가 쇼룸명이나 @아이디로 찾아 요청하면 여기에 표시돼요
        <br />
        요청이 오면 알림으로 알려드려요
      </div>
      {handle && (
        <div className="mt-3.5 flex items-center gap-2.5 rounded-[6px] border border-sz-n-200 bg-white py-2 pr-2 pl-3.5 text-[12px]">
          <span className="text-sz-n-500">내 쇼룸 아이디</span>
          <b className="font-semibold tracking-[0.3px] text-sz-n-900">
            {handle}
          </b>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void copyText(handle, "쇼룸 아이디를 복사했어요")}
          >
            복사
          </Button>
        </div>
      )}
    </div>
  )
}
