export const DEFAULT_BOARD_ROOM_ID = 'local-board'
export const DEFAULT_WEBSOCKET_URL = 'ws://127.0.0.1:1234'

export function resolveBoardRoomId(
  search: string,
  fallbackRoomId = DEFAULT_BOARD_ROOM_ID,
) {
  const params = new URLSearchParams(search)
  const roomId = params.get('room')?.trim()

  return roomId || fallbackRoomId
}

export function resolveWebsocketUrl(envValue?: string) {
  const trimmedValue = envValue?.trim()

  return trimmedValue || DEFAULT_WEBSOCKET_URL
}

