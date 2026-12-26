import EmptyState from "@/common/components/EmptyState/EmptyState"
import { Button } from "@/components/ui/button"

/** 검색 결과 없음 — DS v1.4 빈 화면 규칙 ②. 어느 목록이든 같은 글과 [검색 조건 초기화] 하나(AK-30) */
export default function NoSearchResult(props: { onReset: () => void }) {
  return (
    <EmptyState
      title="검색 결과가 없어요"
      description="검색어나 조건을 바꿔 보세요"
      action={
        <Button variant="outline" onClick={props.onReset}>
          검색 조건 초기화
        </Button>
      }
    />
  )
}
