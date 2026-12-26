import { mockScenario } from "@/common/utils/devMock"

/*
  시안 상태 미리보기(개발 서버 전용 · 배포본은 `mockScenario()`가 늘 null).
  공구 상세 `?mock=b5a-fixed` — 노출 중지된 게시물을 고친 뒤 운영팀 확인을 기다리는 중(B5a · AG-7).
  서버가 고친 시각과 확인 기한을 내려 주면 그 값으로 바꾸고 이 파일을 지운다.
*/
export function devPostFixReview(): { dueAt: string } | null {
  return mockScenario() === "b5a-fixed"
    ? { dueAt: "2026-08-28T14:59:59Z" }
    : null
}
