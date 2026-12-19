import GuideTour, { type TourStep } from "@/features/guide/components/GuideTour"

export type HomeTourKind = "start" | "todo"

/** 시안 15 A — 첫 로그인 투어 3단계 · 실제 홈(H3) 위에서 */
const START_STEPS: TourStep[] = [
  {
    target: "start-guide",
    place: "right",
    title: "처음엔 이 시작 가이드만 보면 돼요",
    body: (
      <>
        위쪽은 <b>공구가 진행되는 순서</b>, 아래쪽은{" "}
        <b>지금 바로 할 수 있는 일</b>이에요. 브랜드가 연결을 요청하면 이 자리가{" "}
        <b>할 일 목록</b>으로 바뀌어요.
      </>
    ),
  },
  {
    target: "nav",
    place: "right",
    title: "확인할 일이 생기면 메뉴에 숫자가 떠요",
    body: (
      <>
        연결 요청 · 받은 계약처럼 <b>내가 확인할 것이 생긴 메뉴</b> 옆에 숫자가
        표시돼요. <b>게시물 · 쇼룸 관리</b>는 브랜드를 기다리는 동안에도 쓸 수
        있어요.
      </>
    ),
  },
  {
    target: "bell",
    place: "bottom",
    title: "결과는 종 아이콘으로 알려드려요",
    body: (
      <>
        브랜드가 연결을 요청하거나 서명했을 때, 운영팀이 공구 게시물을 승인 ·
        반려했을 때 여기에 알림이 와요. 모든 화면 오른쪽 위에 있어요.
      </>
    ),
  },
]

/** 시안 15 B — 첫 할 일 안내 2단계 · 홈이 할 일 화면(H1)으로 바뀐 뒤 */
const TODO_STEPS: TourStep[] = [
  {
    target: "todo",
    place: "right",
    title: "첫 할 일이 생겼어요",
    body: (
      <>
        이제 홈에는 <b>내가 처리할 일</b>이 기한이 가까운 순서로 나타나요.
        오른쪽 버튼을 누르면 바로 그 화면으로 가요.
      </>
    ),
  },
  {
    target: "calendar",
    place: "right",
    title: "일정은 달력에서 한눈에 봐요",
    body: (
      <>
        파란 막대는 <b>공구 기간</b>, 노란 칩은 <b>내가 챙길 기한</b>이에요.
        막대나 칩을 누르면 해당 공구 · 할 일로 이동해요.
      </>
    ),
  },
]

export default function HomeGuideTour(props: {
  kind: HomeTourKind
  onClose: () => void
}) {
  return props.kind === "start" ? (
    <GuideTour
      steps={START_STEPS}
      finishLabel="시작하기"
      onClose={props.onClose}
    />
  ) : (
    <GuideTour steps={TODO_STEPS} finishLabel="확인" onClose={props.onClose} />
  )
}
