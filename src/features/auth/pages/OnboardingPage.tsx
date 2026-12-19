import { useEffect, useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { useLocation, useNavigate } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { isAxiosError } from "axios"

import { AuthShell } from "@/common/components/Auth/AuthShell"
import { FormField, RequiredMark } from "@/common/components/Auth/FormField"
import {
  SELECT_CHEVRON_STYLE,
  authButtonClass,
  authInputClass,
  authReadonlyBoxClass,
} from "@/common/components/Auth/authStyles"
import { useCookie } from "@/common/hooks/useCookie"
import { useGetBanks } from "@/common/hooks/useGetBanks"
import { COOKIE_NAME } from "@/common/constants/cookie"
import TaxTypeRadio from "@/common/components/TaxTypeRadio/TaxTypeRadio"
import {
  issuesCashReceipt,
  TAX_TYPE_AVAILABLE,
  type TaxType,
} from "@/common/constants/taxType"
import { QUERY_KEYS } from "@/common/constants/queryKeys"
import { AcctNumberField } from "@/features/auth/components/AcctNumberField"
import { NoticeBox } from "@/features/auth/components/NoticeBox"
import { RadioToggle } from "@/features/auth/components/RadioToggle"
import {
  ResidentNumberField,
  type ResidentNumberValue,
} from "@/features/auth/components/ResidentNumberField"
import { ShowroomNameField } from "@/features/auth/components/ShowroomNameField"
import { UploadField } from "@/features/auth/components/UploadField"
import {
  authService,
  type CreatorBusinessType,
} from "@/features/auth/services/authService"
import {
  RESIDENT_NUMBER_BACK_LENGTH,
  RESIDENT_NUMBER_FRONT_LENGTH,
  RESIDENT_NUMBER_INVALID_MESSAGE,
  isValidResidentNumber,
  validateAccountNumber,
  validateBusinessRegistrationNumber,
  validateShowroomName,
} from "@/features/auth/utils/studioValidation"

const SERVER_ERROR_MESSAGE =
  "일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요."

const BANK_PLACEHOLDER = ""

// 서버는 "이미 사용 중인 쇼룸명입니다."까지만 준다. 시안 state C는 다음 행동까지 안내하므로
// 중복일 때만 시안 문구를 쓰고, 그 외 사유는 서버 메시지를 그대로 보여준다.
const SHOWROOM_NAME_DUPLICATED_MESSAGE =
  "이미 사용 중인 쇼룸명입니다. 다른 이름을 입력해 주세요."

type OnboardingForm = {
  showroomName: string
  businessType: CreatorBusinessType
  businessRegistrationNumber: string
  businessLicenseImageUrl: string
  /** 사업자만 · 12.10 과세유형 3값 — 서버 미구현이라 DEV에서만 노출 · 필수(TAX_TYPE_AVAILABLE) */
  taxType: TaxType | null
  /** 비사업자만 — 사업자로 바꾸면 등록 해제된다(shouldUnregister) */
  residentNumber: ResidentNumberValue
  bankCode: string
  accountNumber: string
  bankBookImageUrl: string
}

const EMPTY_RESIDENT_NUMBER: ResidentNumberValue = { front: "", back: "" }

/**
 * ui-studio-02-onboarding (rev.4) — 승인 후 첫 로그인 시 강제 진입하는 활성화 게이트.
 *
 * 상태 4종은 별도 라우팅이 아니라 같은 화면의 유효성 결과 차이다:
 *   A 초기(개인·비사업자 기본값) · B 사업자 선택(사업자등록번호 · 등록증 · 과세유형 조건부 노출)
 *   C 유효성 에러 · D 활성화(필수 전체 유효)
 *
 * ⚠️ rev.1(카드 520px·컨트롤 44px·자체 파일 컴포넌트)은 폐기됐다.
 * rev.2는 파트너센터와 같은 480px·40px이며 컨트롤도 size="sm"을 쓴다.
 *
 * 필수 미입력은 에러 문구 없이 **버튼 비활성만으로** 표현한다(시안 §4-1).
 * 실제로 뜨는 에러는 파일 형식·용량, 쇼룸명 중복/형식, 사업자등록번호 형식뿐이다.
 */
export default function OnboardingPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [, setAccessToken] = useCookie<string>(COOKIE_NAME.ACCESS_TOKEN)
  const [, setRefreshToken] = useCookie<string>(COOKIE_NAME.REFRESH_TOKEN)
  const [, setRole] = useCookie<string>(COOKIE_NAME.ROLE)

  const registerToken = (location.state as { registerToken?: string } | null)
    ?.registerToken

  const [serverError, setServerError] = useState<string | null>(null)
  // 쇼룸명 중복 검사 결과 — RHF 밖에서 관리한다(서버 응답이라 동기 validate로 못 넣는다)
  const [nameCheck, setNameCheck] = useState<{
    checked: string
    available: boolean
    message: string
  } | null>(null)

  const {
    control,
    handleSubmit,
    formState: { errors, isValid, isSubmitting },
  } = useForm<OnboardingForm>({
    mode: "onChange",
    defaultValues: {
      showroomName: "",
      businessType: "INDIVIDUAL",
      businessRegistrationNumber: "",
      businessLicenseImageUrl: "",
      taxType: null,
      residentNumber: EMPTY_RESIDENT_NUMBER,
      bankCode: BANK_PLACEHOLDER,
      accountNumber: "",
      bankBookImageUrl: "",
    },
  })

  const businessType = useWatch({ control, name: "businessType" })
  const showroomName = useWatch({ control, name: "showroomName" })
  const isBusiness = businessType === "BUSINESS"
  const taxType = useWatch({ control, name: "taxType" })

  const { data: banks, isLoading: banksLoading } = useGetBanks()

  // 쇼룸 주소·예금주는 서버가 가진 값이라 조회해서 읽기전용으로 채운다.
  const {
    data: registrationInfo,
    isError: registrationInfoError,
    error: registrationInfoErrorObj,
  } = useQuery({
    queryKey: [QUERY_KEYS.CREATOR_REGISTRATION_INFO],
    queryFn: () => authService.getRegistrationInfo(registerToken!),
    enabled: !!registerToken,
    staleTime: Infinity,
    retry: false,
  })

  // registerToken 없이 들어온 경우(직접 URL 접근·새로고침) — 되살릴 방법이 없다.
  useEffect(() => {
    if (!registerToken) {
      navigate("/login", { replace: true })
    }
  }, [registerToken, navigate])

  // 진입 조회가 실패하면 예금주·쇼룸 주소를 채울 수 없어 제출 자체가 불가능하다.
  // 버튼만 비활성인 채로 두면 이유를 알 수 없으므로, 만료면 로그인으로 되돌리고
  // 그 외에는 배너로 사유를 밝힌다.
  useEffect(() => {
    if (!registrationInfoError) return

    const err = registrationInfoErrorObj
    const code =
      isAxiosError(err) && err.response
        ? (err.response.data?.code as string | undefined)
        : undefined

    if (code === "REGISTER_EXPIRED") {
      navigate("/login", {
        replace: true,
        state: {
          info: "정보 입력 유효 시간이 만료되었습니다. 다시 로그인해주세요.",
        },
      })
      return
    }
    setServerError(SERVER_ERROR_MESSAGE)
  }, [registrationInfoError, registrationInfoErrorObj, navigate])

  // 쇼룸명 중복 확인 — 형식이 통과한 값만, 입력이 멎은 뒤에 물어본다.
  //
  // ⚠️ 빈 값 가드가 반드시 먼저다. validateShowroomName은 빈 값에 true를 돌려주는데
  // (미입력은 문구 없이 버튼 비활성만으로 표현하므로 required가 처리한다), 그대로 통과시키면
  // 진입하자마자 빈 문자열로 조회가 나가고 서버가 "쇼룸명은 필수 입력값입니다."를 돌려줘
  // 아무것도 안 건드린 화면에 에러가 뜬다.
  useEffect(() => {
    const name = showroomName?.trim() ?? ""
    if (!name || validateShowroomName(name) !== true) {
      setNameCheck(null)
      return
    }

    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const res = await authService.checkShowroomName(name)
        if (cancelled) return
        setNameCheck({
          checked: name,
          available: res.isAvailable,
          message:
            res.code === "DUPLICATE"
              ? SHOWROOM_NAME_DUPLICATED_MESSAGE
              : res.message,
        })
      } catch {
        // 조회 실패는 조용히 넘긴다 — 제출 시 서버가 다시 판정한다
        if (!cancelled) setNameCheck(null)
      }
    }, 400)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [showroomName])

  if (!registerToken) {
    return null
  }

  // 중복 외에 서버가 다른 사유로 거절할 수도 있어 "사용 불가"로 넓게 잡는다.
  // 조회 시점의 값과 현재 값이 같을 때만 유효한 판정이다(입력이 바뀌면 이전 결과는 버린다).
  const nameUnavailable =
    !!nameCheck &&
    nameCheck.checked === showroomName?.trim() &&
    !nameCheck.available

  // 사업자 필드는 Controller에 shouldUnregister를 걸어, 개인으로 되돌리면
  // 등록 자체가 해제되도록 했다(안 그러면 required가 남아 isValid가 영영 false).
  // 해제될 때 useForm의 defaultValues도 같이 지워지므로, 다시 나타날 때 쓸 초기값은
  // 각 Controller의 defaultValue로 준다 — 없으면 값이 undefined로 붙어 주민번호 칸이 멈췄다.
  const canSubmit =
    isValid && !nameUnavailable && !isSubmitting && !!registrationInfo

  const onSubmit = async (values: OnboardingForm) => {
    setServerError(null)
    try {
      const res = await authService.completeRegistration(registerToken, {
        showroomName: values.showroomName.trim(),
        businessType: values.businessType,
        ...(values.businessType === "BUSINESS"
          ? {
              businessRegistrationNumber: values.businessRegistrationNumber,
              businessLicenseImageUrl: values.businessLicenseImageUrl,
              ...(TAX_TYPE_AVAILABLE && values.taxType
                ? { taxType: values.taxType }
                : {}),
            }
          : {
              // 숫자 13자리(서버는 하이픈도 받지만 정제된 값으로 보낸다)
              residentRegistrationNumber:
                values.residentNumber.front + values.residentNumber.back,
            }),
        bankCode: values.bankCode,
        accountNumber: values.accountNumber,
        bankBookImageUrl: values.bankBookImageUrl,
      })

      // 제출 성공 = 온보딩 완료 + 정식 로그인
      if (res.accessToken && res.refreshToken) {
        setAccessToken(res.accessToken)
        setRefreshToken(res.refreshToken)
        setRole("CREATOR")

        // ⚠️ navigate("/")를 쓰면 안 된다.
        // navigate는 "지금" 마운트된 라우터에서 동기로 실행되는데, 그 시점의 라우터는
        // 아직 authRoutes다(role 쿠키 반영은 다음 렌더). authRoutes에서 "/"는 catch-all
        // `*` → LoginPage에만 걸려 로그인 화면으로 떨어진다.
        //
        // role이 바뀌면 createRouter가 라우트 트리를 통째로 갈아끼우므로(router.ts),
        // 같은 라우터 안에서 이동시키지 말고 문서 자체를 새로 띄운다. 그러면 앱이
        // role=CREATOR 상태로 부팅해 곧장 mainRoutes의 홈으로 들어간다.
        // replace를 쓰는 이유: 뒤로 가기로 온보딩에 돌아오면 registerToken이 이미
        // 소진돼 아무것도 할 수 없다.
        window.location.replace("/")
        return
      }
      setServerError(SERVER_ERROR_MESSAGE)
    } catch (err) {
      if (!isAxiosError(err) || !err.response) {
        setServerError(SERVER_ERROR_MESSAGE)
        return
      }
      const code = err.response.data?.code as string | undefined
      const message = err.response.data?.message as string | undefined

      // registerToken 만료(5분) — 다시 로그인해야 새 토큰을 받는다
      if (code === "REGISTER_EXPIRED") {
        navigate("/login", {
          replace: true,
          state: {
            info: "정보 입력 유효 시간이 만료되었습니다. 다시 로그인해주세요.",
          },
        })
        return
      }
      setServerError(message ?? SERVER_ERROR_MESSAGE)
    }
  }

  return (
    <AuthShell variant="onboarding" subtitle="쇼룸 스튜디오 · 필수 정보 입력">
      <div className="mb-6 text-center">
        <h1 className="mb-1.5 text-[16px] font-semibold text-sz-n-900">
          승인이 완료되었습니다
        </h1>
        <p className="text-[12px] text-sz-n-600">
          활동 시작 전 아래 정보를 입력해 주세요. 입력을 완료해야 스튜디오를
          이용할 수 있어요.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError && (
          <div
            role="alert"
            className="mb-5 rounded-[6px] bg-sz-warning-bg px-3.5 py-3 text-[12px] text-sz-n-700"
          >
            {serverError}
          </div>
        )}

        <SectionTitle>쇼룸 정보</SectionTitle>

        <Controller
          control={control}
          name="showroomName"
          // minLength를 따로 두지 않는다 — 메시지 없는 규칙이 걸리면 빈 에러가 떠서
          // 문구가 사라진다. 길이 검사는 validateShowroomName이 문구까지 담당한다.
          rules={{ required: true, validate: validateShowroomName }}
          render={({ field }) => (
            <FormField
              label={
                <>
                  쇼룸명
                  <RequiredMark />
                </>
              }
              htmlFor="showroomName"
              // 형식 에러 + 중복 에러를 함께 노출. 미입력은 문구 없이 버튼 비활성만.
              error={
                errors.showroomName?.message ||
                (nameUnavailable ? nameCheck?.message : undefined)
              }
              help="중복 불가 · 소비자에게 노출되는 이름 · 쇼룸 관리에서 변경 가능"
            >
              <ShowroomNameField
                id="showroomName"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                hasError={!!errors.showroomName || nameUnavailable}
                placeholder="한글·영문·숫자·공백 2~20자"
                disabled={isSubmitting}
              />
            </FormField>
          )}
        />

        <FormField
          label="쇼룸 주소"
          help="계정 아이디(인스타그램 핸들) 기준 자동 생성 · MVP는 수정 불가"
        >
          <div className={authReadonlyBoxClass("sm")}>
            <span className="truncate">
              showroomz.com/@
              {registrationInfo?.accountId ?? (
                <span className="text-sz-n-400">자동 생성</span>
              )}
            </span>
            <LockBadge>자동</LockBadge>
          </div>
        </FormField>

        <Divider />
        <SectionTitle>사업자 여부</SectionTitle>

        <Controller
          control={control}
          name="businessType"
          render={({ field }) => (
            <div className="mb-4">
              <RadioToggle
                name="businessType"
                options={[
                  { value: "INDIVIDUAL", label: "개인 (비사업자)" },
                  { value: "BUSINESS", label: "개인사업자" },
                ]}
                value={field.value}
                onChange={field.onChange}
                disabled={isSubmitting}
              />
              {!isBusiness && (
                <p className="text-[11px] text-sz-n-500">
                  리워드는 브랜드가 지급하고 SHOWROOMZ가 위임받아 대신 입금해요.
                  비사업자는 3.3%(사업소득 · 소득세 · 지방소득세)를 원천징수한
                  뒤 입금돼요.
                </p>
              )}
            </div>
          )}
        />

        {/* state B — 사업자 선택 시에만 노출 */}
        {isBusiness && (
          <>
            <Controller
              control={control}
              name="businessRegistrationNumber"
              // 개인으로 되돌리면 이 필드는 등록 해제된다 — 남아 있으면 required가
              // 계속 걸려 제출 버튼이 켜지지 않는다.
              shouldUnregister
              defaultValue=""
              rules={{
                required: true,
                validate: validateBusinessRegistrationNumber,
              }}
              render={({ field }) => (
                <FormField
                  label={
                    <>
                      사업자등록번호
                      <RequiredMark />
                      <OptionalNote>(사업자 선택 시)</OptionalNote>
                    </>
                  }
                  htmlFor="businessRegistrationNumber"
                  error={errors.businessRegistrationNumber?.message}
                >
                  <input
                    id="businessRegistrationNumber"
                    type="text"
                    inputMode="numeric"
                    placeholder="000-00-00000"
                    disabled={isSubmitting}
                    className={authInputClass(
                      !!errors.businessRegistrationNumber,
                      undefined,
                      "sm"
                    )}
                    {...field}
                  />
                </FormField>
              )}
            />

            <label className="mb-1.5 block text-[12px] font-medium text-sz-n-600">
              사업자등록증
              <RequiredMark />
              <OptionalNote>(사업자 선택 시)</OptionalNote>
            </label>
            <Controller
              control={control}
              name="businessLicenseImageUrl"
              shouldUnregister
              defaultValue=""
              rules={{ required: true }}
              render={({ field }) => (
                <UploadField
                  label="사업자등록증 사본"
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isSubmitting}
                />
              )}
            />

            {/* rev.4 — 과세유형 3값(12.10). 서버 필드가 생기기 전엔 DEV에서만 보인다 */}
            {TAX_TYPE_AVAILABLE && (
              <>
                <label className="mb-1.5 block text-[12px] font-medium text-sz-n-600">
                  과세유형
                  <RequiredMark />
                  <OptionalNote>(사업자 선택 시)</OptionalNote>
                </label>
                <Controller
                  control={control}
                  name="taxType"
                  shouldUnregister
                  defaultValue={null}
                  rules={{ validate: value => value !== null }}
                  render={({ field }) => (
                    <TaxTypeRadio
                      className="mb-4"
                      value={field.value}
                      onChange={field.onChange}
                      disabled={isSubmitting}
                    />
                  )}
                />
              </>
            )}

            {/* rev.4 — 사업자는 주민번호 대신 증빙 안내 1회 · 간이(발급 불가)는 현금영수증 */}
            {issuesCashReceipt(taxType) ? (
              <NoticeBox className="mb-4">
                세금계산서 대신 <b>지출증빙용 현금영수증</b>을 공구를 진행한
                브랜드 사업자등록번호로 발급해요(부가세 구분 없음). 정산이
                확정되면 발급하고 <b>파일을 올리면</b> 브랜드 확인 후 지급돼요.
              </NoticeBox>
            ) : (
              <NoticeBox className="mb-4">
                세금계산서는 <b>공구를 진행한 브랜드 앞으로 발행</b>
                해요(리워드에 부가세 포함). 정산이 확정되면 홈택스에서 발행하고{" "}
                <b>파일을 올리면</b> 확인 후 지급돼요.
              </NoticeBox>
            )}
          </>
        )}

        {/* rev.3 ① — 비사업자 주민등록번호(원천징수 신고용) · 미입력은 버튼 비활성만 */}
        {!isBusiness && (
          <Controller
            control={control}
            name="residentNumber"
            shouldUnregister
            defaultValue={EMPTY_RESIDENT_NUMBER}
            rules={{
              // 덜 채운 상태는 문구 없이 무효(false), 다 채웠는데 형식이 틀리면 서버와 같은 문구.
              validate: ({ front, back }) => {
                if (
                  front.length < RESIDENT_NUMBER_FRONT_LENGTH ||
                  back.length < RESIDENT_NUMBER_BACK_LENGTH
                ) {
                  return false
                }
                return (
                  isValidResidentNumber(front + back) ||
                  RESIDENT_NUMBER_INVALID_MESSAGE
                )
              },
            }}
            render={({ field }) => (
              <FormField
                label={
                  <>
                    주민등록번호
                    <RequiredMark />
                    <OptionalNote>(비사업자)</OptionalNote>
                  </>
                }
                htmlFor="residentNumberFront"
                error={errors.residentNumber?.message || undefined}
                help="원천징수 신고(지급명세서 제출)를 위해 소득세법에 따라 수집하며 암호화해 보관합니다."
              >
                <ResidentNumberField
                  id="residentNumberFront"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  hasError={!!errors.residentNumber?.message}
                  disabled={isSubmitting}
                />
              </FormField>
            )}
          />
        )}

        <Divider />
        <SectionTitle>정산 계좌</SectionTitle>

        <Controller
          control={control}
          name="bankCode"
          rules={{ required: true }}
          render={({ field }) => (
            <FormField
              label={
                <>
                  은행
                  <RequiredMark />
                </>
              }
              htmlFor="bankCode"
            >
              <select
                id="bankCode"
                disabled={isSubmitting || banksLoading}
                className={authInputClass(false, "appearance-none pr-8", "sm")}
                style={SELECT_CHEVRON_STYLE}
                {...field}
              >
                <option value={BANK_PLACEHOLDER} disabled>
                  {banksLoading ? "은행 목록 불러오는 중…" : "은행 선택"}
                </option>
                {banks?.map(bank => (
                  <option key={bank.code} value={bank.code}>
                    {bank.name}
                  </option>
                ))}
              </select>
            </FormField>
          )}
        />

        <Controller
          control={control}
          name="accountNumber"
          // 미입력은 문구 없이 버튼 비활성만(시안 §4-1)이라 required엔 메시지를 두지 않는다.
          // 자릿수 미달·초과일 때만 실제 문구가 뜬다.
          rules={{ required: true, validate: validateAccountNumber }}
          render={({ field }) => (
            <FormField
              label={
                <>
                  계좌번호
                  <RequiredMark />
                </>
              }
              htmlFor="accountNumber"
              error={errors.accountNumber?.message}
              help="10~16자리 숫자로 입력해 주세요. (붙여넣기 시 하이픈은 자동으로 제거됩니다)"
            >
              <AcctNumberField
                id="accountNumber"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                hasError={!!errors.accountNumber}
                placeholder="- 없이 숫자만 입력"
                disabled={isSubmitting}
              />
            </FormField>
          )}
        />

        <FormField
          label={
            <>
              예금주
              <RequiredMark />
            </>
          }
          help={
            isBusiness
              ? "사업자는 대표자명 또는 상호로 등록된 예금주여야 합니다."
              : "본인 인증한 실명과 일치해야 합니다. 사업자는 대표자명 또는 상호."
          }
        >
          <div className={authReadonlyBoxClass("sm")}>
            <span className="truncate">
              {registrationInfo?.realName ?? (
                <span className="text-sz-n-400">본인 인증값</span>
              )}
            </span>
            <LockBadge>본인 인증값</LockBadge>
          </div>
        </FormField>

        <label className="mb-1.5 block text-[12px] font-medium text-sz-n-600">
          통장 사본
          <RequiredMark />
        </label>
        <Controller
          control={control}
          name="bankBookImageUrl"
          rules={{ required: true }}
          render={({ field }) => (
            <UploadField
              label="통장 사본"
              value={field.value}
              onChange={field.onChange}
              disabled={isSubmitting}
            />
          )}
        />

        <NoticeBox className="mb-5">
          {/* rev.4 — 「쇼룸 관리」 → 「기본정보 관리」 */}
          사업자 여부·정산 계좌는 입력 후에도 <b>기본정보 관리</b>에서 계속
          수정할 수 있어요.
        </NoticeBox>

        <button
          type="submit"
          disabled={!canSubmit}
          className={authButtonClass("primary", "w-full", "sm")}
        >
          {isSubmitting && (
            <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/35 border-t-white" />
          )}
          입력 완료하고 시작하기
        </button>
      </form>
    </AuthShell>
  )
}

/* ── 시안의 반복 마크업을 화면 안에서만 쓰는 작은 조각으로 정리 ── */

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-3 border-b border-sz-n-200 pb-2 text-[13px] font-semibold text-sz-n-900">
      {children}
    </h2>
  )
}

function Divider() {
  return <div className="my-5 h-px bg-sz-n-200" />
}

function OptionalNote({ children }: { children: React.ReactNode }) {
  return <span className="ml-1 font-normal text-sz-n-400">{children}</span>
}

function LockBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex shrink-0 items-center gap-1 text-[11px] whitespace-nowrap text-sz-n-500">
      <svg viewBox="0 0 24 24" width="11" height="11" fill="none" aria-hidden>
        <rect
          x="5"
          y="10.5"
          width="14"
          height="9"
          rx="2"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <path
          d="M8.5 10.5V7.8a3.5 3.5 0 1 1 7 0v2.7"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
      {children}
    </span>
  )
}
