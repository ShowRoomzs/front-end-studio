import BrandAvatar from "@/common/components/BrandAvatar/BrandAvatar"
import { useGetShowroomName } from "@/common/hooks/useGetShowroomName"
import SuspendedTooltip from "@/common/components/Suspension/SuspendedTooltip"
import { formatDateOnly } from "@/common/utils/formatDate"
import { Button } from "@/components/ui/button"
import {
  ProposalFileChip,
  SMALL_BTN,
} from "@/features/connections/components/Proposal/ProposalParts"
import {
  effectiveStatus,
  replyDueText,
  resolvedText,
  sourceText,
} from "@/features/connections/components/Proposal/proposalView"
import { useDownloadProposalPdf } from "@/features/connections/hooks/useProposals"
import type {
  ProposalKv,
  ProposalPriceRow,
  ReceivedProposal,
} from "@/features/connections/services/proposalService"
import Btn from "@/features/contracts/components/shared/Btn"
import { cn } from "@/lib/utils"
import { X } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"

/** 문서 안 굵은 파랑 · 연한 파랑 — 제안서 PDF 견본 v0.7 색(시안 `.dv`) */
const DOC_BLUE = "#3B5BDB"

function Kv(props: { rows: Array<ProposalKv> }) {
  return (
    <table
      className="w-full table-fixed border-collapse border-t-[1.5px]"
      style={{ borderTopColor: DOC_BLUE }}
    >
      <tbody>
        {props.rows.map(row => (
          <tr key={row.label}>
            <th className="w-[122px] border-b border-[#DCE2F8] bg-[#EEF1FC] px-3 py-[4.5px] text-left align-middle text-[11.5px] font-semibold text-[#2E48B0]">
              {row.label}
            </th>
            <td className="border-b border-sz-n-200 px-3 py-[4.5px] align-middle text-[12px] leading-[1.55] font-medium">
              {row.value}
              {row.sub && (
                <span className="ml-2 text-[11px] font-normal text-[#4A4E57]">
                  {row.sub}
                </span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

const num = (value: number | null) =>
  value == null ? "" : value.toLocaleString("ko-KR")

function SectionTitle(props: { no: number; children: ReactNode }) {
  return (
    <h2 className="mt-3 mb-[7px] flex items-center gap-2 text-[13px] font-bold tracking-[-0.2px]">
      <i
        className="flex size-[18px] items-center justify-center rounded-[4px] text-[11px] font-bold text-white not-italic"
        style={{ background: DOC_BLUE }}
      >
        {props.no}
      </i>
      {props.children}
    </h2>
  )
}

interface DocSection {
  key: string
  label: string
  body: ReactNode
}

/** 상품 이미지 54px — 사진이 없으면 연한 상자에 「상품 이미지」 */
function ProductImage(props: { url: string | null }) {
  return props.url ? (
    <img
      src={props.url}
      alt=""
      className="size-[54px] rounded-[8px] object-cover"
    />
  ) : (
    <i className="flex size-[54px] items-center justify-center rounded-[8px] bg-[#F0F2F6] text-center text-[9px] leading-[1.3] text-[#6B6F78] not-italic">
      상품
      <br />
      이미지
    </i>
  )
}

/**
 * 2 상품 · 공구가(시안 `.pt.pm`) — 상품마다 이미지 · 가격 · 옵션 · 상품 소개를 한 묶음으로.
 * 리워드율로 보낸 옛 제안서는 받은 그대로 %를 보여 준다(AK-115).
 */
function PriceTable(props: { rows: Array<ProposalPriceRow> }) {
  const { rows } = props
  const hasRate = rows.some(row => row.rewardRate != null)
  const heads = [
    { label: "정가", width: "11%" },
    { label: "공구가", width: "12%" },
    { label: "할인", width: "10%" },
    ...(hasRate ? [{ label: "리워드율", width: "12%" }] : []),
    { label: "1개당 리워드", width: "17%" },
  ]
  return (
    <table
      className="w-full table-fixed border-collapse border-t-[1.5px] text-right"
      style={{ borderTopColor: DOC_BLUE }}
    >
      <colgroup>
        <col className="w-[66px]" />
        <col />
        {heads.map(head => (
          <col key={head.label} style={{ width: head.width }} />
        ))}
      </colgroup>
      <thead>
        <tr className="bg-[#EEF1FC] text-[11px] font-semibold text-[#2E48B0] [&>th]:border-b [&>th]:border-[#DCE2F8] [&>th]:py-1.5 [&>th]:pr-2.5">
          <th className="text-left" colSpan={2}>
            상품
          </th>
          {heads.map(head => (
            <th key={head.label} className="whitespace-nowrap">
              {head.label}
            </th>
          ))}
        </tr>
      </thead>
      {rows.map((row, index) => {
        const options = (row.optionRows ?? []).slice(1)
        const hasFoot = Boolean(row.options || row.intro)
        return (
          <tbody
            key={`${index}-${row.name}`}
            className="border-b border-sz-n-200 text-[12px] [&_td]:pr-2.5"
          >
            <tr
              className={cn(
                "[&>td]:pt-[9px]",
                !hasFoot && options.length === 0 && "[&>td]:pb-[9px]"
              )}
            >
              <td
                className="pb-[9px] text-left align-top"
                rowSpan={1 + options.length + (hasFoot ? 1 : 0)}
              >
                <ProductImage url={row.imageUrl} />
              </td>
              <td className="text-left">
                <b className="font-semibold">{row.name}</b>
                {row.optionRows && (
                  <span className="ml-1 text-[11px] text-[#4A4E57]">
                    {row.optionRows[0].name}
                  </span>
                )}
              </td>
              <td className="text-[#4A4E57] line-through decoration-[#9A9DA5]">
                {num(row.listPrice)}
              </td>
              <td className="font-bold text-[#2E48B0]">
                {num(row.groupBuyPrice)}
                {row.optionPriced && " *"}
              </td>
              <td>{row.discountRate == null ? "" : `${row.discountRate}%`}</td>
              {hasRate && (
                <td>{row.rewardRate == null ? "" : `${row.rewardRate}%`}</td>
              )}
              <td className={cn(!hasRate && "font-bold text-[#2E48B0]")}>
                {num(row.optionRows?.[0].rewardPerUnit ?? row.rewardPerUnit)}
              </td>
            </tr>
            {options.map((option, optionIndex) => (
              <tr
                key={`${optionIndex}-${option.name}`}
                className={cn(
                  "text-[11.5px] [&>td]:py-0.5",
                  !hasFoot &&
                    optionIndex === options.length - 1 &&
                    "[&>td]:pb-[9px]"
                )}
              >
                <td className="text-left text-[#4A4E57]">{option.name}</td>
                <td />
                <td>{num(option.groupBuyPrice)}</td>
                <td colSpan={hasRate ? 2 : 1} />
                <td className="font-bold text-[#2E48B0]">
                  {num(option.rewardPerUnit)}
                </td>
              </tr>
            ))}
            {hasFoot && (
              <tr>
                <td
                  className="pt-0.5 pb-[9px] text-left"
                  colSpan={1 + heads.length}
                >
                  {row.options && (
                    <span className="block text-[11px] text-[#4A4E57]">
                      {row.options}
                    </span>
                  )}
                  {row.intro && (
                    <p className="mt-[3px] text-[11.5px] leading-[1.6] whitespace-pre-line text-[#2A2C31]">
                      {row.intro}
                    </p>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        )
      })}
    </table>
  )
}

function buildSections(proposal: ReceivedProposal): Array<DocSection> {
  const doc = proposal.document
  const sections: Array<DocSection> = []
  // 공구 전용 링크 제안은 SHOWROOMZ에서 계약하지 않는다 — 계약서로 확정된다는 말을 뺀다
  const isContracted = proposal.salesMethod === "SHOWROOM"

  if (doc.brandIntro.length > 0) {
    sections.push({
      key: "brand",
      label: "브랜드 소개",
      body: <Kv rows={doc.brandIntro} />,
    })
  }
  if (doc.prices.length > 0) {
    sections.push({
      key: "prices",
      label: "상품 · 공구가",
      body: (
        <>
          <PriceTable rows={doc.prices} />
          {doc.priceNote && (
            <p className="my-[3px] text-[10.5px] text-[#4A4E57]">
              * {doc.priceNote}
            </p>
          )}
          {doc.priceExtras.length > 0 && (
            <div className="mt-2">
              <Kv rows={doc.priceExtras} />
            </div>
          )}
        </>
      ),
    })
  }
  if (doc.conditions.length > 0) {
    sections.push({
      key: "conditions",
      label: "진행 조건",
      body: <Kv rows={doc.conditions} />,
    })
  }
  if (doc.shipping.length > 0) {
    sections.push({
      key: "shipping",
      label: "배송",
      body: <Kv rows={doc.shipping} />,
    })
  }
  sections.push({
    key: "remarks",
    label: "비고",
    body: (
      <>
        {doc.remarks && (
          <div
            className="border-t-[1.5px] border-b border-b-sz-n-200 px-3 py-[7px] text-[12px] leading-[1.6] font-medium whitespace-pre-line"
            style={{ borderTopColor: DOC_BLUE }}
          >
            {doc.remarks}
          </div>
        )}
        <ul className="mt-3 list-disc pl-4 text-[10.5px] leading-[1.7] text-[#4A4E57]">
          <li>제안서 내용은 외부에 공유하지 말아 주세요.</li>
          {isContracted && (
            <li>
              조건은 협의 과정에서 바뀔 수 있으며, 최종 조건은 계약서로
              확정돼요.
            </li>
          )}
        </ul>
      </>
    ),
  })
  return sections
}

/**
 * S19 · S19a — 받은 제안서 전체 보기(920 창). 왼쪽 목차(문서 섹션 + 첨부, 누르면 그 자리로 · 지금 보는 섹션 회색 바탕) ·
 * 오른쪽 = 브랜드가 만든 제안서 그대로(비운 섹션은 줄째 빠짐 · PDF의 「회신 방법」은 빠짐).
 * 아래 줄 = 상태 + 답하기 전이면 [거절] [수락] — 대화방에서 열면 S16 · S17, 요청함에서 열면 S12b · S12d 창으로 이어진다.
 * ✕ · 바깥 누르기 · Esc로 닫힌다.
 */
export default function ProposalDocModal(props: {
  proposal: ReceivedProposal
  /** 요청함에서 연 경우 — 처리한 요청이면 상태 글자만 */
  statusOverride?: string | null
  /** [거절] [수락]을 그릴지 — 기본은 서버 `canRespond`(요청함에서 열면 요청의 수락 가능 여부) */
  canAnswer?: boolean
  isSuspended: boolean
  onReject: () => void
  onAccept: () => void
  onClose: () => void
}) {
  const {
    proposal,
    statusOverride,
    canAnswer = proposal.canRespond,
    isSuspended,
    onReject,
    onAccept,
    onClose,
  } = props
  const sections = buildSections(proposal)
  const doc = proposal.document
  const { data: showroom } = useGetShowroomName()
  const pdf = useDownloadProposalPdf()
  const contentRef = useRef<HTMLDivElement>(null)
  const [activeKey, setActiveKey] = useState(sections[0]?.key ?? "files")

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    document.addEventListener("keydown", handleKey)
    return () => document.removeEventListener("keydown", handleKey)
  }, [onClose])

  const scrollTo = (key: string) => {
    const target = contentRef.current?.querySelector<HTMLElement>(
      `[data-section="${key}"]`
    )
    if (target && contentRef.current) {
      contentRef.current.scrollTo({
        top: target.offsetTop - 16,
        behavior: "smooth",
      })
    }
    setActiveKey(key)
  }

  const handleScroll = () => {
    const container = contentRef.current
    if (!container) return
    const nodes = container.querySelectorAll<HTMLElement>("[data-section]")
    let current = activeKey
    nodes.forEach(node => {
      if (node.offsetTop - container.scrollTop <= 40) {
        current = node.dataset.section ?? current
      }
    })
    if (current !== activeKey) setActiveKey(current)
  }

  const status = effectiveStatus(proposal)
  const pending = status === "PENDING" && !statusOverride
  const resolved = statusOverride ?? resolvedText(proposal)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(26,27,31,0.4)]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={proposal.title}
        className="flex h-[940px] max-h-[92vh] w-[920px] max-w-[94vw] flex-col overflow-hidden rounded-[8px] bg-white shadow-[0_8px_24px_rgba(26,27,31,0.12),0_2px_6px_rgba(26,27,31,0.08)]"
        onClick={event => event.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-sz-n-200 py-3.5 pr-4 pl-5">
          <BrandAvatar imageUrl={proposal.brandImageUrl} className="size-9" />
          <div className="flex min-w-0 flex-1 flex-col">
            <b className="truncate text-[13px] font-semibold text-sz-n-900">
              {proposal.title}
            </b>
            <span className="mt-0.5 text-[11px] text-sz-n-500">
              {proposal.brandName} · {formatDateOnly(proposal.receivedAt)}{" "}
              {sourceText(proposal)}
            </span>
          </div>
          <Btn
            variant="secondary"
            className={SMALL_BTN}
            disabled={pdf.isPending}
            onClick={() => pdf.mutate(proposal)}
          >
            PDF 다운로드
          </Btn>
          <button
            type="button"
            aria-label="닫기"
            onClick={onClose}
            className="flex size-7 items-center justify-center rounded-[6px] text-sz-n-400 hover:bg-sz-n-100"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        </div>

        <div className="flex min-h-0 flex-1">
          <nav className="w-[190px] shrink-0 border-r border-sz-n-200 bg-sz-n-50 px-2.5 py-3">
            {sections.map((section, index) => (
              <button
                key={section.key}
                type="button"
                onClick={() => scrollTo(section.key)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-[6px] px-2.5 py-[7px] text-left text-[12px] whitespace-nowrap",
                  activeKey === section.key
                    ? "bg-sz-n-200 font-semibold text-sz-n-900"
                    : "text-sz-n-700 hover:bg-sz-n-100"
                )}
              >
                <i
                  className={cn(
                    "flex size-[18px] shrink-0 items-center justify-center rounded-[4px] text-[11px] font-bold not-italic",
                    activeKey === section.key
                      ? "bg-sz-accent-500 text-white"
                      : "bg-sz-n-200 text-sz-n-700"
                  )}
                >
                  {index + 1}
                </i>
                {section.label}
              </button>
            ))}
            {proposal.files.length > 0 && (
              <button
                type="button"
                onClick={() => scrollTo("files")}
                className={cn(
                  "mt-2 flex w-full items-center gap-2 rounded-none border-t border-sz-n-200 px-2.5 pt-3 pb-[7px] text-left text-[12px]",
                  activeKey === "files"
                    ? "font-semibold text-sz-n-900"
                    : "text-sz-n-700"
                )}
              >
                첨부 파일 {proposal.files.length}
              </button>
            )}
          </nav>

          <div
            ref={contentRef}
            onScroll={handleScroll}
            className="relative flex-1 overflow-y-auto px-10 pt-7 pb-10"
          >
            <div className="mx-auto max-w-[560px] text-[12px] leading-[1.6] break-keep text-sz-n-900 tabular-nums">
              <div
                className="flex items-center justify-between border-b-2 pb-3"
                style={{ borderBottomColor: DOC_BLUE }}
              >
                <div className="flex items-center gap-2.5">
                  <BrandAvatar
                    imageUrl={proposal.brandImageUrl}
                    className="size-[34px]"
                  />
                  <b className="text-[13px] font-bold">{proposal.brandName}</b>
                </div>
                <span className="text-[11.5px] font-semibold tracking-[0.2px] text-[#2E48B0]">
                  공구 제안서
                </span>
              </div>
              <h1 className="mt-4 mb-2.5 text-[18px] leading-[1.35] font-bold tracking-[-0.3px]">
                {proposal.title}
              </h1>
              <table className="w-full table-fixed border-collapse text-[12px]">
                <tbody>
                  <tr>
                    <th className="w-[58px] py-[5px] text-left align-top font-medium text-[#4A4E57]">
                      받는 사람
                    </th>
                    <td className="w-[260px] py-[5px] font-medium">
                      <b className="font-bold">
                        {doc.recipientName ?? showroom?.showroomName ?? "—"}
                      </b>{" "}
                      님
                    </td>
                    <th className="w-[58px] py-[5px] text-left align-top font-medium text-[#4A4E57]">
                      제안일
                    </th>
                    <td className="py-[5px] font-medium">
                      {formatDateOnly(doc.proposedOn)}
                    </td>
                  </tr>
                  <tr>
                    <th className="py-[5px] text-left align-top font-medium text-[#4A4E57]">
                      담당자
                    </th>
                    <td className="py-[5px] font-medium">
                      {doc.manager ?? "-"}
                    </td>
                    <th className="py-[5px] text-left align-top font-medium text-[#4A4E57]">
                      회신 기한
                    </th>
                    <td className="py-[5px] font-bold text-[#2E48B0]">
                      {proposal.replyDueAt
                        ? `${formatDateOnly(proposal.replyDueAt).slice(5)}까지`
                        : "마감 전까지"}
                    </td>
                  </tr>
                </tbody>
              </table>
              {doc.greeting && (
                <p className="mt-2.5 rounded-[6px] bg-[#EEF1FC] px-3.5 py-2.5 leading-[1.65]">
                  {doc.greeting}
                </p>
              )}
              {sections.map((section, index) => (
                <section key={section.key} data-section={section.key}>
                  <SectionTitle no={index + 1}>{section.label}</SectionTitle>
                  {section.body}
                </section>
              ))}
            </div>
            {proposal.files.length > 0 && (
              <div data-section="files" className="mx-auto mt-6 max-w-[560px]">
                <div className="mb-2 text-[13px] font-bold">
                  첨부 파일 {proposal.files.length}
                </div>
                <div className="flex gap-2">
                  {proposal.files.map(file => (
                    <ProposalFileChip
                      key={file.attachmentId}
                      file={file}
                      className="flex-1"
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 border-t border-sz-n-200 px-5 py-3">
          {pending ? (
            <span className="text-[12px] font-semibold text-sz-n-700">
              답하기 전 · {replyDueText(proposal.replyDueAt)}
              {!canAnswer &&
                proposal.answerInRequestInbox &&
                " · 요청함에서 답해 주세요"}
            </span>
          ) : (
            <span
              className={cn(
                "text-[12px] font-semibold",
                status === "ACCEPTED" || statusOverride?.includes("수락")
                  ? "text-sz-success-text"
                  : "text-sz-n-700"
              )}
            >
              {resolved}
            </span>
          )}
          <span className="ml-auto text-[11px] text-sz-n-500">
            {proposal.salesMethod === "SHOWROOM" &&
              "최종 조건은 계약서로 확정돼요"}
          </span>
          {pending && canAnswer && (
            <>
              <Btn variant="secondary" onClick={onReject}>
                거절
              </Btn>
              <SuspendedTooltip active={isSuspended} placement="top">
                <Button type="button" disabled={isSuspended} onClick={onAccept}>
                  수락
                </Button>
              </SuspendedTooltip>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
