import { CREATOR_CONTRACT_LIST_PATH } from "@/features/contracts/constants/params"
import { creatorContractService } from "@/features/contracts/services/creatorContractService"
import { GROUP_BUY_LIST_PATH } from "@/features/groupBuy/constants/params"
import { creatorGroupBuyService } from "@/features/groupBuy/services/creatorGroupBuyService"
import type { GroupBuyStatus } from "@/features/groupBuy/types"
import { useQuery } from "@tanstack/react-query"

/**
 * 「오픈 준비 ~ 주문 처리 중」 공구(시안 04 S1) — 정산 완료 · 중단 · 해지는 끝난 건이라 뺀다.
 * ENDED는 판매가 끝나고 주문 종결을 기다리는 단계(07 B7 · B11)라 아직 진행 중으로 본다.
 */
const ONGOING_GROUP_BUY_STATUSES: ReadonlyArray<GroupBuyStatus> = [
  "PREPARING",
  "READY",
  "IN_PROGRESS",
  "SUSPENSION_SCHEDULED",
  "ENDED",
]

/** 한 브랜드와 동시에 진행하는 건수는 이보다 훨씬 적다 — 한 쪽으로 다 받는다 */
const LOOKUP_SIZE = 50

/** 헤더 보조 버튼의 목적지 — 한 건이면 상세, 여러 건이면 목록(브랜드 필터) */
export interface BrandShortcut {
  count: number
  to: string
}

function shortcut(
  ids: Array<number>,
  listPath: string,
  search: URLSearchParams
): BrandShortcut | null {
  if (ids.length === 0) return null
  const query = `?${search.toString()}`
  return {
    count: ids.length,
    to:
      ids.length === 1
        ? `${listPath}/${ids[0]}${query}`
        : `${listPath}${query}`,
  }
}

/**
 * 대화 헤더 [계약 보기] · [공구 보기](시안 04 S1 · 개편정리 3장).
 *
 * 스레드 응답에는 그 브랜드의 진행 중 계약 · 공구 ID가 없다(개편정리 5장 「대화 헤더」 요청). 대신 06 · 07 목록 API가
 * 브랜드명으로 검색되므로(BE `contract.market.marketName` · 공구 「브랜드명」 검색) 그 결과를 브랜드명이 **같은** 것만 남겨
 * 센다 — 검색은 공구명에도 걸리기 때문이다. 상세로 갈 때도 같은 조건을 쿼리로 넘겨 상세의 이전 · 다음이 이 브랜드 안에서 돈다.
 */
export function useBrandShortcuts(brandName: string, enabled: boolean) {
  const contractSearch = new URLSearchParams({
    tab: "SIGNING",
    keyword: brandName,
  })
  const groupBuySearch = new URLSearchParams({ keyword: brandName })

  const contracts = useQuery({
    queryKey: ["brandShortcuts", "contracts", brandName],
    queryFn: () =>
      creatorContractService.getList({
        tab: "SIGNING",
        keyword: brandName,
        sort: "RECEIVED_DESC",
        page: 1,
        size: LOOKUP_SIZE,
      }),
    enabled,
    select: data =>
      data.content
        .filter(item => item.brandName === brandName)
        .map(item => item.contractId),
  })

  const groupBuys = useQuery({
    queryKey: ["brandShortcuts", "groupBuys", brandName],
    queryFn: () =>
      creatorGroupBuyService.getList({
        tab: "ALL",
        keyword: brandName,
        sort: "START_AT_ASC",
        page: 1,
        size: LOOKUP_SIZE,
      }),
    enabled,
    select: data =>
      data.content
        .filter(
          item =>
            item.brandName === brandName &&
            ONGOING_GROUP_BUY_STATUSES.includes(item.status)
        )
        .map(item => item.groupBuyId),
  })

  return {
    contract: shortcut(
      contracts.data ?? [],
      CREATOR_CONTRACT_LIST_PATH,
      contractSearch
    ),
    groupBuy: shortcut(
      groupBuys.data ?? [],
      GROUP_BUY_LIST_PATH,
      groupBuySearch
    ),
  }
}
