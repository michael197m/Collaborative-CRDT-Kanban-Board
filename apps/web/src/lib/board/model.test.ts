import { describe, expect, it } from 'vitest'

import {
  addColumn,
  addCard,
  boardHasContent,
  createBoardSnapshot,
  createDefaultBoard,
  deleteCard,
  ensureBoardInitialized,
  initializeBoardDoc,
  moveCardAcrossColumns,
  moveCardWithinColumn,
  updateCard,
} from './model'

describe('board model', () => {
  it('creates the default board', () => {
    const model = createDefaultBoard()
    const snapshot = createBoardSnapshot(model)

    expect(snapshot.columns.map((column) => column.title)).toEqual([
      'Backlog',
      'In Progress',
      'Done',
    ])
    expect(snapshot.columns).toHaveLength(3)
    expect(Object.keys(snapshot.cardById)).toHaveLength(3)
    expect(snapshot.columns[0].cards).toHaveLength(1)
    expect(snapshot.columns[1].cards).toHaveLength(1)
    expect(snapshot.columns[2].cards).toHaveLength(1)
  })

  it('adds a card to a column', () => {
    const model = createDefaultBoard()
    const backlogColumnId = createBoardSnapshot(model).columns[0].id

    const card = addCard(model, {
      columnId: backlogColumnId,
      title: 'New card',
      description: 'Freshly added',
    })

    const snapshot = createBoardSnapshot(model)
    const backlog = snapshot.columns[0]

    expect(card.columnId).toBe(backlogColumnId)
    expect(backlog.cards[backlog.cards.length - 1]?.title).toBe('New card')
    expect(snapshot.cardById[card.id]?.description).toBe('Freshly added')
  })

  it('adds a column at the requested index', () => {
    const model = createDefaultBoard()

    addColumn(model, { title: 'Review', index: 1 })

    const snapshot = createBoardSnapshot(model)

    expect(snapshot.columns.map((column) => column.title)).toEqual([
      'Backlog',
      'Review',
      'In Progress',
      'Done',
    ])
  })

  it('updates a card', () => {
    const model = createDefaultBoard()
    const snapshotBefore = createBoardSnapshot(model)
    const cardId = snapshotBefore.columns[0].cards[0].id

    updateCard(model, cardId, {
      title: 'Updated title',
      description: 'Updated description',
    })

    const snapshotAfter = createBoardSnapshot(model)

    expect(snapshotAfter.cardById[cardId]).toMatchObject({
      id: cardId,
      title: 'Updated title',
      description: 'Updated description',
    })
  })

  it('deletes a card', () => {
    const model = createDefaultBoard()
    const snapshotBefore = createBoardSnapshot(model)
    const cardId = snapshotBefore.columns[1].cards[0].id
    const columnId = snapshotBefore.columns[1].id

    deleteCard(model, cardId)

    const snapshotAfter = createBoardSnapshot(model)

    expect(snapshotAfter.cardById[cardId]).toBeUndefined()
    expect(snapshotAfter.columnById[columnId].cardIds).toHaveLength(0)
  })

  it('moves a card within a column', () => {
    const model = createDefaultBoard()
    const backlogColumnId = createBoardSnapshot(model).columns[0].id

    addCard(model, { columnId: backlogColumnId, title: 'Second backlog card' })
    addCard(model, { columnId: backlogColumnId, title: 'Third backlog card' })

    const beforeMove = createBoardSnapshot(model)
    const backlogBefore = beforeMove.columns[0]

    expect(backlogBefore.cards.map((card) => card.title)).toEqual([
      'Define the CRDT board model',
      'Second backlog card',
      'Third backlog card',
    ])

    moveCardWithinColumn(model, backlogColumnId, 0, 2)

    const afterMove = createBoardSnapshot(model)

    expect(afterMove.columns[0].cards.map((card) => card.title)).toEqual([
      'Second backlog card',
      'Third backlog card',
      'Define the CRDT board model',
    ])
  })

  it('moves a card across columns', () => {
    const model = createDefaultBoard()
    const snapshotBefore = createBoardSnapshot(model)
    const backlogColumnId = snapshotBefore.columns[0].id
    const doneColumnId = snapshotBefore.columns[2].id
    const movedCardId = snapshotBefore.columns[0].cards[0].id

    moveCardAcrossColumns(model, backlogColumnId, 0, doneColumnId, 0)

    const snapshotAfter = createBoardSnapshot(model)

    expect(snapshotAfter.columnById[backlogColumnId].cardIds).toHaveLength(0)
    expect(snapshotAfter.columns[2].cards[0].id).toBe(movedCardId)
    expect(snapshotAfter.cardById[movedCardId].columnId).toBe(doneColumnId)
  })

  it('moves a card into an empty column', () => {
    const model = createDefaultBoard()
    const initialSnapshot = createBoardSnapshot(model)
    const backlogColumnId = initialSnapshot.columns[0].id
    const doneColumnId = initialSnapshot.columns[2].id

    deleteCard(model, initialSnapshot.columns[2].cards[0].id)

    moveCardAcrossColumns(model, backlogColumnId, 0, doneColumnId, 0)

    const snapshotAfter = createBoardSnapshot(model)

    expect(snapshotAfter.columnById[doneColumnId].cardIds).toHaveLength(1)
    expect(snapshotAfter.columns[2].cards[0].columnId).toBe(doneColumnId)
  })

  it('inserts a card at a requested index', () => {
    const model = createDefaultBoard()
    const backlogColumnId = createBoardSnapshot(model).columns[0].id

    addCard(model, { columnId: backlogColumnId, title: 'Last card' })
    addCard(model, {
      columnId: backlogColumnId,
      title: 'Inserted near top',
      index: 1,
    })

    const snapshot = createBoardSnapshot(model)

    expect(snapshot.columns[0].cards.map((card) => card.title)).toEqual([
      'Define the CRDT board model',
      'Inserted near top',
      'Last card',
    ])
  })

  it('treats moving a card to the same location as harmless', () => {
    const model = createDefaultBoard()
    const snapshotBefore = createBoardSnapshot(model)
    const backlogColumnId = snapshotBefore.columns[0].id
    const backlogCardIds = [...snapshotBefore.columnById[backlogColumnId].cardIds]

    moveCardWithinColumn(model, backlogColumnId, 0, 0)

    const snapshotAfter = createBoardSnapshot(model)

    expect(snapshotAfter.columnById[backlogColumnId].cardIds).toEqual(backlogCardIds)
  })

  it('throws when deleting a missing card', () => {
    const model = createDefaultBoard()

    expect(() => deleteCard(model, 'card-999')).toThrow('does not exist')
  })

  it('initializes the default board only when the doc is empty', () => {
    const emptyModel = initializeBoardDoc()

    expect(boardHasContent(emptyModel)).toBe(false)
    expect(ensureBoardInitialized(emptyModel)).toBe('seeded-default-board')
    expect(boardHasContent(emptyModel)).toBe(true)

    const snapshot = createBoardSnapshot(emptyModel)

    expect(snapshot.columns.map((column) => column.title)).toEqual([
      'Backlog',
      'In Progress',
      'Done',
    ])
  })

  it('does not overwrite existing board content during initialization', () => {
    const model = createDefaultBoard()

    addCard(model, {
      columnId: createBoardSnapshot(model).columns[0].id,
      title: 'Persisted local card',
      description: 'Should survive initialization checks',
    })

    const before = createBoardSnapshot(model)

    expect(ensureBoardInitialized(model)).toBe('existing-board')

    const after = createBoardSnapshot(model)

    expect(after.columns[0].cards).toHaveLength(before.columns[0].cards.length)
    expect(after.columns[0].cards.map((card) => card.title)).toContain(
      'Persisted local card',
    )
  })
})
