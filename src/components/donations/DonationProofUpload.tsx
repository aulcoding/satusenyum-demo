import { AlertCircle, CheckCircle2, FileImage, ImageIcon, Loader2, Upload } from "lucide-react";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { conflictMessage, fieldRefusals, refusalFor } from "@/lib/api-errors";
import { copy } from "@/lib/copy";
import { useSendProof } from "@/services/donations";

const photoTypes = "image/jpeg,image/png,image/webp";

/** "Unggah bukti transfer": pick a photo, then "Kirim bukti". The API judges the file. */
export function DonationProofUpload({ token }: { token: string }) {
  const [file, setFile] = useState<File | null>(null);
  const send = useSendProof(token);
  const refusal = refusalFor(fieldRefusals(send.error), "proof");
  // A 409: a proof already arrived (another tab). Its words show until the page refetches.
  const alreadySent = conflictMessage(send.error);

  function picked() {
    if (file) {
      return (
        <>
          <FileImage size={24} strokeWidth={1.5} className="shrink-0 text-foreground" aria-hidden />
          <span className="truncate font-medium text-foreground">{file.name}</span>
        </>
      );
    }

    return (
      <>
        <ImageIcon
          size={24}
          strokeWidth={1.5}
          className="shrink-0 text-muted-foreground"
          aria-hidden
        />
        <span className="text-muted-foreground">{copy.transfer.proofHint}</span>
      </>
    );
  }

  // A refusal is about the file and sits under it; anything else is one line above.
  function notice() {
    if (alreadySent) {
      return (
        <Alert variant="success">
          <CheckCircle2 strokeWidth={1.75} aria-hidden /> {alreadySent}
        </Alert>
      );
    }
    if (!send.isError || refusal) return null;

    return (
      <Alert variant="destructive">
        <AlertCircle strokeWidth={1.75} aria-hidden /> {copy.transfer.error}
      </Alert>
    );
  }

  function described() {
    if (!refusal) return {};

    return { "aria-invalid": true, "aria-describedby": "proof-error" };
  }

  return (
    <section className="space-y-3">
      {notice()}
      <Field>
        <FieldLabel htmlFor="proof">{copy.transfer.proofLabel}</FieldLabel>
        {/* The box is the control: the browser's own button would say "Choose File". */}
        <label
          htmlFor="proof"
          className="flex min-h-24 cursor-pointer items-center gap-3 rounded-md border border-dashed border-input bg-card p-4 text-small has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50 has-[[aria-invalid=true]]:border-destructive"
        >
          <input
            id="proof"
            type="file"
            accept={photoTypes}
            className="sr-only"
            onChange={(event) => {
              send.reset();
              setFile(event.target.files?.[0] ?? null);
            }}
            {...described()}
          />
          {picked()}
        </label>
        {refusal && (
          <FieldError id="proof-error" className="flex items-start gap-1.5 text-small">
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden /> {refusal}
          </FieldError>
        )}
      </Field>
      <Button
        className="w-full"
        disabled={!file || send.isPending || Boolean(refusal)}
        aria-busy={send.isPending}
        onClick={() => file && send.mutate(file)}
      >
        {send.isPending && <Loader2 className="busy-indicator animate-spin" aria-hidden />}
        {!send.isPending && <Upload strokeWidth={1.75} aria-hidden />}
        {copy.transfer.send}
      </Button>
    </section>
  );
}
