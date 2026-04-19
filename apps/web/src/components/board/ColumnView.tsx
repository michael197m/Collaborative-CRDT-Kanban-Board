import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'

import { CardView } from './CardView'
import { EmptyState } from './EmptyState'
import { getCardDragData, getCardDragId, getColumnDropData, getColumnDropId } from './dnd'
import type { BoardColumnViewModel } from './types'
import type { PresenceState } from '../../lib/board/types'

interface ColumnViewProps {
  column: BoardColumnViewModel
  presence: PresenceState[]
  onDeleteCard: (cardId: string) => void
  onEditCard: (cardId: string) => void
  onSelectCard: (cardId: string | null) => void
}

export function ColumnView({
  column,
  presence,
  onDeleteCard,
  onEditCard,
  onSelectCard,
}: ColumnViewProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: getColumnDropId(column.id),
    data: getColumnDropData({
      type: 'column',
      columnId: column.id,
    }),
  })

  return (
    <div
      className={`flex w-[320px] flex-none flex-col rounded-3xl border bg-slate-900/70 shadow-xl shadow-slate-950/20 backdrop-blur transition ${
        isOver ? 'border-cyan-300/50 ring-2 ring-cyan-300/20' : 'border-white/10'
      }`}
      ref={setNodeRef}
    >
      <div className="border-b border-white/10 px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-white">{column.title}</h2>
          <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-2.5 py-1 text-xs font-medium text-cyan-200">
            {column.cards.length}
          </span>
        </div>
      </div>

      <SortableContext
        items={column.cards.map((card) => getCardDragId(card.id))}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex min-h-[320px] flex-1 flex-col gap-3 p-4">
          {column.cards.length === 0 ? (
            <EmptyState
              hint="Drop a card here, or use the quick-add form above."
              label="This column is empty."
            />
          ) : (
            column.cards.map((card, index) => (
              <CardView
                key={card.id}
                card={card}
                editingBy={presence.filter(
                  (entry) => !entry.isCurrentUser && entry.editingCardId === card.id,
                )}
                dragData={getCardDragData({
                  type: 'card',
                  cardId: card.id,
                  columnId: column.id,
                  index,
                })}
                onSelect={() => onSelectCard(card.id)}
                onDelete={() => onDeleteCard(card.id)}
                onEdit={() => onEditCard(card.id)}
                selectedBy={presence.filter(
                  (entry) =>
                    !entry.isCurrentUser &&
                    entry.selectedCardId === card.id &&
                    entry.editingCardId !== card.id,
                )}
              />
            ))
          )}
        </div>
      </SortableContext>
    </div>
  )
}
