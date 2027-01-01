import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { ChevronDown, ChevronLeft } from "lucide-react"

import { ProductPhoto } from "@/features/invite/components/ProductPhoto"
import { inviteService } from "@/features/invite/services/inviteService"
import type { InviteProduct } from "@/features/invite/types/invite"
import { wonOrDash } from "@/features/invite/utils/inviteView"
import { sanitizeProductHtml } from "@/features/invite/utils/productHtml"

const sectionClass = "border-t-8 border-sz-n-100"
const sectionTitleClass = "text-[14px] font-semibold"
/** 에디터가 남긴 높이 없는 빈 문단 — 사진 사이에 끼면 틈이 생긴다 */
const EMPTY_PARAGRAPH = /<p>\s*<\/p>/g
/** 상품 설명 사진 — 좌우 여백(20px)을 넘어 화면 끝까지, 이어진 사진은 붙인다. 표 · 목록 · 인용 안의 사진은 그 칸에 맞춘다 */
const PHOTO_CLASS =
  "[&_:is(li,td,th,blockquote)_img]:mx-0 [&_:is(li,td,th,blockquote)_img]:w-full [&_img]:-mx-5 [&_img]:block [&_img]:h-auto [&_img]:w-[calc(100%+40px)] [&_img]:max-w-none [&_img+br]:hidden [&_p:has(img)]:mb-0 [&_p:has(img)+:not(:has(img))]:mt-3.5"

/**
 * I1c 상품 상세 — 로그인 없이 보고 구매 버튼은 없다.
 * 가격 · 리워드 · 상품 소개 · 옵션은 제안서 사본의 값, 사진 · 상품 설명 · 고시는 서버가 주는 상품의 지금 값이다.
 */
export function ProductDetailView({
  code,
  brandName,
  product,
  productId,
  onBack,
}: {
  code: string
  brandName: string
  product: InviteProduct
  productId: number
  onBack: () => void
}) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["invite", code, "product", productId],
    queryFn: () => inviteService.getProduct(code, productId),
    staleTime: Infinity,
    retry: false,
  })
  const photos = useMemo(() => {
    const urls = data?.imageUrls ?? []
    return urls.length > 0 ? urls : [product.imageUrl]
  }, [data?.imageUrls, product.imageUrl])
  const description = useMemo(
    () =>
      sanitizeProductHtml(data?.description ?? "")
        .replace(EMPTY_PARAGRAPH, "")
        .trim(),
    [data?.description]
  )
  const notices = data?.notice ?? []

  return (
    <div className="pb-[env(safe-area-inset-bottom)]">
      <header className="sticky top-0 z-10 flex h-12 items-center border-b border-sz-n-100 bg-white px-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="제안서로 돌아가기"
          className="flex size-10 items-center justify-center"
        >
          <ChevronLeft className="size-[22px]" aria-hidden />
        </button>
        <b className="text-[15px] font-semibold">상품 상세</b>
      </header>

      <PhotoSwiper photos={photos} name={product.name} />

      <div className="px-5 pt-[18px] pb-[22px] tabular-nums">
        <div className="text-[13px] text-sz-n-600">{brandName}</div>
        <h1 className="mt-1 mb-3 text-[18px] leading-[1.4] font-bold break-keep">
          {product.name}
        </h1>
        <div className="text-[13.5px]">정가 {wonOrDash(product.listPrice)}</div>
        <div className="text-[20px] leading-[1.5] font-bold">
          공구가 {wonOrDash(product.groupBuyPrice)}
        </div>
        {product.reward && (
          <div className="mt-1 text-[14px] font-semibold text-sz-accent-500">
            리워드 {product.reward}
          </div>
        )}
        {product.intro && (
          <p className="mt-3.5 text-[13.5px] leading-[1.75] whitespace-pre-line">
            {product.intro}
          </p>
        )}
      </div>

      {product.options.length > 0 && (
        <section className={`${sectionClass} px-5 pt-5 pb-6`}>
          <h2 className={`${sectionTitleClass} mb-3.5`}>옵션</h2>
          <table className="w-full text-[13.5px] tabular-nums">
            <thead>
              <tr className="border-b border-sz-n-200 text-right text-[12.5px] text-sz-n-600 [&>th]:pb-2 [&>th]:font-medium">
                <th className="text-left">이름</th>
                <th>공구가</th>
                <th>리워드</th>
              </tr>
            </thead>
            <tbody>
              {product.options.map((option, index) => (
                <tr
                  key={`${index}-${option.name}`}
                  className="h-11 border-b border-sz-n-100 text-right font-semibold last:border-b-0 [&>td+td]:pl-3 [&>td+td]:whitespace-nowrap"
                >
                  <td className="text-left font-normal break-keep">
                    {option.name}
                  </td>
                  <td>{wonOrDash(option.groupBuyPrice)}</td>
                  <td className="text-sz-accent-500">
                    {wonOrDash(option.unitReward)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {(isPending || isError) && (
        <section
          className={`${sectionClass} px-5 py-8 text-center text-[13px] text-sz-n-500`}
        >
          {isPending ? (
            "불러오는 중…"
          ) : (
            <>
              상품 설명을 불러오지 못했어요.{" "}
              <button
                type="button"
                onClick={() => void refetch()}
                className="font-semibold text-sz-n-900 underline underline-offset-[3px]"
              >
                다시 시도
              </button>
            </>
          )}
        </section>
      )}

      {description && (
        <section className={`${sectionClass} px-5 pt-5 pb-6`}>
          <h2 className={`${sectionTitleClass} mb-2`}>상품 설명</h2>
          <div
            className={`${PHOTO_CLASS} text-[13.5px] leading-[1.75] break-words text-sz-n-700 [&_li]:ml-4 [&_ol]:list-decimal [&_p]:mb-3.5 [&_table]:w-full [&_td]:border [&_td]:border-sz-n-200 [&_td]:p-2 [&_th]:border [&_th]:border-sz-n-200 [&_th]:p-2 [&_ul]:list-disc`}
            dangerouslySetInnerHTML={{ __html: description }}
          />
        </section>
      )}

      {notices.length > 0 && (
        <details className={`${sectionClass} group`}>
          <summary className="flex h-14 cursor-pointer list-none items-center justify-between px-5 text-[14px] font-semibold [&::-webkit-details-marker]:hidden">
            상품 정보 제공 고시
            <ChevronDown
              aria-hidden
              className="size-[18px] text-sz-n-500 group-open:rotate-180"
            />
          </summary>
          <dl className="px-5 pb-6 text-[13px] leading-[1.6]">
            {notices.map(notice => (
              <div
                key={notice.key}
                className="grid grid-cols-[116px_1fr] gap-3 border-t border-sz-n-200 py-2.5"
              >
                <dt className="break-keep text-sz-n-600">{notice.label}</dt>
                <dd className="min-w-0 break-words whitespace-pre-line">
                  {notice.value}
                </dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </div>
  )
}

/** 정사각 사진 — 옆으로 넘기고 오른쪽 아래에 「1 / 3」(한 장이면 숫자 없음) */
function PhotoSwiper(props: { photos: Array<string | null>; name: string }) {
  const { photos, name } = props
  const [index, setIndex] = useState(0)
  return (
    <div className="relative">
      <div
        tabIndex={photos.length > 1 ? 0 : undefined}
        aria-label={photos.length > 1 ? "상품 사진" : undefined}
        role={photos.length > 1 ? "group" : undefined}
        onScroll={event => {
          const { scrollLeft, clientWidth } = event.currentTarget
          if (clientWidth > 0) setIndex(Math.round(scrollLeft / clientWidth))
        }}
        className="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto bg-sz-n-200 [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((url, photoIndex) => (
          <ProductPhoto
            key={`${photoIndex}-${url}`}
            url={url}
            alt={`${name} 사진 ${photoIndex + 1}`}
            className="aspect-square w-full shrink-0 snap-center"
          />
        ))}
      </div>
      {photos.length > 1 && (
        <em className="absolute right-3.5 bottom-3.5 rounded-[11px] bg-[rgba(26,27,31,0.6)] px-2.5 py-[3px] text-[12px] font-medium text-white not-italic tabular-nums">
          {Math.min(index, photos.length - 1) + 1} / {photos.length}
        </em>
      )}
    </div>
  )
}
