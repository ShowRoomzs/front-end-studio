import { K3Row } from "@/common/components/DetailLayout/DetailLayout"
import { formatDateTimeShort } from "@/common/utils/formatDate"
import { Button } from "@/components/ui/button"
import ContractConditions from "@/features/contracts/components/detail/k3/ContractConditions"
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
  const reason = closure.reasonLabel ?? closure.reasonCode ?? "—"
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
                : "취소 사유 · 운영자 기록",
              head: bySeller
                ? "브랜드가 계약을 철회했어요"
                : "운영자가 계약을 취소했어요",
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
                label: "해지 사유 · 운영자 처리",
                head: "체결된 계약이 공구 오픈 전에 해지됐어요",
                sub: "공구는 생성되지 않아요 · 고정 지급비 등 당사자 간 청구는 계약서에 따라요",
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
          종결된 계약 · 읽기 전용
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

/** 진행 중 계약의 조건 카드 — 행 묶음 + 카드 아래 회색 한 줄(`.ck-tfoot`) */
export function ConditionsCard(props: {
  detail: CreatorContractDetailResponse
}) {
  return (
    <section className="rounded-[8px] border border-sz-n-200 bg-white">
      <ContractConditions detail={props.detail} />
      <div className="border-t border-sz-n-100 px-[18px] pb-3.5 pt-2.5 text-[11px] leading-[1.6] text-sz-n-500">
        조건은 브랜드가 작성해 이 화면에서 고칠 수 없어요 · 바꾸려면 서명 전에
        브랜드와 스레드에서 이야기하세요
      </div>
    </section>
  )
}
