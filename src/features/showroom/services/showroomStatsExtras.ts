import type {
  PurchaseExperience,
  VisitHeatmap,
} from "@/features/showroom/types"

/**
 * 서버에 아직 없는 쇼룸 현황 값(시안 11 R4) — 개발 서버(`pnpm dev`)에서만 시안 값으로 채운다.
 * 배포본은 null → 카드가 「준비 중」을 그린다(실제 인플루언서에게 가짜 숫자가 보이면 안 된다).
 * 서버가 `ShowroomStatsResponse`에 내려 주면 이 파일을 지우고 응답 필드로 바꾼다.
 */
export interface ShowroomStatsExtras {
  purchase: PurchaseExperience | null
  heatmap: VisitHeatmap | null
}

const DEV_EXTRAS: ShowroomStatsExtras = {
  purchase: { followerBuyerRate: 18, followerOrderShare: 64 },
  heatmap: {
    days: ["월", "화", "수", "목", "금", "토", "일"],
    slots: ["0–6", "6–9", "9–12", "12–15", "15–18", "18–21", "21–24"],
    values: [
      [6, 8, 7, 8, 7, 10, 10],
      [15, 18, 15, 16, 14, 12, 12],
      [22, 20, 24, 22, 20, 30, 32],
      [35, 30, 33, 32, 38, 45, 48],
      [30, 28, 32, 30, 35, 50, 52],
      [55, 52, 58, 55, 60, 62, 58],
      [85, 80, 88, 90, 75, 55, 70],
    ],
  },
}

export const SHOWROOM_STATS_EXTRAS: ShowroomStatsExtras = import.meta.env.DEV
  ? DEV_EXTRAS
  : { purchase: null, heatmap: null }
