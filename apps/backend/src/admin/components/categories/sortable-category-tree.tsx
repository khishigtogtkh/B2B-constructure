import {
  closestCenter,
  closestCorners,
  DndContext,
  DragOverlay,
  getFirstCollision,
  KeyboardCoordinateGetter,
  KeyboardSensor,
  MeasuringStrategy,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { DotsSix } from "@medusajs/icons";
import { clx, IconButton } from "@medusajs/ui";
import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CategoryRow } from "./category-row";
import { flattenTree, groupByParent } from "./category-tree";
import {
  INDENT,
  moveCategory,
  projectDrop,
  TreeCategory,
  TreeRow,
} from "./drag-projection";

type Drag = { activeId: string; overId: string; offset: number };

const SortableRow = ({
  row: { category, depth },
  children,
  ...props
}: {
  row: TreeRow;
  hasChildren: boolean;
  isOpen: boolean;
  onToggle: () => void;
  children?: ReactNode;
}) => {
  const {
    attributes,
    isDragging,
    listeners,
    setActivatorNodeRef,
    setDraggableNodeRef,
    setDroppableNodeRef,
    transform,
    transition,
  } = useSortable({ id: category.id });

  return (
    <li ref={setDroppableNodeRef} style={{ paddingLeft: depth * INDENT }}>
      <div
        ref={setDraggableNodeRef}
        style={{ transform: CSS.Translate.toString(transform), transition }}
        className={clx("bg-ui-bg-base -mb-px border-y", {
          "border-l": depth > 0,
          "bg-ui-bg-base-hover relative z-[1] opacity-50": isDragging,
        })}
      >
        <CategoryRow
          category={category}
          handle={
            <IconButton
              ref={setActivatorNodeRef}
              type="button"
              size="small"
              variant="transparent"
              className="cursor-grab touch-none"
              {...attributes}
              {...listeners}
              aria-label={`${category.name}: чирж зөөх`}
            >
              <DotsSix />
            </IconButton>
          }
          {...props}
        >
          {children}
        </CategoryRow>
      </div>
    </li>
  );
};

/**
 * Categories to drag into another order, or under one another by dragging to
 * the right. Works like the dashboard's own tree, but leaves saving to the page.
 */
export const SortableCategoryTree = ({
  categories,
  rootId = null,
  isOpenAtFirst = false,
  onChange,
  onDraggingChange,
  renderEnd,
}: {
  categories: TreeCategory[];
  /** Shows only what is under it. */
  rootId?: string | null;
  isOpenAtFirst?: boolean;
  onChange: (categories: TreeCategory[]) => void;
  onDraggingChange?: (isDragging: boolean) => void;
  renderEnd?: (category: TreeCategory) => ReactNode;
}) => {
  // Those opened or closed by hand
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const [drag, setDrag] = useState<Drag>();
  const isOpen = (id: string) => toggled[id] ?? isOpenAtFirst;

  const childrenOf = groupByParent(categories);
  const rows = flattenTree(
    categories,
    // What is under the dragged one moves along with it
    ({ id }) => isOpen(id) && id !== drag?.activeId,
    rootId
  );
  const projection =
    drag && projectDrop(rows, drag.activeId, drag.overId, drag.offset, rootId);
  const active = rows.find(({ category }) => category.id === drag?.activeId);
  const names = useMemo(
    () => new Map(categories.map(({ id, name }) => [id, name])),
    [categories]
  );

  // The keyboard sensor keeps the first function it is given
  const latest = useRef({ rows, drag, rootId });

  useEffect(() => {
    latest.current = { rows, drag, rootId };
  });

  const [coordinateGetter] = useState<KeyboardCoordinateGetter>(
    () =>
      (event, { currentCoordinates, context }) => {
        const { rows, drag, rootId } = latest.current;
        const { active, collisionRect, droppableRects, droppableContainers } =
          context;

        if (!active || !collisionRect || !drag) {
          return;
        }

        if (event.code === "ArrowLeft" || event.code === "ArrowRight") {
          event.preventDefault();
          const place = projectDrop(
            rows,
            drag.activeId,
            drag.overId,
            drag.offset,
            rootId
          );
          const isRight = event.code === "ArrowRight";

          if (
            place &&
            (isRight
              ? place.depth < place.maxDepth
              : place.depth > place.minDepth)
          ) {
            return {
              ...currentCoordinates,
              x: currentCoordinates.x + (isRight ? INDENT : -INDENT),
            };
          }

          return;
        }

        if (event.code !== "ArrowUp" && event.code !== "ArrowDown") {
          return;
        }

        event.preventDefault();
        const isDown = event.code === "ArrowDown";
        const candidates = droppableContainers.getEnabled().filter(({ id }) => {
          const rect = droppableRects.get(id);

          return (
            rect &&
            id !== drag.overId &&
            (isDown
              ? rect.top > collisionRect.top
              : rect.top < collisionRect.top)
          );
        });
        const id = getFirstCollision(
          closestCorners({
            active,
            collisionRect,
            pointerCoordinates: null,
            droppableRects,
            droppableContainers: candidates,
          }),
          "id"
        );
        const rect = id && droppableRects.get(id);

        return rect ? { ...currentCoordinates, y: rect.top } : undefined;
      }
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter })
  );

  const stop = () => {
    setDrag(undefined);
    onDraggingChange?.(false);
  };

  const describe = () => {
    if (!projection) {
      return undefined;
    }

    const parent = projection.parentId && names.get(projection.parentId);

    return parent ? `«${parent}» дотор` : "Үндсэн түвшинд";
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            "Зөөхийн тулд зай дарна. Дээш, доош сумаар дарааллыг, баруун, зүүн сумаар аль ангиллын дотор байхыг солино. Зай дахин дарж тавина, Esc дарж болино.",
        },
        announcements: {
          onDragStart: ({ active }) => `${names.get(String(active.id))} авлаа.`,
          onDragMove: describe,
          onDragOver: describe,
          onDragEnd: ({ active }) => `${names.get(String(active.id))} тавилаа.`,
          onDragCancel: () => "Зөөхөө болилоо.",
        },
      }}
      onDragStart={({ active }) => {
        const id = String(active.id);

        setDrag({ activeId: id, overId: id, offset: 0 });
        onDraggingChange?.(true);
      }}
      onDragMove={({ delta }) =>
        setDrag((drag) => drag && { ...drag, offset: delta.x })
      }
      onDragOver={({ over }) =>
        setDrag((drag) =>
          drag && over ? { ...drag, overId: String(over.id) } : drag
        )
      }
      onDragCancel={stop}
      onDragEnd={() => {
        if (drag && projection) {
          const { activeId, overId } = drag;
          const { parentId } = projection;
          const before = categories.find(({ id }) => id === activeId);

          if (
            activeId !== overId ||
            before?.parent_category_id !== parentId
          ) {
            onChange(
              moveCategory(categories, activeId, overId, parentId, rootId)
            );

            // Or it would seem to be gone
            if (parentId) {
              setToggled((toggled) => ({ ...toggled, [parentId]: true }));
            }
          }
        }

        stop();
      }}
    >
      <SortableContext
        items={rows.map(({ category }) => category.id)}
        strategy={verticalListSortingStrategy}
      >
        <ul className="overflow-hidden">
          {rows.map(({ category, depth }) => (
            <SortableRow
              key={category.id}
              row={{
                category,
                depth:
                  category.id === drag?.activeId && projection
                    ? projection.depth
                    : depth,
              }}
              hasChildren={childrenOf(category.id).length > 0}
              isOpen={isOpen(category.id) && category.id !== drag?.activeId}
              onToggle={() =>
                setToggled((toggled) => ({
                  ...toggled,
                  [category.id]: !isOpen(category.id),
                }))
              }
            >
              {renderEnd?.(category)}
            </SortableRow>
          ))}
        </ul>
      </SortableContext>
      {createPortal(
        <DragOverlay>
          {active && (
            <div className="bg-ui-bg-base shadow-elevation-flyout txt-compact-small text-ui-fg-subtle flex w-fit items-center gap-x-3 rounded-lg px-4 py-2.5 opacity-90">
              <DotsSix />
              {active.category.name}
            </div>
          )}
        </DragOverlay>,
        document.body
      )}
    </DndContext>
  );
};
