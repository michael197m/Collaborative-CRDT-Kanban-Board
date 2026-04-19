import { describe, expect, it } from 'vitest'

import {
  DEFAULT_BOARD_ROOM_ID,
  DEFAULT_WEBSOCKET_URL,
  resolveBoardRoomId,
  resolveWebsocketUrl,
} from './config'

describe('board config', () => {
  it('resolves the room id from the query string', () => {
    expect(resolveBoardRoomId('?room=team-board')).toBe('team-board')
  })

  it('falls back to the default room id when the query string is empty', () => {
    expect(resolveBoardRoomId('')).toBe(DEFAULT_BOARD_ROOM_ID)
  })

  it('falls back to the default websocket URL when env config is blank', () => {
    expect(resolveWebsocketUrl('')).toBe(DEFAULT_WEBSOCKET_URL)
  })

  it('uses the provided websocket URL when configured', () => {
    expect(resolveWebsocketUrl('ws://localhost:4321')).toBe('ws://localhost:4321')
  })
})

