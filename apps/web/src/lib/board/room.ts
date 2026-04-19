import { IndexeddbPersistence } from 'y-indexeddb'
import { WebsocketProvider } from 'y-websocket'

import { createAwarenessState, mapAwarenessEntriesToPresence } from './awareness'
import { getOrCreateLocalUserIdentity, persistLocalUserIdentity } from './identity'
import {
  createBoardSnapshot,
  ensureBoardInitialized,
  initializeBoardDoc,
  type BoardDocModel,
} from './model'
import type {
  BoardSnapshot,
  LocalUserIdentity,
  PresenceState,
} from './types'

export type BoardRoomStatus = 'loading-local-board' | 'ready'
export type BoardConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'disconnected'

export interface BoardRoomController {
  roomId: string
  model: BoardDocModel
  getSnapshot: () => BoardSnapshot
  getStatus: () => BoardRoomStatus
  getConnectionStatus: () => BoardConnectionStatus
  getPresence: () => PresenceState[]
  getLocalIdentity: () => LocalUserIdentity
  subscribe: (listener: () => void) => () => void
  setLocalIdentity: (identity: LocalUserIdentity) => void
  setActivity: (activity: PresenceState['activity']) => void
  setSelectedCardId: (cardId: string | null) => void
  setEditingCardId: (cardId: string | null) => void
  whenReady: Promise<void>
  destroy: () => void
}

interface BoardRoomControllerRecord {
  controller: BoardRoomController
  refCount: number
}

const roomControllerById = new Map<string, BoardRoomControllerRecord>()

interface BoardRoomOptions {
  websocketUrl: string
}

export function getBoardRoomController(
  roomId: string,
  options: BoardRoomOptions,
): BoardRoomController {
  const controllerKey = `${options.websocketUrl}::${roomId}`
  const existingRecord = roomControllerById.get(controllerKey)

  if (existingRecord) {
    existingRecord.refCount += 1
    return existingRecord.controller
  }

  const model = initializeBoardDoc()
  let localIdentity = getOrCreateLocalUserIdentity()
  let status: BoardRoomStatus = 'loading-local-board'
  let connectionStatus: BoardConnectionStatus = 'connecting'
  let snapshot = createBoardSnapshotSafely(model)
  let presence = [] as PresenceState[]
  const listeners = new Set<() => void>()
  const notify = () => {
    listeners.forEach((listener) => listener())
  }

  const handleDocUpdate = () => {
    snapshot = createBoardSnapshotSafely(model)
    notify()
  }

  model.doc.on('update', handleDocUpdate)

  const persistence = new IndexeddbPersistence(getPersistenceName(roomId), model.doc)
  const provider = new WebsocketProvider(options.websocketUrl, roomId, model.doc)
  const awareness = provider.awareness

  const syncPresenceFromAwareness = () => {
    presence = mapAwarenessEntriesToPresence(
      Array.from(awareness.getStates().entries()).map(([clientId, state]) => ({
        clientId,
        state,
      })),
      roomId,
      awareness.clientID,
    )
    notify()
  }

  provider.on('status', (event: { status: 'connected' | 'disconnected' }) => {
    connectionStatus = event.status === 'connected' ? 'connected' : 'disconnected'
    notify()
  })

  awareness.on('change', syncPresenceFromAwareness)
  awareness.setLocalState(createAwarenessState(localIdentity, roomId))
  syncPresenceFromAwareness()

  const whenReady = persistence.whenSynced.then(async () => {
    await waitForInitialRemoteSync(provider)
    ensureBoardInitialized(model)
    snapshot = createBoardSnapshotSafely(model)
    status = 'ready'
    notify()
  })

  const controller: BoardRoomController = {
    roomId,
    model,
    getSnapshot: () => snapshot,
    getStatus: () => status,
    getConnectionStatus: () => connectionStatus,
    getPresence: () => presence,
    getLocalIdentity: () => localIdentity,
    subscribe: (listener) => {
      listeners.add(listener)

      return () => {
        listeners.delete(listener)
      }
    },
    setLocalIdentity: (identity) => {
      localIdentity = identity
      persistLocalUserIdentity(identity)
      awareness.setLocalState(createAwarenessState(identity, roomId, getPresenceStateFields()))
      syncPresenceFromAwareness()
    },
    setActivity: (activity) => {
      awareness.setLocalState(
        createAwarenessState(localIdentity, roomId, {
          ...getPresenceStateFields(),
          activity,
        }),
      )
      syncPresenceFromAwareness()
    },
    setSelectedCardId: (cardId) => {
      awareness.setLocalState(
        createAwarenessState(localIdentity, roomId, {
          ...getPresenceStateFields(),
          activity: cardId ? 'viewing' : getIdleActivity(getPresenceStateFields()),
          selectedCardId: cardId,
        }),
      )
      syncPresenceFromAwareness()
    },
    setEditingCardId: (cardId) => {
      awareness.setLocalState(
        createAwarenessState(localIdentity, roomId, {
          ...getPresenceStateFields(),
          activity: cardId ? 'editing' : getIdleActivity(getPresenceStateFields()),
          editingCardId: cardId,
        }),
      )
      syncPresenceFromAwareness()
    },
    whenReady,
    destroy: () => {
      model.doc.off('update', handleDocUpdate)
      awareness.off('change', syncPresenceFromAwareness)
      awareness.setLocalState(null)
      provider.destroy()
      persistence.destroy()
      roomControllerById.delete(controllerKey)
    },
  }

  roomControllerById.set(controllerKey, {
    controller,
    refCount: 1,
  })

  return controller

  function getPresenceStateFields() {
    const currentState = awareness.getLocalState()

    return {
      activity:
        currentState && typeof currentState === 'object' && 'activity' in currentState
          ? (currentState.activity as PresenceState['activity'] | undefined) ?? 'idle'
          : 'idle',
      selectedCardId:
        currentState && typeof currentState === 'object' && 'selectedCardId' in currentState
          ? (currentState.selectedCardId as string | null | undefined) ?? null
          : null,
      editingCardId:
        currentState && typeof currentState === 'object' && 'editingCardId' in currentState
          ? (currentState.editingCardId as string | null | undefined) ?? null
          : null,
      cursor:
        currentState && typeof currentState === 'object' && 'cursor' in currentState
          ? (currentState.cursor as { x: number; y: number } | null | undefined) ?? null
          : null,
    }
  }
}

function getIdleActivity(input: {
  selectedCardId: string | null
  editingCardId: string | null
}) {
  if (input.editingCardId) {
    return 'editing' as const
  }

  if (input.selectedCardId) {
    return 'viewing' as const
  }

  return 'idle' as const
}

export function releaseBoardRoomController(
  roomId: string,
  options: BoardRoomOptions,
) {
  const controllerKey = `${options.websocketUrl}::${roomId}`
  const record = roomControllerById.get(controllerKey)

  if (!record) {
    return
  }

  record.refCount -= 1

  if (record.refCount <= 0) {
    record.controller.destroy()
  }
}

function createBoardSnapshotSafely(model: BoardDocModel): BoardSnapshot {
  if (model.boardMeta.size === 0) {
    return {
      boardMeta: {
        id: 'board-loading',
        title: 'Loading board...',
        createdAt: '',
        updatedAt: '',
        nextColumnId: 1,
        nextCardId: 1,
      },
      columns: [],
      columnById: {},
      cardById: {},
    }
  }

  return createBoardSnapshot(model)
}

function getPersistenceName(roomId: string) {
  return `crdt-kanban-room:${roomId}`
}

function waitForInitialRemoteSync(provider: WebsocketProvider) {
  if (provider.synced) {
    return Promise.resolve()
  }

  return new Promise<void>((resolve) => {
    const timeoutId = window.setTimeout(() => {
      cleanup()
      resolve()
    }, 1200)

    const handleSync = (isSynced: boolean) => {
      if (!isSynced) {
        return
      }

      cleanup()
      resolve()
    }

    const handleStatus = (event: { status: 'connected' | 'disconnected' }) => {
      if (event.status !== 'disconnected') {
        return
      }

      cleanup()
      resolve()
    }

    const cleanup = () => {
      window.clearTimeout(timeoutId)
      provider.off('sync', handleSync)
      provider.off('status', handleStatus)
    }

    provider.on('sync', handleSync)
    provider.on('status', handleStatus)
  })
}
