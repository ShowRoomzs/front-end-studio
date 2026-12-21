import {
  BrandAvatar,
  DoneMark,
  InviteBanner,
  InviteShell,
  InviteSummaryCard,
  InviteTopBar,
} from "@/features/invite/components/InviteShell"
import { INFLUENCER_LANDING_URL } from "@/features/invite/constants/invite"
import {
  inviteButtonClass,
  inviteFineClass,
  inviteLeadClass,
  inviteTitleClass,
} from "@/features/invite/styles"
import type { InviteDetail } from "@/features/invite/types/invite"
import {
  formatInviteDate,
  withSubjectParticle,
} from "@/features/invite/utils/formatInvite"
import { cn } from "@/lib/utils"

/** 시안 `.steps` 한 줄 — 끝남(d) · 지금(c) · 앞으로 */
const APPLY_STEPS = [
  { label: "쇼룸 스튜디오 신청", state: "완료", tone: "done" },
  { label: "운영팀 심사", state: "진행 중", tone: "current" },
  { label: "요청함에서 제안 보고 답하기", state: "승인 후", tone: "next" },
] as const

/**
 * I4 신청 완료 · 심사 대기 — 스튜디오 신청 완료 화면에 「기다리는 제안」 카드만 더한 것.
 * 심사 중에 회신 기한이 지나도 승인된 날부터 3일 동안 답할 수 있다(규칙 1).
 */
export function InviteAppliedScreen({
  invite,
  onClose,
}: {
  invite: InviteDetail
  onClose: () => void
}) {
  return (
    <InviteShell
      footer={
        <button
          type="button"
          onClick={onClose}
          className={inviteButtonClass("line")}
        >
          닫기
        </button>
      }
    >
      <InviteBanner
        brandName={invite.brand.name}
        brandImageUrl={invite.brand.profileImageUrl}
      />
      <h1 className={cn(inviteTitleClass, "mt-[22px] text-[22px]")}>
        신청을 마쳤어요
      </h1>
      <p className={inviteLeadClass}>
        심사 결과는 영업일 3일 안에 업무 이메일로 알려 드려요.
      </p>

      <ol className="border-t border-sz-n-100">
        {APPLY_STEPS.map((step, index) => (
          <li
            key={step.label}
            className={cn(
              "grid grid-cols-[22px_1fr_auto] items-baseline gap-1.5 border-b border-sz-n-100 py-2 text-[14px]",
              step.tone === "done" && "text-sz-n-500"
            )}
          >
            <i className="text-[13px] text-sz-n-400 not-italic tabular-nums">
              {index + 1}
            </i>
            <b
              className={cn(
                "font-semibold",
                step.tone === "current" && "text-sz-accent-600"
              )}
            >
              {step.label}
            </b>
            <span
              className={cn(
                "text-[12px]",
                step.tone === "done" ? "text-sz-success-text" : "text-sz-n-500"
              )}
            >
              {step.state}
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-4 mb-2.5 rounded-[12px] border border-sz-n-200 px-4 py-3">
        <div className="text-[12px] text-sz-n-500">기다리는 제안</div>
        <div className="mt-[3px] mb-1.5 text-[16px] font-semibold">
          {invite.brand.name} · {invite.title}
        </div>
        <p className={cn(inviteFineClass, "mt-0")}>
          심사 중에 회신 기한({formatInviteDate(invite.replyDeadline)})이 지나도
          괜찮아요.{" "}
          <b className="font-semibold text-sz-n-700">승인된 날부터 3일</b> 동안
          답할 수 있어요
        </p>
      </div>
      <p className={inviteFineClass}>
        브랜드에는 「가입 신청함」으로만 보여요. 이름 · 연락처는 전해지지
        않아요.
      </p>
    </InviteShell>
  )
}

/**
 * I5 이미 입점 · 아직 연결 안 됨 → 요청함 / I5a 이미 그 브랜드와 연결됨 → 대화방.
 * 여기부터는 스튜디오 안이라 주 버튼이 인디고다.
 */
export function InviteJoinedScreen({
  invite,
  target,
  onOpen,
}: {
  invite: InviteDetail
  target: "requests" | "thread"
  onOpen: () => void
}) {
  const isThread = target === "thread"
  return (
    <InviteShell
      footer={
        <button
          type="button"
          onClick={onOpen}
          className={inviteButtonClass("accent")}
        >
          {isThread ? "대화방에서 보기" : "요청함에서 보기"}
        </button>
      }
    >
      <InviteTopBar />
      <DoneMark />
      <div className="text-center">
        <h1 className={inviteTitleClass}>
          {isThread ? "대화방에 넣었어요" : "요청함에 넣었어요"}
        </h1>
        <p className={inviteLeadClass}>
          {isThread
            ? "이미 연결된 브랜드라 대화방에 제안서를 넣었어요."
            : "이미 쇼룸 스튜디오를 쓰고 계셔서 바로 넣었어요."}
        </p>
      </div>
      <InviteSummaryCard
        head={
          <div className="mb-2.5 flex items-center gap-2.5">
            <BrandAvatar src={invite.brand.profileImageUrl} size={36} />
            <div>
              <div className="text-[14px] font-semibold">
                {invite.brand.name}
              </div>
              <div className="text-[12px] text-sz-n-500">
                {isThread
                  ? "연결됨 · 대화방 제안서"
                  : "연결 요청 · 제안서 붙음"}
              </div>
            </div>
          </div>
        }
        rows={[
          { label: "제안서", value: invite.title },
          {
            label: "회신 기한",
            value: `${formatInviteDate(invite.replyDeadline)}까지`,
          },
        ]}
      />
      <p className={inviteFineClass}>
        쇼룸 스튜디오는 PC에서 쓰기 편해요. {isThread ? "대화방은" : "요청함은"}{" "}
        휴대폰에서도 볼 수 있어요.
      </p>
    </InviteShell>
  )
}

/**
 * I7 마감 · 열 수 없는 링크 — 회신 기한 지남 · 거둬들임 · 이미 답함 · 잘못된 코드.
 * 잘못된 코드는 제안서를 모르니 브랜드 · 제안서 카드 없이 그린다.
 */
export function InviteClosedScreen({
  invite,
}: {
  invite: InviteDetail | null
}) {
  return (
    <InfoScreen
      brandImageUrl={invite?.brand.profileImageUrl ?? null}
      title="이 제안은 마감됐어요"
      lead={
        invite
          ? `회신 기한이 지났거나 ${withSubjectParticle(invite.brand.name)} 제안을 거둬들였어요.`
          : "회신 기한이 지났거나 브랜드가 제안을 거둬들였어요."
      }
      invite={invite}
    />
  )
}

/**
 * 배포본 — 로그인 없는 초대 API가 서버에 생기기 전까지 QR · 링크로 들어오면 이 화면만 보인다.
 * I7과 같은 틀(서버를 부르지 않는다).
 */
export function InvitePreparingScreen() {
  return (
    <InfoScreen
      brandImageUrl={null}
      title="제안 링크를 준비하고 있어요"
      lead="곧 이 링크에서 브랜드가 보낸 제안을 볼 수 있어요."
      invite={null}
    />
  )
}

function InfoScreen({
  brandImageUrl,
  title,
  lead,
  invite,
}: {
  brandImageUrl: string | null
  title: string
  lead: string
  invite: InviteDetail | null
}) {
  return (
    <InviteShell
      footer={
        <a href={INFLUENCER_LANDING_URL} className={inviteButtonClass("line")}>
          쇼룸 스튜디오 알아보기
        </a>
      }
    >
      <InviteTopBar />
      <div className="mt-[60px] text-center">
        <BrandAvatar src={brandImageUrl} size={56} className="mx-auto" />
        <h1 className={cn(inviteTitleClass, "mt-[18px]")}>{title}</h1>
        <p className={inviteLeadClass}>{lead}</p>
      </div>
      {invite && (
        <InviteSummaryCard
          rows={[
            { label: "제안서", value: invite.title },
            {
              label: "회신 기한",
              value: formatInviteDate(invite.replyDeadline),
            },
          ]}
        />
      )}
      <p className={cn(inviteFineClass, "text-center")}>
        쇼룸 스튜디오에 들어오면 다른 브랜드 제안도 받을 수 있어요.
      </p>
    </InviteShell>
  )
}

/** 첫 조회 · 로그인 뒤 처리 중 */
export function InviteLoadingScreen() {
  return (
    <InviteShell>
      <InviteTopBar />
      <div className="flex flex-1 items-center justify-center text-[13px] text-sz-n-500">
        불러오는 중…
      </div>
    </InviteShell>
  )
}
