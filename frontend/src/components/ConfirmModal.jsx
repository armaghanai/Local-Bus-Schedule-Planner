import Modal from './Modal.jsx';

export default function ConfirmModal({ title, message, confirmLabel, keepLabel, busy, onConfirm, onClose }) {
  return (
    <Modal label={title} onClose={onClose}>
      <h3>{title}</h3>
      <p>{message}</p>
      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>
          {keepLabel}
        </button>
        <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>
          {busy ? 'Cancelling...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
