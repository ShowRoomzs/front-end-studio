import { SETTLEMENT_QUERY_KEYS } from "@/features/settlement/constants/params"
import { settlementService } from "@/features/settlement/services/settlementService"
import type { SettlementListParams } from "@/features/settlement/types"
import { useQuery } from "@tanstack/react-query"

/** 잠금 건은 많아야 몇 건이다 — 한 쪽에 다 담는다(서버 `PagingRequest`는 상한이 없다) */
const LOCK_LIST_PARAMS: SettlementListParams = {
  status: ["PAYOUT_SCHEDULED"],
  keyword: "",
  sort: "CREATED_DESC",
  page: 1,
  size: 100,
}

/**
 * 계좌 변경 잠금(T2b)의 「가장 늦은 입금일」 — 서버 `accountChangeLock`은 가장 이른 날(`earliestDueDate`)만 준다.
 * 잠금은 내 지급 행 SCHEDULED · REQUESTED를 세고(`aggregateCreatorAccountLockPayouts`), 정산 목록의
 * `payoutDateKind = SCHEDULED` 행이 같은 두 상태의 입금 예정일이라 그중 가장 늦은 날을 고른다.
 * 잠금이 없거나 목록을 못 읽으면 null — 화면은 이른 날 문장으로 돌아간다.
 */
export function useLatestPayoutDueDate(enabled: boolean): string | null {
  const { data } = useQuery({
    queryKey: [SETTLEMENT_QUERY_KEYS.LIST, LOCK_LIST_PARAMS],
    queryFn: () => settlementService.getList(LOCK_LIST_PARAMS),
    enabled,
  })
  if (!enabled || !data) return null
  return data.content.reduce<string | null>(
    (latest, row) =>
      row.payoutDateKind === "SCHEDULED" &&
      row.payoutDate &&
      (!latest || row.payoutDate > latest)
        ? row.payoutDate
        : latest,
    null
  )
}
