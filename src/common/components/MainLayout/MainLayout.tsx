import BackButton from "@/common/components/BackButton/BackButton"
import Header from "@/common/components/MainLayout/Header"
import {
  SIDEBAR_STORAGE_KEY,
  SIDEBAR_WIDTH,
} from "@/common/components/MainLayout/config"
import Sidebar from "@/common/components/Sidebar/Sidebar"
import { CREATOR_MENU } from "@/common/constants/menu"
import { useGetShowroomName } from "@/common/hooks/useGetShowroomName"
import { useDismissScreenToasts } from "@/common/components/Toast/useDismissScreenToasts"
import { useGetThreadSummary } from "@/features/connections/hooks/useGetThreadSummary"
import { useGetCreatorContractSummary } from "@/features/contracts/hooks/useCreatorContractQueries"
import { useGetCreatorGroupBuySummary } from "@/features/groupBuy/hooks/useCreatorGroupBuy"
import GuideButton from "@/features/guide/components/GuideButton"
import type { GuideMenuKey } from "@/features/guide/constants/guideContent"
import SuspensionBanner from "@/features/home/components/SuspensionBanner/SuspensionBanner"
import { useAccountStatus } from "@/features/home/hooks/useAccountStatus"
import { useGetSettlementSummary } from "@/features/settlement/hooks/useSettlementQueries"
import { cn } from "@/lib/utils"
import { useEffect, useMemo, useState } from "react"
import { Outlet, useLocation, useNavigate } from "react-router-dom"

/**
 * 셸의 여백·제목·스크롤을 화면이 직접 가져가는 경로들.
 *
 * 연결·소통처럼 좌우 2패널이 화면 끝까지 꽉 차고 **내부 영역만 각자 스크롤**되는
 * 화면은 셸이 `p-6`·`overflow-auto`를 걸면 구조가 깨진다.
 */
const FULL_BLEED_PREFIXES = ["/connections"]

/**
 * 셸이 H1을 그리지 않는 경로 — 화면이 제목을 직접 그린다.
 *
 * 계약 관리는 목록에 설명 줄이 붙고, 상세는 공구명이 제목이라 셸 H1로는 표현할 수 없다.
 * 탑바 crumb는 그대로 셸이 그린다(상세는 `usePageSubtitle("계약서")`로 하위 이름을 올린다).
 */
const SELF_TITLED_PREFIXES = [
  "/contracts",
  "/group-buy",
  "/settlement",
  "/performance",
  // 제목 줄에 [사용 가이드] · 기간 셀렉트가 함께 있다(시안 11 rev.3)
  "/showroom",
]

/** 홈은 화면이 「홈」 제목 줄을 직접 그린다 — 「/」는 접두어로 비교하면 모든 경로에 걸리므로 따로 본다 */
const UNTITLED_PATHS = ["/"]

/**
 * 셸 H1 오른쪽 [사용 가이드](시안 15) — 셸이 제목을 그리는 메뉴 중 가이드가 있는 것.
 * 메뉴 첫 화면(경로가 메뉴 경로와 같고 하위 이름이 없을 때)에만 둔다 — 「새 게시물」 · 「수정」처럼
 * 제목이 바뀌는 화면에는 두지 않는다. 「노출 중지」는 제목이 「게시물」 그대로라 둔다(`keepMenuTitle`).
 */
const SHELL_GUIDE: Partial<Record<string, GuideMenuKey>> = {
  posts: "post",
  "basic-info": "info",
}

export default function MainLayout() {
  const location = useLocation()
  const navigate = useNavigate()

  /**
   * 메뉴 아래 화면명 — `usePageSubtitle`로 자식 화면이 올린다.
   *
   * 라우트가 바뀔 때 여기서 지우지 않는다. 훅의 정리 함수가 이미 언마운트 시점에
   * 되돌리는데, 여기서 또 지우면 새 화면이 올린 값을 이전 화면의 정리가 덮는다.
   */
  const [subtitle, setSubtitle] = useState<string | null>(null)
  // 하위 이름을 crumb에만 올리고 H1 · [사용 가이드]는 메뉴 그대로(게시물 노출 중지 · 시안 08 rev.4)
  const [keepMenuTitle, setKeepMenuTitle] = useState(false)
  // H1이 crumb와 다를 때만(crumb 「수정」 · H1 「게시물 수정」)
  const [pageTitle, setPageTitle] = useState<string | null>(null)
  const shellContext = useMemo(
    () => ({ setSubtitle, setKeepMenuTitle, setPageTitle }),
    []
  )

  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    const stored = localStorage.getItem(SIDEBAR_STORAGE_KEY)
    return stored === null ? true : stored === "true"
  })

  useEffect(() => {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, String(isSidebarOpen))
  }, [isSidebarOpen])

  // 계정 이용 정지(ui-studio-13) — 탑바 배지 「정지」 · 모든 페이지 배너
  const { isSuspended } = useAccountStatus()

  // 화면을 떠나면 그 화면의 경고 · 위험 토스트를 닫는다(시안 14)
  useDismissScreenToasts()

  const isFullBleed = FULL_BLEED_PREFIXES.some(
    prefix =>
      location.pathname === prefix || location.pathname.startsWith(`${prefix}/`)
  )

  const currentMenu = CREATOR_MENU.groups.find(
    item =>
      item.path &&
      (location.pathname === item.path ||
        location.pathname.startsWith(`${item.path}/`))
  )

  const isSelfTitled =
    UNTITLED_PATHS.includes(location.pathname) ||
    SELF_TITLED_PREFIXES.some(
      prefix =>
        location.pathname === prefix ||
        location.pathname.startsWith(`${prefix}/`)
    )

  const shellGuide =
    currentMenu &&
    ((!subtitle && location.pathname === currentMenu.path) || keepMenuTitle)
      ? SHELL_GUIDE[currentMenu.id]
      : undefined

  const { data: threadSummary } = useGetThreadSummary()
  // 계약 GNB 배지 — 내 서명이 필요한 계약 건수. 놓치면 만료라 계약 화면 밖에서도 폴링한다
  const { data: contractSummary } = useGetCreatorContractSummary()
  // 공구 GNB 배지 — 게시물 작성·재등록 · 노출 중지 게시물 수정 · 연장 응답이 필요한 공구 수(서버 actionRequiredCount)
  const { data: groupBuySummary } = useGetCreatorGroupBuySummary()
  // 정산 GNB 배지 — 서버 attentionCount = 조정 요청 가능 창이 열린 정산 확인 중 + 세금계산서 입력 대기 · 반려.
  // 조정 협의의 「내 응답 필요」는 연결·소통 배지(스레드 안 읽음)가 센다 — 같은 조치를 두 번 세지 않는다
  const { data: settlementSummary } = useGetSettlementSummary()
  const { data: showroom } = useGetShowroomName()

  return (
    <div className="flex h-screen bg-sz-n-50">
      <Sidebar
        menu={CREATOR_MENU}
        isOpen={isSidebarOpen}
        badgeCounts={{
          connections: threadSummary?.unreadCount ?? 0,
          contracts: contractSummary?.actionRequiredCount ?? 0,
          groupbuy: groupBuySummary?.actionRequiredCount ?? 0,
          settlement: settlementSummary?.attentionCount ?? 0,
        }}
      />

      <div
        className="flex min-w-0 flex-1 flex-col transition-[margin] duration-300"
        style={{ marginLeft: isSidebarOpen ? 0 : `-${SIDEBAR_WIDTH}px` }}
      >
        <Header
          title={currentMenu?.label}
          subtitle={subtitle}
          showroomName={showroom?.showroomName}
          isSidebarOpen={isSidebarOpen}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          isSuspended={isSuspended}
        />

        <main
          className={cn(
            "flex min-h-0 flex-1 flex-col",
            isFullBleed ? "overflow-hidden" : "overflow-auto p-6"
          )}
        >
          {/*
            시안 `.sb` 한 줄 배너(03 rev.7 H5 · 13 rev.4) — 모든 페이지 본문 맨 위 · 닫기 없음. 정지가 아니면 아무것도 그리지 않는다.
            꽉 찬 화면(연결·소통)은 셸 여백이 없으니 배너에만 여백을 준다
          */}
          <SuspensionBanner
            className={cn("shrink-0", isFullBleed && "mx-6 mt-4")}
          />
          {/* 디자인시스템 H1 — 20px/600 */}
          {!isFullBleed && !isSelfTitled && (currentMenu || subtitle) && (
            <div className="mb-4 flex shrink-0 items-center">
              {/* 메뉴 아래 화면(새 게시물 · 수정 · 노출 중지)은 제목 왼쪽 ←로 목록에 간다(시안 08) */}
              {subtitle && currentMenu?.path && (
                <BackButton
                  label={`${currentMenu.label} 목록으로`}
                  onClick={() => navigate(currentMenu.path as string)}
                />
              )}
              <h1 className="mr-4 min-w-0 flex-1 text-[20px] font-semibold text-sz-n-900">
                {keepMenuTitle
                  ? currentMenu?.label
                  : (pageTitle ?? subtitle ?? currentMenu?.label)}
              </h1>
              {shellGuide && <GuideButton menu={shellGuide} />}
            </div>
          )}
          <Outlet context={shellContext} />
        </main>
      </div>
    </div>
  )
}
