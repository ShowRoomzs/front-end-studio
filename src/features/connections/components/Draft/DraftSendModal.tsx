import { notify } from "@/common/lib/notify"
import { useBusinessDayAfter } from "@/common/hooks/useBusinessDayAfter"
import { errorInquiryAction } from "@/common/utils/operatorRequest"
import { ModalShell } from "@/common/components/ModalShell/ModalShell"
import {
  ALLOWED_EXTENSIONS,
  ATTACHMENT_COUNT_MAX,
  ATTACHMENT_TOTAL_SIZE_MAX,
} from "@/features/connections/constants/params"
import { THREAD_QUERY_KEYS } from "@/features/connections/constants/queryKeys"
import {
  readVideoDuration,
  uploadAttachment,
} from "@/features/connections/services/attachmentUploader"
import {
  draftService,
  type DraftContract,
} from "@/features/connections/services/draftService"
import { threadService } from "@/features/connections/services/threadService"
import {
  getAttachmentIcon,
  getExtension,
  getLocalAttachmentType,
} from "@/features/connections/utils/attachmentIcon"
import {
  formatBytes,
  formatDuration,
  formatMonthDayWeekday,
} from "@/features/connections/utils/format"
import Btn from "@/features/contracts/components/shared/Btn"
import { CREATOR_CONTRACT_QUERY_KEYS } from "@/features/contracts/constants/queryKeys"
import {
  INPUT_CLASS,
  SELECT_CLASS,
  TEXTAREA_CLASS,
} from "@/features/contracts/components/shared/styles"
import { cn } from "@/lib/utils"
import { useQueryClient } from "@tanstack/react-query"
import { isAxiosError } from "axios"
import { X } from "lucide-react"
import { useRef, useState, type ReactNode } from "react"

const TITLE_MAX = 100
const NOTE_MAX = 300
/** 브랜드 회신 기한 — 받은 날 다음 영업일부터 3영업일(계약서 제8조 · 서버 `REVIEW_BUSINESS_DAYS`) */
const REPLY_BUSINESS_DAYS = 3

interface StagedDraftFile {
  localId: string
  file: File
  /** 보내는 중 진행률 — 보내기 전에는 null */
  progress: number | null
  /** 영상 길이(초) — 읽지 못하면 비워 둔다 */
  duration?: number
}

/** 시안 `.mlab` — 라벨 + 오른쪽 작은 보조 글(필수 · 글자 수) */
function Label(props: {
  children: ReactNode
  aside?: string
  first?: boolean
}) {
  return (
    <div
      className={cn(
        "mb-1.5 flex justify-between text-[12px] font-medium text-sz-n-700",
        props.first ? "mt-0" : "mt-3.5"
      )}
    >
      {props.children}
      {props.aside && (
        <span className="text-[11px] font-normal text-sz-n-500">
          {props.aside}
        </span>
      )}
    </div>
  )
}

/** 「○○ 브랜드 · CTR-… · 사전 검수 있음 · 공동구매 종료 08.31 (월)」 */
function contractSub(contract: DraftContract) {
  return [
    contract.brandName,
    contract.contractNumber,
    "사전 검수 있음",
    contract.endAt && `공동구매 종료 ${formatMonthDayWeekday(contract.endAt)}`,
  ]
    .filter(Boolean)
    .join(" · ")
}

/**
 * S20 — 콘텐츠 초안 보내기 창(560). 계약(하나면 고정 표시 · 둘 이상이면 「계약을 선택해 주세요」) · 초안 제목(필수 100자) ·
 * 메모(선택 300자) · 파일(필수 · 대화방 첨부 규칙 = 서버 허용 목록 · 최대 20개 · 총 500MB). 제목과 파일이 있어야 [보내기].
 * 쓴 내용이 있을 때 닫으면 확인 창. [다시 보내기](S22)는 계약 · 제목이 채워진 채 열린다(메모 · 파일은 빈 채).
 *
 * 보내기 = 첨부 업로드 → 대화방 메시지 → 초안 제출. 메시지까지 갔는데 제출이 실패하면 다시 [보내기]가 같은 메시지로 제출만 다시 한다.
 */
export default function DraftSendModal(props: {
  threadId: number
  contracts: Array<DraftContract>
  initialContractId?: number | null
  initialTitle?: string
  onClose: () => void
}) {
  const { threadId, contracts, initialContractId, initialTitle, onClose } =
    props
  const queryClient = useQueryClient()
  // 지금 보내면 브랜드가 답할 기한 — 공휴일을 읽지 못하면 날짜 없이 기간만 쓴다
  const replyDueDate = useBusinessDayAfter(REPLY_BUSINESS_DAYS)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [contractId, setContractId] = useState<number | null>(() => {
    if (
      initialContractId != null &&
      contracts.some(contract => contract.contractId === initialContractId)
    ) {
      return initialContractId
    }
    return contracts.length === 1 ? contracts[0].contractId : null
  })
  const [title, setTitle] = useState(initialTitle ?? "")
  const [note, setNote] = useState("")
  const [files, setFiles] = useState<Array<StagedDraftFile>>([])
  const [isSending, setIsSending] = useState(false)
  const [confirmClose, setConfirmClose] = useState(false)
  /** 대화방에 이미 올린 초안 메시지 — 제출만 실패했으면 다시 [보내기]가 이 메시지로 제출만 한다 */
  const [sentMessageId, setSentMessageId] = useState<number | null>(null)
  const isLocked = isSending || sentMessageId !== null

  const contract =
    contracts.find(item => item.contractId === contractId) ?? null
  const totalSize = files.reduce((sum, item) => sum + item.file.size, 0)
  const isOverCount = files.length > ATTACHMENT_COUNT_MAX
  const isOverSize = totalSize > ATTACHMENT_TOTAL_SIZE_MAX
  const canSend =
    contract !== null &&
    title.trim().length > 0 &&
    files.length > 0 &&
    !isOverCount &&
    !isOverSize &&
    !isSending
  const isDirty =
    note.trim().length > 0 ||
    files.length > 0 ||
    title.trim() !== (initialTitle ?? "").trim()

  const requestClose = () => {
    if (isSending) return
    if (isDirty) {
      setConfirmClose(true)
      return
    }
    onClose()
  }

  const pickFiles = (fileList: FileList | null) => {
    if (!fileList) return
    const picked = Array.from(fileList)
    const rejected = picked.filter(
      file => !ALLOWED_EXTENSIONS.includes(getExtension(file.name))
    )
    if (rejected.length > 0) {
      notify.warning("올릴 수 없는 형식이에요", {
        message: rejected.map(file => file.name).join(", "),
      })
    }
    const accepted = picked.filter(file =>
      ALLOWED_EXTENSIONS.includes(getExtension(file.name))
    )
    const added: Array<StagedDraftFile> = accepted.map(file => ({
      localId: crypto.randomUUID(),
      file,
      progress: null,
    }))
    setFiles(prev => [...prev, ...added])
    // 시안 S20 「0:32 · 48.2MB」 — 영상 길이는 읽는 대로 붙인다
    added
      .filter(item => getLocalAttachmentType(item.file.name) === "VIDEO")
      .forEach(async ({ localId, file }) => {
        const duration = await readVideoDuration(file)
        setFiles(prev =>
          prev.map(item =>
            item.localId === localId ? { ...item, duration } : item
          )
        )
      })
  }

  const send = async () => {
    if (!canSend || !contract) return
    setIsSending(true)
    const trimmedTitle = title.trim()
    try {
      let messageId = sentMessageId
      if (messageId === null) {
        const summaries = []
        for (const item of files) {
          const summary = await uploadAttachment({
            threadId,
            file: item.file,
            onProgress: progress =>
              setFiles(prev =>
                prev.map(file =>
                  file.localId === item.localId ? { ...file, progress } : file
                )
              ),
          })
          if (summary.status !== "UPLOADED") {
            throw new Error(
              `「${item.file.name}」 파일이 업로드 검증을 통과하지 못했어요`
            )
          }
          summaries.push(summary)
        }
        const sent = await threadService.sendMessage(threadId, {
          clientMessageId: crypto.randomUUID(),
          content: `콘텐츠 초안 · ${trimmedTitle}`,
          attachmentIds: summaries.map(summary => summary.attachmentId),
        })
        messageId = sent.messageId
        setSentMessageId(messageId)
      }

      await draftService.submit(contract.contractId, {
        title: trimmedTitle,
        threadMessageId: messageId,
        note: note.trim() || undefined,
      })

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [THREAD_QUERY_KEYS.DRAFT_CONTRACTS],
        }),
        queryClient.invalidateQueries({
          queryKey: [THREAD_QUERY_KEYS.THREAD_MESSAGES, threadId],
        }),
        queryClient.invalidateQueries({
          queryKey: [THREAD_QUERY_KEYS.THREAD_LIST],
        }),
        queryClient.invalidateQueries({
          queryKey: [CREATOR_CONTRACT_QUERY_KEYS.DETAIL],
        }),
      ])
      notify.success("콘텐츠 초안을 보냈어요", {
        message: "브랜드가 회신하면 알림으로 알려드려요",
      })
      onClose()
    } catch (error) {
      // 서버 오류는 apiInstance 인터셉터가 토스트로 알린다 — 직접 업로드(S3) 실패만 여기서
      if (!isAxiosError(error)) {
        notify.danger("초안을 보내지 못했어요", {
          message:
            error instanceof Error ? error.message : "잠시 뒤 다시 보내 주세요",
          actions: [errorInquiryAction("초안을 보내지 못했어요")],
        })
      }
      setFiles(prev => prev.map(file => ({ ...file, progress: null })))
    } finally {
      setIsSending(false)
    }
  }

  return (
    <>
      <ModalShell
        isOpen
        title="콘텐츠 초안 보내기"
        width={560}
        onClose={requestClose}
        footer={
          <>
            <Btn
              variant="secondary"
              onClick={requestClose}
              disabled={isSending}
            >
              닫기
            </Btn>
            <Btn
              variant="primary"
              disabled={!canSend}
              isLoading={isSending}
              onClick={() => void send()}
            >
              보내기
            </Btn>
          </>
        }
      >
        <Label first>계약</Label>
        {contracts.length === 1 && contract ? (
          <div className="flex flex-col gap-0.5 rounded-[6px] border border-sz-n-200 bg-sz-n-50 px-3 py-2.5">
            <b className="text-[12px] font-semibold text-sz-n-900">
              {contract.title}
            </b>
            <span className="text-[11px] text-sz-n-600">
              {contractSub(contract)}
            </span>
          </div>
        ) : (
          <>
            <select
              aria-label="계약"
              className={cn(SELECT_CLASS, "w-full")}
              value={contractId ?? ""}
              disabled={isLocked}
              onChange={event =>
                setContractId(
                  event.target.value ? Number(event.target.value) : null
                )
              }
            >
              <option value="">계약을 선택해 주세요</option>
              {contracts.map(item => (
                <option key={item.contractId} value={item.contractId}>
                  {item.title} · {item.contractNumber}
                </option>
              ))}
            </select>
            {contract && (
              <p className="mt-1 text-[11px] text-sz-n-500">
                {contractSub(contract)}
              </p>
            )}
          </>
        )}

        <Label aside={`필수 · ${title.length} / ${TITLE_MAX}`}>초안 제목</Label>
        <input
          aria-label="초안 제목"
          className={cn(INPUT_CLASS, "w-full")}
          value={title}
          maxLength={TITLE_MAX}
          disabled={isLocked}
          placeholder="초안 제목을 입력해 주세요"
          onChange={event => setTitle(event.target.value)}
        />

        <Label aside={`선택 · ${note.length} / ${NOTE_MAX}`}>메모</Label>
        <textarea
          aria-label="메모"
          className={cn(TEXTAREA_CLASS, "resize-none")}
          value={note}
          maxLength={NOTE_MAX}
          disabled={isSending}
          placeholder="브랜드에 전할 내용을 입력해 주세요"
          onChange={event => setNote(event.target.value)}
        />

        <Label
          aside={`필수 · 이미지 · 영상 · 문서 · 최대 ${ATTACHMENT_COUNT_MAX}개 · 총 500MB`}
        >
          파일
        </Label>
        {files.length > 0 && (
          <div className="flex flex-col gap-1.5">
            {files.map(item => {
              const icon = getAttachmentIcon(item.file.name)
              return (
                <div
                  key={item.localId}
                  className="flex items-center gap-2.5 rounded-[6px] border border-sz-n-200 bg-white px-2.5 py-2"
                >
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-[6px] text-[7px] font-bold text-white",
                      icon.colorClass
                    )}
                  >
                    {icon.label}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-semibold text-sz-n-900">
                      {item.file.name}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-sz-n-500">
                      {item.progress !== null
                        ? `올리는 중 ${Math.round(item.progress)}%`
                        : [
                            item.duration !== undefined &&
                              formatDuration(item.duration),
                            formatBytes(item.file.size),
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                    </span>
                  </span>
                  {!isLocked && (
                    <button
                      type="button"
                      aria-label={`${item.file.name} 빼기`}
                      onClick={() =>
                        setFiles(prev =>
                          prev.filter(file => file.localId !== item.localId)
                        )
                      }
                      className="ml-auto shrink-0 text-sz-n-400 hover:text-sz-n-600"
                    >
                      <X className="size-3" aria-hidden />
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
        {(isOverCount || isOverSize) && (
          <p role="alert" className="mt-1.5 text-[11px] text-sz-danger-text">
            {isOverCount
              ? `첨부는 최대 ${ATTACHMENT_COUNT_MAX}개까지 보낼 수 있어요`
              : "최대 500MB를 넘었어요. 일부 파일을 빼거나 나눠서 보내 주세요."}
          </p>
        )}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          hidden
          accept={ALLOWED_EXTENSIONS.map(extension => `.${extension}`).join(
            ","
          )}
          onChange={event => {
            pickFiles(event.target.files)
            event.target.value = ""
          }}
        />
        <Btn
          variant="secondary"
          className="mt-2 h-[30px]"
          disabled={isLocked}
          onClick={() => fileInputRef.current?.click()}
        >
          파일 추가
        </Btn>

        <p className="mt-3 text-[11px] leading-[1.6] text-sz-n-500 [&_b]:font-semibold [&_b]:text-sz-n-700">
          보내면 이 스레드에 초안 카드가 올라가고{" "}
          {contract?.brandName ?? "브랜드"}에게 알림이 가요. 브랜드는{" "}
          {replyDueDate ? (
            <>
              <b>{formatMonthDayWeekday(replyDueDate)}</b>까지 승인하거나 수정을
              요청해요(받은 날 다음 영업일부터 {REPLY_BUSINESS_DAYS}영업일).
            </>
          ) : (
            <>
              <b>받은 날 다음 영업일부터 {REPLY_BUSINESS_DAYS}영업일</b> 내에
              승인하거나 수정을 요청해요.
            </>
          )}{" "}
          그때까지 회신이 없으면 승인된 것으로 처리돼요.
        </p>
      </ModalShell>

      <ModalShell
        isOpen={confirmClose}
        title="보내지 않고 닫을까요?"
        width={400}
        onClose={() => setConfirmClose(false)}
        bodyClassName="p-5"
        footer={
          <>
            <Btn variant="secondary" onClick={() => setConfirmClose(false)}>
              계속 쓰기
            </Btn>
            <Btn variant="primary" onClick={onClose}>
              닫기
            </Btn>
          </>
        }
      >
        <p className="text-[12px] leading-[1.7] text-sz-n-700">
          쓴 내용과 고른 파일은 남지 않아요.
        </p>
      </ModalShell>
    </>
  )
}
