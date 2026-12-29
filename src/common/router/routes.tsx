import type { RouteObject } from "react-router-dom"
import MainLayout from "@/common/components/MainLayout/MainLayout"
import ConnectionsPage from "@/features/connections/pages/ConnectionsPage"
import LoginPage from "@/features/auth/pages/LoginPage"
import SignupPage from "@/features/auth/pages/SignupPage"
import OnboardingPage from "@/features/auth/pages/OnboardingPage"
import NaverCallbackPage from "@/features/auth/pages/NaverCallbackPage"
import { IDENTITY_REDIRECT_PATH } from "@/features/auth/utils/identityRedirect"
import IdentityRedirectPage from "@/features/auth/pages/IdentityRedirectPage"
import KakaoCallbackPage from "@/features/auth/pages/KakaoCallbackPage"
import HomePage from "@/features/home/pages/HomePage"
import PostListPage from "@/features/posts/pages/PostListPage"
import PostEditorPage from "@/features/posts/pages/PostEditorPage"
import PostDetailPage from "@/features/posts/pages/PostDetailPage"
import ShowroomManagementPage from "@/features/showroom/pages/ShowroomManagementPage"
import ContractListPage from "@/features/contracts/pages/ContractListPage"
import ContractDetailPage from "@/features/contracts/pages/ContractDetailPage"
import GroupBuyListPage from "@/features/groupBuy/pages/GroupBuyListPage"
import GroupBuyDetailPage from "@/features/groupBuy/pages/GroupBuyDetailPage"
import SettlementListPage from "@/features/settlement/pages/SettlementListPage"
import SettlementDetailPage from "@/features/settlement/pages/SettlementDetailPage"
import PerformanceListPage from "@/features/performance/pages/PerformanceListPage"
import PerformanceDetailPage from "@/features/performance/pages/PerformanceDetailPage"
import BasicInfoPage from "@/features/basicInfo/pages/BasicInfoPage"
import InvitePage from "@/features/invite/pages/InvitePage"

/**
 * 01m 제안 초대(모바일) — 로그인 없이 열리는 공개 주소. 파트너센터 제안서의 QR · 링크가 여기로 온다.
 * role과 상관없이 열려야 해서 두 라우트 묶음에 모두 넣는다(메인 셸 밖).
 */
const inviteRoute: RouteObject = {
  path: "/invite/:code",
  element: <InvitePage />,
}

/**
 * 크리에이터 권한을 아직 갖지 않은 사용자용 라우트.
 *
 * ⚠️ 여기에는 USER 토큰을 가진 사람도 들어온다 — 신청 이력이 없는 사용자는
 * 로그인 시 USER 토큰을 발급받기 때문이다(신청 API가 로그인을 요구). 그래서
 * accessToken 유무가 아니라 role로 분기한다. router.ts 참고.
 */
export const authRoutes: Array<RouteObject> = [
  { path: "/login", element: <LoginPage /> },
  { path: "/signup", element: <SignupPage /> },
  // 승인 후 최초 로그인(isNewMember) 진입점. 정식 토큰이 없어 authRoutes에 둔다.
  { path: "/onboarding", element: <OnboardingPage /> },
  // 소셜 로그인 팝업 전용 콜백. 각 VITE_*_REDIRECT_URI 및 각 사 콘솔에 등록한 값과
  // 경로가 문자 그대로 일치해야 한다.
  { path: "/oauth/naver/callback", element: <NaverCallbackPage /> },
  { path: "/oauth/kakao/callback", element: <KakaoCallbackPage /> },
  // 휴대폰 본인 인증(회원가입)에서 돌아오는 자리 — utils/identityRedirect.ts의 경로와 같다
  { path: IDENTITY_REDIRECT_PATH, element: <IdentityRedirectPage /> },
  inviteRoute,
  { path: "*", element: <LoginPage /> },
]

/** 승인된 크리에이터(role=CREATOR)용 라우트 — 메인 셸(GNB+탑바) 안에 들어간다. */
export const mainRoutes: Array<RouteObject> = [
  inviteRoute,
  {
    path: "/",
    element: <MainLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "connections", element: <ConnectionsPage /> },
      // GNB #3 계약 관리(§27) — 목록 · 상세. 수신 측이라 작성 화면이 없다
      { path: "contracts", element: <ContractListPage /> },
      { path: "contracts/:contractId", element: <ContractDetailPage /> },
      // GNB #4 공구 관리(§29) — 목록 · 상세. 공구는 계약 체결로만 생겨 생성 화면이 없다
      { path: "group-buy", element: <GroupBuyListPage /> },
      { path: "group-buy/:groupBuyId", element: <GroupBuyDetailPage /> },
      { path: "posts", element: <PostListPage /> },
      { path: "posts/new", element: <PostEditorPage /> },
      { path: "posts/:postId", element: <PostDetailPage /> },
      // GNB #8 쇼룸 관리 — 탭·기간·정렬은 쿼리스트링으로 유지한다
      { path: "showroom", element: <ShowroomManagementPage /> },
      // GNB #6 성과 관리(§49) — 목록 · 공구별 상세. 정산 상세 [성과 관리에서 보기]가 상세로 온다
      { path: "performance", element: <PerformanceListPage /> },
      { path: "performance/:groupBuyId", element: <PerformanceDetailPage /> },
      // GNB #7 정산 관리(§44) — 목록 · 상세. 공구 관리의 [정산 관리 열기 ↗]가 목록으로 온다
      { path: "settlement", element: <SettlementListPage /> },
      { path: "settlement/:settlementId", element: <SettlementDetailPage /> },
      // GNB #9 기본정보 관리(§50) — 탭은 `?tab=settlement|account`
      { path: "basic-info", element: <BasicInfoPage /> },
      { path: "*", element: <HomePage /> },
    ],
  },
]
