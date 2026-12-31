import type { ReactNode } from "react"

import { AlertModal, ModalButton } from "@/features/auth/components/AlertModal"
import type { SocialType } from "@/features/auth/services/authService"
import type { JoinFailure } from "@/features/auth/types/join"

const SOCIAL_NAME: Record<SocialType, string> = {
  KAKAO: "카카오",
  NAVER: "네이버",
  APPLE: "Apple",
  GOOGLE: "Google",
}

/** 01 E 회원이 아님 — 첫 줄의 이름은 누른 버튼을 따라간다. 초대(01m I2a)에서는 아래에서 올라오는 창 */
export function NotMemberModal(props: {
  provider: SocialType
  sheet?: boolean
  onClose: () => void
  onJoin: () => void
}) {
  const { provider, sheet, onClose, onJoin } = props
  return (
    <AlertModal
      sheet={sheet}
      title="아직 회원이 아니에요"
      actions={
        <>
          <ModalButton variant="line" onClick={onClose}>
            닫기
          </ModalButton>
          <ModalButton variant="primary" onClick={onJoin}>
            회원가입
          </ModalButton>
        </>
      }
    >
      {SOCIAL_NAME[provider]}로 가입한 계정을 찾을 수 없어요.
      <br />
      다른 계정으로 가입했는지 확인해 주세요.
    </AlertModal>
  )
}

/** 01 E2 같은 이메일로 이미 가입함 — 어떤 소셜 계정인지는 알려 주지 않는다 */
export function EmailTakenModal(props: {
  sheet?: boolean
  onClose: () => void
}) {
  const { sheet, onClose } = props
  return (
    <AlertModal
      sheet={sheet}
      title="이미 가입한 이메일이에요"
      actions={
        <ModalButton variant="primary" onClick={onClose}>
          확인
        </ModalButton>
      }
    >
      같은 이메일을 쓰는 계정이 있어요.
      <br />
      가입한 계정으로 로그인해 주세요.
    </AlertModal>
  )
}

/** 01b S2c 회원가입 나가기 */
export function LeaveJoinModal(props: {
  sheet?: boolean
  onClose: () => void
  onLeave: () => void
}) {
  const { sheet, onClose, onLeave } = props
  return (
    <AlertModal
      sheet={sheet}
      title="회원가입을 그만두고 나갈까요?"
      actions={
        <>
          <ModalButton variant="line" onClick={onClose}>
            닫기
          </ModalButton>
          <ModalButton variant="primary" onClick={onLeave}>
            나가기
          </ModalButton>
        </>
      }
    >
      지금까지 적은 내용은 저장되지 않아요.
    </AlertModal>
  )
}

/** 다시 인증할 수 있는 실패(S1b) — 제목과 설명은 소비자 앱 `identityFailureCopy`와 같다 */
const RETRY_COPY = {
  failed: {
    title: "인증이 완료되지 않았어요",
    lines: [
      "시간이 초과되었거나 인증 창이 닫혔어요.",
      "잠시 후 다시 시도해 주세요.",
    ],
  },
  gateway: {
    title: "인증이 완료되지 않았어요",
    lines: ["인증사와 연결이 원활하지 않아요.", "잠시 후 다시 시도해 주세요."],
  },
  window: {
    title: "본인 인증 창을 열지 못했어요",
    lines: [
      "본인 인증 서비스 연결에 문제가 있어요.",
      "잠시 후 다시 시도해 주세요.",
    ],
  },
} as const

/** 다시 해도 결과가 같은 실패(S1c · S1d · S2d) — 로그인 화면으로만 간다 */
const END_COPY = {
  registered: {
    title: "이미 가입된 명의예요",
    lines: [
      "같은 명의로 가입한 계정이 있어요.",
      "처음 가입한 계정으로 로그인해 주세요.",
    ],
    button: "로그인 화면으로",
  },
  underAge: {
    title: "만 19세 이상만 신청할 수 있어요",
    lines: [
      "본인 인증 결과 만 19세 미만으로 확인됐어요.",
      "인증 정보는 바로 삭제돼요.",
    ],
    button: "확인",
  },
  expired: {
    title: "가입 시간이 지났어요",
    lines: ["처음부터 다시 로그인해 주세요."],
    button: "로그인 화면으로",
  },
} as const

export function JoinFailureModal(props: {
  failure: JoinFailure
  sheet?: boolean
  onClose: () => void
  onRetry: () => void
  onLogin: () => void
  /** 만 19세 미만 [확인] — 로그인은 로그인 화면(S1d), 초대는 제안서(01m I2b3)로 돌아간다 */
  onUnderAge?: () => void
}) {
  const { failure, sheet, onClose, onRetry, onLogin } = props
  const onUnderAge = props.onUnderAge ?? onLogin

  if (failure === "email") {
    return <EmailTakenModal sheet={sheet} onClose={onLogin} />
  }

  if (failure === "failed" || failure === "gateway" || failure === "window") {
    const copy = RETRY_COPY[failure]
    return (
      <AlertModal
        sheet={sheet}
        title={copy.title}
        actions={
          <>
            <ModalButton variant="line" onClick={onClose}>
              닫기
            </ModalButton>
            <ModalButton variant="primary" onClick={onRetry}>
              다시 인증하기
            </ModalButton>
          </>
        }
      >
        <Lines lines={copy.lines} sheet={sheet} />
      </AlertModal>
    )
  }

  const copy = END_COPY[failure]
  return (
    <AlertModal
      sheet={sheet}
      title={copy.title}
      actions={
        <ModalButton
          variant="primary"
          onClick={failure === "underAge" ? onUnderAge : onLogin}
        >
          {copy.button}
        </ModalButton>
      }
    >
      <Lines lines={copy.lines} sheet={sheet} />
    </AlertModal>
  )
}

/** 창은 줄마다 나누고, 초대의 아래 창은 폭이 좁아 한 문단으로 흐르게 둔다(01m I2b1~I2b3) */
function Lines({
  lines,
  sheet,
}: {
  lines: readonly string[]
  sheet?: boolean
}): ReactNode {
  if (sheet) return lines.join(" ")
  return lines.map(line => (
    <span key={line} className="block">
      {line}
    </span>
  ))
}
