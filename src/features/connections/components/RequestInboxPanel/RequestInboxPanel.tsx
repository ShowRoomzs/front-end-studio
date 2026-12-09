import { QUERY_KEYS } from "@/common/constants/queryKeys"
import SuspendedTooltip from "@/common/components/Suspension/SuspendedTooltip"
import { copyText } from "@/common/utils/copyText"
import { Button } from "@/components/ui/button"
import { useRespondToRequest } from "@/features/connections/hooks/useRespondToRequest"
import { useAccountStatus } from "@/features/home/hooks/useAccountStatus"
import type { ConnectionRequestItem } from "@/features/connections/services/connectionService"
import { formatElapsedDays } from "@/features/connections/utils/format"
import { showroomService } from "@/features/showroom/services/showroomService"
import { useQuery } from "@tanstack/react-query"

interface RequestInboxPanelProps {
  /** 아직 처리하지 않은 요청만 — 이력은 좌측 목록에만 보여준다(§14-4) */
  requests: Array<ConnectionRequestItem>
}

/** 요청 브랜드가 정지된 요청(시안 13 R · 1017 설계서 8-6) — 상대의 정지 사실은 말하지 않는다 */
const UNACCEPTABLE_REQUEST_TEXT = "현재 수락할 수 없는 요청"

/**
 * 연결 요청함 (시안 04 S12·S13, `.req-panel` · A1 ⑧ 한 줄 행 + [거절][수락]).
 *
 * 카드마다 개별로 수락/거절한다 — 일괄 처리는 없다. 수락 단계는 필수라
 * 자동 수락 옵션도 두지 않는다(거래플로우 §2: 인플루언서 모르게 연결되지 않도록).
 * 브랜드 업종·카테고리는 서버가 수집하지 않는 정보라 표기하지 않는다(v0.23 정정).
 *
 * 계정 이용 정지(시안 13 S2) — [수락]만 비활성 + 툴팁, [거절]은 허용(정리하는 일). 버튼은 숨기지 않는다.
 * 요청 브랜드가 정지면 서버가 `acceptable = false`를 내린다 — 같은 자리에서 「현재 수락할 수 없는 요청」.
 */
export default function RequestInboxPanel(props: RequestInboxPanelProps) {
  const { requests } = props
  const { respond, respondingId } = useRespondToRequest()
  const { isSuspended } = useAccountStatus()

  if (requests.length === 0) {
    return <EmptyInbox />
  }

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-white">
      {requests.map(request => {
        const isResponding = respondingId === request.connectionId
        const isUnacceptable = request.acceptable === false
        const acceptBlocked = isSuspended || isUnacceptable

        return (
          <div
            key={request.connectionId}
            className="border-b border-sz-n-100 px-[18px] py-3.5"
          >
            <div className="flex items-center gap-3.5">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-semibold text-sz-n-900">
                  {request.marketName}
                </div>
                <div className="mt-[3px] text-[11px] text-sz-n-500">
                  {formatElapsedDays(request.requestedAt)} 요청 ·{" "}
                  {isUnacceptable
                    ? UNACCEPTABLE_REQUEST_TEXT
                    : "수락하면 대화가 열려요"}
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={respondingId !== null}
                  isLoading={isResponding}
                  onClick={() => void respond(request.connectionId, "reject")}
                >
                  거절
                </Button>
                <SuspendedTooltip
                  active={acceptBlocked}
                  message={isSuspended ? undefined : UNACCEPTABLE_REQUEST_TEXT}
                >
                  <Button
                    type="button"
                    size="sm"
                    disabled={respondingId !== null || acceptBlocked}
                    onClick={() => void respond(request.connectionId, "accept")}
                  >
                    수락
                  </Button>
                </SuspendedTooltip>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/**
 * 받은 요청이 없을 때(시안 04 S13 `.emp2`) — 이모지 없이 제목 · 설명 + 할 수 있는 행동 하나(내 연결코드 [복사] · DS v1.4).
 * 연결코드는 쇼룸 프로필에서 읽는다(탑바 프로필 메뉴와 같은 조회).
 */
function EmptyInbox() {
  const { data: profile } = useQuery({
    queryKey: [QUERY_KEYS.SHOWROOM_PROFILE],
    queryFn: showroomService.getProfile,
  })
  const code = profile?.connectionCode

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-1.5 bg-white p-10 text-center">
      <div className="text-[13px] font-semibold text-sz-n-900">
        받은 연결 요청이 없어요
      </div>
      <div className="text-[12px] leading-[1.7] text-sz-n-500">
        브랜드가 검색이나 연결코드로 요청하면 여기에 표시돼요
        <br />
        요청이 오면 알림으로 알려드려요
      </div>
      {code && (
        <div className="mt-3.5 flex items-center gap-2.5 rounded-[6px] border border-sz-n-200 bg-white py-2 pr-2 pl-3.5 text-[12px]">
          <span className="text-sz-n-500">내 연결코드</span>
          <b className="font-semibold tracking-[0.3px] text-sz-n-900">{code}</b>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void copyText(code, "연결코드를 복사했어요")}
          >
            복사
          </Button>
        </div>
      )}
    </div>
  )
}
