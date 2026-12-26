import { AlertModal, ModalButton } from "@/features/auth/components/AlertModal"
import { formatDateOnly } from "@/common/utils/formatDate"

type RejectedApplicationModalProps = {
  /** 통지 라벨 — 서버 값 · 없으면 코드 대체 표 · 모르면 「기타」 */
  reasonLabel: string
  /** 옛 서버(AF-25 배포 전)만 — 신청서용 토큰 없이 이 날짜를 내린다 */
  reapplyAvailableAt?: string
  onClose: () => void
  /** [새로 신청하기] — 신청서용 토큰을 받았을 때만 */
  onReapply?: () => void
}

/**
 * 01 로그인 C(rev.8) — 최근 신청이 반려된 사람이 로그인했을 때. 재신청 대기 없이 바로 새 신청서로 간다(12.24 대표 결정).
 * 제안 초대(01m I2)에서 로그인해도 같은 모달을 띄운다.
 *
 * 서버가 아직 14일 제한을 걸고 있으면(AF-25 배포 전 · 토큰 없음) 신청서를 열어도 신청 API를 부를 수 없어
 * [닫기]와 다시 신청할 수 있는 날짜만 보인다.
 */
export function RejectedApplicationModal({
  reasonLabel,
  reapplyAvailableAt,
  onClose,
  onReapply,
}: RejectedApplicationModalProps) {
  return (
    <AlertModal
      tone="danger"
      icon="!"
      title="신청이 반려되었습니다"
      actions={
        onReapply ? (
          <>
            <ModalButton variant="line" onClick={onClose}>
              닫기
            </ModalButton>
            <ModalButton variant="primary" onClick={onReapply}>
              새로 신청하기
            </ModalButton>
          </>
        ) : (
          <ModalButton variant="primary" onClick={onClose} wide>
            닫기
          </ModalButton>
        )
      }
    >
      {/* 기-36 — 사유 한 줄. 「기타」는 운영팀이 신청자에게 적은 사유가 그대로 온다(최대 100자) */}
      <p className="break-keep">
        <b className="text-sz-n-900">반려 사유:</b> {reasonLabel}
        <br />
        이번 신청은 종료되었습니다.
        {onReapply ? (
          <>
            <br />새 신청서로 <b className="text-sz-n-900">바로 다시 신청</b>할
            수 있습니다.
          </>
        ) : (
          reapplyAvailableAt && (
            <>
              <br />
              {formatDateOnly(reapplyAvailableAt)}부터 새 신청서로 다시 신청할
              수 있습니다.
            </>
          )
        )}
      </p>
    </AlertModal>
  )
}
