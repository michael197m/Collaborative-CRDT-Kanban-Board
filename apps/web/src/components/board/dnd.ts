import type { DragEndEvent, DragStartEvent, UniqueIdentifier } from '@dnd-kit/core'

import type { BoardSnapshot } from '../../lib/board/types'

const CARD_PREFIX = 'card:'
const COLUMN_PREFIX = 'column:'

type CardDragData = {
  type: 'card'
  cardId: string
  columnId: string
  index: number
}

type ColumnDragData = {
  type: 'column'
  columnId: string
}

export interface CardMoveInstruction {
  cardId: string
  sourceColumnId: string
  sourceIndex: number
  destinationColumnId: string
  destinationIndex: number
}

export function getCardDragId(cardId: string) {
  return `${CARD_PREFIX}${cardId}`
}

export function getColumnDropId(columnId: string) {
  return `${COLUMN_PREFIX}${columnId}`
}

export function getCardDragData(input: CardDragData) {
  return input
}

export function getColumnDropData(input: ColumnDragData) {
  return input
}

export function getDraggedCard(
  event: DragStartEvent,
  snapshot: BoardSnapshot,
) {
  const activeData = event.active.data.current as CardDragData | undefined

  if (!activeData || activeData.type !== 'card') {
    return null
  }

  return snapshot.cardById[activeData.cardId] ?? null
}

export function getCardMoveInstruction(
  event: DragEndEvent,
  snapshot: BoardSnapshot,
): CardMoveInstruction | null {
  const activeData = event.active.data.current as CardDragData | undefined
  const overData = event.over?.data.current as CardDragData | ColumnDragData | undefined

  if (!event.over || !activeData || activeData.type !== 'card') {
    return null
  }

  if (!overData) {
    const fallbackColumnId = getColumnIdFromDropId(event.over.id)

    if (!fallbackColumnId) {
      return null
    }

    const destinationColumn = snapshot.columnById[fallbackColumnId]

    if (!destinationColumn) {
      return null
    }

    return {
      cardId: activeData.cardId,
      sourceColumnId: activeData.columnId,
      sourceIndex: activeData.index,
      destinationColumnId: fallbackColumnId,
      destinationIndex: destinationColumn.cardIds.length,
    }
  }

  if (overData.type === 'card') {
    return {
      cardId: activeData.cardId,
      sourceColumnId: activeData.columnId,
      sourceIndex: activeData.index,
      destinationColumnId: overData.columnId,
      destinationIndex: overData.index,
    }
  }

  const destinationColumn = snapshot.columnById[overData.columnId]

  if (!destinationColumn) {
    return null
  }

  return {
    cardId: activeData.cardId,
    sourceColumnId: activeData.columnId,
    sourceIndex: activeData.index,
    destinationColumnId: overData.columnId,
    destinationIndex: destinationColumn.cardIds.length,
  }
}

function getColumnIdFromDropId(id: UniqueIdentifier) {
  return typeof id === 'string' && id.startsWith(COLUMN_PREFIX)
    ? id.slice(COLUMN_PREFIX.length)
    : null
}

