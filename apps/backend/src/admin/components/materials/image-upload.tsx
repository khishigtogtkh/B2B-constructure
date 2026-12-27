import { ArrowDownTray, Trash } from "@medusajs/icons";
import { clx, Hint, IconButton, Text } from "@medusajs/ui";
import { DragEvent, useRef, useState } from "react";
import { IMAGE_FORMATS } from "./images-field";


const formatSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.ceil(bytes / 1024)} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** Looks and works like the upload area of the dashboard's own forms. */
export const ImageUpload = ({
  image,
  imageUrl,
  onChange,
}: {
  image?: File;
  imageUrl?: string;
  onChange: (image?: File) => void;
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string>();

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];

    if (!file) {
      return;
    }

    if (!IMAGE_FORMATS.includes(file.type)) {
      setError("JPG, PNG эсвэл WebP зураг оруулна уу.");
      return;
    }

    setError(undefined);
    onChange(file);
  };

  const handleDrop = (event: DragEvent) => {
    event.preventDefault();
    setIsDragOver(false);
    handleFiles(event.dataTransfer.files);
  };

  const handleDragLeave = (event: DragEvent) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node)) {
      setIsDragOver(false);
    }
  };

  return (
    <div className="flex flex-col gap-y-2">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        onDragEnter={() => setIsDragOver(true)}
        onDragLeave={handleDragLeave}
        className={clx(
          "border-ui-border-strong bg-ui-bg-component transition-fg flex w-full flex-col items-center gap-y-2 rounded-lg border border-dashed p-8",
          "hover:border-ui-border-interactive focus:border-ui-border-interactive",
          "outline-hidden focus:shadow-borders-focus focus:border-solid",
          {
            "border-ui-border-error!": !!error,
            "border-ui-border-interactive!": isDragOver,
          }
        )}
      >
        <div className="text-ui-fg-subtle flex items-center gap-x-2">
          <ArrowDownTray />
          <Text>Зураг оруулах</Text>
        </div>
        <Text size="small" leading="compact" className="text-ui-fg-muted">
          Зургаа энд чирж тавих эсвэл дарж сонгоно уу.
        </Text>
      </button>
      <input
        hidden
        ref={inputRef}
        type="file"
        accept={IMAGE_FORMATS.join(",")}
        onChange={(e) => {
          handleFiles(e.target.files);
          // Lets the same file be chosen again after removing it
          e.target.value = "";
        }}
      />
      {error && <Hint variant="error">{error}</Hint>}
      {image && (
        <div className="bg-ui-bg-component shadow-elevation-card-rest flex items-center justify-between rounded-lg px-3 py-2">
          <div className="flex min-w-0 items-center gap-x-3">
            <div className="bg-ui-bg-base h-10 w-[30px] shrink-0 overflow-hidden rounded-md">
              <img
                src={imageUrl}
                alt=""
                className="size-full object-cover object-center"
              />
            </div>
            <div className="flex min-w-0 flex-col">
              <Text size="small" leading="compact" className="truncate">
                {image.name}
              </Text>
              <Text
                size="xsmall"
                leading="compact"
                className="text-ui-fg-subtle"
              >
                {formatSize(image.size)}
              </Text>
            </div>
          </div>
          <IconButton
            type="button"
            size="small"
            variant="transparent"
            aria-label="Зураг хасах"
            onClick={() => onChange(undefined)}
          >
            <Trash />
          </IconButton>
        </div>
      )}
    </div>
  );
};
