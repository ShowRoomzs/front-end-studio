import { Button } from "@/components/ui/button"
import AttachPreview, {
  type StagedFile,
} from "@/features/connections/components/MessageInput/AttachPreview"
import { AttachIcon, SendIcon } from "@/features/connections/components/icons"
import {
  ALLOWED_EXTENSIONS,
  ATTACHMENT_COUNT_MAX,
  ATTACHMENT_TOTAL_SIZE_MAX,
} from "@/features/connections/constants/params"
import { getExtension } from "@/features/connections/utils/attachmentIcon"
import type { OperatorRequest } from "@/common/utils/operatorRequest"
import { useRef, useState, type ReactNode } from "react"
import toast from "react-hot-toast"

interface MessageInputProps {
  onSend: (content: string, files: Array<File>) => void
  /**
   * 입력 잠금 안내 — 종결된 이슈 스레드(시안 05 T3 `.th-lock`). 있으면 입력창 대신 이 한 줄만 보인다
   * (「종결된 이슈에는 메시지를 보낼 수 없어요 · 일반 대화는 {브랜드} 1:1 대화 →」)
   */
  locked?: ReactNode
  /** 입력칸 위에 붙는 요청 이름과 대상(시안 04b W3b `.rfq`) — ✕면 떼고 그냥 메시지로 보낸다 */
  request?: OperatorRequest | null
  onRequestClear?: () => void
  /** 처음 열 때 미리 적어 둘 글 */
  initialText?: string
}

/**
 * 메시지 입력창 (시안 `.th-input`).
 *
 * 개수(20개)와 총 용량(500MB)은 **서로 독립적인 두 축**이라 둘 다 봐야 한다 —
 * 개수는 통과했는데 용량이 초과인 경우(대용량 영상 2개 등)도 전송 불가다(§13-7).
 * 여기 검증은 즉시 피드백용이고, 서버가 전송 시 다시 판정한다.
 */
export default function MessageInput(props: MessageInputProps) {
  const {
    onSend,
    locked,
    request = null,
    onRequestClear,
    initialText = "",
  } = props
  const [content, setContent] = useState(initialText)
  const [staged, setStaged] = useState<Array<StagedFile>>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  const totalSize = staged.reduce((sum, item) => sum + item.file.size, 0)
  const isOverCount = staged.length > ATTACHMENT_COUNT_MAX
  const isOverSize = totalSize > ATTACHMENT_TOTAL_SIZE_MAX
  const isOverLimit = isOverCount || isOverSize
  const isEmpty = content.trim().length === 0 && staged.length === 0

  const handlePickFiles = (fileList: FileList | null) => {
    if (!fileList) {
      return
    }

    const picked = Array.from(fileList)
    const rejected = picked.filter(
      file => !ALLOWED_EXTENSIONS.includes(getExtension(file.name))
    )
    if (rejected.length > 0) {
      toast.error(
        `첨부할 수 없는 형식이에요: ${rejected.map(file => file.name).join(", ")}`
      )
    }

    const accepted = picked.filter(file =>
      ALLOWED_EXTENSIONS.includes(getExtension(file.name))
    )
    setStaged(prev => [
      ...prev,
      ...accepted.map(file => ({ localId: crypto.randomUUID(), file })),
    ])
  }

  const handleSend = () => {
    // 비어 있어도 버튼은 파란 그대로다(시안 04 · 04b · 05 · 13) — 눌러도 보낼 것이 없으면 아무 일도 하지 않는다
    if (isOverLimit || isEmpty) {
      return
    }
    onSend(
      content,
      staged.map(item => item.file)
    )
    setContent("")
    setStaged([])
  }

  if (locked) {
    return (
      <div className="flex min-h-16 shrink-0 items-center justify-center border-t border-sz-n-200 bg-white px-4 py-3 text-center text-[12px] text-sz-n-500">
        {locked}
      </div>
    )
  }

  return (
    <div className="flex min-h-16 shrink-0 flex-col justify-center border-t border-sz-n-200 bg-white px-4 py-3">
      {request && (
        <div className="mb-2.5 flex h-9 items-center gap-2 rounded-[6px] bg-sz-accent-50 pr-1.5 pl-3.5 text-[12px] text-sz-n-700">
          <b className="shrink-0 font-semibold text-sz-n-900">
            {request.label}
          </b>
          {request.target && (
            <span className="min-w-0 truncate">{request.target}</span>
          )}
          <button
            type="button"
            aria-label="요청 이름 떼기"
            onClick={onRequestClear}
            className="ml-auto flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-[6px] text-sz-n-600 hover:bg-sz-accent-100"
          >
            ✕
          </button>
        </div>
      )}
      <AttachPreview
        files={staged}
        onRemove={localId =>
          setStaged(prev => prev.filter(item => item.localId !== localId))
        }
      />

      {isOverLimit && (
        <div className="flex items-center gap-1.5 pb-2 text-[11px] font-medium text-sz-danger-text">
          {isOverCount ? (
            <span>
              첨부는 최대 <b>{ATTACHMENT_COUNT_MAX}개</b>까지 보낼 수 있어요.
            </span>
          ) : (
            <span>
              최대 500MB를 넘었어요. 일부 파일을 빼거나 나눠서 보내 주세요.
            </span>
          )}
        </div>
      )}

      {/* 시안 04 A1 ⑦ · DS v1.4 — 테두리 [첨부] 40 · 입력칸(r-sm) · 파란 [↑] 40 */}
      <div className="flex items-center gap-2.5">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          hidden
          onChange={event => {
            handlePickFiles(event.target.files)
            event.target.value = ""
          }}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label="파일 첨부"
          className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-[6px] border border-sz-n-300 bg-white text-sz-n-600 hover:bg-sz-n-100 disabled:cursor-not-allowed disabled:border-sz-n-200 disabled:bg-sz-n-100 disabled:text-sz-n-400"
        >
          <AttachIcon />
        </button>

        <textarea
          value={content}
          onChange={event => setContent(event.target.value)}
          onKeyDown={event => {
            // 줄바꿈은 Shift+Enter — 채팅에서 Enter는 전송이다
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault()
              handleSend()
            }
          }}
          rows={1}
          placeholder="메시지 입력…"
          className="h-10 flex-1 resize-none rounded-[6px] border border-sz-n-300 bg-white px-3.5 py-[9px] text-[13px] leading-5 text-sz-n-900 [scrollbar-width:none] placeholder:text-sz-n-400 focus:border-sz-accent-500 focus:outline-none focus:ring-[3px] focus:ring-sz-accent-50"
        />

        <Button
          type="button"
          disabled={isOverLimit}
          onClick={handleSend}
          aria-label="전송"
          className="size-10 shrink-0 rounded-full p-0"
        >
          <SendIcon className="size-[18px]" />
        </Button>
      </div>
    </div>
  )
}
