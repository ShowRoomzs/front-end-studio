import Btn from "@/features/contracts/components/shared/Btn"
import { CREATOR_CONTRACT_TABS } from "@/features/contracts/constants/params"
import type { CreatorContractTab } from "@/features/contracts/types"

interface ContractEmptyStateProps {
  hasCondition: boolean
  tab: CreatorContractTab
  keyword: string
  onReset: () => void
  onGoConnections: () => void
}

/**
 * 시안 S2 — 받은 계약 없음. 계약을 만들 수 없으므로 주 CTA를 두지 않고 연결·소통으로 안내한다
 * (파트너 A2와 반대). 검색 결과 없음은 조건 탓임을 밝히고 초기화로 되돌린다.
 */
export default function ContractEmptyState(props: ContractEmptyStateProps) {
  const { hasCondition, tab, keyword, onReset, onGoConnections } = props

  if (hasCondition) {
    const tabLabel =
      CREATOR_CONTRACT_TABS.find(item => item.value === tab)?.label ?? "전체"
    return (
      <div className="px-6 py-[72px] text-center">
        <div className="mb-1 text-[13px] font-semibold text-sz-n-700">
          검색 조건에 맞는 계약이 없어요
        </div>
        <div className="text-[12px] text-sz-n-500">
          {keyword
            ? `${tabLabel} 탭에서 “${keyword}”${objectParticle(keyword)} 찾지 못했어요. 다른 탭에는 있을 수 있어요.`
            : `${tabLabel} 탭에 계약이 없어요. 다른 탭에는 있을 수 있어요.`}
        </div>
        <Btn variant="secondary" className="mt-4" onClick={onReset}>
          검색 조건 초기화
        </Btn>
      </div>
    )
  }

  return (
    <div className="px-6 py-[72px] text-center">
      <div className="mb-1 text-[13px] font-semibold text-sz-n-700">
        아직 받은 계약이 없어요
      </div>
      <div className="text-[12px] leading-relaxed text-sz-n-500">
        브랜드가 계약을 보내면 여기에 도착해요
      </div>
      {/* 연결코드 안내는 1220에 연결코드가 없어져 뺐다(개편정리 §5) */}
      <Btn variant="secondary" className="mt-4" onClick={onGoConnections}>
        연결·소통 열기
      </Btn>
    </div>
  )
}

/** 받침 유무로 목적격 조사를 고른다 — 「앵콜을」 · 「크림을」 · 「세럼을」 · 「토너를」 */
function objectParticle(word: string) {
  const last = word.charCodeAt(word.length - 1)
  const isHangul = last >= 0xac00 && last <= 0xd7a3
  return isHangul && (last - 0xac00) % 28 === 0 ? "를" : "을"
}
