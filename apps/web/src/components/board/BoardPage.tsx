import { useEffect, useMemo, useState } from 'react'

import {
  addColumn,
  addCard,
  deleteCard,
  moveCardAcrossColumns,
  moveCardWithinColumn,
  updateCard,
} from '../../lib/board/model'
import {
  DEFAULT_BOARD_ROOM_ID,
  resolveBoardRoomId,
  resolveWebsocketUrl,
} from '../../lib/board/config'
import type { Card } from '../../lib/board/types'
import {
  useBoardConnectionStatus,
  useBoardPresence,
  useBoardRoom,
  useBoardSnapshot,
  useBoardStatus,
  useLocalBoardIdentity,
} from '../../hooks/useBoardSnapshot'
import { AddCardForm } from './AddCardForm'
import { AddColumnForm } from './AddColumnForm'
import { BoardView } from './BoardView'
import { EditCardModal } from './EditCardModal'
import { PresenceBar } from './PresenceBar'

export function BoardPage() {
  const roomId = resolveBoardRoomId(
    window.location.search,
    import.meta.env.VITE_BOARD_ROOM_ID ?? DEFAULT_BOARD_ROOM_ID,
  )
  const websocketUrl = resolveWebsocketUrl(import.meta.env.VITE_YJS_WS_URL)
  const controller = useBoardRoom({ roomId, websocketUrl })
  const snapshot = useBoardSnapshot(controller)
  const status = useBoardStatus(controller)
  const connectionStatus = useBoardConnectionStatus(controller)
  const presence = useBoardPresence(controller)
  const localIdentity = useLocalBoardIdentity(controller)
  const model = controller.model
  const [editingCardId, setEditingCardId] = useState<string | null>(null)

  const editingCard = useMemo(
    () => (editingCardId ? snapshot.cardById[editingCardId] ?? null : null),
    [editingCardId, snapshot.cardById],
  )

  useEffect(() => {
    controller.setEditingCardId(editingCardId)
  }, [controller, editingCardId])

  useEffect(() => {
    setEditingCardId(null)
    controller.setActivity('idle')
    controller.setSelectedCardId(null)
    controller.setEditingCardId(null)
  }, [controller])

  const handleAddCard = (input: { columnId: string; title: string; description: string }) => {
    addCard(model, input)
  }

  const handleAddColumn = (input: { title: string }) => {
    addColumn(model, input)
  }

  const handleDeleteCard = (cardId: string) => {
    if (editingCardId === cardId) {
      setEditingCardId(null)
    }

    deleteCard(model, cardId)
  }

  const handleSaveCard = (card: Card, input: { title: string; description: string }) => {
    updateCard(model, card.id, input)
    setEditingCardId(null)
  }

  const handleSelectCard = (cardId: string | null) => {
    controller.setActivity(cardId ? 'viewing' : 'idle')
    controller.setSelectedCardId(cardId)
  }

  const handleMoveCard = (
    sourceColumnId: string,
    sourceIndex: number,
    destinationColumnId: string,
    destinationIndex: number,
  ) => {
    if (sourceColumnId === destinationColumnId) {
      moveCardWithinColumn(model, sourceColumnId, sourceIndex, destinationIndex)
      return
    }

    moveCardAcrossColumns(
      model,
      sourceColumnId,
      sourceIndex,
      destinationColumnId,
      destinationIndex,
    )
  }

  return (
    <main className="min-h-screen px-4 py-6 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <header className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-slate-900/70 p-5 shadow-2xl shadow-slate-950/30 backdrop-blur sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan-300">
                Local-First Board
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {snapshot.boardMeta.title}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
                Yjs is the source of truth for board data. This UI renders a
                plain snapshot from the shared document and keeps transient
                editor state local.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-300">
                <span className="rounded-full border border-white/10 bg-slate-950/50 px-3 py-1.5">
                  Room: {controller.roomId}
                </span>
                <span className="rounded-full border border-white/10 bg-slate-950/50 px-3 py-1.5">
                  Status: {status === 'loading-local-board' ? 'Loading local board' : 'Ready'}
                </span>
                <span className="rounded-full border border-white/10 bg-slate-950/50 px-3 py-1.5">
                  Sync: {formatConnectionStatus(connectionStatus)}
                </span>
              </div>
            </div>
            <PresenceBar
              localIdentity={localIdentity}
              onIdentityChange={controller.setLocalIdentity}
              presence={presence}
            />
          </div>

          <div className="grid gap-3 xl:grid-cols-[1.35fr_1fr]">
            <AddCardForm columns={snapshot.columns} onSubmit={handleAddCard} />
            <AddColumnForm onSubmit={handleAddColumn} />
          </div>
        </header>

        {status === 'loading-local-board' ? (
          <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-10 text-center text-sm text-slate-300 shadow-xl shadow-slate-950/20">
            Loading local board from IndexedDB…
          </div>
        ) : (
          <BoardView
            columns={snapshot.columns}
            presence={presence}
            onActivityChange={controller.setActivity}
            onDeleteCard={handleDeleteCard}
            onEditCard={setEditingCardId}
            onMoveCard={handleMoveCard}
            onSelectCard={handleSelectCard}
          />
        )}
      </div>

      <EditCardModal
        card={editingCard}
        onClose={() => {
          setEditingCardId(null)
          controller.setEditingCardId(null)
        }}
        onDelete={handleDeleteCard}
        onSave={handleSaveCard}
      />
    </main>
  )
}

function formatConnectionStatus(status: 'connecting' | 'connected' | 'disconnected') {
  if (status === 'connecting') {
    return 'Connecting'
  }

  if (status === 'connected') {
    return 'Connected'
  }

  return 'Disconnected'
}
