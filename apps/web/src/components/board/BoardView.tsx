import {
  closestCorners,
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { useMemo, useState } from 'react'

import type { PresenceState } from '../../lib/board/types'
import type { BoardCardViewModel, BoardColumnViewModel } from './types'
import { CardView } from './CardView'
import { ColumnView } from './ColumnView'
import { EmptyState } from './EmptyState'
import { getCardMoveInstruction, getDraggedCard } from './dnd'

interface BoardViewProps {
  columns: BoardColumnViewModel[]
  presence: PresenceState[]
  onActivityChange: (activity: PresenceState['activity']) => void
  onDeleteCard: (cardId: string) => void
  onEditCard: (cardId: string) => void
  onSelectCard: (cardId: string | null) => void
  onMoveCard: (
    sourceColumnId: string,
    sourceIndex: number,
    destinationColumnId: string,
    destinationIndex: number,
  ) => void
}

export function BoardView({
  columns,
  presence,
  onActivityChange,
  onDeleteCard,
  onEditCard,
  onSelectCard,
  onMoveCard,
}: BoardViewProps) {
  const [activeCard, setActiveCard] = useState<BoardCardViewModel | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
  )
  const snapshot = useMemo(
    () => ({
      boardMeta: {
        id: '',
        title: '',
        createdAt: '',
        updatedAt: '',
        nextColumnId: 0,
        nextCardId: 0,
      },
      columns,
      columnById: Object.fromEntries(columns.map((column) => [column.id, column])),
      cardById: Object.fromEntries(
        columns.flatMap((column) => column.cards.map((card) => [card.id, card])),
      ),
    }),
    [columns],
  )

  return (
    <DndContext
      collisionDetection={closestCorners}
      onDragEnd={(event) => {
        const move = getCardMoveInstruction(event, snapshot)

        setActiveCard(null)
        onActivityChange('viewing')

        if (!move) {
          return
        }

        onMoveCard(
          move.sourceColumnId,
          move.sourceIndex,
          move.destinationColumnId,
          move.destinationIndex,
        )
      }}
      onDragStart={(event) => {
        setActiveCard(getDraggedCard(event, snapshot))
        onActivityChange('dragging')
      }}
      onDragCancel={() => {
        setActiveCard(null)
        onActivityChange('viewing')
      }}
      sensors={sensors}
    >
      <section
        aria-label="Kanban board"
        className="overflow-x-auto pb-4"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            onSelectCard(null)
          }
        }}
      >
        {columns.length === 0 ? (
          <EmptyState
            hint="Create your first column to start adding cards."
            label="This board has no columns yet."
          />
        ) : (
          <div className="flex min-w-fit gap-5">
            {columns.map((column) => (
              <ColumnView
                key={column.id}
                column={column}
                presence={presence}
                onDeleteCard={onDeleteCard}
                onEditCard={onEditCard}
                onSelectCard={onSelectCard}
              />
            ))}
          </div>
        )}
      </section>

      <DragOverlay>
        {activeCard ? (
          <div className="w-[288px] rotate-1 opacity-95">
            <CardView
              card={activeCard}
              isDraggingOverlay
              onDelete={() => {}}
              onEdit={() => {}}
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
