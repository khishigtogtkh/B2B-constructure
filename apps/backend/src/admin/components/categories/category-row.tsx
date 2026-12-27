import {
  FolderIllustration,
  FolderOpenIllustration,
  TagIllustration,
  TriangleRightMini,
} from "@medusajs/icons";
import { Badge, clx, IconButton, StatusBadge } from "@medusajs/ui";
import { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { TreeCategory } from "./drag-projection";
import { HIDDEN, isVisible, VISIBLE } from "./visibility";

/** A category in a tree: its name, how many products it has and its status. */
export const CategoryRow = ({
  category,
  hasChildren,
  isOpen,
  onToggle,
  handle,
  linked,
  children,
}: {
  category: TreeCategory;
  hasChildren: boolean;
  isOpen: boolean;
  onToggle: () => void;
  /** What it is dragged by. */
  handle?: ReactNode;
  linked?: boolean;
  /** Its own actions, at the end of the row. */
  children?: ReactNode;
}) => {
  const { name, product_count, is_new, is_moved_in } = category;
  const status = isVisible(category) ? VISIBLE : HIDDEN;

  return (
    <div className="flex min-h-[48px] items-center gap-x-2 px-4 py-1.5 md:px-6">
      {handle}
      {hasChildren ? (
        <IconButton
          type="button"
          size="small"
          variant="transparent"
          aria-label={`${name}: дэд ангилал`}
          aria-expanded={isOpen}
          onClick={onToggle}
        >
          <TriangleRightMini
            className={clx("transition-transform", { "rotate-90": isOpen })}
          />
        </IconButton>
      ) : (
        <div className="size-7 shrink-0" />
      )}
      <div className="flex size-7 shrink-0 items-center justify-center">
        {!hasChildren ? (
          <TagIllustration />
        ) : isOpen ? (
          <FolderOpenIllustration />
        ) : (
          <FolderIllustration />
        )}
      </div>
      <div className="txt-compact-small text-ui-fg-subtle flex min-w-0 flex-1 items-center gap-x-2">
        {linked ? (
          <Link
            to={`/categories/${category.id}`}
            title={name}
            className="hover:text-ui-fg-base truncate"
          >
            {name}
          </Link>
        ) : (
          <span title={name} className="truncate">
            {name}
          </span>
        )}
        {(is_new || is_moved_in) && (
          <Badge size="2xsmall" color="blue" className="shrink-0">
            {is_new ? "Шинэ" : "Зөөсөн"}
          </Badge>
        )}
      </div>
      <span className="txt-compact-small text-ui-fg-muted shrink-0 whitespace-nowrap">
        {product_count.toLocaleString("en-US")} бараа
      </span>
      <div className="hidden w-[170px] shrink-0 justify-end md:flex">
        {!is_new && (
          <StatusBadge color={status.color}>{status.label}</StatusBadge>
        )}
      </div>
      {children}
    </div>
  );
};
