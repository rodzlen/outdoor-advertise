'use client'

import { useState } from 'react'
import { Modal, useModal, useGlobalModal, ConfirmModal, AlertModal } from '@/components/ui/modal-v2'
import { Button } from '@/components/ui/button'

export default function TestModalPage() {
  // 로컬 모달 상태
  const basicModal = useModal()
  const customModal = useModal()
  const [confirmModalOpen, setConfirmModalOpen] = useState(false)
  const [alertModalOpen, setAlertModalOpen] = useState(false)

  // 전역 모달 훅
  const { confirm, alert } = useGlobalModal()

  // Promise 기반 confirm 테스트
  const handlePromiseConfirm = async () => {
    const result = await confirm({
      title: '삭제 확인',
      message: '정말로 이 항목을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.',
      variant: 'danger',
      confirmText: '삭제',
      cancelText: '취소'
    })

    if (result) {
      await alert({
        title: '삭제 완료',
        message: '항목이 성공적으로 삭제되었습니다.',
        type: 'success'
      })
    }
  }

  // Promise 기반 alert 테스트
  const handlePromiseAlert = async () => {
    await alert({
      title: '알림',
      message: '이것은 알림 메시지입니다.',
      type: 'info'
    })
    console.log('Alert closed')
  }

  return (
    <div className="container mx-auto p-8">
      <h1 className="text-3xl font-bold mb-8">Modal System Test</h1>

      <div className="space-y-8">
        {/* 기본 모달 테스트 */}
        <section>
          <h2 className="text-xl font-semibold mb-4">1. Basic Modal</h2>
          <Button onClick={basicModal.open}>Open Basic Modal</Button>

          <Modal
            open={basicModal.isOpen}
            onClose={basicModal.close}
            size="md"
          >
            <Modal.Header>기본 모달</Modal.Header>
            <Modal.Body>
              <p>이것은 기본 모달입니다. Compound Component 패턴을 사용합니다.</p>
              <p className="mt-2 text-sm text-gray-600">
                ESC 키나 오버레이 클릭으로 닫을 수 있습니다.
              </p>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="outline" onClick={basicModal.close}>
                취소
              </Button>
              <Button onClick={basicModal.close}>
                확인
              </Button>
            </Modal.Footer>
          </Modal>
        </section>

        {/* 사이즈 테스트 */}
        <section>
          <h2 className="text-xl font-semibold mb-4">2. Modal Sizes</h2>
          <div className="flex gap-2 flex-wrap">
            {(['sm', 'md', 'lg', 'xl', 'full'] as const).map((size) => (
              <Button
                key={size}
                variant="outline"
                onClick={() => {
                  customModal.open()
                }}
              >
                {size.toUpperCase()} Size
              </Button>
            ))}
          </div>

          <Modal
            open={customModal.isOpen}
            onClose={customModal.close}
            size="lg"
          >
            <Modal.Header showBackButton onBack={() => console.log('Back clicked')}>
              사이즈 테스트
            </Modal.Header>
            <Modal.Body>
              <div className="space-y-4">
                <p>다양한 사이즈의 모달을 테스트합니다.</p>
                <div className="p-4 bg-gray-100 rounded">
                  <p className="text-sm">sm: 384px</p>
                  <p className="text-sm">md: 448px</p>
                  <p className="text-sm">lg: 512px</p>
                  <p className="text-sm">xl: 576px</p>
                  <p className="text-sm">full: 90vw</p>
                </div>
              </div>
            </Modal.Body>
            <Modal.Footer variant="centered">
              <Button className="w-full" onClick={customModal.close}>
                닫기
              </Button>
            </Modal.Footer>
          </Modal>
        </section>

        {/* Confirm Modal 테스트 */}
        <section>
          <h2 className="text-xl font-semibold mb-4">3. Confirm Modal</h2>
          <div className="flex gap-2 flex-wrap">
            <Button
              variant="outline"
              onClick={() => setConfirmModalOpen(true)}
            >
              Open Confirm Modal
            </Button>
            <Button
              variant="destructive"
              onClick={handlePromiseConfirm}
            >
              Promise-based Confirm
            </Button>
          </div>

          <ConfirmModal
            open={confirmModalOpen}
            onClose={() => setConfirmModalOpen(false)}
            title="작업 확인"
            message="이 작업을 계속 진행하시겠습니까?"
            variant="warning"
            onConfirm={async () => {
              console.log('Confirmed!')
              // 비동기 작업 시뮬레이션
              await new Promise(resolve => setTimeout(resolve, 2000))
            }}
            onCancel={() => console.log('Cancelled')}
          />
        </section>

        {/* Alert Modal 테스트 */}
        <section>
          <h2 className="text-xl font-semibold mb-4">4. Alert Modal</h2>
          <div className="flex gap-2 flex-wrap">
            {(['info', 'success', 'warning', 'error'] as const).map((type) => (
              <Button
                key={type}
                variant="outline"
                onClick={() => setAlertModalOpen(true)}
              >
                {type} Alert
              </Button>
            ))}
            <Button onClick={handlePromiseAlert}>
              Promise-based Alert
            </Button>
          </div>

          <AlertModal
            open={alertModalOpen}
            onClose={() => setAlertModalOpen(false)}
            title="알림"
            message="작업이 성공적으로 완료되었습니다."
            type="success"
          />
        </section>

        {/* Non-modal Dialog 테스트 */}
        <section>
          <h2 className="text-xl font-semibold mb-4">5. Non-modal Dialog</h2>
          <p className="text-sm text-gray-600 mb-4">
            modal prop을 false로 설정하면 배경과 상호작용 가능한 non-modal dialog가 됩니다.
          </p>
          <Button variant="outline" onClick={() => alert('Non-modal 구현 예정')}>
            Open Non-modal Dialog
          </Button>
        </section>
      </div>
    </div>
  )
}