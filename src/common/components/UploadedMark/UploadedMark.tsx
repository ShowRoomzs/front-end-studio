/** 올린 파일 표시 — 초록 체크 원 24px(12.29 결정 7-73 · 온보딩 · 기본정보 · 파트너센터 공통) */
export function UploadedMark() {
  return (
    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-sz-success-text text-white">
      <svg
        viewBox="0 0 24 24"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </span>
  )
}
