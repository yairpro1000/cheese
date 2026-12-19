import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

export function Modal({ children, onClose, className = '', title, style }) {
    const elDialog = useRef(null)

    useEffect(() => {
        const dialog = elDialog.current
        dialog.showModal()

        return () => dialog.close()
    }, [])

    function onBackdropClick(ev) {
        if (ev.target === ev.currentTarget) onClose()
    }

    return (
        <dialog
            ref={elDialog}
            className={`modal ${className}`}
            style={style}
            aria-label={title}
            onClick={onBackdropClick}
            onCancel={ev => { ev.preventDefault(); onClose() }}
        >
            <div className="modal-content">
                <button
                    className="close-btn"
                    onClick={onClose}
                    aria-label="Close"
                >
                    <X />
                </button>

                {children}
            </div>
        </dialog>
    )
}