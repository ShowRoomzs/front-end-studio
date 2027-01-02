import { authInstance } from "@/common/lib/authInstance"

/** 공휴일 하루(대체공휴일 포함 · 주말은 들어 있지 않다) — KST 날짜 */
export interface BusinessHoliday {
  date: string
  name: string
}

/** GET /v1/common/business-holidays — 서버가 기한을 세는 달력과 같은 공휴일(인증 불필요 · 최대 400일) */
export const holidayService = {
  getHolidays: async (from: string, to: string) => {
    const { data } = await authInstance.get<Array<BusinessHoliday>>(
      "/common/business-holidays",
      { params: { from, to }, suppressErrorToast: true }
    )
    return data
  },
}
