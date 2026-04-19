import { useEffect, useMemo, useSyncExternalStore } from 'react'

import {
  getBoardRoomController,
  releaseBoardRoomController,
  type BoardConnectionStatus,
  type BoardRoomController,
  type BoardRoomStatus
} from '../lib/board/room'
import type { LocalUserIdentity, PresenceState } from '../lib/board/types'

interface UseBoardRoomOptions {
  roomId: string
  websocketUrl: string
}

export function useBoardRoom({
  roomId,
  websocketUrl,
}: UseBoardRoomOptions): BoardRoomController {
  const controller = useMemo(
    () => getBoardRoomController(roomId, { websocketUrl }),
    [roomId, websocketUrl],
  )

  useEffect(() => {
    return () => {
      releaseBoardRoomController(roomId, { websocketUrl })
    }
  }, [roomId, websocketUrl])

  return controller
}

export function useBoardStatus(controller: BoardRoomController) {
  return useSyncExternalStore(
    controller.subscribe,
    controller.getStatus,
    controller.getStatus,
  )
}

export function useBoardConnectionStatus(
  controller: BoardRoomController,
): BoardConnectionStatus {
  return useSyncExternalStore(
    controller.subscribe,
    controller.getConnectionStatus,
    controller.getConnectionStatus,
  )
}

export function useBoardSnapshot(controller: BoardRoomController) {
  return useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getSnapshot,
  )
}

export function useBoardPresence(controller: BoardRoomController): PresenceState[] {
  return useSyncExternalStore(
    controller.subscribe,
    controller.getPresence,
    controller.getPresence,
  )
}

export function useLocalBoardIdentity(
  controller: BoardRoomController,
): LocalUserIdentity {
  return useSyncExternalStore(
    controller.subscribe,
    controller.getLocalIdentity,
    controller.getLocalIdentity,
  )
}
