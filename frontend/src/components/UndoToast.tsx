interface UndoToastProps {
  message: string;
  undoLabel?: string;
  onUndo: () => void;
}

export function UndoToast({ message, undoLabel = "Undo", onUndo }: UndoToastProps) {
  return (
    <div className="undo-toast" role="status" aria-live="polite">
      <span>{message}</span>
      <button type="button" className="undo-btn" onClick={onUndo}>
        {undoLabel}
      </button>
      <span className="undo-timer" aria-hidden="true" />
    </div>
  );
}
