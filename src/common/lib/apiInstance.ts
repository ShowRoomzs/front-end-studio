import axios, { isAxiosError } from "axios"
import toast from "react-hot-toast"
import { COOKIE_NAME } from "@/common/constants/cookie"
import { SUSPENDED_TOOLTIP } from "@/common/constants/suspension"
import { cookie } from "@/common/lib/cookie"
import { notify } from "@/common/lib/notify"
import { queryClient } from "@/common/lib/queryClient"
import { PROPOSAL_CHANGED_CODE } from "@/common/utils/proposalUpdate"
import { errorInquiryAction } from "@/common/utils/operatorRequest"
import { HOME_QUERY_KEYS } from "@/features/home/constants/params"

const SERVER_ERROR_MESSAGE =
  "일시적인 오류가 생겼어요. 잠시 후 다시 시도해 주세요."

export const apiInstance = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}/v1`,
})

apiInstance.interceptors.request.use(config => {
  const accessToken = cookie.get(COOKIE_NAME.ACCESS_TOKEN)
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

interface RefreshResponse {
  accessToken: string
  refreshToken?: string
}

/*
  액세스 토큰 만료(401) 시 한 번만 갱신한다. 갱신이 없으면 만료 뒤 모든 요청이 401이 되고,
  30초 폴링(GNB 배지)마다 오류 토스트가 쌓인다. 동시에 여러 요청이 401을 받아도
  갱신 요청은 하나만 나가도록 진행 중인 약속을 공유한다.
*/
let refreshing: Promise<string> | null = null

function refreshAccessToken(refreshToken: string) {
  refreshing ??= axios
    .post<RefreshResponse>(
      `${import.meta.env.VITE_API_URL}/v1/user/auth/refresh`,
      { refreshToken }
    )
    .then(({ data }) => {
      cookie.set(COOKIE_NAME.ACCESS_TOKEN, data.accessToken, { path: "/" })
      if (data.refreshToken) {
        cookie.set(COOKIE_NAME.REFRESH_TOKEN, data.refreshToken, { path: "/" })
      }
      return data.accessToken
    })
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

/*
  갱신 토큰도 만료 · 폐기(서버 4xx)면 로그인이 끝난 것이다 — 쿠키를 지우고 로그인 화면으로 보낸다.
  그대로 두면 셸만 뜬 채 모든 화면이 「불러오지 못했어요」로 남고 30초 폴링마다 401이 쌓인다(12-19 운영 확인).
  네트워크 단절(응답 없음)은 로그인을 지우지 않는다. 여러 요청이 동시에 실패해도 한 번만 이동한다.
*/
let sessionEnded = false

function endSession() {
  if (sessionEnded) return
  sessionEnded = true
  cookie.remove(COOKIE_NAME.ACCESS_TOKEN, { path: "/" })
  cookie.remove(COOKIE_NAME.REFRESH_TOKEN, { path: "/" })
  cookie.remove(COOKIE_NAME.ROLE, { path: "/" })
  toast.error("로그인이 만료되었어요. 다시 로그인해 주세요.", {
    id: "session-expired",
  })
  // role이 바뀌면 라우트 트리가 통째로 바뀌므로 같은 라우터 안 이동 대신 문서를 새로 띄운다(OnboardingPage 참고)
  window.location.replace("/login")
}

apiInstance.interceptors.response.use(
  res => res,
  async error => {
    const config = error.config
    const refreshToken = cookie.get(COOKIE_NAME.REFRESH_TOKEN)
    // `_retry` — 갱신 후 재요청이 또 401이면 갱신→재요청이 무한히 돈다. 한 요청당 한 번만.
    if (
      error.response?.status === 401 &&
      config &&
      !config._retry &&
      refreshToken
    ) {
      config._retry = true
      try {
        const accessToken = await refreshAccessToken(refreshToken)
        config.headers.Authorization = `Bearer ${accessToken}`
        return await apiInstance(config)
      } catch (refreshError) {
        const status = isAxiosError(refreshError)
          ? refreshError.response?.status
          : undefined
        if (status !== undefined && status >= 400 && status < 500) {
          endSession()
          return Promise.reject(error)
        }
        // 그 밖의 갱신 실패(네트워크 · 5xx)는 원래 401로 돌려준다 — 아래 토스트 경로로 흘려 원인을 가리지 않는다
      }
    }

    // 갱신 토큰 없이 받은 401 — 갱신할 길이 없으니 로그인이 끝난 것이다
    if (
      error.response?.status === 401 &&
      !refreshToken &&
      cookie.get(COOKIE_NAME.ACCESS_TOKEN)
    ) {
      endSession()
      return Promise.reject(error)
    }

    /*
      정지로 막힌 행위(409 CREATOR_SUSPENDED · 시안 13) — 화면이 아직 정지를 모르고 버튼을 열어 둔 경우다.
      서버 문장은 합니다체(「…이용할 수 없는 기능입니다.」)라 코드로 해요체 고정 문구로 바꾼다(1220 Z-9) —
      응답 본문을 고쳐 두면 아래 토스트와 `response.data.message`를 읽는 호출부가 모두 같은 말을 쓴다.
      계정 상태도 다시 읽어 배너 · 비활성을 맞춘다.
    */
    if (error.response?.data?.code === "CREATOR_SUSPENDED") {
      error.response.data.message = SUSPENDED_TOOLTIP
      void queryClient.invalidateQueries({
        queryKey: [HOME_QUERY_KEYS.ACCOUNT_STATUS],
      })
    }

    // error.response는 네트워크 단절·CORS·타임아웃에서 undefined다.
    // 여기서 옵셔널 체이닝 없이 접근하면 원래 에러가 TypeError로 덮여
    // 호출부가 실제 원인을 알 수 없게 된다.
    // 「제안 내용이 바뀌었어요」는 화면이 창으로 알린다(시안 04 S16b · 01m I1e)
    if (
      error.config?.suppressErrorToast !== true &&
      error.response?.data?.code !== PROPOSAL_CHANGED_CODE
    ) {
      // 위험 토스트는 자동으로 닫히지 않는다(시안 14) — 같은 문구는 id로 묶어 쌓지 않는다(폴링 실패 반복)
      const message = error.response?.data?.message ?? SERVER_ERROR_MESSAGE
      // 저장 · 제출 실패(조회가 아닌 요청)에는 [문의하기] — 정지로 막힌 행위는 배너의 [이의 신청하기]가 맡는다
      const code = error.response?.data?.code
      const canInquire =
        cookie.get(COOKIE_NAME.ROLE) === "CREATOR" &&
        (error.config?.method ?? "get").toLowerCase() !== "get" &&
        code !== "CREATOR_SUSPENDED"
      notify.danger(message, {
        id: message,
        actions: canInquire ? [errorInquiryAction(message, code)] : undefined,
      })
    }
    return Promise.reject(error)
  }
)
