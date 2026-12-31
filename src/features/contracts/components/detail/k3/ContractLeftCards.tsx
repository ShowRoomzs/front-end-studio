import { statusText } from "@/common/utils/statusText"
import {
  K3Foot,
  K3Group,
  K3Row,
} from "@/common/components/DetailLayout/DetailLayout"
import { formatDateTimeShort } from "@/common/utils/formatDate"
import { Button } from "@/components/ui/button"
import ContractConditions from "@/features/contracts/components/detail/k3/ContractConditions"
import { ACTOR_LABEL } from "@/features/contracts/constants/labels"
import { CREATOR_CONTRACT_QUERY_KEYS } from "@/features/contracts/constants/queryKeys"
import { creatorContractService } from "@/features/contracts/services/creatorContractService"
import type {
  ContractDocumentType,
  CreatorContractDetailResponse,
  CreatorContractDocument,
} from "@/features/contracts/types"
import type { CreatorViewState } from "@/features/contracts/utils/contractView"
import {
  formatFileSize,
  formatMonthDay,
  formatMonthDayTime,
  monthDayWeekTime,
} from "@/features/contracts/utils/format"
import { useQuery } from "@tanstack/react-query"
import { ChevronDown, Download } from "lucide-react"
import type { ReactNode } from "react"

/** 카드 머리 회색 소제목(시안 `.ck-gt`) */
function CardLabel(props: { children: ReactNode }) {
  return (
    <div className="pb-1.5 text-[11px] font-semibold tracking-[.2px] text-sz-n-500">
      {props.children}
    </div>
  )
}

/**
 * 종결 사유(시안 06 S7 · S8 · S9 · S10 `.ck-reason`) — 결론 문장(16/600) · 보조 한 줄 · 사유 행.
 * 만료는 누구 탓이 아님을 먼저 말한다. 사유를 맨 위에 두고 조건은 아래에서 접는다.
 */
export function ClosureCard(props: {
  detail: CreatorContractDetailResponse
  view: CreatorViewState
}) {
  const { detail, view } = props
  const { closure, signature } = detail
  const reason = statusText(closure.reasonLabel) ?? closure.reasonCode ?? "—"
  const bySeller = closure.actorType === "SELLER"

  const content: {
    label: string
    head: string
    sub: string
    rows: Array<{ label: string; value: ReactNode }>
  } | null =
    view === "declined"
      ? {
          label: "거절 사유 · 내가 입력",
          head: "내가 이 계약을 거절했어요",
          sub: "브랜드가 조건을 고쳐 새 계약을 다시 보낼 수 있어요",
          rows: [
            { label: "사유 구분", value: reason },
            ...(closure.memo
              ? [{ label: "브랜드에게 남긴 메모", value: closure.memo }]
              : []),
          ],
        }
      : view === "expired"
        ? {
            label: "만료 정보",
            head: "서명 기한이 지나 자동으로 끝났어요",
            sub: "누가 거절한 건 아니에요 · 브랜드가 같은 조건으로 다시 보낼 수 있어요",
            rows: [
              {
                label: "서명 기한",
                value: monthDayWeekTime(signature.deadlineAt),
              },
              {
                label: "서명 현황",
                value: `브랜드 ${signature.brandSignedAt ? "서명" : "미서명"} · 나 ${signature.creatorSignedAt ? "서명" : "미서명"}`,
              },
            ],
          }
        : view === "canceled"
          ? {
              label: bySeller
                ? "취소 사유 · 브랜드가 입력"
                : "취소 사유 · 운영팀 기록",
              head: bySeller
                ? "브랜드가 계약을 철회했어요"
                : "운영팀이 계약을 취소했어요",
              sub: "내 서명 전에 끝났어요 · 내가 할 조치는 없어요",
              rows: [
                { label: "사유 구분", value: reason },
                ...(closure.memo
                  ? [
                      {
                        label: bySeller ? "브랜드 메모" : "메모",
                        value: closure.memo,
                      },
                    ]
                  : []),
              ],
            }
          : view === "terminated"
            ? {
                label: "해지 사유 · 운영팀 처리",
                head: "성립된 계약이 공구 오픈 전에 해지됐어요",
                sub: "공구는 생성되지 않아요 · 원고료(고정 지급) 등 당사자 간 청구는 계약서에 따라요",
                rows: [
                  { label: "사유 구분", value: reason },
                  ...(closure.memo
                    ? [{ label: "경과", value: closure.memo }]
                    : []),
                ],
              }
            : null

  if (!content) return null

  return (
    <section className="rounded-[8px] border border-sz-n-200 bg-white px-[18px] py-4">
      <CardLabel>{content.label}</CardLabel>
      <b className="block text-[16px] font-semibold text-sz-n-900">
        {content.head}
      </b>
      <span className="mt-0.5 block text-[12px] text-sz-n-600">
        {content.sub}
        {closure.closedAt && ` · ${formatDateTimeShort(closure.closedAt)}`}
      </span>
      <div className="-mx-[18px] -mb-1.5 mt-2.5 border-t border-sz-n-100 pt-1">
        {content.rows.map(row => (
          <K3Row key={row.label} label={row.label}>
            <span className="whitespace-pre-line font-normal">{row.value}</span>
          </K3Row>
        ))}
      </div>
    </section>
  )
}

/**
 * 종결된 계약의 조건(시안 `.ck-acc`) — 읽기 전용 · 기본 접힘. 펼치면 진행 중 계약과 같은 행.
 */
export function ClosedConditions(props: {
  detail: CreatorContractDetailResponse
}) {
  const { detail } = props
  return (
    <details className="group overflow-hidden rounded-[8px] border border-sz-n-200 bg-white">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-[18px] py-3.5 hover:bg-sz-n-50 [&::-webkit-details-marker]:hidden">
        <span className="text-[13px] font-semibold text-sz-n-900">
          계약 조건
        </span>
        <span className="text-[12px] text-sz-n-500">
          종료된 계약 · 읽기 전용
        </span>
        <ChevronDown
          aria-hidden="true"
          className="ml-auto size-4 text-sz-n-400 transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="border-t border-sz-n-100 pb-2">
        <div className="px-[18px] pt-3 text-[12px] text-sz-n-500">
          {detail.brand.name}가 보낸 조건 그대로 · 지급된 금액 없음
        </div>
        <ContractConditions detail={detail} />
      </div>
    </details>
  )
}

/**
 * 계약 문서(시안 06 S6 `.ck-doc`) — 서명 완료 계약서 · 감사추적인증서. 운영자가 공구 생성 처리 때 등록한다.
 */
export function DocumentsCard(props: {
  detail: CreatorContractDetailResponse
}) {
  const { detail } = props
  return (
    <section className="rounded-[8px] border border-sz-n-200 bg-white px-[18px] py-4">
      <CardLabel>
        계약 문서
        <span className="ml-1.5 font-normal text-sz-n-500">
          공구 생성 시 등록 · {formatDateTimeShort(detail.stepper.concludedAt)}{" "}
          · 언제든 다시 받을 수 있어요
        </span>
      </CardLabel>
      <DocumentRow
        contractId={detail.contractId}
        type="SIGNED_PDF"
        name="서명 완료 계약서"
        description={detail.contractNumber}
        document={detail.documents.find(
          doc => doc.documentType === "SIGNED_PDF"
        )}
      />
      <DocumentRow
        contractId={detail.contractId}
        type="AUDIT_TRAIL"
        name="감사추적인증서"
        description="누가 언제 서명했는지 기록"
        document={detail.documents.find(
          doc => doc.documentType === "AUDIT_TRAIL"
        )}
      />
    </section>
  )
}

function DocumentRow(props: {
  contractId: number
  type: ContractDocumentType
  name: string
  description: string
  document: CreatorContractDocument | undefined
}) {
  const { contractId, type, name, description, document } = props
  const { data: meta } = useQuery({
    queryKey: [
      CREATOR_CONTRACT_QUERY_KEYS.DETAIL,
      contractId,
      "document",
      type,
    ],
    queryFn: () => creatorContractService.getDocument(contractId, type),
    enabled: document !== undefined,
    retry: false,
    staleTime: 60_000,
  })

  return (
    <div className="flex items-center gap-3 border-t border-sz-n-100 py-2.5 first-of-type:border-t-0">
      <span className="flex h-10 w-[34px] shrink-0 items-center justify-center rounded-[4px] bg-sz-danger-bg text-[10px] font-bold text-sz-danger-text">
        PDF
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <b className="text-[12px] font-semibold text-sz-n-900">{name}</b>
        <span className="truncate text-[11px] tabular-nums text-sz-n-500">
          {description}
          {meta ? ` · ${formatFileSize(meta.sizeBytes)}` : ""}
          {!document && " · 등록 전"}
        </span>
      </div>
      <Button
        type="button"
        variant="outline"
        disabled={!document}
        onClick={() =>
          document &&
          window.open(meta?.downloadUrl ?? document.downloadUrl, "_blank")
        }
      >
        <Download aria-hidden="true" />
        다운로드
      </Button>
    </div>
  )
}

/**
 * 진행 중 계약의 조건 카드 — 행 묶음 + 카드 아래 회색 한 줄(`.ck-tfoot`).
 * 회색 줄은 시안 06 rev.11 ①대로 서명 전(S3 · S3a) · 내 서명 뒤(S3b) · 성립 뒤(S3c · S6)가 다르다.
 */
export function ConditionsCard(props: {
  detail: CreatorContractDetailResponse
  view: CreatorViewState
}) {
  const { detail, view } = props
  const foot =
    view === "signingMine"
      ? "내가 서명한 뒤에는 바꿀 수 없어요"
      : view === "conclusionPending" || view === "concluded"
        ? "계약이 성립해 더는 바꿀 수 없어요"
        : "바꾸려면 서명 전에 브랜드와 스레드에서 이야기해 주세요"
  return (
    <section className="rounded-[8px] border border-sz-n-200 bg-white">
      <ContractConditions detail={detail} />
      <K3Foot>
        조건은 브랜드가 작성해 이 화면에서 고칠 수 없어요 · {foot}
      </K3Foot>
    </section>
  )
}

/** 행 묶음 카드 머리(시안 `.ck-gt` + `.ck-gs`) — 제목 11/600 회색 · 옆에 보조 글자 */
function GroupTitle(props: { title: string; sub: string }) {
  return (
    <>
      {props.title}
      <span className="ml-1.5 font-normal">{props.sub}</span>
    </>
  )
}

/**
 * 브랜드의 계약 해지 요청 · 운영팀 검토 중(시안 06 S6r · 요청서 Z-6) — 왼쪽 맨 위.
 * 내 의견은 운영팀 채널 답글로 남긴다(서버가 그 채널에 「계약 해지 동의 확인」 카드를 올린다). 상태 배지는 그대로다.
 */
export function TerminationRequestCard(props: {
  detail: CreatorContractDetailResponse
}) {
  const { detail } = props
  const request = detail.terminationRequested
  if (!request) return null
  return (
    <section className="rounded-[8px] border border-sz-n-200 bg-white">
      <K3Group
        title={
          <GroupTitle title="브랜드의 계약 해지 요청" sub="운영팀 검토 중" />
        }
      >
        <K3Row label="요청">
          {(request.requesterType ?? "SELLER") === "SELLER"
            ? detail.brand.name
            : ACTOR_LABEL[request.requesterType ?? "SELLER"]}{" "}
          · {formatMonthDayTime(request.requestedAt)}
        </K3Row>
        <K3Row label="사유">{statusText(request.reasonLabel)}</K3Row>
        {request.memo && (
          <K3Row label="브랜드 메모">
            <span className="whitespace-pre-line font-normal">
              {request.memo}
            </span>
          </K3Row>
        )}
        <K3Row
          label="내 의견"
          sub="운영팀이 의견을 확인하고 해지하거나 반려해요 · 결과는 알림으로 와요"
        >
          운영팀 채널에 답글로 남겨요
        </K3Row>
      </K3Group>
    </section>
  )
}

/**
 * 초안 승인 기록(시안 06 S6 · S6a · 요청서 Z-5) — 사전 검수 「있음」인 체결 계약의 왼쪽 맨 아래 · 기록 전용.
 * 줄의 ↗는 연결·소통 대화방의 그 초안 카드로 간다(승인 · 수정 요청은 대화방에서 · 고칠 수 없음).
 */
export function DraftApprovalsCard(props: {
  detail: CreatorContractDetailResponse
  onOpenDraft: (threadMessageId: number | null) => void
}) {
  const { detail, onOpenDraft } = props
  const approvals = [...(detail.draftApprovals ?? [])].sort((a, b) =>
    b.approvedAt.localeCompare(a.approvedAt)
  )
  const submissions = detail.draftSubmissions ?? []
  return (
    <section className="rounded-[8px] border border-sz-n-200 bg-white">
      <K3Group title={<GroupTitle title="초안 승인 기록" sub="기록 전용" />}>
        {approvals.length === 0 ? (
          <K3Row
            label="승인 기록"
            sub="초안은 브랜드 스레드에서 보내요 · 브랜드가 승인하면 여기에 남아요"
          >
            아직 승인받은 초안이 없어요
          </K3Row>
        ) : (
          approvals.map(approval => {
            const submission = submissions.find(
              item => item.approvalId === approval.approvalId
            )
            const deemed = submission?.status === "DEEMED_APPROVED"
            return (
              <div
                key={approval.approvalId}
                className="grid grid-cols-[140px_minmax(0,1fr)_20px] items-start gap-3 px-[18px] py-[9px] text-[12px]"
              >
                <span className="break-keep text-sz-n-500">
                  {approval.title}
                </span>
                <span className="font-medium tabular-nums text-sz-n-900">
                  {formatMonthDayTime(approval.approvedAt)}{" "}
                  {deemed ? "승인 간주" : "승인"}
                  <span className="mt-[3px] block text-[11px] font-normal leading-[1.5] text-sz-n-500">
                    {[
                      approval.approvedByName,
                      deemed ? "회신 기한이 지남" : "연결·소통 스레드에서 승인",
                      submission
                        ? `${formatMonthDay(submission.submittedAt)} 보냄`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <button
                  type="button"
                  title="누르면 연결·소통 스레드의 그 초안 카드로 가요"
                  aria-label={`${approval.title} 초안 카드 열기`}
                  onClick={() =>
                    onOpenDraft(
                      approval.threadMessageId ??
                        submission?.threadMessageId ??
                        null
                    )
                  }
                  className="mt-0.5 flex size-4 cursor-pointer items-center justify-center rounded-full border border-sz-n-300 text-[10px] font-semibold text-sz-n-500 hover:border-sz-n-400 hover:text-sz-n-700"
                >
                  ↗
                </button>
              </div>
            )
          })
        )}
      </K3Group>
    </section>
  )
}
