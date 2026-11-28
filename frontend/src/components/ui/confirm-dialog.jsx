import { Button } from "@/components/ui/button";

const ConfirmDialog = ({
  open,
  title = "Confirm",
  description,
  confirmLabel = "Yes",
  cancelLabel = "No",
  confirming = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-card p-5 shadow-xl ring-1 ring-border"
        onClick={(event) => event.stopPropagation()}
      >
        <h2
          id="confirm-dialog-title"
          className="text-[18px] font-bold tracking-tight text-foreground"
        >
          {title}
        </h2>
        {description && (
          <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={confirming}
            onClick={onCancel}
            className="h-10 rounded-xl px-4 text-[14px] font-semibold"
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={confirming}
            onClick={onConfirm}
            className="h-10 rounded-xl px-4 text-[14px] font-semibold"
          >
            {confirming ? "Please wait..." : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
