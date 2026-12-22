import FileChip from "@/features/connections/components/Attachment/FileChip"
import type { DraftCardData } from "@/features/connections/hooks/useDraftContracts"
import type {
  AttachmentSummary,
  MessageItem,
} from "@/features/connections/services/threadService"
import {
  formatMessageTime,
  formatMonthDay,
  formatMonthDayWeekday,
} from "@/features/connections/utils/format"
import { parseServerDateTime } from "@/common/utils/formatDate"
import Btn from "@/features/contracts/components/shared/Btn"
import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

const FOOT_BTN = "h-7 shrink-0 bg-white px-3"

function Foot(props: {
  tone: "plain" | "note" | "done"
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 px-3.5",
        props.tone === "plain"
          ? "border-t border-sz-n-200 py-2.5"
          : "py-2",
        props.tone === "note" && "border-t border-sz-n-200",
        props.tone === "done" && "rounded-b-[8px] bg-sz-success-bg"
      )}
    >
      <span
        className={cn(
          "flex-1 text-[12px]",
          props.tone === "done"
            ? "font-semibold text-sz-success-text"
            : "text-sz-n-600"
        )}
      >
        {props.children}
      </span>
      {props.action}
    </div>
  )
}

function Em(props: { children: ReactNode }) {
  return (
    <em className="mt-px block text-[11px] font-normal text-sz-n-500 not-italic">
      {props.children}
    </em>
  )
}

/**
 * 보낸 콘텐츠 초안 카드(시안 04 S21 ~ S23a · 파트너센터 04 A19 ~ A22와 짝) — 내 쪽(오른쪽) 384px.
 * 「콘텐츠 초안」 · 초안 제목 · 계약(공구명 · 계약번호) · 메모 · 파일 / 아래 줄:
 * 회신 대기 「MM.DD (요일)까지 브랜드가 회신해요 · 지나면 승인된 것으로 처리돼요」(버튼 없음) ·
 * 수정 요청 「MM.DD에 수정 요청을 받았어요」 + [다시 보내기] + 요청한 내용 ·
 * 승인 「MM.DD에 승인됐어요」(초록) + [계약에서 보기] · 승인 간주 「회신 기한이 지나 승인됐어요」 + [계약에서 보기].
 */
export default function DraftCard(props: {
  data: DraftCardData
  message: MessageItem
  onResend: (contractId: number, title: string) => void
  onOpenContract: (contractId: number) => void
  onPlayVideo: (attachment: AttachmentSummary) => void
}) {
  const { data, message, onResend, onOpenContract, onPlayVideo } = props
  const { contract, submission } = data
  const openContract = (
    <Btn
      variant="secondary"
      className={FOOT_BTN}
      onClick={() => onOpenContract(contract.contractId)}
    >
      계약에서 보기
    </Btn>
  )

  let footer: ReactNode
  switch (submission.status) {
    case "REVISION_REQUESTED":
      footer = (
        <>
          <Foot
            tone="note"
            action={
              // 게시 기한이 지났거나 의무가 끝난 계약은 다시 보낼 수 없다(서버도 409)
              contract.canSend && (
                <Btn
                  variant="secondary"
                  className={FOOT_BTN}
                  onClick={() =>
                    onResend(contract.contractId, submission.title)
                  }
                >
                  다시 보내기
                </Btn>
              )
            }
          >
            {submission.decidedAt
              ? `${formatMonthDay(submission.decidedAt)}에 수정 요청을 받았어요`
              : "수정 요청을 받았어요"}
          </Foot>
          {submission.decisionNote && (
            <p className="-mt-0.5 px-3.5 pb-2.5 text-[12px] leading-[1.6] text-sz-n-600">
              <b className="font-medium text-sz-n-700">요청한 내용</b> ·{" "}
              {submission.decisionNote}
            </p>
          )}
        </>
      )
      break
    case "APPROVED":
      footer = (
        <Foot tone="done" action={openContract}>
          {submission.decidedAt
            ? `${formatMonthDay(submission.decidedAt)}에 승인됐어요`
            : "승인됐어요"}
        </Foot>
      )
      break
    case "DEEMED_APPROVED":
      footer = (
        <Foot tone="note" action={openContract}>
          회신 기한이 지나 승인됐어요
          <Em>
            {formatMonthDayWeekday(submission.reviewDueAt)}{" "}
            {parseServerDateTime(submission.reviewDueAt).format("HH:mm")}에
            자동으로 처리
          </Em>
        </Foot>
      )
      break
    default:
      footer = (
        <Foot tone="plain">
          {formatMonthDayWeekday(submission.reviewDueAt)}까지 브랜드가 회신해요
          <Em>지나면 승인된 것으로 처리돼요</Em>
        </Foot>
      )
  }

  return (
    <div className="max-w-[56%] min-w-0 self-end text-right">
      <div className="flex flex-row-reverse items-end gap-1.5">
        <div className="w-[384px] max-w-full rounded-[8px] border border-sz-n-200 bg-white text-left">
          <div className="px-3.5 py-3">
            <div className="text-[11px] text-sz-n-500">콘텐츠 초안</div>
            <div className="mt-0.5 truncate text-[12px] font-semibold text-sz-n-900">
              {submission.title}
            </div>
            <div className="mt-px truncate text-[11px] text-sz-n-600">
              {contract.title} · {contract.contractNumber}
            </div>
          </div>
          {(submission.note || message.attachments.length > 0) && (
            <div className="px-3.5 pb-3">
              {submission.note && (
                <p className="text-[13px] leading-[1.6] break-words whitespace-pre-wrap text-sz-n-900">
                  {submission.note}
                </p>
              )}
              {message.attachments.map(attachment => (
                <FileChip
                  key={attachment.attachmentId}
                  attachment={attachment}
                  isMine={false}
                  onPlayVideo={onPlayVideo}
                  className="mt-2 w-auto [&>div:first-child]:w-full"
                />
              ))}
            </div>
          )}
          {footer}
        </div>
        <span className="shrink-0 text-[11px] whitespace-nowrap text-sz-n-400">
          {formatMessageTime(message.createdAt)}
        </span>
      </div>
    </div>
  )
}
