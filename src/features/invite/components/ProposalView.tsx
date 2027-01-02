import type { ReactNode } from "react"
import { ChevronRight } from "lucide-react"

import BrandAvatar from "@/common/components/BrandAvatar/BrandAvatar"
import { ProductPhoto } from "@/features/invite/components/ProductPhoto"
import type {
  InviteDetail,
  InviteProduct,
  InviteRow,
} from "@/features/invite/types/invite"
import { mmddOf, wonOrDash } from "@/features/invite/utils/inviteView"

/**
 * I1 · I1d — 제안서 전체(머리 · 1 브랜드 소개 ~ 5 비고). 내용은 파트너센터 05c 미리보기(P3a)와 같다(서버 보낸 때 사본).
 * 상품 줄을 누르면 상품 상세(I1c).
 */
export function ProposalView({
  invite,
  onOpenProduct,
}: {
  invite: InviteDetail
  onOpenProduct: (productId: number) => void
}) {
  return (
    <div className="text-[13px]">
      <div className="px-5 pt-[18px] pb-5">
        <div className="mb-3.5 flex items-center gap-2">
          <BrandAvatar imageUrl={invite.brand.profileImageUrl} />
          <b className="text-[13.5px] font-semibold">{invite.brand.name}</b>
        </div>
        <h1 className="text-[18px] leading-[1.35] font-bold break-keep">
          {invite.title}
        </h1>
        <div className="mt-1.5 text-[14px] font-semibold text-sz-accent-500 tabular-nums">
          {invite.replyDeadline
            ? `${mmddOf(invite.replyDeadline)}까지 회신`
            : "마감 전까지 회신"}
        </div>
        {invite.manager && (
          <div className="mt-1.5 text-[12.5px] break-words text-sz-n-500">
            담당자 {invite.manager}
          </div>
        )}
      </div>

      <Section title="1 브랜드 소개">
        {invite.brandIntro && <Paragraph>{invite.brandIntro}</Paragraph>}
        {invite.brandIntroRows.length > 0 && (
          <Rows
            rows={invite.brandIntroRows}
            className={invite.brandIntro ? "mt-3.5" : undefined}
          />
        )}
      </Section>

      <Section title="2 상품 · 공구가">
        <div>
          {invite.products.map((product, index) => (
            <ProductRow
              key={`${index}-${product.name}`}
              product={product}
              onOpen={onOpenProduct}
            />
          ))}
        </div>
        <Rows rows={invite.priceRows} className="mt-4" />
      </Section>

      <Section title="3 진행 조건">
        <Rows rows={invite.conditionRows} />
      </Section>
      <Section title="4 배송">
        <Rows rows={invite.shippingRows} />
      </Section>
      {invite.note && (
        <Section title="5 비고">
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
    <p className="text-[13px] leading-[1.8] break-keep whitespace-pre-line text-sz-n-700">
      {children}
    </p>
  )
}

/** 시안 `.ph-kv` — 이름 102px + 값 */
function Rows({ rows, className }: { rows: InviteRow[]; className?: string }) {
  return (
    <dl
      className={`grid grid-cols-[102px_1fr] gap-3 text-[12.5px] leading-[1.6] ${className ?? ""}`}
    >
      {rows.map(row => (
        <div key={row.label} className="contents">
          <dt className="text-sz-n-500">{row.label}</dt>
          <dd className="min-w-0 font-medium break-keep wrap-anywhere">
            {row.isKey ? (
              <strong className="font-semibold text-sz-accent-500 tabular-nums">
                {row.value}
              </strong>
            ) : row.href ? (
              <a
                href={row.href}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all text-sz-accent-600 underline underline-offset-2"
              >
                {row.value}
              </a>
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

/** 시안 `.pd-row` — 72px 사진 + 이름 · 가격 · 리워드. 상세를 열 수 없는 상품은 누를 수 없고 화살표가 없다 */
function ProductRow({
  product,
  onOpen,
}: {
  product: InviteProduct
  onOpen: (productId: number) => void
}) {
  const { detailId } = product
  const rowClass =
    "flex w-full gap-3.5 border-b border-sz-n-100 py-4 text-left first:pt-0"
  const body = (
    <>
      <ProductPhoto
        url={product.imageUrl}
        className="size-[72px] shrink-0 self-center rounded-[8px]"
      />
      <span className="min-w-0 flex-1 text-[13.5px] leading-6 tabular-nums">
        <b className="block font-medium break-keep">{product.name}</b>
        <span className="block">
          정가 {wonOrDash(product.listPrice)} ·{" "}
          <b className="font-semibold">
            공구가 {wonOrDash(product.groupBuyPrice)}
          </b>
        </span>
        {product.reward && (
          <em className="block text-[13px] leading-6 font-semibold text-sz-accent-500 not-italic">
            리워드 {product.reward}
          </em>
        )}
        {product.options.length > 0 && (
          <span className="mt-0.5 block text-[13px] font-medium">
            옵션 {product.options.length}개
          </span>
        )}
        {/* 상세를 열 수 없으면 상품 소개를 볼 곳이 없어 여기에 둔다 */}
        {detailId === null && product.intro && (
          <span className="mt-0.5 block text-[12.5px] leading-[1.65] whitespace-pre-line text-sz-n-600">
            {product.intro}
          </span>
        )}
      </span>
      {detailId !== null && (
        <ChevronRight
          aria-hidden
          className="size-[18px] shrink-0 self-center text-sz-n-500"
        />
      )}
    </>
  )
  return detailId === null ? (
    <div className={rowClass}>{body}</div>
  ) : (
    <button type="button" onClick={() => onOpen(detailId)} className={rowClass}>
      {body}
    </button>
  )
}
