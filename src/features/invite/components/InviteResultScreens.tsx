import BrandAvatar from "@/common/components/BrandAvatar/BrandAvatar"
import { INFLUENCER_LANDING_URL } from "@/common/constants/links"
import { parseServerDateTime } from "@/common/utils/formatDate"
import {
  DoneMark,
  InviteBanner,
  InviteShell,
  InviteSummaryCard,
  InviteTopBar,
} from "@/features/invite/components/InviteShell"
import {
  inviteButtonClass,
  inviteFineClass,
  inviteLeadClass,
  inviteTitleClass,
} from "@/features/invite/styles"
import type { InviteAnswer, InviteHead } from "@/features/invite/types/invite"
import { withSubjectParticle } from "@/features/invite/utils/formatInvite"
import { mmddOf, productSummaryOf } from "@/features/invite/utils/inviteView"
import { cn } from "@/lib/utils"

/** 시안 `.steps` 한 줄 — 끝남(d) · 지금(c) · 앞으로 */
const APPLY_STEPS = [
  { label: "쇼룸 스튜디오 신청", state: "완료", tone: "done" },
  { label: "운영팀 심사", state: "진행 중", tone: "current" },
  { label: "브랜드에 수락 전달", state: "승인 후", tone: "next" },
] as const

/**
 * I4 신청 완료 · 심사 대기 — 스튜디오 신청 완료 화면에 「수락할 제안」 카드만 더한 것.
 * 심사 중에 회신 기한이 지나도 승인되면 바로 수락된다(AK-94).
 */
export function InviteAppliedScreen({
  invite,
  onClose,
}: {
  invite: InviteHead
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
        productSummary={productSummaryOf(invite)}
      />
      <h1 className={cn(inviteTitleClass, "mt-[22px] text-[22px]")}>
        신청을 마쳤어요
      </h1>
      <p className={inviteLeadClass}>
        심사 결과는 3영업일 내에 업무 이메일로 알려 드려요.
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
        <div className="text-[12px] text-sz-n-500">수락할 제안</div>
        <div className="mt-[3px] mb-1.5 text-[16px] font-semibold">
          {invite.brand.name} · {invite.title}
        </div>
        <p className={cn(inviteFineClass, "mt-0")}>
          {invite.replyDeadline
            ? `심사 중에 회신 기한(${mmddOf(invite.replyDeadline)})이 지나도 괜찮아요. `
            : "심사 중에 제안이 마감돼도 괜찮아요. "}
          <b className="font-semibold text-sz-n-700">승인되면 바로 수락돼요</b>
        </p>
      </div>
    </InviteShell>
  )
}

/** 거절한 날 · 수락한 날 「12.16」 — 다시 연 링크는 서버가 아는 날, 방금 답했으면 오늘(KST) */
const answeredDate = (invite: InviteHead, kind: InviteAnswer["kind"]) =>
  (invite.answer?.kind === kind && invite.answer.date) ||
  parseServerDateTime(new Date().toISOString()).format("MM.DD")

/** I5 · I1b 카드 머리 — 브랜드 */
function BrandHead({
  brand,
  sub,
}: {
  brand: InviteHead["brand"]
  sub?: string
}) {
  return (
    <div className="mb-2.5 flex items-center gap-2.5">
      <BrandAvatar imageUrl={brand.profileImageUrl} className="size-9" />
      <div className="min-w-0">
        <div className="truncate text-[14px] font-semibold">{brand.name}</div>
        {sub && <div className="text-[12px] text-sz-n-500">{sub}</div>}
      </div>
    </div>
  )
}

/** I1b 거절한 뒤 — 회신 기한 안에는 다시 수락할 수 있다. 브랜드에 누가 거절했는지 알리지 않는다 */
export function InviteDeclinedScreen(props: {
  invite: InviteHead
  onReview: () => void
}) {
  const { invite, onReview } = props
  return (
    <InviteShell
      footer={
        <button
          type="button"
          onClick={onReview}
          className={inviteButtonClass("line")}
        >
          제안서 다시 보기
        </button>
      }
    >
      <InviteTopBar />
      <DoneMark kind="declined" />
      <div className="text-center">
        <h1 className={inviteTitleClass}>제안을 거절했어요</h1>
        <p className={inviteLeadClass}>
          {invite.replyDeadline
            ? `${mmddOf(invite.replyDeadline)}까지`
            : "마감 전까지"}{" "}
          언제든 재수락할 수 있어요.
        </p>
      </div>
      <InviteSummaryCard
        head={<BrandHead brand={invite.brand} />}
        rows={[
          { label: "제안서", value: invite.title },
          { label: "거절한 날", value: answeredDate(invite, "DECLINED") },
        ]}
      />
    </InviteShell>
  )
}

/** I5 입점한 사람의 수락 — 연결까지 한 번에 됐다. 공구 전용 링크 제안은 계약을 하지 않아 계약 안내가 없다 */
export function InviteAcceptedScreen(props: {
  invite: InviteHead
  onOpen: () => void
}) {
  const { invite, onOpen } = props
  return (
    <InviteShell
      footer={
        <button
          type="button"
          onClick={onOpen}
          className={inviteButtonClass("primary")}
        >
          스레드에서 보기
        </button>
      }
    >
      <InviteTopBar />
      <DoneMark />
      <h1 className={cn(inviteTitleClass, "mb-[22px] text-center")}>
        제안을 수락했어요
      </h1>
      <InviteSummaryCard
        head={<BrandHead brand={invite.brand} sub="연결됨" />}
        rows={[
          { label: "제안서", value: invite.title },
          { label: "수락한 날", value: answeredDate(invite, "ACCEPTED") },
        ]}
      />
      {invite.saleMethod === "SHOWROOM" && (
        <p className={inviteFineClass}>
          계약은 PC의 쇼룸 스튜디오에서 진행해 주세요.
        </p>
      )}
    </InviteShell>
  )
}

const introFooter = (
  <a href={INFLUENCER_LANDING_URL} className={inviteButtonClass("line")}>
    쇼룸 스튜디오 알아보기
  </a>
)

/** I6c 연락처를 남긴 사람 — 공구 전용 링크 제안. 같은 브라우저로 링크를 다시 열어도 이 화면이다 */
export function InviteContactDoneScreen(props: {
  brandName: string
  /** 방금 남겼으면 적은 번호, 다시 열었으면 서버가 가려 준 번호. 연락처를 지운 뒤에는 null */
  phone: string | null
}) {
  const { brandName, phone } = props
  return (
    <InviteShell footer={introFooter}>
      <InviteTopBar />
      <DoneMark />
      <div className="text-center">
        <h1 className={cn(inviteTitleClass, "text-[22px] leading-[1.38]")}>
          제안을 수락했어요
        </h1>
        {phone && (
          <p className={cn(inviteLeadClass, "break-keep")}>
            {brandName}에서 {phone}로 연락드릴 예정이에요.
          </p>
        )}
      </div>
    </InviteShell>
  )
}

/** 공구 전용 링크 제안인데 서버가 연락처를 받지 않는 동안 — 수락되지 않았다(시안 없음) */
export function InviteContactLockedScreen(props: { onReview: () => void }) {
  return (
    <InviteShell
      footer={
        <button
          type="button"
          onClick={props.onReview}
          className={inviteButtonClass("line")}
        >
          제안서 다시 보기
        </button>
      }
    >
      <InviteTopBar />
      <div className="mt-[120px] text-center">
        <h1 className={inviteTitleClass}>지금은 여기서 수락할 수 없어요</h1>
        <p className={cn(inviteLeadClass, "break-keep")}>
          연락처를 남기는 화면을 아직 열지 않았어요.
        </p>
      </div>
    </InviteShell>
  )
}

/** I7 마감 — 회신 기한이 지났거나 브랜드가 링크를 닫음 */
export function InviteClosedScreen({ invite }: { invite: InviteHead }) {
  return (
    <InviteShell footer={introFooter}>
      <InviteTopBar />
      <div className="mt-[60px] text-center">
        <BrandAvatar
          imageUrl={invite.brand.profileImageUrl}
          className="mx-auto size-14"
        />
        <h1 className={cn(inviteTitleClass, "mt-[18px]")}>
          이 제안은 마감됐어요
        </h1>
        <p className={cn(inviteLeadClass, "break-keep")}>
          회신 기한이 지났거나 {withSubjectParticle(invite.brand.name)} 제안을
          거둬들였어요.
        </p>
      </div>
      <InviteSummaryCard
        rows={[
          { label: "제안서", value: invite.title },
          ...(invite.replyDeadline
            ? [{ label: "회신 기한", value: mmddOf(invite.replyDeadline) }]
            : []),
        ]}
      />
      <p className={cn(inviteFineClass, "text-center")}>
        쇼룸 스튜디오에 들어오면 다른 브랜드 제안도 받을 수 있어요.
      </p>
    </InviteShell>
  )
}

/** I7a 잘못된 링크 — 어느 제안인지 모르니 브랜드도 카드도 없다 */
export function InviteNotFoundScreen() {
  return (
    <InviteShell footer={introFooter}>
      <InviteTopBar />
      <div className="mt-[120px] text-center">
        <h1 className={inviteTitleClass}>열 수 없는 링크예요</h1>
        <p className={inviteLeadClass}>링크를 다시 확인해 주세요.</p>
      </div>
    </InviteShell>
  )
}

/** 통신 · 서버 오류 — 마감이나 잘못된 링크로 보이면 안 된다(시안 없음) */
export function InviteLoadFailedScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <InviteShell
      footer={
        <button
          type="button"
          onClick={onRetry}
          className={inviteButtonClass("line")}
        >
          다시 시도
        </button>
      }
    >
      <InviteTopBar />
      <div className="mt-[120px] text-center">
        <h1 className={inviteTitleClass}>제안서를 불러오지 못했어요</h1>
        <p className={inviteLeadClass}>잠시 후 다시 시도해 주세요.</p>
      </div>
    </InviteShell>
  )
}

/** 첫 조회 · 로그인 뒤 처리 중 */
export function InviteLoadingScreen() {
  return (
    <InviteShell>
      <InviteTopBar />
      <div className="pt-[34dvh] text-center text-[13px] text-sz-n-500">
        불러오는 중…
      </div>
    </InviteShell>
  )
}
