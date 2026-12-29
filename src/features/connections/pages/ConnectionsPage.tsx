import useDebounce from "@/common/hooks/useDebounce"
import {
  OPERATOR_PARAM,
  readOperatorRequest,
  REQUEST_PARAMS,
} from "@/common/utils/operatorRequest"
import RequestInboxPanel from "@/features/connections/components/RequestInboxPanel/RequestInboxPanel"
import ThreadListPanel, {
  type ConnectionTab,
} from "@/features/connections/components/ThreadListPanel/ThreadListPanel"
import ThreadPanel from "@/features/connections/components/ThreadPanel/ThreadPanel"
import { useGetConnectionRequests } from "@/features/connections/hooks/useGetConnectionRequests"
import { useGetThreadList } from "@/features/connections/hooks/useGetThreadList"
import { useGetThreadSummary } from "@/features/connections/hooks/useGetThreadSummary"
import type { ConnectionRequestItem } from "@/features/connections/services/connectionService"
import { CREATOR_CONTRACT_QUERY_KEYS } from "@/features/contracts/constants/queryKeys"
import { creatorContractService } from "@/features/contracts/services/creatorContractService"
import GuideButton from "@/features/guide/components/GuideButton"
import { useQuery } from "@tanstack/react-query"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"

/** 쿼리 값 → 양의 정수 id. 없거나 이상하면 null */
function idParam(value: string | null) {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

/**
 * 연결·소통 (§14) — 좌측 2탭 목록(연결됨/요청함) + 우측 스레드 또는 요청함 패널.
 *
 * 탭·선택 스레드를 경로가 아니라 쿼리파라미터로 들고 있는다 — 상대를 바꾸는 건
 * 화면 이동이 아니라 같은 화면 안의 선택이라, 라우트를 갈아끼우면 목록까지
 * 불필요하게 다시 마운트된다.
 *
 * 쿼리 — `threadId`(열 대화방) · `tab=requests&requestId`(고른 요청 · 없으면 가장 최근 대기 요청) ·
 * `draft=<계약 id>`(계약 상세 [초안 보내기] → 초안 보내기 창 S20 · threadId가 없으면 계약 상세의 브랜드 대화방을 찾는다) ·
 * `messageId`(계약 상세 「초안 승인 기록」 → 그 메시지로 스크롤) · `proposal=<보낸 건 id>`(알림 「새 제안서」 → 제안 패널에서 그 건) ·
 * `operator=1`(운영팀 채널) + `request` · `target` · `text`(입력칸 위 요청 이름 · 대상 · 미리 적는 글 — `operatorChannelPath`).
 */
export default function ConnectionsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [keyword, setKeyword] = useState("")
  const debouncedKeyword = useDebounce(keyword, 300)

  const activeTab: ConnectionTab =
    searchParams.get("tab") === "requests" ? "requests" : "connected"

  const { data: summary } = useGetThreadSummary()
  const { data: threadPage, isLoading: isThreadsLoading } =
    useGetThreadList(debouncedKeyword)
  const {
    pending,
    resolved,
    isLoading: isRequestsLoading,
  } = useGetConnectionRequests(debouncedKeyword)

  const threads = useMemo(() => threadPage?.content ?? [], [threadPage])
  const threadIdParam = idParam(searchParams.get("threadId"))
  const draftParam = idParam(searchParams.get("draft"))
  const messageIdParam = idParam(searchParams.get("messageId"))
  const proposalParam = idParam(searchParams.get("proposal"))

  // [초안 보내기]로 왔는데 대화방을 모르면 계약 상세의 브랜드 대화방(없으면 같은 이름의 1:1 대화)으로 옮긴다
  const draftContract = useQuery({
    queryKey: [CREATOR_CONTRACT_QUERY_KEYS.DETAIL, draftParam, "draftThread"],
    queryFn: () =>
      creatorContractService.getDetail(draftParam!, {
        tab: "ALL",
        keyword: "",
        sort: "RECEIVED_DESC",
      }),
    enabled: draftParam !== null && threadIdParam === null,
  })
  useEffect(() => {
    if (threadIdParam !== null || draftParam === null) return
    if (draftContract.isError) {
      setSearchParams({}, { replace: true })
      return
    }
    const detail = draftContract.data
    if (!detail || isThreadsLoading) return
    const brandThreadId =
      detail.brand.threadId ??
      threads.find(
        thread =>
          thread.kind === "CONNECTION" &&
          !thread.operatorChannel &&
          thread.counterpartName === detail.brand.name
      )?.threadId ??
      null
    setSearchParams(
      brandThreadId === null
        ? {}
        : { threadId: String(brandThreadId), draft: String(draftParam) },
      { replace: true }
    )
  }, [
    threadIdParam,
    draftParam,
    draftContract.data,
    draftContract.isError,
    isThreadsLoading,
    threads,
    setSearchParams,
  ])

  // 운영팀 채널로 온 요청은 다른 대화에 붙지 않게 한다 — 운영팀 채널이 없으면 아무 대화도 열지 않는다
  const isOperatorEntry =
    threadIdParam === null && searchParams.get(OPERATOR_PARAM) === "1"
  const selectedThread = isOperatorEntry
    ? threads.find(thread => thread.operatorChannel)
    : (threads.find(thread => thread.threadId === threadIdParam) ?? threads[0])
  const operatorRequest = isOperatorEntry
    ? readOperatorRequest(searchParams)
    : null
  const clearOperatorRequest = useCallback(
    () =>
      setSearchParams(
        current => {
          const next = new URLSearchParams(current)
          REQUEST_PARAMS.forEach(name => next.delete(name))
          return next
        },
        { replace: true }
      ),
    [setSearchParams]
  )
  // 이슈 스레드의 짝 — 같은 브랜드와의 1:1 대화(종결 뒤 잠금 안내의 링크 · 시안 05 T3)
  const pairThread =
    selectedThread?.kind === "SETTLEMENT_ADJUSTMENT"
      ? (threads.find(
          thread =>
            thread.kind === "CONNECTION" &&
            !thread.operatorChannel &&
            thread.counterpartName === selectedThread.counterpartName
        ) ?? null)
      : null
  const openThread = (threadId: number) =>
    setSearchParams({ threadId: String(threadId) })
  const clearDraftParam = useCallback(
    () =>
      setSearchParams(
        current => {
          const next = new URLSearchParams(current)
          next.delete("draft")
          return next
        },
        { replace: true }
      ),
    [setSearchParams]
  )

  // 요청함 — 고른 요청(없으면 가장 최근 대기 요청 · S12 「맨 위 요청이 골라진 채」)
  const requestIdParam = idParam(searchParams.get("requestId"))
  const selectedRequest =
    [...pending, ...resolved].find(
      request => request.requestId === requestIdParam
    ) ??
    pending[0] ??
    null

  // 수락한 요청은 연결됨 탭의 그 대화방으로 옮긴다(서버가 준 threadId · 없으면 같은 브랜드의 1:1 대화를 대화 목록이 다시 읽힌 뒤 찾는다)
  const [acceptedBrand, setAcceptedBrand] = useState<string | null>(null)
  useEffect(() => {
    if (acceptedBrand === null) return
    const opened = threads.find(
      thread =>
        thread.kind === "CONNECTION" &&
        !thread.operatorChannel &&
        thread.counterpartName === acceptedBrand
    )
    if (opened) {
      setAcceptedBrand(null)
      setSearchParams({ threadId: String(opened.threadId) })
    }
  }, [acceptedBrand, threads, setSearchParams])

  const handleResponded = (
    request: ConnectionRequestItem,
    action: "accept" | "reject",
    threadId: number | null
  ) => {
    if (action === "accept") {
      setKeyword("")
      if (threadId !== null) {
        setSearchParams({ threadId: String(threadId) })
        return
      }
      setAcceptedBrand(request.brand.name)
      setSearchParams({})
      return
    }
    // 거절 — 다음(가장 최근) 대기 요청이 골라진다
    setSearchParams({ tab: "requests" }, { replace: true })
  }

  return (
    <>
      {/* 꽉 찬 화면이라 셸이 H1을 그리지 않는다 — 시안 04 `.page-h`(20/600 · 24 24 16) */}
      <div className="flex shrink-0 items-end justify-between gap-4 px-6 pt-6 pb-4">
        <h1 className="text-[20px] font-semibold text-sz-n-900">연결·소통</h1>
        <GuideButton menu="connect" />
      </div>
      <div className="flex min-h-0 flex-1 border-t border-sz-n-200">
        <ThreadListPanel
          activeTab={activeTab}
          onChangeTab={tab =>
            setSearchParams(tab === "requests" ? { tab } : {}, {
              replace: true,
            })
          }
          pendingRequestCount={summary?.pendingRequestCount ?? 0}
          keyword={keyword}
          onKeywordChange={setKeyword}
          isLoading={
            activeTab === "connected" ? isThreadsLoading : isRequestsLoading
          }
          threads={threads}
          selectedThreadId={selectedThread?.threadId ?? null}
          onSelectThread={openThread}
          pendingRequests={pending}
          resolvedRequests={resolved}
          selectedRequestId={selectedRequest?.requestId ?? null}
          onSelectRequest={requestId =>
            setSearchParams({
              tab: "requests",
              requestId: String(requestId),
            })
          }
        />

        {activeTab === "requests" ? (
          <RequestInboxPanel
            request={isRequestsLoading ? null : selectedRequest}
            onResponded={handleResponded}
          />
        ) : selectedThread ? (
          <ThreadPanel
            key={selectedThread.threadId}
            thread={selectedThread}
            pairThread={pairThread}
            onOpenThread={openThread}
            draftContractId={
              selectedThread.threadId === threadIdParam ? draftParam : null
            }
            onDraftHandled={clearDraftParam}
            operatorRequest={operatorRequest}
            initialText={
              operatorRequest ? (searchParams.get("text") ?? "") : ""
            }
            onRequestClear={clearOperatorRequest}
            highlightMessageId={
              selectedThread.threadId === threadIdParam ? messageIdParam : null
            }
            focusProposalSendId={
              selectedThread.threadId === threadIdParam ? proposalParam : null
            }
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-1.5 bg-sz-n-50 p-10 text-center">
            <div className="text-[13px] font-semibold text-sz-n-900">
              대화를 선택해 주세요
            </div>
            <div className="max-w-[280px] text-[12px] leading-[1.7] text-sz-n-500">
              왼쪽 목록에서 브랜드를 고르면 대화가 열려요
            </div>
          </div>
        )}
      </div>
    </>
  )
}
