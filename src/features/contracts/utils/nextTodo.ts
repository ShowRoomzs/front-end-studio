import { parseServerDateTime } from "@/common/utils/formatDate"
import { NEXT_TODO_TEXT } from "@/features/contracts/constants/labels"
import type { CreatorContractListItem } from "@/features/contracts/types"
import dayjs from "dayjs"

/** 지급 기한(KST 날짜)이 오늘이거나 남았는가 — 지나면 안내를 거둔다(시안 06 S6b) */
export function isPaymentDueOpen(dueDate: string | null | undefined) {
  return !!dueDate && dayjs().format("YYYY-MM-DD") <= dueDate
}

/**
 * 목록 「다음 할 일」(시안 06 S1 · AK-133) — 해지 요청 검토 중 → 원고료 지급 기한 → 서명 순으로 하나만 말한다.
 * 서명 기한은 내가 할 일이라 `urgent`(경고색)다.
 */
export function nextTodo(row: CreatorContractListItem): {
  text: string
  urgent: boolean
} {
  if (row.terminationRequested) {
    return { text: "해지 요청 검토 중", urgent: false }
  }
  if (isPaymentDueOpen(row.fixedFeePaymentDueDate)) {
    return {
      text: `원고료(고정 지급) ${dayjs(row.fixedFeePaymentDueDate).format("MM.DD")}까지`,
      urgent: false,
    }
  }
  if (row.deadline.type === "DEADLINE") {
    return {
      text: row.deadline.deadlineAt
        ? `서명 ${parseServerDateTime(row.deadline.deadlineAt).format("MM.DD HH:mm")}`
        : "서명",
      urgent: true,
    }
  }
  return { text: NEXT_TODO_TEXT[row.deadline.type], urgent: false }
}
