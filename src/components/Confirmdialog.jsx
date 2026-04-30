import './ConfirmDialog.css';

export default function ConfirmDialog({
  open,
  title = 'Are you sure?',
  message = '',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div className="cdialog-overlay" onClick={onCancel}>
      <div
        className="cdialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cdialog-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cdialog__header">
          <span className={`cdialog__icon ${danger ? 'cdialog__icon--danger' : 'cdialog__icon--info'}`}>
            {danger ? '⚠' : 'i'}
          </span>
          <h3 id="cdialog-title" className="cdialog__title">{title}</h3>
        </div>

        {message && <p className="cdialog__message">{message}</p>}

        <div className="cdialog__actions">
          <button type="button" className="cdialog__btn cdialog__btn--cancel" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`cdialog__btn ${danger ? 'cdialog__btn--danger' : 'cdialog__btn--confirm'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}