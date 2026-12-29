/** 본인 인증이 끝나지 않은 까닭 — 창(01b S1b · S1c · S1d · S2d)을 고른다 */
export type JoinFailure =
  /** 창을 닫음 · 시간 초과 · 통신사 정보 불일치 */
  | "failed"
  /** 인증사와 연결이 안 됨(502) */
  | "gateway"
  /** 인증 창 자체가 열리지 않음 */
  | "window"
  /** 같은 명의로 이미 가입함 */
  | "registered"
  /** 만 19세(또는 만 14세) 미만 */
  | "underAge"
  /** 가입용 토큰의 시간이 지남 */
  | "expired"
  /** 같은 이메일로 이미 가입함 */
  | "email"

/**
 * 회원가입 진행 상태 — 주소가 아니라 history state로 들고 다닌다(가입용 토큰을 주소에 남기지 않는다).
 * `/signup`과 `/invite/:code`가 같이 쓴다. 새로고침해도 단계가 남는다.
 */
export type JoinRouteState =
  | {
      registerToken: string
      /** 본인 인증을 마침 → S2 회원가입 */
      identityDone?: boolean
      /** 휴대폰에서 인증 화면을 다녀왔는데 실패함 → S1 위에 창 */
      failure?: JoinFailure
    }
  /** 가입을 마침 → S3 활동 채널부터(4단계 중 3단계 · [이전] 없음) */
  | { joined: true }
