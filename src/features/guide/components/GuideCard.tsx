import { usePolicyValues } from "@/common/hooks/usePolicyValues"
import { useGuideOpener } from "@/common/utils/guide"
import { Button } from "@/components/ui/button"
import {
  type GuideKey,
  isGuideSeen,
  markGuideSeen,
} from "@/features/guide/utils/seen"
import { useAccountStatus } from "@/features/home/hooks/useAccountStatus"
import { X } from "lucide-react"
import { type ReactNode, useCallback, useRef, useState } from "react"

export type GuideCardMenu = "contracts" | "groupbuy" | "posts" | "settlement"

interface CardContent {
  title: string
  lines: [ReactNode, ReactNode, ReactNode]
}

/** 시안 15 C1 · C2–C4 — 그 화면에서만 필요한 규칙 3줄(공구 흐름은 반복하지 않는다) */
function useContent(menu: GuideCardMenu): CardContent {
  const { settlementReviewBusinessDays } = usePolicyValues()
  switch (menu) {
    case "contracts":
      return {
        title: "이 화면에서는 받은 계약을 확인하고 서명 · 거절만 해요",
        lines: [
          <>
            계약은 <b>브랜드가 작성</b>해요 · 여기서는 내용을 고칠 수 없어요
          </>,
          <>
            서명 전에 <b>리워드율 · 공구 기간 · 지급 조건</b>을 꼭 확인해 주세요
          </>,
          <>
            내가 서명해도 <b>브랜드까지 서명해야</b> 체결돼요 · 조건이 맞지
            않으면 거절할 수 있어요
          </>,
        ],
      }
    case "groupbuy":
      return {
        title: "공구 게시물을 올리고 공구 진행 상황을 보는 곳이에요",
        lines: [
          <>
            공구는 직접 만들거나 지울 수 없어요 ·{" "}
            <b>계약이 체결되면 자동으로 생겨요</b>
          </>,
          <>
            <b>공구 게시물</b>은 공구마다 1개, <b>이 화면에서</b> 작성해요 ·
            오픈한 뒤에는 본문만 고칠 수 있어요
          </>,
          <>
            브랜드가 <b>연장을 요청</b>하면 여기서 수락 · 거절해요
          </>,
        ],
      }
    case "posts":
      return {
        title: "쇼룸에 올리는 일반 게시물을 관리하는 곳이에요",
        lines: [
          <>
            판매와 상관없는 <b>자유 콘텐츠</b>를 사진(최대 20장)과 글로 올려요
          </>,
          <>
            올린 뒤에도 <b>언제든 수정</b>할 수 있어요
          </>,
          <>
            <b>공구 게시물</b>은 여기가 아니라 <b>공구 관리</b>에서 작성해요
          </>,
        ],
      }
    case "settlement":
      return {
        title: "정산 금액을 확인하고 지급 상태를 보는 곳이에요",
        lines: [
          <>
            정산이 생기면{" "}
            <b>{settlementReviewBusinessDays}영업일 동안 금액을 확인</b>해
            주세요
          </>,
          <>
            금액이 다르면 그 기간 안에 <b>정산 조정 요청</b>을 보내요 · 요청이
            없으면 자동 확정돼요
          </>,
          <>
            {/* 1210 — 사업자 증빙은 세금계산서 또는 현금영수증(간이 영수증 발급자) · 파일로 올린다 */}
            사업자라면 <b>자동 확정된 뒤에</b> 세금계산서 또는 현금영수증을
            발급해 파일을 올려요 · 먼저 발급하면 다시 발급해야 할 수 있어요
          </>,
        ],
      }
  }
}

/**
 * 메뉴별 첫 방문 안내 카드(ui-studio-15 C) — 본문 맨 위 · 「알겠어요」 또는 ✕로 닫으면 그 메뉴에선 다시 자동으로 뜨지 않는다.
 * 프로필 메뉴 「사용 가이드」로 다시 연다. 정지 계정에는 자동으로 띄우지 않는다.
 */
export default function GuideCard(props: { menu: GuideCardMenu }) {
  const { menu } = props
  const key: GuideKey = `card-${menu}`
  const content = useContent(menu)
  const { isSuccess, isSuspended } = useAccountStatus()
  const [dismissed, setDismissed] = useState(() => isGuideSeen(key))
  const [reopened, setReopened] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  const reopen = useCallback(() => {
    setReopened(true)
    requestAnimationFrame(() =>
      rootRef.current?.scrollIntoView({ block: "nearest" })
    )
  }, [])
  useGuideOpener(reopen)

  const show = reopened || (!dismissed && isSuccess && !isSuspended)
  if (!show) return null

  const close = () => {
    markGuideSeen(key)
    setDismissed(true)
    setReopened(false)
  }

  return (
    <div ref={rootRef} className="mb-4 max-w-[792px] shrink-0">
      {/* 시안 `.tu-gc` */}
      <div
        role="region"
        aria-label={`${MENU_LABEL[menu]} 안내`}
        className="rounded-[8px] border border-sz-accent-100 bg-white p-4"
      >
        <div className="flex items-center gap-2">
          <span className="rounded-[4px] bg-sz-accent-50 px-1.5 py-px text-[10px] font-semibold whitespace-nowrap text-sz-accent-600">
            처음 오셨네요
          </span>
          <b className="flex-1 text-[13px] font-semibold text-sz-n-900">
            {content.title}
          </b>
          <button
            type="button"
            onClick={close}
            aria-label="닫기"
            className="flex size-6 cursor-pointer items-center justify-center rounded-[6px] text-sz-n-500 hover:bg-sz-n-100 hover:text-sz-n-900"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        </div>
        <ol className="mt-3 flex flex-col gap-2">
          {content.lines.map((line, i) => (
            <li
              key={i}
              className="flex items-start gap-2.5 text-[12px] text-sz-n-600 [&_b]:font-semibold [&_b]:text-sz-n-900"
            >
              <span className="mt-px flex size-[18px] shrink-0 items-center justify-center rounded-full bg-sz-n-100 text-[10px] font-semibold text-sz-n-600">
                {i + 1}
              </span>
              <div>{line}</div>
            </li>
          ))}
        </ol>
        <div className="mt-3.5 flex items-center gap-3">
          <Button type="button" onClick={close}>
            알겠어요
          </Button>
          {/* 시안은 탑바 「가이드 다시 보기」 — 운영 셸은 16 프로필 메뉴 「사용 가이드」가 그 자리다 */}
          <span className="text-[10px] text-sz-n-500">
            닫아도 화면 오른쪽 위 프로필 메뉴의 「사용 가이드」에서 다시 볼 수
            있어요
          </span>
        </div>
      </div>
    </div>
  )
}

const MENU_LABEL: Record<GuideCardMenu, string> = {
  contracts: "계약 관리",
  groupbuy: "공구 관리",
  posts: "게시물",
  settlement: "정산 관리",
}
