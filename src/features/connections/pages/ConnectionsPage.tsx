import useDebounce from "@/common/hooks/useDebounce"
import RequestInboxPanel from "@/features/connections/components/RequestInboxPanel/RequestInboxPanel"
import ThreadListPanel, {
  type ConnectionTab,
} from "@/features/connections/components/ThreadListPanel/ThreadListPanel"
import ThreadPanel from "@/features/connections/components/ThreadPanel/ThreadPanel"
import { useGetConnectionRequests } from "@/features/connections/hooks/useGetConnectionRequests"
import { useGetThreadList } from "@/features/connections/hooks/useGetThreadList"
import { useGetThreadSummary } from "@/features/connections/hooks/useGetThreadSummary"
import GuideButton from "@/features/guide/components/GuideButton"
import { useState } from "react"
import { useSearchParams } from "react-router-dom"

/**
 * 연결·소통 (§14) — 좌측 2탭 목록(연결됨/요청함) + 우측 스레드 또는 요청함 패널.
 *
 * 탭·선택 스레드를 경로가 아니라 쿼리파라미터로 들고 있는다 — 상대를 바꾸는 건
 * 화면 이동이 아니라 같은 화면 안의 선택이라, 라우트를 갈아끼우면 목록까지
 * 불필요하게 다시 마운트된다.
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

  const threads = threadPage?.content ?? []
  const threadIdParam = Number(searchParams.get("threadId"))
  const selectedThread =
    threads.find(thread => thread.threadId === threadIdParam) ?? threads[0]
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
        />

        {activeTab === "requests" ? (
          <RequestInboxPanel requests={pending} />
        ) : selectedThread ? (
          <ThreadPanel
            key={selectedThread.threadId}
            thread={selectedThread}
            pairThread={pairThread}
            onOpenThread={openThread}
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
