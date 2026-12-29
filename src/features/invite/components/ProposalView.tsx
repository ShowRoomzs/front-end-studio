import type { ReactNode } from "react"

import { BrandAvatar } from "@/features/invite/components/InviteShell"
import type { InviteDetail, InviteRow } from "@/features/invite/types/invite"
import { inviteReplyHeadline } from "@/features/invite/utils/inviteView"

const won = (n: number | null) =>
  n === null ? "—" : `${n.toLocaleString("ko-KR")}원`

/**
 * I1 · I6 뒤 — 제안서 전체(머리 · 1 ~ 8). 내용은 파트너센터 03a 제안 P3a와 같다(서버 보낸 때 사본).
 * 시안 `.pl` 값을 그대로 쓴다(섹션 사이 8px 회색 띠 · 왼쪽 84px 이름 칸).
 * 특장점을 쓴 상품이 없으면 「2 상품 소개」는 빠진다(파트너센터 문서와 같음).
 */
export function ProposalView({ invite }: { invite: InviteDetail }) {
  const replyHeadline = inviteReplyHeadline(invite)
  return (
    <div className="text-[13px]">
      <div className="px-5 pt-[18px] pb-5">
        <div className="mb-3.5 flex items-center gap-2">
          <BrandAvatar src={invite.brand.profileImageUrl} size={32} />
          <b className="text-[13.5px] font-semibold">{invite.brand.name}</b>
        </div>
        <h1 className="text-[18px] leading-[1.35] font-bold">{invite.title}</h1>
        {replyHeadline && (
          <div className="mt-1.5 text-[14px] font-semibold text-sz-accent-500 tabular-nums">
            {replyHeadline}
          </div>
        )}
      </div>

      <Section title="1 브랜드 소개">
        {invite.brandIntro && <Paragraph>{invite.brandIntro}</Paragraph>}
        {invite.brandIntroRows.length > 0 && (
          <Rows rows={invite.brandIntroRows} className="mt-2" />
        )}
      </Section>

      {invite.productIntros.length > 0 && (
        <Section title="2 상품 소개">
          {invite.productIntros.map((product, index) => (
            <ProductRow
              key={`${index}-${product.name}`}
              imageUrl={product.imageUrl}
              name={product.name}
            >
              {product.points.map((point, pointIndex) => (
                <Line key={pointIndex}>{point}</Line>
              ))}
            </ProductRow>
          ))}
        </Section>
      )}

      <Section title="3 상품 · 공구가">
        {invite.productPrices.map((product, index) => (
          <ProductRow
            key={`${index}-${product.name}`}
            imageUrl={product.imageUrl}
            name={product.name}
          >
            {product.composition && <Line>구성 {product.composition}</Line>}
            <Line>
              정가 {won(product.listPrice)} · 공구가{" "}
              {won(product.groupBuyPrice)}
              {product.variesByOption && "*"}
            </Line>
            {product.rewardRate !== null && (
              <em className="mt-1 block text-[13px] leading-[1.6] font-semibold text-sz-accent-500 not-italic tabular-nums">
                리워드 {product.rewardRate}%
                {product.unitReward !== null &&
                  ` · 1개당 ${won(product.unitReward)}`}
              </em>
            )}
          </ProductRow>
        ))}
        {invite.productPrices.some(p => p.variesByOption) && (
          <p className="mt-1.5 text-[11px] leading-[1.8] text-sz-n-700">
            * 옵션마다 가격이 달라요. 공구가는 기본 옵션 기준이에요.
          </p>
        )}
        {invite.priceRows.length > 0 && (
          <Rows rows={invite.priceRows} className="mt-2" />
        )}
      </Section>

      <Section title="4 진행 조건">
        <Rows rows={invite.conditionRows} />
      </Section>
      <Section title="5 진행 일정(예정)">
        <Rows rows={invite.scheduleRows} />
      </Section>
      <Section title="6 콘텐츠 가이드">
        <Rows rows={invite.contentGuideRows} />
      </Section>
      <Section title="7 배송">
        <Rows rows={invite.shippingRows} />
      </Section>
      {invite.note && (
        <Section title="8 비고">
          <Paragraph>{invite.note}</Paragraph>
        </Section>
      )}
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t-8 border-sz-n-100 px-5 pt-5 pb-[22px]">
      <h2 className="mb-3.5 text-[14px] font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function Paragraph({ children }: { children: ReactNode }) {
  return (
    <p className="text-[13px] leading-[1.8] whitespace-pre-line text-sz-n-700">
      {children}
    </p>
  )
}

/** 시안 `.ph-kv` — 이름 84px + 값 */
function Rows({ rows, className }: { rows: InviteRow[]; className?: string }) {
  return (
    <dl
      className={`grid grid-cols-[84px_1fr] gap-3 text-[12.5px] leading-[1.6] ${className ?? ""}`}
    >
      {rows.map(row => (
        <div key={row.label} className="contents">
          <dt className="text-sz-n-500">{row.label}</dt>
          <dd className="font-medium break-keep">
            {row.isKey ? (
              <strong className="font-semibold text-sz-accent-500 tabular-nums">
                {row.value}
              </strong>
            ) : (
              row.value
            )}
            {row.rest}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** 시안 `.ph-pr` — 56px 사진 + 이름 + 줄 */
function ProductRow({
  imageUrl,
  name,
  children,
}: {
  imageUrl: string | null
  name: string
  children: ReactNode
}) {
  return (
    <div className="flex gap-3 border-b border-sz-n-100 py-3.5 first:pt-0.5 last:border-b-0">
      {imageUrl ? (
        <img
          src={imageUrl}
          alt=""
          className="h-14 w-14 shrink-0 rounded-[8px] object-cover"
        />
      ) : (
        <i
          aria-hidden
          className="block h-14 w-14 shrink-0 rounded-[8px] bg-sz-n-200"
        />
      )}
      <div className="min-w-0">
        <b className="mb-1 block text-[13.5px] leading-[1.45] font-medium">
          {name}
        </b>
        {children}
      </div>
    </div>
  )
}

function Line({ children }: { children: ReactNode }) {
  return (
    <span className="block text-[12.5px] leading-[1.65] text-sz-n-600 tabular-nums">
      {children}
    </span>
  )
}
