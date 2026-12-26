import EmptyState from "@/common/components/EmptyState/EmptyState"
import NoSearchResult from "@/common/components/EmptyState/NoSearchResult"

interface ContractEmptyStateProps {
  hasCondition: boolean
  onReset: () => void
}

/** 시안 S2 — 받은 계약 없음. 상대가 보내야 생기는 목록이라 버튼 없이 기다림만 알린다(AK-30) */
export default function ContractEmptyState(props: ContractEmptyStateProps) {
  const { hasCondition, onReset } = props

  if (hasCondition) {
    return <NoSearchResult onReset={onReset} />
  }

  return (
    <EmptyState
      title="아직 받은 계약이 없어요"
      description="브랜드가 계약을 보내면 여기에 도착해요"
    />
  )
}
