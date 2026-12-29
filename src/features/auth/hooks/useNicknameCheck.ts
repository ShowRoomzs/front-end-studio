import { useEffect, useState } from "react"

import {
  joinService,
  type NicknameCheckCode,
} from "@/features/auth/services/joinService"

const NICKNAME_MIN_LENGTH = 2
export const NICKNAME_MAX_LENGTH = 10

/** 소비자 앱 가입(C0-1) · 닉네임 변경과 같은 문구 */
const MESSAGE: Record<NicknameCheckCode, string> = {
  AVAILABLE: "사용할 수 있는 닉네임이에요",
  DUPLICATE: "이미 사용 중인 닉네임이에요",
  PROFANITY: "사용할 수 없는 단어가 포함되어 있어요",
  INVALID_FORMAT: "한글·영문·숫자만 쓸 수 있어요",
}

const DEBOUNCE_MS = 400

/** 앱 닉네임 확인 — 입력을 멈추고 400ms 뒤에 한 번만 묻는다(소비자 앱 `useNicknameCheck`와 같은 규칙) */
export function useNicknameCheck(nickname: string) {
  const trimmed = nickname.trim()
  const [checked, setChecked] = useState<{
    nickname: string
    code: NicknameCheckCode
  } | null>(null)

  const isTooShort = trimmed.length > 0 && trimmed.length < NICKNAME_MIN_LENGTH

  useEffect(() => {
    if (trimmed.length < NICKNAME_MIN_LENGTH) return
    let cancelled = false
    const timer = setTimeout(() => {
      joinService
        .checkNickname(trimmed)
        .then(code => {
          if (!cancelled) setChecked({ nickname: trimmed, code })
        })
        .catch(() => {
          // 통신 실패를 「쓸 수 없음」으로 단정하지 않는다 — 다시 적으면 다시 묻는다
        })
    }, DEBOUNCE_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [trimmed])

  /** 가입할 때 서버가 중복이라고 답하면 칸에 바로 보여 준다 */
  const markDuplicate = () =>
    setChecked({ nickname: trimmed, code: "DUPLICATE" })

  // 지금 적힌 값의 결과만 쓴다 — 고치는 동안 앞 값의 결과가 남지 않게
  const code = checked?.nickname === trimmed ? checked.code : null
  const isAvailable = !isTooShort && code === "AVAILABLE"
  const message = isTooShort
    ? `${NICKNAME_MIN_LENGTH}자 이상 입력해 주세요`
    : code
      ? MESSAGE[code]
      : ""

  return {
    isAvailable,
    isError: isTooShort || (code !== null && code !== "AVAILABLE"),
    message,
    markDuplicate,
  }
}
