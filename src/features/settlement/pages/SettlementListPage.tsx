import {
  SETTLEMENT_ALL_STATUSES,
  SETTLEMENT_STATUSES,
  type SettlementStatusCounts,
} from "@/features/settlement/types"
import { DS_SELECT_CLASS } from "@/common/styles/formControls"
import Pagination from "@/common/components/Pagination/Pagination"
import { usePaginationInfo } from "@/common/hooks/usePaginationInfo"
import { useParams } from "@/common/hooks/useParams"
import { SELECT_CHEVRON_STYLE } from "@/features/contracts/constants/params"
import {
  SETTLEMENT_DESCRIPTION,
  SETTLEMENT_PAGE_CLASS,
  SettlementEmptyState,
  SettlementFilters,
  SettlementKpis,
  SettlementPageHeader,
} from "@/features/settlement/components/list/SettlementListParts"
import SettlementTable from "@/features/settlement/components/list/SettlementTable"
import {
  GROUP_BUY_LIST_PATH,
  SETTLEMENT_INITIAL_PARAMS,
  SETTLEMENT_LIST_PATH,
  SETTLEMENT_PAGE_SIZES,
  SETTLEMENT_SORT_OPTIONS,
} from "@/features/settlement/constants/params"
import {
  useGetProfileTaxInfo,
  useGetSettlementList,
  useGetSettlementSummary,
} from "@/features/settlement/hooks/useSettlementQueries"
import type {
  SettlementListParams,
  SettlementPartySort,
} from "@/features/settlement/types"
import { Loader2 } from "lucide-react"
import { useLocation, useNavigate } from "react-router-dom"
import GuideButton from "@/features/guide/components/GuideButton"

/** 시안 `.sel-sm` — 목록 툴바 셀렉트(채운 삼각형) */
const SELECT_SM_CLASS = DS_SELECT_CLASS

/**
 * 정산 관리 목록(ui-studio-10 L1 · L2).
 *
 * [연간 지급 내역](연도 선택 + 다운로드)은 2026-12-09 삭제됐다(시안 rev.5).
 *
 * 인플루언서가 묻는 것은 「내가 얼마를 언제 받나」 하나다. 이 화면이 금액의 단일 소스이고(성과는 해석,
 * 정산은 돈의 사실) 조회 전용이라 체크박스 · 관리 열 · 일괄 액션이 없다.
 */
export default function SettlementListPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const {
    params,
    localParams,
    updateParam,
    updateParams,
    updateLocalParam,
    update,
    reset,
  } = useParams<SettlementListParams>(SETTLEMENT_INITIAL_PARAMS)

  const { data: list, isLoading } = useGetSettlementList(params)
  const { data: summary } = useGetSettlementSummary()
  const { data: profileTax } = useGetProfileTaxInfo()
  const rows = list?.content ?? []
  // 세무 구분은 프로필 값 — 프로필을 못 읽으면 행의 부가세로 짐작한다(사업자만 부가세가 붙는다)
  const businessType =
    profileTax?.businessType ??
    (rows.some(row => row.creatorVatAmount > 0) ? "BUSINESS" : null)

  const pageInfo = usePaginationInfo({
    data: list?.pageInfo,
    onPageChange: page => updateParam("page", page),
  })

  /*
    상태 칩 건수 — 서버 요약 값이 기준이고, 지금 보이는 행보다 작으면 행 수로 올린다(하한).
    12-19 운영에서 지급 실패 행이 하나 있는데 칩이 전부 0이었다(그때 서버 요약이 지급 실패를 세지 않았다 ·
    main은 5키를 다 센다). 요약이 늦거나 옛 응답이어도 「있는 행이 0건」으로 보이지 않게 한다.
  */
  const statusCounts: SettlementStatusCounts | undefined = summary
    ? (Object.fromEntries(
        SETTLEMENT_ALL_STATUSES.map(status => [
          status,
          Math.max(
            summary.statusCounts[status] ?? 0,
            rows.filter(row => row.status === status).length
          ),
        ])
      ) as SettlementStatusCounts)
    : undefined
  const totalCount = statusCounts
    ? Object.values(statusCounts).reduce((sum, n) => sum + n, 0)
    : 0
  // 「정산이 아예 없음」은 요약 · 목록이 함께 0일 때만(요약만 0이면 표 머리 · 건수가 사라졌다)
  const neverHadSettlements =
    !!summary && totalCount === 0 && !!list && list.pageInfo.totalResults === 0
  const hasCondition =
    params.keyword.trim() !== "" ||
    !SETTLEMENT_STATUSES.every(status =>
      ([] as Array<string>).concat(params.status).includes(status)
    )

  return (
    <div className={SETTLEMENT_PAGE_CLASS}>
      <SettlementPageHeader
        title="정산 관리"
        description={SETTLEMENT_DESCRIPTION}
        right={<GuideButton menu="settle" />}
      />

      <SettlementKpis
        summary={summary}
        businessType={businessType}
        failedCount={statusCounts?.PAYOUT_FAILED ?? 0}
      />

      <SettlementFilters
        params={params}
        keyword={localParams.keyword}
        statusCounts={statusCounts}
        onChange={updateParams}
        onKeywordChange={keyword => updateLocalParam("keyword", keyword)}
        onSearch={update}
        onReset={reset}
      />

      <div className="overflow-hidden rounded-[8px] border border-sz-n-200 bg-white">
        {!neverHadSettlements && rows.length > 0 && (
          <div className="flex items-center justify-between border-b border-sz-n-200 px-4 py-2.5">
            <span className="text-[12px] text-sz-n-600">
              총 <b className="text-sz-n-900">{pageInfo.totalResults}</b>건
            </span>
            <div className="flex items-center gap-2">
              <select
                aria-label="정렬"
                value={params.sort}
                onChange={event =>
                  updateParams({
                    sort: event.target.value as SettlementPartySort,
                    page: 1,
                  })
                }
                style={SELECT_CHEVRON_STYLE}
                className={SELECT_SM_CLASS}
              >
                {SETTLEMENT_SORT_OPTIONS.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="표시 건수"
                value={params.size}
                onChange={event =>
                  updateParams({ size: Number(event.target.value), page: 1 })
                }
                style={SELECT_CHEVRON_STYLE}
                className={SELECT_SM_CLASS}
              >
                {SETTLEMENT_PAGE_SIZES.map(size => (
                  <option key={size} value={size}>
                    {size}건씩
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {isLoading && !list ? (
          <div className="flex justify-center py-[72px]">
            <Loader2 className="size-5 animate-spin text-sz-n-400" />
          </div>
        ) : rows.length === 0 ? (
          <SettlementEmptyState
            hasCondition={!neverHadSettlements && hasCondition}
            keyword={params.keyword}
            onReset={reset}
            onGoGroupBuy={() => navigate(GROUP_BUY_LIST_PATH)}
          />
        ) : (
          <SettlementTable
            rows={rows}
            onRowClick={row =>
              // 목록 조건을 들고 간다 — [목록]이 같은 자리로 돌아온다
              navigate({
                pathname: `${SETTLEMENT_LIST_PATH}/${row.settlementId}`,
                search: location.search,
              })
            }
          />
        )}

        {/* 시안 L1은 한 쪽짜리라 페이지 바를 그리지 않았다 — 두 쪽 이상일 때만 둔다 */}
        {pageInfo.totalPages > 1 && rows.length > 0 && (
          <div className="flex justify-center border-t border-sz-n-200 p-3">
            <Pagination {...pageInfo} />
          </div>
        )}
      </div>
    </div>
  )
}
