import { AlertCircle, ImagePlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FieldLegend, FieldSet } from "@/components/ui/field";
import { copy } from "@/lib/copy";

const photoTypes = "image/jpeg,image/png,image/webp";
/** Mirrors the API's cap; the API is the one that refuses a sixth. */
export const MAX_PHOTOS = 5;

// A picked file has no id of its own, and a position key would hand one file's preview to the next.
const keys = new WeakMap<File, number>();
let picked = 0;
function keyOf(file: File | undefined) {
  if (!file) return -1;
  if (!keys.has(file)) keys.set(file, picked++);

  return keys.get(file);
}

type UpdatePhotosProps = {
  photos: File[];
  onChange: (photos: File[]) => void;
  disabled: boolean;
  /** The API's refusal of the photos, in the wireframe's words. */
  refusal?: string;
};

type ThumbnailProps = { file: File; position: number; onRemove: () => void; disabled: boolean };

// Read as a data address, not an object URL: React runs an effect, undoes it and runs it again in
// development, so an object URL revoked by the undo is never made again and the image breaks.
function Thumbnail({ file, position, onRemove, disabled }: ThumbnailProps) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const reader = new FileReader();
    reader.onload = () => setUrl(String(reader.result));
    reader.readAsDataURL(file);

    return () => {
      reader.onload = null;
      reader.abort();
    };
  }, [file]);

  return (
    <li className="relative aspect-square overflow-hidden rounded-md bg-muted">
      {url && <img src={url} alt="" className="size-full object-cover" />}
      <button
        type="button"
        disabled={disabled}
        aria-label={copy.updates.form.removePhoto(position)}
        onClick={onRemove}
        className="absolute top-0 right-0 flex size-11 items-center justify-center disabled:opacity-60"
      >
        <span className="flex size-7 items-center justify-center rounded-full bg-card text-foreground shadow-sm">
          <X size={16} strokeWidth={2} aria-hidden />
        </span>
      </button>
    </li>
  );
}

/** The photos picked so far, each with its own remove button, and "Tambah foto" while there is room. */
export function UpdatePhotos({ photos, onChange, disabled, refusal }: UpdatePhotosProps) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <FieldSet disabled={disabled} className="gap-2">
      <FieldLegend variant="label" className="mb-0 font-medium">
        {copy.updates.form.photos}
      </FieldLegend>
      <p className="text-small text-muted-foreground">{copy.updates.form.photosHint}</p>
      {photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {photos.map((photo, index) => (
            <Thumbnail
              key={keyOf(photo)}
              file={photo}
              position={index + 1}
              disabled={disabled}
              onRemove={() => onChange(photos.toSpliced(index, 1))}
            />
          ))}
        </ul>
      )}
      {photos.length < MAX_PHOTOS && (
        <label className="relative inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-input bg-card px-5 text-body font-semibold text-foreground has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50 sm:w-auto">
          <input
            ref={input}
            type="file"
            accept={photoTypes}
            multiple
            className="sr-only"
            onChange={(event) => {
              // Past the cap, the rest of a multiple pick is left out rather than refused later.
              onChange([...photos, ...Array.from(event.target.files ?? [])].slice(0, MAX_PHOTOS));
              // The same file can be picked again after it was removed.
              if (input.current) input.current.value = "";
            }}
          />
          <ImagePlus size={20} strokeWidth={1.75} aria-hidden /> {copy.updates.form.addPhotos}
        </label>
      )}
      {refusal && (
        <p role="alert" className="flex items-start gap-1.5 text-small text-destructive">
          <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden /> {refusal}
        </p>
      )}
    </FieldSet>
  );
}
