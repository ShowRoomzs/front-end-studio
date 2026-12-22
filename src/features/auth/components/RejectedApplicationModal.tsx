import { AlertModal, ModalButton } from "@/features/auth/components/AlertModal"
import { formatDateOnly } from "@/common/utils/formatDate"

type RejectedApplicationModalProps = {
  /** 통지 라벨 — 서버 값 · 없으면 코드 대체 표 · 모르면 「기타」 */
  reasonLabel: string
  reapplyAvailableAt?: string
  onClose: () => void
}

/**
 * 01 로그인 C — 반려 후 14일 안에 다시 로그인했을 때.
 * 제안 초대(01m I2)에서 로그인해도 같은 모달을 띄운다(시안 I2 「반려 14일 안 → 01 C 모달」).
 */
export function RejectedApplicationModal({
  reasonLabel,
  reapplyAvailableAt,
  onClose,
}: RejectedApplicationModalProps) {
  return (
    <AlertModal
      tone="danger"
      icon="!"
      title="신청이 반려되었습니다"
      actions={
        <ModalButton variant="primary" onClick={onClose} wide>
          확인
        </ModalButton>
      }
    >
      <p>
        {/* 기-36 — 정형 사유(통지 라벨) 1개만. 운영자 상세 사유는 보이지 않는다. */}
        <b className="text-sz-n-900">반려 사유:</b> {reasonLabel}
        <br />
        이번 신청 건은 종료되었으며,{" "}
        <b className="text-sz-n-900">반려일로부터 14일 후</b>
        <br />
        새로운 신청서를 다시 제출할 수 있습니다.
      </p>
      {reapplyAvailableAt && (
        <p className="mt-2 text-sz-n-500">
          재신청 가능일: {formatDateOnly(reapplyAvailableAt)}
        </p>
      )}
    </AlertModal>
  )
}
