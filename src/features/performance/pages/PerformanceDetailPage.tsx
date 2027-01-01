import { DetailLayout } from "@/common/components/DetailLayout/DetailLayout"
import EmptyState from "@/common/components/EmptyState/EmptyState"
import { usePageSubtitle } from "@/common/components/MainLayout/usePageSubtitle"
import { Button } from "@/components/ui/button"
import {
  ConsumersCard,
  ConversionCard,
  DetailHeader,
  FollowersCard,
  GlanceCard,
  PostCard,
  ProductsCard,
} from "@/features/performance/components/detail/PerformanceCards"
import { PerformancePanel } from "@/features/performance/components/detail/PerformancePanel"
import { PERFORMANCE_PAGE_CLASS } from "@/features/performance/components/shared/PerformanceParts"
import {
  CONNECTIONS_PATH,
  CONTRACT_LIST_PATH,
  GROUP_BUY_LIST_PATH,
  PERFORMANCE_LIST_PATH,
  SETTLEMENT_LIST_PATH,
  SHOWROOM_STATS_PATH,
} from "@/features/performance/constants/params"
import { useGetPerformanceDetail } from "@/features/performance/hooks/usePerformanceQueries"
import { performanceErrorInfo } from "@/features/performance/services/performanceService"
import { Loader2 } from "lucide-react"
import {
  useLocation,
  useNavigate,
  useParams as useRouteParams,
} from "react-router-dom"

/**
 * 성과 관리 상세(ui-studio-09 rev.3 · P3 · D1 ~ D4) — `/performance/:groupBuyId`(경로 키는 공구 ID).
 *
 * K3 틀: 왼쪽 성과 카드(한눈에 보기 · 전환 · 콘텐츠 성과 · 상품 · 옵션별 성과 · 구매 소비자 · 팔로워) +
 * 오른쪽 고정 패널(상태 문장 · 내 리워드 · 진행 3단계 · 버튼 · 이력). 행동 버튼은 패널에만 둔다.
 * 조회 전용 — 금액 수정 · 정산 조작 · 조정 협의 응답 버튼이 없다. 블록은 서버가 상태에 따라 값 · estimated · null로 내린다.
 */
export default function PerformanceDetailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { groupBuyId } = useRouteParams<{ groupBuyId: string }>()
  const id = Number(groupBuyId)
  const {
    data: detail,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetPerformanceDetail(id)

  // 시안 09 — 머리말 「성과 관리 › 여름 수분 세럼 공구」
  usePageSubtitle(detail?.groupBuy.groupBuyTitle ?? null, { asPath: true })

  // 목록에서 들고 온 조건(기간 · 상태 · 검색어 · 정렬 · 쪽)으로 돌아간다
  const goList = () =>
    navigate({ pathname: PERFORMANCE_LIST_PATH, search: location.search })
  const openThread = (threadId: number | null) =>
    navigate(
      threadId !== null
        ? `${CONNECTIONS_PATH}?threadId=${threadId}`
        : CONNECTIONS_PATH
    )

  if (isLoading) {
    return (
      <div className="flex justify-center py-[120px]">
        <Loader2 className="size-5 animate-spin text-sz-n-400" />
      </div>
    )
  }

  if (isError || !detail) {
    const { status, code, message } = performanceErrorInfo(error)
    // 남의 공구 · 없음 · 판매 0건은 404(존재를 알리지 않는다) · 진행 중 · 중단은 409
    const notFound = !isError || status === 404 || !Number.isFinite(id)
    const notReady = code === "PERFORMANCE_NOT_READY" || status === 409
    return (
      <div className={PERFORMANCE_PAGE_CLASS}>
        <div className="overflow-hidden rounded-[8px] border border-sz-n-200 bg-white">
          {notReady ? (
            <EmptyState
              title="아직 성과를 볼 수 없는 공구예요"
              description={message ?? "공구가 종료되면 성과를 볼 수 있어요."}
              action={
                <Button
                  variant="outline"
                  onClick={() => navigate(GROUP_BUY_LIST_PATH)}
                >
                  공구 관리로 이동
                </Button>
              }
            />
          ) : notFound ? (
            <EmptyState
              title="성과를 찾을 수 없어요"
              description="내 공구가 아니거나 판매 기록이 없는 공구예요."
              action={
                <Button variant="outline" onClick={goList}>
                  목록
                </Button>
              }
            />
          ) : (
            <EmptyState
              title="성과를 불러오지 못했어요"
              description="잠시 후 다시 시도해 주세요."
              action={<Button onClick={() => refetch()}>다시 시도</Button>}
            />
          )}
        </div>
      </div>
    )
  }

  const { groupBuy } = detail

  return (
    <div className={PERFORMANCE_PAGE_CLASS}>
      <DetailHeader
        groupBuy={groupBuy}
        onList={goList}
        onRecollaborate={() => openThread(detail.recollaboration.threadId)}
      />

      <DetailLayout
        panel={
          <PerformancePanel
            detail={detail}
            onSettlement={settlementId =>
              navigate(`${SETTLEMENT_LIST_PATH}/${settlementId}`)
            }
            onThread={openThread}
            onContract={() =>
              navigate(`${CONTRACT_LIST_PATH}/${groupBuy.contractId}`)
            }
          />
        }
      >
        <GlanceCard detail={detail} />
        <ConversionCard funnel={detail.funnel} />
        <PostCard detail={detail} />
        <ProductsCard
          sales={detail.sales}
          adjusting={groupBuy.status === "ADJUSTING"}
        />
        <ConsumersCard
          consumers={detail.consumers}
          confirmedOrderCount={detail.funnel.confirmedOrderCount}
        />
        <FollowersCard
          followers={detail.followers}
          followerBuyerRate={detail.consumers.followerBuyerRate}
          onShowroomStats={() => navigate(SHOWROOM_STATS_PATH)}
        />
      </DetailLayout>
    </div>
  )
}
