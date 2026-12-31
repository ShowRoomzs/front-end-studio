import { useEffect, useRef } from "react"

import { notify } from "@/common/lib/notify"
import { isFailure, type PhotoCell } from "@/features/posts/utils/photoDraft"

const TOAST_ID = "post-photo-failure"

/**
 * 사진 일부 실패 토스트(시안 14 경고) — 실패 칸이 늘었을 때만 띄우고, 다 정리하면 닫는다.
 * 어떤 칸이 왜 실패했는지는 그리드의 빨간 칸이 말한다.
 */
export function usePhotoFailureToast(params: {
  cells: Array<PhotoCell>
  /** [다시 올리기] — 실패 칸을 빼고 파일 선택창을 연다 */
  onReupload: () => void
}) {
  const { cells, onReupload } = params
  const failed = cells.filter(isFailure).length
  const rest = cells.length - failed
  const previous = useRef(0)
  const reuploadRef = useRef(onReupload)

  useEffect(() => {
    reuploadRef.current = onReupload
  })

  useEffect(() => {
    if (failed > previous.current) {
      notify.warning(`게시물 사진 ${failed}장이 업로드되지 않았어요`, {
        id: TOAST_ID,
        message: `${rest > 0 ? `나머지 ${rest}장은 그대로 있어요. ` : ""}20MB 이하 JPG · PNG로 다시 올려 주세요.`,
        actions: [
          { label: "다시 올리기", onClick: () => reuploadRef.current() },
        ],
      })
    } else if (failed === 0 && previous.current > 0) {
      notify.dismiss(TOAST_ID)
    }
    previous.current = failed
  }, [failed, rest])
}
