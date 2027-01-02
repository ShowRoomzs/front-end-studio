import SuspendedTooltip from "@/common/components/Suspension/SuspendedTooltip"
import { notify } from "@/common/lib/notify"
import { copyShowroomLink } from "@/common/utils/copyText"
import { notifySaveFailure, resetSaveFailure } from "@/common/utils/saveFailure"
import { useAccountStatus } from "@/features/home/hooks/useAccountStatus"
import AvatarUploader from "@/features/showroom/components/ProfileForm/AvatarUploader"
import { Field } from "@/features/showroom/components/ProfileForm/FormField"
import { inputClass } from "@/features/showroom/components/ProfileForm/formStyles"
import ShowroomNameInput from "@/features/showroom/components/ProfileForm/ShowroomNameInput"
import {
  CardActions,
  CardSection,
  NoteBox,
  ShowroomCard,
} from "@/features/showroom/components/ShowroomCard/ShowroomCard"
import {
  ERROR_MESSAGE,
  INTRODUCTION_MAX_LENGTH,
  SHOWROOM_NAME_MIN_LENGTH,
} from "@/features/showroom/constants/params"
import { useCheckShowroomName } from "@/features/showroom/hooks/useCheckShowroomName"
import { useUpdateShowroomProfile } from "@/features/showroom/hooks/useShowroomQueries"
import type { ShowroomProfile } from "@/features/showroom/types"
import { validateInstagramUrl } from "@/features/showroom/utils/validateInstagramUrl"
import { cn } from "@/lib/utils"
import { useCallback, useEffect, useState } from "react"

interface FormValues {
  showroomName: string
  profileImageUrl: string
  introduction: string
  instagramUrl: string
}

function toFormValues(profile: ShowroomProfile): FormValues {
  return {
    showroomName: profile.showroomName,
    profileImageUrl: profile.profileImageUrl ?? "",
    introduction: profile.introduction ?? "",
    instagramUrl: profile.instagramUrl ?? "",
  }
}

/**
 * S1~S4 — 쇼룸 프로필 폼.
 *
 * **저장 버튼은 `dirty && !errors`일 때만 활성이다.** 유효해도 바꾼 게 없으면 비활성 —
 * 누를 이유가 없는 버튼을 살려 두면 눌러 보게 되고, 그때마다 서버가 같은 값을 다시 쓴다.
 *
 * 에러 문구를 띄우는 건 **중복 · 형식 · 파일** 셋뿐이다(§22-2). 쇼룸명이 비었을 때는
 * 문구 없이 버튼만 비활성으로 둔다. 중복과 형식 오류는 **동시에** 뜰 수 있다.
 *
 * 계정 이용 정지(시안 13) — 쇼룸명만 잠근다. 이름을 바꾸면 소비자 · 브랜드가 정지된 계정을 다른 계정으로
 * 오인한다. 소개글 · 프로필 이미지는 정지 사유를 고치는 수단일 수 있어 그대로 둔다(서버 `SHOWROOM_NAME_CHANGE` 409).
 */
export default function ProfileForm(props: { profile: ShowroomProfile }) {
  const { profile } = props

  const [values, setValues] = useState<FormValues>(() => toFormValues(profile))
  const [nameError, setNameError] = useState<string | null>(null)
  const { isSuspended } = useAccountStatus()

  const { mutateAsync: checkName } = useCheckShowroomName()
  const { mutateAsync: updateProfile, isPending: isSaving } =
    useUpdateShowroomProfile()

  /*
    저장이 끝나면 서버가 돌려준 값이 새 기준선이 된다 — 그래야 저장 직후 버튼이
    다시 비활성으로 돌아간다.
  */
  useEffect(() => {
    setValues(toFormValues(profile))
    setNameError(null)
  }, [profile])

  const instagramError = validateInstagramUrl(values.instagramUrl)
  const trimmedName = values.showroomName.trim()

  const isDirty =
    trimmedName !== profile.showroomName ||
    values.profileImageUrl !== (profile.profileImageUrl ?? "") ||
    values.introduction.trim() !== (profile.introduction ?? "") ||
    values.instagramUrl.trim() !== (profile.instagramUrl ?? "")

  const canSave =
    isDirty &&
    !nameError &&
    !instagramError &&
    trimmedName.length >= SHOWROOM_NAME_MIN_LENGTH

  const handleNameBlur = useCallback(async () => {
    const name = values.showroomName.trim()

    /*
      묻지 않는 두 경우.

      ① 안 바꿨으면 물어볼 것이 없다 — 자기 이름이 중복으로 잡힌다.
      ② 아직 2자가 안 됐으면 **미완성 입력**이다. 서버는 이걸 `INVALID_FORMAT`으로
         돌려주는데, 타이핑 도중 한 글자마다 붉은 문구가 떴다 사라지면 고쳐야 할
         것이 있다고 오해한다. 길이 미달은 저장 버튼 비활성으로 이미 말하고 있다.
    */
    if (
      name === profile.showroomName ||
      name.length < SHOWROOM_NAME_MIN_LENGTH
    ) {
      setNameError(null)
      return
    }

    try {
      const result = await checkName(name)

      /*
        `isAvailable`만 보면 안 된다 — 서버는 중복과 형식 오류를 `code`로 나눠 준다.
        둘을 뭉치면 형식이 틀렸을 때도 "이미 사용 중"이라고 거짓말을 하게 된다.
      */
      if (result.code === "DUPLICATE") {
        setNameError(ERROR_MESSAGE.NAME_DUPLICATE)
        return
      }
      if (result.code === "INVALID_FORMAT") {
        // 화면 필터가 놓친 형식 오류(정책이 어긋난 경우) — 서버 문구를 그대로 보여 준다
        setNameError(result.message)
        return
      }
      setNameError(null)
    } catch {
      // 확인에 실패하면 막지 않는다 — 최종 판정은 저장 시 서버가 한다
      setNameError(null)
    }
  }, [checkName, profile.showroomName, values.showroomName])

  const handleSave = async () => {
    if (!canSave || isSaving) {
      return
    }

    try {
      await updateProfile({
        // 정지 중에는 쇼룸명을 원래 값 그대로 보낸다(바뀌면 서버가 409)
        showroomName: isSuspended ? profile.showroomName : trimmedName,
        // 삭제는 빈 문자열이다 — null을 보내면 서버가 "안 바꿈"으로 읽는다
        profileImageUrl: values.profileImageUrl,
        introduction: values.introduction.trim(),
        instagramUrl: values.instagramUrl.trim(),
      })
      resetSaveFailure("쇼룸 정보를 저장하지")
      notify.success("쇼룸 정보를 저장했어요")
    } catch (error) {
      notifySaveFailure({
        what: "쇼룸 정보를 저장하지",
        error,
        onRetry: () => void handleSave(),
      })
    }
  }

  const handleCopyUrl = () =>
    copyShowroomLink(profile.showroomUrl, { withPreview: true })

  return (
    <ShowroomCard title="쇼룸 프로필" note="소비자에게 공개되는 정보">
      <CardSection>
        <AvatarUploader
          imageUrl={values.profileImageUrl}
          onChange={imageUrl =>
            setValues(prev => ({ ...prev, profileImageUrl: imageUrl }))
          }
        />
        <NoteBox className="mt-3">
          쇼룸 프로필은 <b className="text-sz-n-900">소비자 앱 계정과 따로</b>
          예요. 여기서 바꿔도 앱 계정의 닉네임 · 프로필 이미지는 그대로예요.
        </NoteBox>
      </CardSection>

      <CardSection>
        <Field
          label="쇼룸명"
          htmlFor="showroom-name"
          required
          error={nameError}
          hint="특수문자 없이 2~20자 · 중복 불가 · 소비자에게 보이는 이름"
        >
          <SuspendedTooltip active={isSuspended} className="flex w-full">
            <ShowroomNameInput
              value={values.showroomName}
              onChange={showroomName =>
                setValues(prev => ({ ...prev, showroomName }))
              }
              onBlur={() => void handleNameBlur()}
              hasError={!!nameError}
              disabled={isSuspended}
            />
          </SuspendedTooltip>
        </Field>

        {/*
          쇼룸 주소는 수정 경로가 없다 — 수정 요청 DTO에 필드 자체가 없다.
          링크가 바뀌면 인플루언서가 이미 뿌려 둔 링크가 전부 죽기 때문이다.
          주소는 쇼룸명이 아니라 신청 때 받은 계정 아이디로 만들어진다(서버 ShowroomAddressGenerator · 시안 11 rev.2)
        */}
        <Field
          label="쇼룸 주소"
          hint="신청할 때 적은 계정 아이디로 만들어져요. 인스타그램 프로필 · 스토리에 이 링크를 걸어 두세요. 브랜드는 이 @아이디로 찾아 연결 요청을 보내요."
        >
          <div className="flex items-center gap-1.5">
            <div className="flex h-9 min-w-0 flex-1 items-center rounded-[6px] border border-sz-n-200 bg-sz-n-50 px-3 text-[12px] text-sz-n-600">
              <span className="truncate">{profile.showroomUrl}</span>
              <span className="ml-auto shrink-0 pl-2.5 text-[11px] text-sz-n-400">
                자동 생성
              </span>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyUrl()}
              className="inline-flex h-8 shrink-0 cursor-pointer items-center rounded-[6px] border border-sz-n-300 bg-white px-3.5 text-[12px] font-medium text-sz-n-900 hover:bg-sz-n-100"
            >
              복사
            </button>
          </div>
        </Field>

        <Field label="쇼룸 소개글" htmlFor="showroom-introduction">
          <textarea
            id="showroom-introduction"
            value={values.introduction}
            maxLength={INTRODUCTION_MAX_LENGTH}
            placeholder="쇼룸을 소개하는 문장을 적어 주세요"
            onChange={event =>
              setValues(prev => ({ ...prev, introduction: event.target.value }))
            }
            className={inputClass(
              false,
              "block h-[70px] resize-none leading-[1.6]"
            )}
          />
          {/* 상한에서 입력이 막히므로 초과 상태가 없다 — 에러 문구도 없다 */}
          <div
            className={cn(
              "mt-1 text-right text-[11px] tabular-nums",
              values.introduction.length >= INTRODUCTION_MAX_LENGTH
                ? "text-sz-n-700"
                : "text-sz-n-400"
            )}
          >
            {values.introduction.length} / {INTRODUCTION_MAX_LENGTH}
          </div>
        </Field>

        <Field
          label="인스타그램 URL"
          htmlFor="showroom-instagram"
          error={instagramError}
          hint="쇼룸 화면에 보여요. 처음에는 가입할 때 적은 채널 주소가 들어가 있고, 여기서 고칠 수 있어요."
        >
          <input
            id="showroom-instagram"
            type="text"
            value={values.instagramUrl}
            placeholder="인스타그램 주소"
            onChange={event =>
              setValues(prev => ({ ...prev, instagramUrl: event.target.value }))
            }
            className={inputClass(!!instagramError)}
          />
        </Field>
      </CardSection>

      <CardActions>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={!canSave || isSaving}
          className="inline-flex h-8 items-center rounded-[6px] bg-sz-accent-500 px-3.5 text-[12px] font-medium text-white hover:enabled:bg-sz-accent-600 disabled:cursor-not-allowed disabled:bg-sz-n-100 disabled:text-sz-n-400"
        >
          {isSaving ? "저장 중" : "저장"}
        </button>
      </CardActions>
    </ShowroomCard>
  )
}
