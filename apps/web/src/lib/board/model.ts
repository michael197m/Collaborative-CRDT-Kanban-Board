import * as Y from 'yjs'

import type { BoardMeta, BoardSnapshot, Card, Column } from './types'

const ROOT_KEYS = {
  boardMeta: 'boardMeta',
  columns: 'columns',
  columnById: 'columnById',
  cardById: 'cardById',
} as const

const DEFAULT_BOARD_ID = 'board-1'

type YColumnValue = string | Y.Array<string>
type YCardValue = string
type YColumn = Y.Map<YColumnValue>
type YCard = Y.Map<YCardValue>

export interface BoardDocModel {
  doc: Y.Doc
  boardMeta: Y.Map<unknown>
  columns: Y.Array<string>
  columnById: Y.Map<YColumn>
  cardById: Y.Map<YCard>
}

export type BoardInitializationResult = 'seeded-default-board' | 'existing-board'

export interface AddColumnInput {
  title: string
  index?: number
  id?: string
}

export interface AddCardInput {
  columnId: string
  title: string
  description?: string
  index?: number
  id?: string
}

export interface UpdateCardInput {
  title?: string
  description?: string
}

export function initializeBoardDoc(doc = new Y.Doc()): BoardDocModel {
  const boardMeta = doc.getMap(ROOT_KEYS.boardMeta)
  const columns = doc.getArray<string>(ROOT_KEYS.columns)
  const columnById = doc.getMap<YColumn>(ROOT_KEYS.columnById)
  const cardById = doc.getMap<YCard>(ROOT_KEYS.cardById)

  return {
    doc,
    boardMeta,
    columns,
    columnById,
    cardById,
  }
}

export function createDefaultBoard(doc = new Y.Doc()): BoardDocModel {
  const model = initializeBoardDoc(doc)

  model.doc.transact(() => {
    populateDefaultBoard(model)
  })

  return model
}

export function ensureBoardInitialized(
  model: BoardDocModel,
): BoardInitializationResult {
  if (boardHasContent(model)) {
    return 'existing-board'
  }

  model.doc.transact(() => {
    populateDefaultBoard(model)
  })

  return 'seeded-default-board'
}

export function boardHasContent(model: BoardDocModel): boolean {
  return (
    model.columns.length > 0 ||
    model.columnById.size > 0 ||
    model.cardById.size > 0 ||
    model.boardMeta.size > 0
  )
}

export function createBoardSnapshot(model: BoardDocModel): BoardSnapshot {
  const boardMeta = toBoardMeta(model.boardMeta)
  const columnById: Record<string, Column> = {}
  const cardById: Record<string, Card> = {}

  for (const [cardId, yCard] of model.cardById.entries()) {
    cardById[cardId] = toCard(yCard)
  }

  for (const [columnId, yColumn] of model.columnById.entries()) {
    columnById[columnId] = toColumn(yColumn)
  }

  const columns = model.columns.toArray().map((columnId) => {
    const column = columnById[columnId]

    if (!column) {
      throw new Error(`Column "${columnId}" is missing from columnById`)
    }

    return {
      ...column,
      cards: column.cardIds.map((cardId) => {
        const card = cardById[cardId]

        if (!card) {
          throw new Error(`Card "${cardId}" is missing from cardById`)
        }

        return card
      }),
    }
  })

  return {
    boardMeta,
    columns,
    columnById,
    cardById,
  }
}

export function addColumn(
  model: BoardDocModel,
  input: AddColumnInput,
): Column {
  let column!: Column

  model.doc.transact(() => {
    const columnId = input.id ?? allocateId(model.boardMeta, 'column')
    const yColumn = new Y.Map<YColumnValue>()
    const cardIds = new Y.Array<string>()

    yColumn.set('id', columnId)
    yColumn.set('title', input.title)
    yColumn.set('cardIds', cardIds)

    const insertIndex = clampIndex(
      input.index ?? model.columns.length,
      model.columns.length,
    )

    model.columnById.set(columnId, yColumn)
    model.columns.insert(insertIndex, [columnId])
    touchBoardMeta(model.boardMeta)
    column = toColumn(yColumn)
  })

  return column
}

export function addCard(model: BoardDocModel, input: AddCardInput): Card {
  let card!: Card

  model.doc.transact(() => {
    const yColumn = requireColumn(model, input.columnId)
    const cardIds = getColumnCardIds(yColumn)
    const cardId = input.id ?? allocateId(model.boardMeta, 'card')
    const timestamp = now()
    const yCard = new Y.Map<YCardValue>()

    yCard.set('id', cardId)
    yCard.set('title', input.title)
    yCard.set('description', input.description ?? '')
    yCard.set('columnId', input.columnId)
    yCard.set('createdAt', timestamp)
    yCard.set('updatedAt', timestamp)

    const insertIndex = clampIndex(input.index ?? cardIds.length, cardIds.length)

    model.cardById.set(cardId, yCard)
    cardIds.insert(insertIndex, [cardId])
    touchBoardMeta(model.boardMeta)
    card = toCard(yCard)
  })

  return card
}

export function updateCard(
  model: BoardDocModel,
  cardId: string,
  input: UpdateCardInput,
): Card {
  let card!: Card

  model.doc.transact(() => {
    const yCard = requireCard(model, cardId)

    if (input.title !== undefined) {
      yCard.set('title', input.title)
    }

    if (input.description !== undefined) {
      yCard.set('description', input.description)
    }

    yCard.set('updatedAt', now())
    touchBoardMeta(model.boardMeta)
    card = toCard(yCard)
  })

  return card
}

export function deleteCard(model: BoardDocModel, cardId: string): void {
  model.doc.transact(() => {
    const yCard = requireCard(model, cardId)
    const columnId = readString(yCard, 'columnId')
    const yColumn = requireColumn(model, columnId)
    const cardIds = getColumnCardIds(yColumn)
    const index = cardIds.toArray().indexOf(cardId)

    if (index === -1) {
      throw new Error(`Card "${cardId}" is not present in column "${columnId}"`)
    }

    cardIds.delete(index, 1)
    model.cardById.delete(cardId)
    touchBoardMeta(model.boardMeta)
  })
}

export function moveCardWithinColumn(
  model: BoardDocModel,
  columnId: string,
  fromIndex: number,
  toIndex: number,
): void {
  model.doc.transact(() => {
    const yColumn = requireColumn(model, columnId)
    const cardIds = getColumnCardIds(yColumn)
    const length = cardIds.length

    assertValidIndex(fromIndex, length, 'fromIndex')

    if (length <= 1 || fromIndex === toIndex) {
      return
    }

    const currentIds = cardIds.toArray()
    const [movedCardId] = currentIds.splice(fromIndex, 1)
    const destinationIndex = clampIndex(toIndex, currentIds.length)

    currentIds.splice(destinationIndex, 0, movedCardId)
    replaceYArray(cardIds, currentIds)
    touchBoardMeta(model.boardMeta)
  })
}

export function moveCardAcrossColumns(
  model: BoardDocModel,
  sourceColumnId: string,
  sourceIndex: number,
  destinationColumnId: string,
  destinationIndex: number,
): void {
  if (sourceColumnId === destinationColumnId) {
    moveCardWithinColumn(model, sourceColumnId, sourceIndex, destinationIndex)
    return
  }

  model.doc.transact(() => {
    const sourceColumn = requireColumn(model, sourceColumnId)
    const destinationColumn = requireColumn(model, destinationColumnId)
    const sourceCardIds = getColumnCardIds(sourceColumn)
    const destinationCardIds = getColumnCardIds(destinationColumn)

    assertValidIndex(sourceIndex, sourceCardIds.length, 'sourceIndex')

    const sourceIds = sourceCardIds.toArray()
    const destinationIds = destinationCardIds.toArray()
    const [movedCardId] = sourceIds.splice(sourceIndex, 1)
    const insertIndex = clampIndex(destinationIndex, destinationIds.length)

    destinationIds.splice(insertIndex, 0, movedCardId)
    replaceYArray(sourceCardIds, sourceIds)
    replaceYArray(destinationCardIds, destinationIds)

    const yCard = requireCard(model, movedCardId)
    yCard.set('columnId', destinationColumnId)
    yCard.set('updatedAt', now())
    touchBoardMeta(model.boardMeta)
  })
}

function resetBoard(model: BoardDocModel): void {
  model.boardMeta.clear()
  model.columns.delete(0, model.columns.length)
  model.columnById.clear()
  model.cardById.clear()
}

function populateDefaultBoard(model: BoardDocModel): void {
  resetBoard(model)

  const timestamp = now()

  setBoardMeta(model.boardMeta, {
    id: DEFAULT_BOARD_ID,
    title: 'Collaborative CRDT Kanban Board',
    createdAt: timestamp,
    updatedAt: timestamp,
    nextColumnId: 1,
    nextCardId: 1,
  })

  const backlog = addColumn(model, { title: 'Backlog' })
  const inProgress = addColumn(model, { title: 'In Progress' })
  const done = addColumn(model, { title: 'Done' })

  addCard(model, {
    columnId: backlog.id,
    title: 'Define the CRDT board model',
    description: 'Create typed Yjs shared types for board state.',
  })
  addCard(model, {
    columnId: inProgress.id,
    title: 'Wire a starter React app',
    description: 'Confirm Vite and Tailwind are configured.',
  })
  addCard(model, {
    columnId: done.id,
    title: 'Create initial repository scaffold',
    description: 'Set up apps/web, apps/sync-server, and docs.',
  })
}

function setBoardMeta<T>(boardMeta: Y.Map<T>, meta: BoardMeta): void {
  for (const [key, value] of Object.entries(meta)) {
    boardMeta.set(key, value as T)
  }
}

function touchBoardMeta<T>(boardMeta: Y.Map<T>): void {
  boardMeta.set('updatedAt', now() as T)
}

function allocateId(boardMeta: Y.Map<unknown>, kind: 'column' | 'card'): string {
  const counterKey = kind === 'column' ? 'nextColumnId' : 'nextCardId'
  const nextId = readNumber(boardMeta, counterKey)

  boardMeta.set(counterKey, nextId + 1)

  return `${kind}-${nextId}`
}

function requireColumn(model: BoardDocModel, columnId: string): YColumn {
  const yColumn = model.columnById.get(columnId)

  if (!yColumn) {
    throw new Error(`Column "${columnId}" does not exist`)
  }

  return yColumn
}

function requireCard(model: BoardDocModel, cardId: string): YCard {
  const yCard = model.cardById.get(cardId)

  if (!yCard) {
    throw new Error(`Card "${cardId}" does not exist`)
  }

  return yCard
}

function getColumnCardIds(yColumn: YColumn): Y.Array<string> {
  const cardIds = yColumn.get('cardIds')

  if (!(cardIds instanceof Y.Array)) {
    throw new Error('Column cardIds is not a Y.Array')
  }

  return cardIds as Y.Array<string>
}

function toBoardMeta(boardMeta: Y.Map<unknown>): BoardMeta {
  return {
    id: readString(boardMeta, 'id'),
    title: readString(boardMeta, 'title'),
    createdAt: readString(boardMeta, 'createdAt'),
    updatedAt: readString(boardMeta, 'updatedAt'),
    nextColumnId: readNumber(boardMeta, 'nextColumnId'),
    nextCardId: readNumber(boardMeta, 'nextCardId'),
  }
}

function toColumn(yColumn: YColumn): Column {
  return {
    id: readString(yColumn, 'id'),
    title: readString(yColumn, 'title'),
    cardIds: getColumnCardIds(yColumn).toArray(),
  }
}

function toCard(yCard: YCard): Card {
  return {
    id: readString(yCard, 'id'),
    title: readString(yCard, 'title'),
    description: readString(yCard, 'description'),
    columnId: readString(yCard, 'columnId'),
    createdAt: readString(yCard, 'createdAt'),
    updatedAt: readString(yCard, 'updatedAt'),
  }
}

function replaceYArray(yArray: Y.Array<string>, values: string[]): void {
  yArray.delete(0, yArray.length)

  if (values.length > 0) {
    yArray.insert(0, values)
  }
}

function clampIndex(index: number, max: number): number {
  return Math.max(0, Math.min(index, max))
}

function assertValidIndex(index: number, length: number, label: string): void {
  if (index < 0 || index >= length) {
    throw new Error(`${label} ${index} is out of bounds for length ${length}`)
  }
}

function readString<T>(map: Y.Map<T>, key: string): string {
  const value = map.get(key)

  if (typeof value !== 'string') {
    throw new Error(`Expected "${key}" to be a string`)
  }

  return value
}

function readNumber<T>(map: Y.Map<T>, key: string): number {
  const value = map.get(key)

  if (typeof value !== 'number') {
    throw new Error(`Expected "${key}" to be a number`)
  }

  return value
}

function now(): string {
  return new Date().toISOString()
}
