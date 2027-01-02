import { Button } from "@/components/ui/button"
import GuideButton from "@/features/guide/components/GuideButton"
import HomeCalendar from "@/features/home/components/HomeCalendar"
import LiveStrip from "@/features/home/components/LiveStrip"
import { RewardCard, ShowroomCard } from "@/features/home/components/SideCards"
import StartGuide from "@/features/home/components/StartGuide"
import TodoList from "@/features/home/components/TodoList"
import {
  useGetCreatorHome,
  useGetHomeLive,
} from "@/features/home/hooks/useHomeQueries"
import { useNow } from "@/features/home/hooks/useNow"
import { kstDateKey } from "@/features/home/utils/date"
import { useState } from "react"

/** 시안 03 `.page-h` — 「홈」 제목 줄 + 오른쪽 끝 [사용 가이드](시안 15 · 2026.12.20) */
function PageTitle() {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <h1 className="text-[20px] font-semibold text-sz-n-900">홈</h1>
      <GuideButton menu="home" />
    </div>
  )
}

/** 왼쪽 달력 · 오른쪽 340 카드 열(시안 03 L1) — 좁은 창에서는 한 줄로 쌓는다 */
const GRID_CLASS =
  "grid grid-cols-[minmax(0,1fr)_340px] gap-5 max-[1180px]:grid-cols-1"

function HomeSkeleton() {
  return (
    <div className={`${GRID_CLASS} animate-pulse`}>
      <div className="h-[600px] rounded-[8px] bg-sz-n-100" />
      <div className="flex flex-col gap-3">
        <div className="h-[300px] rounded-[8px] bg-sz-n-100" />
        <div className="h-[130px] rounded-[8px] bg-sz-n-100" />
        <div className="h-[150px] rounded-[8px] bg-sz-n-100" />
      </div>
    </div>
  )
}

/**
 * 쇼룸 스튜디오 홈 — ui-studio-03-home rev.9(H1 · H2 · H3 · H4 · H5 · 알림 종 H1a는 탑바).
 * 왼쪽 = 일정 달력 · 오른쪽 = 처리할 일 → 리워드 → 쇼룸(L1). 가입 직후(H3)만 시작 가이드가 왼쪽을 쓰고 달력은 그 아래로 내려간다.
 * 할 일 문구 · 정지 중 막힘은 서버가 정한다(1017 설계서 5-0).
 */
export default function HomePage() {
  const now = useNow()
  const todayKey = kstDateKey(now)
  const [month, setMonth] = useState(() => todayKey.slice(0, 7))
  const [focus, setFocus] = useState<{ key: string; at: number } | null>(null)

  const { data: home, isPending, isError, refetch } = useGetCreatorHome()
  const { data: liveData } = useGetHomeLive(home != null)

  if (isPending) {
    return (
      <>
        <PageTitle />
        <HomeSkeleton />
      </>
    )
  }

  if (isError) {
    return (
      <>
        <PageTitle />
        <div className="flex flex-col items-center gap-3 rounded-[8px] border border-sz-n-200 bg-white p-10 text-center">
          <p className="text-[13px] text-sz-n-600">
            홈을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => refetch()}
          >
            다시 시도
          </Button>
        </div>
      </>
    )
  }

  const live = liveData !== undefined ? liveData : home.live
  const isNewMember = home.guide.visible

  const calendar = (
    <HomeCalendar
      month={month}
      onChangeMonth={setMonth}
      todayKey={todayKey}
      todos={home.todos}
      upcoming={home.upcoming}
      onSelectTodo={key => setFocus({ key, at: Date.now() })}
      isNewMember={isNewMember}
      className={isNewMember ? "mt-4" : "flex-1"}
    />
  )

  return (
    <div>
      <PageTitle />
      {live && <LiveStrip live={live} now={now} />}
      {isNewMember ? (
        <div className={`${GRID_CLASS} items-start`}>
          <div className="min-w-0">
            <div className="text-[22px] font-semibold text-sz-n-900">
              쇼룸 스튜디오에 오신 걸 환영해요
            </div>
            <div className="mt-1 text-[12px] text-sz-n-500">
              브랜드와 공구를 진행하고 리워드를 받는 곳이에요 · 처음이라면 아래
              순서만 알아두세요
            </div>
            <StartGuide guide={home.guide} />
            {calendar}
          </div>
          {/* 시안 `.side-c` — 제목 줄 아래 첫 카드와 높이를 맞춘다 */}
          <div className="flex flex-col gap-3 pt-[71px] max-[1180px]:pt-0">
            <RewardCard reward={home.reward} />
            <ShowroomCard showroom={home.showroom7d} isNewMember />
          </div>
        </div>
      ) : (
        <div className={GRID_CLASS}>
          <div className="flex min-w-0 flex-col">{calendar}</div>
          <div className="flex min-w-0 flex-col gap-3">
            <TodoList todos={home.todos} todayKey={todayKey} focus={focus} />
            <RewardCard reward={home.reward} />
            <ShowroomCard showroom={home.showroom7d} />
          </div>
        </div>
      )}
    </div>
  )
}
