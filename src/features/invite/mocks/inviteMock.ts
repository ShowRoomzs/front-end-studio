import type { InviteDetail } from "@/features/invite/types/invite"

/*
  개발 서버 전용 목업 — 시안 ui-studio-01m-invite-mobile v0.4 I1의 제안서를 그대로 옮겼다.

  열어 볼 주소(개발 서버):
  - /invite/7KQ2X  전용 링크 · 받는 사람 @beauty_soyeon (I3에서 계정 아이디 미리 채움 · [관심 없어요] 있음)
  - /invite/PUBLIC 공용 링크 (미리 채움 없음 · [관심 없어요] 없음)
  - /invite/TAKEN  전용 링크를 이미 다른 사람이 씀 — I1은 열리되 답하기 막힘
  - /invite/CLOSED 마감(I7) · 그 밖의 코드도 잘못된 코드라 I7
  상태 바로 보기: 주소 끝에 `?mock=i2|i3|i4|i5|i5a|i6|i7` (common/utils/devMock.ts의 mockScenario)
  승인 크리에이터 로그인 뒤 결과는 기본 I5, `?mock=i5a`면 I5a(대화방)로 그린다.
*/

const BASE: Omit<InviteDetail, "code" | "linkType" | "status"> = {
  recipientAccountId: null,
  replyDeadline: "2026-12-29",
  title: "겨울 보습 라인 공구 제안",
  brand: { name: "○○ 브랜드", profileImageUrl: null },
  brandIntro:
    "건성·민감 피부를 위한 보습 스킨케어 브랜드예요. 피부 장벽 성분을 중심으로 순한 제품을 만들고, 전 제품 피부 자극 테스트를 마쳤어요.",
  brandIntroRows: [
    { label: "대표 실적", value: "누적 판매 12만 개 · 재구매율 38%" },
    { label: "공식 채널", value: "oobrand.co.kr" },
  ],
  productIntros: [
    {
      name: "수분 크림 60ml",
      imageUrl: null,
      points: [
        "세라마이드 5종 보습 크림",
        "하루 종일 당김 없는 사용감",
        "피부 자극 테스트 완료",
      ],
    },
    {
      name: "글로우 세럼 50ml",
      imageUrl: null,
      points: [
        "세안 직후 한 방울로 끝나는 광채 세럼",
        "끈적임 없이 빠르게 흡수",
      ],
    },
    {
      name: "클렌징 폼 150ml",
      imageUrl: null,
      points: ["약산성 · 세안 뒤 당김 없음"],
    },
  ],
  productPrices: [
    {
      name: "수분 크림 60ml",
      imageUrl: null,
      composition: "단품 · 2개 세트 · 3개 세트 외 2개",
      listPrice: 28000,
      groupBuyPrice: 22400,
      variesByOption: true,
      rewardRate: 15,
    },
    {
      name: "글로우 세럼 50ml",
      imageUrl: null,
      composition: "단품",
      listPrice: 32000,
      groupBuyPrice: 25600,
      variesByOption: false,
      rewardRate: 15,
    },
    {
      name: "클렌징 폼 150ml",
      imageUrl: null,
      composition: null,
      listPrice: 16000,
      groupBuyPrice: 13600,
      variesByOption: false,
      rewardRate: 12,
    },
  ],
  priceRows: [
    { label: "가격 조건", value: "공구 기간 최저가" },
    { label: "소비자 혜택", value: "2만원 이상 구매 시 미니 토너 증정" },
  ],
  conditionRows: [
    { label: "리워드율", value: "공구가의 12~15% · 협의 가능" },
    { label: "고정 지급비", value: "300,000원 · 판매 리워드와 별도" },
    { label: "공구 기간", value: "01.12 ~ 01.18 · 7일 · 조율 가능" },
    { label: "샘플", value: "먼저 보내 드려요 · 수분 크림 60ml 본품 1개" },
    {
      label: "판매 방식",
      value: "쇼룸 링크로 판매 · 결제 · 주문 · 교환 · 반품 응대는 브랜드",
    },
  ],
  scheduleRows: [
    { label: "회신", value: "12.29까지" },
    { label: "샘플 발송", value: "회신 뒤 3일 안" },
    { label: "초안 공유", value: "01.08까지" },
    { label: "계약", value: "01.09까지" },
    { label: "콘텐츠 게시", value: "01.12 오픈 당일 · 예고 스토리 01.10" },
    { label: "공구", value: "01.12 ~ 01.18" },
    { label: "리워드 지급", value: "공구 마감 뒤" },
  ],
  contentGuideRows: [
    { label: "수량", value: "릴스 1 · 스토리 2" },
    { label: "게시 유지", value: "공구 마감 뒤 30일" },
    { label: "강조할 점", value: "세안 직후 루틴, 건조한 날 전후 비교" },
    { label: "꼭 넣을 것", value: "@oobrand 태그 · #○○브랜드 #겨울보습" },
    {
      label: "구매 링크",
      value: "스토리 링크 스티커 · 프로필 링크에 쇼룸 링크",
    },
    { label: "초안 수정", value: "초안 확인 뒤 수정 요청 1회" },
    { label: "피할 표현", value: "「아토피 개선」 「여드름 치료」" },
    { label: "가격 공개", value: "게시물에 적어도 돼요" },
    { label: "2차 활용", value: "6개월" },
    { label: "광고 표기", value: "첫 줄에 「유료광고 포함」" },
  ],
  shippingRows: [
    { label: "배송비", value: "무료 · 제주 · 도서산간 3,000원 추가" },
    { label: "발송 기한", value: "공구 마감 후 3영업일 이내" },
    { label: "준비 수량", value: "500개" },
  ],
  note: "수량이 더 필요하면 말씀해 주세요. 추가 입고 일정을 맞춰 드릴게요.",
}

const MOCK_INVITES: Record<string, InviteDetail> = {
  "7KQ2X": {
    ...BASE,
    code: "7KQ2X",
    linkType: "PERSONAL",
    status: "OPEN",
    recipientAccountId: "beauty_soyeon",
  },
  PUBLIC: { ...BASE, code: "PUBLIC", linkType: "PUBLIC", status: "OPEN" },
  TAKEN: {
    ...BASE,
    code: "TAKEN",
    linkType: "PERSONAL",
    status: "TAKEN",
    recipientAccountId: "beauty_soyeon",
  },
  CLOSED: { ...BASE, code: "CLOSED", linkType: "PERSONAL", status: "CLOSED" },
}

/** [관심 없어요]를 보낸 코드 — 새로고침 전까지 I7로 보인다 */
const declinedCodes = new Set<string>()

export function findMockInvite(code: string): InviteDetail | null {
  const invite = MOCK_INVITES[code.toUpperCase()]
  if (!invite) return null
  if (declinedCodes.has(invite.code)) return { ...invite, status: "CLOSED" }
  return invite
}

export function declineMockInvite(code: string) {
  declinedCodes.add(code.toUpperCase())
}
