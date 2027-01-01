import { isRateReward, rewardLabel } from "@/common/utils/reward"
import Notice from "@/common/components/Notice/Notice"
import SuspendedTooltip from "@/common/components/Suspension/SuspendedTooltip"
import Btn from "@/features/contracts/components/shared/Btn"
import {
  B,
  GbModal,
  MHint,
  MLabel,
  MSelect,
  MSum,
  MSumRow,
  MTextarea,
  MWarn,
} from "@/features/groupBuy/components/shared/GbParts"
import {
  EXTENSION_REJECT_OPTIONS,
  POST_CONTENT_MAX,
  POST_TITLE_MAX,
  SUSPENSION_REASON_OPTIONS,
} from "@/features/groupBuy/constants/params"
import type {
  CreatorSuspensionReason,
  ExtensionRejectReason,
} from "@/features/groupBuy/types"
import { type Detail, dt, md, num, won } from "@/features/groupBuy/utils/view"
import { cn } from "@/lib/utils"
import { useState } from "react"

/*
  시안 C1~C7 — 모달 규칙: 제목은 질문형, 좌측은 [닫기](ghost), 우측 확인 라벨은 진입 버튼과 같다.
  필수 입력 전에는 에러 문구 없이 비활성만. 색은 결과의 성격이 정한다(중단만 위험).
*/

interface BaseProps {
  detail: Detail
  isPending: boolean
  onClose: () => void
}

// ── C1 연장 수락 ─────────────────────────────────────

export function AcceptExtensionModal(
  props: BaseProps & {
    /** 계약의 스토리 횟수 — 콘텐츠 의무 예시로 쓴다. 모르거나 없으면 뺀다 */
    storyCount?: number | null
    onConfirm: () => void
  }
) {
  const { detail, storyCount, isPending, onClose, onConfirm } = props
  const extension = detail.extension
  if (!extension) {
    return null
  }
  return (
    <GbModal
      title="기간 연장을 수락할까요?"
      onClose={onClose}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>
            닫기
          </Btn>
          <Btn variant="primary" isLoading={isPending} onClick={onConfirm}>
            연장 수락
          </Btn>
        </>
      }
    >
      <MSum>
        <MSumRow label="공구명">{detail.groupBuy.title}</MSumRow>
        <MSumRow label="현재 종료">{dt(extension.beforeEndAt)}</MSumRow>
        <MSumRow label="변경 후 종료">
          <B className="text-sz-n-900">{dt(extension.afterEndAt)}</B> (+
          {extension.days}일)
        </MSumRow>
        <MSumRow label="총 기간">
          {extension.beforeTotalDays}일 → {extension.afterTotalDays}일
        </MSumRow>
      </MSum>
      <Notice tone="consent" className="flex flex-col gap-2">
        <div>
          <B className="text-sz-n-900">
            수락하면 바로 반영되고 되돌릴 수 없어요
          </B>
        </div>
        <div className="leading-[1.8]">
          · 종료일이 <B className="text-sz-n-900">{dt(extension.afterEndAt)}</B>
          로 바뀌고 소비자에게도 바로 반영돼요
          <br />· 게시물이{" "}
          <B className="text-sz-n-900">
            {extension.days === 7 ? "일주일" : `${extension.days}일`} 더 노출
          </B>
          되고 그동안의 판매도{" "}
          <B className="text-sz-n-900">예상 리워드에 포함</B>돼요
          <br />· 계약의{" "}
          <B className="text-sz-n-900">
            원고료(고정 지급)와 {rewardLabel(detail.items)}
            {detail.items.some(isRateReward) ? "은" : "는"} 그대로
          </B>
          예요 — 연장으로 늘어나지 않아요
          <br />· 콘텐츠 의무
          {storyCount ? `(스토리 ${storyCount}회 등)` : ""}를{" "}
          <B className="text-sz-n-900">이미 이행했다면 추가 의무는 없어요</B>
        </div>
      </Notice>
      <MHint>
        연장 조건을 바꾸고 싶다면 수락하지 말고{" "}
        <B className="text-sz-n-700">스레드에서 먼저 이야기</B>해 주세요.
      </MHint>
    </GbModal>
  )
}

// ── C2 연장 거절 ─────────────────────────────────────

export function RejectExtensionModal(
  props: BaseProps & {
    onConfirm: (body: {
      reasonCode?: ExtensionRejectReason
      memo?: string
    }) => void
  }
) {
  const { detail, isPending, onClose, onConfirm } = props
  const [reasonCode, setReasonCode] = useState<ExtensionRejectReason | "">("")
  const [memo, setMemo] = useState("")
  const extension = detail.extension
  const isValid = reasonCode !== "ETC" || memo.trim() !== ""
  if (!extension) {
    return null
  }
  return (
    <GbModal
      title="기간 연장을 거절할까요?"
      onClose={onClose}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>
            닫기
          </Btn>
          <Btn
            variant="secondary"
            disabled={!isValid}
            isLoading={isPending}
            onClick={() =>
              onConfirm({
                reasonCode: reasonCode || undefined,
                memo: memo.trim() || undefined,
              })
            }
          >
            연장 거절
          </Btn>
        </>
      }
    >
      <MSum>
        <MSumRow label="공구명">{detail.groupBuy.title}</MSumRow>
        <MSumRow label="요청 내용">
          +{extension.days}일 · {dt(extension.afterEndAt)}까지
        </MSumRow>
      </MSum>
      <MLabel optional first>
        거절 사유
      </MLabel>
      <MSelect
        value={reasonCode}
        onChange={event =>
          setReasonCode(event.target.value as ExtensionRejectReason | "")
        }
      >
        <option value="">거절 사유를 선택해 주세요</option>
        {EXTENSION_REJECT_OPTIONS.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </MSelect>
      <MLabel optional={reasonCode !== "ETC"} required={reasonCode === "ETC"}>
        브랜드에게 남길 메모
      </MLabel>
      <MTextarea
        placeholder="거절하는 이유를 적어 주면 브랜드가 참고해요."
        maxLength={1000}
        value={memo}
        onChange={event => setMemo(event.target.value)}
      />
      <MWarn>
        <B className="text-sz-n-900">
          거절해도 공구는 원래 일정대로 계속 진행돼요.
        </B>{" "}
        종료일은 {dt(extension.beforeEndAt)} 그대로이고, 지금까지의 판매
        리워드에도 영향이 없어요. 연장 요청은{" "}
        <B className="text-sz-n-900">공구당 한 번</B>이라 거절하면 브랜드가 다시
        요청할 수 없어요.
      </MWarn>
    </GbModal>
  )
}

// ── C3 · C4 공구 게시물 작성 · 수정 ────────────────────

export function PostEditorModal(
  props: BaseProps & {
    /** 승인 후 수정(PATCH) — 임시저장이 없고 바로 반영된다 */
    isEdit: boolean
    isSaving: boolean
    /**
     * 시안 13 — 계정 이용 정지 중에는 [등록하고 검토 요청]만 막는다. 작성 · 임시저장은 허용
     * (서버 `GROUP_BUY_POST_SUBMIT` 409가 받친다). 승인 후 수정(PATCH)은 막지 않는다
     */
    submitBlocked: boolean
    onSaveDraft: (body: { title: string; content: string }) => void
    onSubmit: (body: { title: string; content: string }) => void
  }
) {
  const {
    detail,
    isPending,
    isSaving,
    isEdit,
    submitBlocked,
    onClose,
    onSaveDraft,
    onSubmit,
  } = props
  const { post, items, timeline, brand } = detail
  const [title, setTitle] = useState(post.title ?? "")
  const [content, setContent] = useState(post.content ?? "")
  const trimmedTitle = title.trim()
  const trimmedContent = content.trim()
  const canSubmit = trimmedTitle !== "" && trimmedContent !== ""
  // 임시저장은 제목·본문 중 하나만 있어도 된다(서버 규칙)
  const canSave = trimmedTitle !== "" || trimmedContent !== ""
  const isRewrite = post.status === "REJECTED" || post.status === "WRITING"
  // 기-08 — 진행 중 수정은 본문만(서버 canEditPostTitle). 제목은 원래 값 그대로 보낸다(바꾸면 400)
  const isTitleLocked = isEdit && !detail.permissions.canEditPostTitle
  const submitTitle = isTitleLocked ? (post.title ?? "").trim() : trimmedTitle

  return (
    <GbModal
      title={
        isEdit || post.status === "REJECTED"
          ? "공구 게시물 수정"
          : "공구 게시물 작성"
      }
      width={560}
      onClose={onClose}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>
            닫기
          </Btn>
          {isEdit ? (
            <Btn
              variant="primary"
              disabled={!canSubmit}
              isLoading={isPending}
              onClick={() =>
                onSubmit({ title: submitTitle, content: trimmedContent })
              }
            >
              수정 반영
            </Btn>
          ) : (
            <>
              <Btn
                variant="secondary"
                disabled={!canSave}
                isLoading={isSaving}
                onClick={() =>
                  onSaveDraft({ title: trimmedTitle, content: trimmedContent })
                }
              >
                임시저장
              </Btn>
              <SuspendedTooltip active={submitBlocked} placement="top">
                <Btn
                  variant="primary"
                  disabled={!canSubmit || submitBlocked}
                  isLoading={isPending}
                  onClick={() =>
                    onSubmit({ title: trimmedTitle, content: trimmedContent })
                  }
                >
                  등록하고 검토 요청
                </Btn>
              </SuspendedTooltip>
            </>
          )}
        </>
      }
    >
      <div className="rounded-[6px] border border-sz-n-200 bg-sz-n-50 px-3 py-[9px] text-[11px] leading-[1.7] text-sz-n-600">
        계약에서 넘어온 값이라 <B className="text-sz-n-900">바꿀 수 없어요</B> —
        공구 기간{" "}
        <B className="text-sz-n-900">
          {dt(timeline.startAt)} ~ {md(timeline.endAt)}
        </B>{" "}
        · 브랜드 <B className="text-sz-n-900">{brand.name}</B>
        <div className="mt-[9px] flex flex-col gap-[7px]">
          {items.map((item, index) => (
            <div
              key={`${item.productId ?? "x"}-${index}`}
              className="flex items-center gap-2 rounded-[6px] border border-sz-n-200 bg-white px-2.5 py-2 text-[11px] text-sz-n-900"
            >
              <span className="flex-1">{item.productName}</span>
              <span className="tabular-nums text-sz-n-700">
                {won(item.groupBuyPrice)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <MLabel required>제목</MLabel>
      <input
        className={cn(
          "h-8 w-full rounded-[6px] border border-sz-n-300 bg-white px-2.5 py-1.5 text-[13px] text-sz-n-900 outline-none placeholder:text-sz-n-400 focus:border-sz-accent-500 focus:ring-[3px] focus:ring-sz-accent-50",
          isTitleLocked &&
            "cursor-not-allowed bg-sz-n-50 text-sz-n-500 focus:border-sz-n-300 focus:ring-0"
        )}
        placeholder="예) 여름 수분 세럼, 제가 쓰던 그 조합"
        maxLength={POST_TITLE_MAX}
        value={title}
        readOnly={isTitleLocked}
        aria-readonly={isTitleLocked}
        onChange={event => setTitle(event.target.value)}
      />
      <div className="mt-[5px] text-right text-[11px] tabular-nums text-sz-n-400">
        {title.length} / {POST_TITLE_MAX}
      </div>

      <MLabel required>본문</MLabel>
      <MTextarea
        className="min-h-[132px]"
        placeholder="어떤 제품인지, 왜 추천하는지 적어 주세요. 사진은 넣을 수 없고 글만 올라가요."
        maxLength={POST_CONTENT_MAX}
        value={content}
        onChange={event => setContent(event.target.value)}
      />
      <div className="mt-[5px] text-right text-[11px] tabular-nums text-sz-n-400">
        {num(content.length)} / {num(POST_CONTENT_MAX)}
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-[6px] border border-dashed border-sz-n-300 px-3 py-2.5 text-[11px] leading-[1.7] text-sz-n-600">
        <div>
          게시할 때 아래 문구가 <B className="text-sz-n-900">자동으로 붙어요</B>{" "}
          — 직접 지우거나 고칠 수 없어요.
          <br />
          <span className="inline-block rounded-[4px] bg-sz-n-100 px-1.5 py-px text-sz-n-700">
            {post.disclosureText ??
              `유료 광고 포함 · ${brand.name}로부터 대가를 받아 진행하는 공동구매입니다`}
          </span>
          <br />
          판매자 정보(상호 · 사업자등록번호 · 교환 · 반품 안내)도 게시물 하단에{" "}
          <B className="text-sz-n-900">브랜드 정보로 자동 표기</B>돼요.
        </div>
      </div>
      <MHint>
        {isEdit && isTitleLocked ? (
          <>
            진행 중에는 <B className="text-sz-n-700">본문만 수정</B>할 수 있고{" "}
            <B className="text-sz-n-700">재승인 없이 바로 반영</B>돼요.{" "}
            <B className="text-sz-n-700">제목</B>과{" "}
            <B className="text-sz-n-700">가격 · 상품 구성</B>(계약 확정값)은
            바꿀 수 없어요.
          </>
        ) : isEdit ? (
          <>
            승인 후 수정은{" "}
            <B className="text-sz-n-700">재승인 없이 바로 반영</B>
            돼요.{" "}
            <B className="text-sz-n-700">
              수정한 내용으로 생기는 법적 책임은 나에게
            </B>{" "}
            있어요.
          </>
        ) : (
          <>
            등록하면 <B className="text-sz-n-700">운영팀 검토</B>가 시작되고{" "}
            <B className="text-sz-n-700">검토 중에는 수정할 수 없어요</B>
            (영업일 {detail.readiness?.reviewSlaBusinessDays ?? 3}일). 승인되면
            공구가 <B className="text-sz-n-700">준비 완료</B>로 바뀌어요.
            {isRewrite && " [임시저장]은 검토를 시작하지 않아요."}
          </>
        )}
      </MHint>
    </GbModal>
  )
}

// ── C7 공구 중단 요청(내가 발신) ──────────────────────

export function SuspensionModal(
  props: BaseProps & {
    onConfirm: (body: {
      reasonCode: CreatorSuspensionReason
      memo: string
    }) => void
  }
) {
  const { detail, isPending, onClose, onConfirm } = props
  const [reasonCode, setReasonCode] = useState<CreatorSuspensionReason | "">("")
  const [memo, setMemo] = useState("")
  const isValid = reasonCode !== "" && memo.trim() !== ""
  const fee = detail.fixedFee.amount
  const orders = detail.sales?.orderCount

  return (
    <GbModal
      title="공구를 중단 요청할까요?"
      onClose={onClose}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>
            닫기
          </Btn>
          <Btn
            variant="danger"
            disabled={!isValid}
            isLoading={isPending}
            onClick={() =>
              reasonCode && onConfirm({ reasonCode, memo: memo.trim() })
            }
          >
            중단 요청
          </Btn>
        </>
      }
    >
      <MSum>
        <MSumRow label="공구명">{detail.groupBuy.title}</MSumRow>
        <MSumRow label="브랜드">{detail.brand.name}</MSumRow>
        <MSumRow label="현재 실적">
          {detail.sales
            ? `주문 ${num(detail.sales.orderCount)}건 · 예상 리워드 ${won(detail.sales.myReward)}`
            : "—"}
        </MSumRow>
      </MSum>
      <MLabel required first>
        중단 사유
      </MLabel>
      <MSelect
        value={reasonCode}
        onChange={event =>
          setReasonCode(event.target.value as CreatorSuspensionReason | "")
        }
      >
        <option value="">중단 사유를 선택해 주세요</option>
        {SUSPENSION_REASON_OPTIONS.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </MSelect>
      <MLabel required>운영팀에 전달할 내용</MLabel>
      <MTextarea
        placeholder="언제부터 어떤 문제가 있었는지, 브랜드와 어떤 이야기를 나눴는지 적어 주세요."
        maxLength={1000}
        value={memo}
        onChange={event => setMemo(event.target.value)}
      />
      {/* 시안 07 rev.7 ② — 시작 전 공구는 브랜드가 계약 해지를 요청해 끝낸다(서버는 브랜드만 해지 요청 가능) */}
      <MHint>
        이 요청은 <B className="text-sz-n-700">판매 중인 공구의 「중단」</B>
        이에요 — 시작 전 공구는 브랜드가 계약{" "}
        <B className="text-sz-n-700">「해지」</B>를 요청해 종료해요.
      </MHint>
      <MHint>
        브랜드와 먼저 <B className="text-sz-n-700">스레드에서 협의</B>했다면 그
        내용도 함께 적어 주세요 — 운영팀이 판단하는 근거가 돼요.
      </MHint>
      <Notice tone="consent" className="mt-4 flex flex-col gap-2">
        <div>
          <B className="text-sz-n-900">중단이 승인되면 되돌릴 수 없어요</B>
        </div>
        <div className="leading-[1.8]">
          {/* 지급비가 없으면(0원) 회수 문장 자체가 의미 없다 */}
          {fee !== null && fee > 0 && (
            <>
              · 이미 받은 원고료(고정 지급){" "}
              <B className="text-sz-n-900">
                {won(fee)}은 SHOWROOMZ가 회수하지 않아요
              </B>{" "}
              — 브랜드가 직접 지급한 돈이라{" "}
              <B className="text-sz-n-900">
                SHOWROOMZ를 거치지 않았고 되돌릴 대상이 없어요
              </B>
              <br />
            </>
          )}
          ·{" "}
          <B className="text-sz-n-900">
            중단 집행 시점 이전까지 결제 완료된 정상 주문
          </B>
          {orders !== undefined && `(현재 ${num(orders)}건)`}의 리워드는{" "}
          <B className="text-sz-n-900">그대로 정산</B>돼요
          <br />·{" "}
          <B className="text-sz-n-900">
            중단 이후 잔여 기간에 관한 리워드 청구권은 소멸
          </B>
          해요 — 남은 기간에 팔렸을 리워드는 받을 수 없어요
          <br />· 내 게시물도 <B className="text-sz-n-900">함께 종료</B>돼
          쇼룸에서 내려가요
          <br />· 접수된 주문의{" "}
          <B className="text-sz-n-900">배송 · 환불은 브랜드가 계속 처리</B>
          해요
          <br />· 다시 진행하려면{" "}
          <B className="text-sz-n-900">브랜드가 새 계약</B>을 보내야 해요
        </div>
      </Notice>
    </GbModal>
  )
}
