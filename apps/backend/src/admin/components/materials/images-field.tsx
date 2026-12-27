import { Plus, Star, StarSolid, Trash } from "@medusajs/icons";
import { Hint, IconButton, Text } from "@medusajs/ui";
import { useRef, useState } from "react";

export type ImageRow = {
  key: string;
  id?: string;
  /** Of the saved image, or of the chosen file until it's saved. */
  url: string;
  file?: File;
};

export const IMAGE_FORMATS = ["image/jpeg", "image/png", "image/webp"];

/** The images of a product. The first one is shown in the lists. */
export const ImagesField = ({
  value,
  onChange,
}: {
  value: ImageRow[];
  onChange: (images: ImageRow[]) => void;
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();

  const handleFiles = (files: File[]) => {
    const images = files.filter(({ type }) => IMAGE_FORMATS.includes(type));

    setError(
      images.length < files.length
        ? "JPG, PNG эсвэл WebP зураг оруулна уу."
        : undefined
    );

    if (images.length) {
      onChange([
        ...value,
        ...images.map((file) => {
          const url = URL.createObjectURL(file);
          return { key: url, url, file };
        }),
      ]);
    }
  };

  return (
    <div className="flex flex-col gap-y-2">
      <div className="flex flex-wrap gap-3">
        {value.map((image, index) => (
          <div key={image.key} className="flex w-20 flex-col items-center">
            <img
              src={image.url}
              alt=""
              className="shadow-elevation-card-rest size-20 rounded-md object-cover"
            />
            <div className="flex">
              <IconButton
                type="button"
                size="small"
                variant="transparent"
                aria-label={index ? "Нүүр зураг болгох" : "Нүүр зураг"}
                title={index ? "Нүүр зураг болгох" : "Нүүр зураг"}
                onClick={() =>
                  onChange([image, ...value.filter((i) => i !== image)])
                }
              >
                {index ? <Star /> : <StarSolid />}
              </IconButton>
              <IconButton
                type="button"
                size="small"
                variant="transparent"
                aria-label="Зураг хасах"
                title="Зураг хасах"
                onClick={() => onChange(value.filter((i) => i !== image))}
              >
                <Trash />
              </IconButton>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="border-ui-border-strong text-ui-fg-subtle hover:border-ui-border-interactive focus-visible:border-ui-border-interactive flex size-20 flex-col items-center justify-center gap-y-1 rounded-md border border-dashed outline-none"
        >
          <Plus />
          <Text size="xsmall">Зураг</Text>
        </button>
      </div>
      <input
        hidden
        ref={inputRef}
        type="file"
        multiple
        accept={IMAGE_FORMATS.join(",")}
        onChange={(e) => {
          handleFiles([...(e.target.files ?? [])]);
          // Lets the same file be chosen again after removing it
          e.target.value = "";
        }}
      />
      {error && <Hint variant="error">{error}</Hint>}
    </div>
  );
};
