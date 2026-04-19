import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

import { getCardDragId } from './dnd'
import type { BoardCardViewModel } from './types'
import type { PresenceState } from '../../lib/board/types'

interface CardViewProps {
  card: BoardCardViewModel
  dragData?: {
    type: 'card'
    cardId: string
    columnId: string
    index: number
  }
  isDraggingOverlay?: boolean
  selectedBy?: PresenceState[]
  editingBy?: PresenceState[]
  onSelect?: () => void
  onEdit: () => void
  onDelete: () => void
}

export function CardView({
  card,
  dragData,
  isDraggingOverlay = false,
  selectedBy = [],
  editingBy = [],
  onSelect,
  onEdit,
  onDelete,
}: CardViewProps) {
  const sortable = useSortable({
    id: isDraggingOverlay ? `overlay:${card.id}` : getCardDragId(card.id),
    data: dragData,
    disabled: isDraggingOverlay,
  })

  const style = {
    transform: CSS.Transform.toString(sortable.transform),
    transition: sortable.transition,
  }

  return (
    <article
      className={`rounded-2xl border bg-slate-950/70 p-4 shadow-lg shadow-slate-950/20 transition ${
        sortable.isDragging
          ? 'border-cyan-300/50 opacity-40'
          : editingBy.length > 0
            ? 'border-amber-300/50 ring-1 ring-amber-300/20'
            : selectedBy.length > 0
              ? 'border-sky-300/40 ring-1 ring-sky-300/15'
              : 'border-white/10 hover:border-cyan-300/30'
      }`}
      onClick={onSelect}
      ref={sortable.setNodeRef}
      style={style}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold leading-6 text-white">
            {card.title}
          </h3>
          {card.description ? (
            <p className="mt-2 text-sm leading-6 text-slate-300">
              {card.description}
            </p>
          ) : (
            <p className="mt-2 text-sm italic text-slate-500">
              No description yet.
            </p>
          )}
        </div>
        {!isDraggingOverlay ? (
          <button
            aria-label={`Drag ${card.title}`}
            className="cursor-grab rounded-lg border border-white/10 px-2 py-1 text-slate-400 transition hover:border-cyan-300/40 hover:text-cyan-200 active:cursor-grabbing"
            {...sortable.attributes}
            {...sortable.listeners}
            type="button"
          >
            <span className="block text-sm leading-none">::</span>
          </button>
        ) : null}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-xs text-slate-500">
            Updated {formatRelativeTimestamp(card.updatedAt)}
          </p>
          {editingBy.length > 0 ? (
            <p className="text-xs font-medium text-amber-200">
              Editing: {editingBy.map((entry) => entry.name).join(', ')}
            </p>
          ) : selectedBy.length > 0 ? (
            <p className="text-xs font-medium text-sky-200">
              Viewing: {selectedBy.map((entry) => entry.name).join(', ')}
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <button
            className="rounded-full border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-300/40 hover:text-white"
            onClick={(event) => {
              event.stopPropagation()
              onEdit()
            }}
            type="button"
          >
            Edit
          </button>
          <button
            className="rounded-full border border-rose-400/20 bg-rose-400/10 px-3 py-1.5 text-xs font-medium text-rose-200 transition hover:border-rose-300/40 hover:text-white"
            onClick={(event) => {
              event.stopPropagation()
              if (window.confirm(`Delete "${card.title}"?`)) {
                onDelete()
              }
            }}
            type="button"
          >
            Delete
          </button>
        </div>
      </div>
    </article>
  )
}

function formatRelativeTimestamp(value: string) {
  const updatedAt = new Date(value)

  if (Number.isNaN(updatedAt.getTime())) {
    return 'recently'
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(updatedAt)
}
