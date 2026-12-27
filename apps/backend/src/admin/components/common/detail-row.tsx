import { ReactNode, useState } from "react";

const LONG_TEXT = 220;

/** A line of a detail page: what it is on the left, its value on the right. */
export const DetailRow = ({
  label,
  children,
}: {
  label: ReactNode;
  children: ReactNode;
}) => (
  <div className="grid grid-cols-1 items-start gap-x-6 gap-y-1 px-6 py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]">
    <div className="text-ui-fg-subtle txt-compact-small-plus md:py-1.5">
      {label}
    </div>
    <div className="txt-compact-small min-w-0 md:py-1.5">{children}</div>
  </div>
);

/** A description, cut short until asked for all of it. */
export const LongText = ({ text }: { text: string }) => {
  const [showsAll, setShowsAll] = useState(false);
  const isLong = text.length > LONG_TEXT;

  return (
    <>
      <p className="whitespace-pre-line break-words leading-5">
        {isLong && !showsAll ? `${text.slice(0, LONG_TEXT).trimEnd()}…` : text}
      </p>
      {isLong && (
        <button
          type="button"
          className="text-ui-fg-interactive mt-1"
          onClick={() => setShowsAll(!showsAll)}
        >
          {showsAll ? "Хураах" : "Дэлгэрэнгүй"}
        </button>
      )}
    </>
  );
};
