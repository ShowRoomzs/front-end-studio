import AttachmentRenderer from "@/features/connections/components/Attachment/AttachmentRenderer"
import type {
  AttachmentSummary,
  MessageCard,
  MessageItem,
} from "@/features/connections/services/threadService"
import { downloadAttachment } from "@/features/connections/utils/download"
import {
  formatBytes,
  formatMessageTime,
} from "@/features/connections/utils/format"

/**
 * 04b W3b · W3c — 운영팀 채널의 「공지」 카드(서버 OPERATOR_BROADCAST).
 * 제목은 `card.title`, 글은 `card.detail.broadcast.content`(줄마다 한 문단), 첨부는 메시지의 `attachments`.
 */
export default function BroadcastCard(props: {
  message: MessageItem
  card: MessageCard
  senderName: string
  onClickImage: (images: Array<AttachmentSummary>, index: number) => void
  onPlayVideo: (attachment: AttachmentSummary) => void
}) {
  const { message, card, senderName, onClickImage, onPlayVideo } = props
  const paragraphs = (card.detail?.broadcast?.content ?? "")
    .split("\n")
    .filter(line => line.trim())
  const documents = message.attachments.filter(
    item => item.attachmentType === "DOCUMENT"
  )
  const media = message.attachments.filter(
    item => item.attachmentType !== "DOCUMENT"
  )

  return (
    <div className="max-w-[520px] min-w-0 self-start">
      <div className="mb-1 text-[11px] text-sz-n-500">{senderName}</div>
      <div className="flex items-end gap-1.5">
        <div className="w-[440px] min-w-0 rounded-[12px] rounded-tl-[2px] border border-sz-n-200 bg-white px-4 py-3.5 text-[13px] leading-[1.55] break-words break-keep text-sz-n-900">
          <p className="mb-1 text-[12px] font-medium text-sz-accent-600">
            공지
          </p>
          <h5 className="mb-2 leading-[1.5] font-semibold">{card.title}</h5>
          {paragraphs.map((text, index) => (
            <p key={index} className={index > 0 ? "mt-2" : undefined}>
              {text}
            </p>
          ))}
          {documents.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {documents.map(file => (
                <button
                  key={file.attachmentId}
                  type="button"
                  disabled={file.status === "REJECTED"}
                  onClick={() => downloadAttachment(file.attachmentId)}
                  className="inline-flex max-w-full items-center gap-2 rounded-[8px] border border-sz-n-200 px-3 py-2 text-[12px] hover:bg-sz-n-50 disabled:cursor-not-allowed"
                >
                  <span className="truncate">{file.originalName}</span>
                  <small className="shrink-0 text-[11px] text-sz-n-600">
                    {formatBytes(file.sizeBytes)}
                  </small>
                </button>
              ))}
            </div>
          )}
          <AttachmentRenderer
            attachments={media}
            isMine={false}
            onClickImage={onClickImage}
            onPlayVideo={onPlayVideo}
          />
        </div>
        <span className="shrink-0 text-[11px] whitespace-nowrap text-sz-n-400">
          {formatMessageTime(message.createdAt)}
        </span>
      </div>
    </div>
  )
}
