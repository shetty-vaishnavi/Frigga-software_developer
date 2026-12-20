import { AlertTriangle } from 'lucide-react';

export default function ConfirmDialog({ isOpen, title, message, onCancel, onConfirm, isBusy }) {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" role="alertdialog" aria-modal="true">
      <div className="confirm-card">
        <div className="confirm-icon">
          <AlertTriangle size={20} />
        </div>
        <h3>{title}</h3>
        <p>{message}</p>
        <div className="confirm-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={isBusy}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={isBusy}>
            {isBusy ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}
