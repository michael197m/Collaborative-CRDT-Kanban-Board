import { describe, expect, it } from 'vitest'

import {
  createAwarenessState,
  mapAwarenessEntriesToPresence,
} from './awareness'

describe('board awareness mapping', () => {
  it('maps awareness entries into UI-friendly presence objects', () => {
    const presence = mapAwarenessEntriesToPresence(
      [
        {
          clientId: 3,
          state: createAwarenessState(
            { id: 'user-a', name: 'Alex', color: '#22c55e' },
            'demo-room',
            {
              activity: 'editing',
              selectedCardId: 'card-1',
              editingCardId: 'card-2',
            },
          ),
        },
      ],
      'demo-room',
      3,
    )

    expect(presence).toEqual([
      {
        clientId: 3,
        userId: 'user-a',
        name: 'Alex',
        color: '#22c55e',
        roomId: 'demo-room',
        activity: 'editing',
        selectedCardId: 'card-1',
        editingCardId: 'card-2',
        cursor: null,
        isCurrentUser: true,
      },
    ])
  })

  it('filters out entries from other rooms or invalid states', () => {
    const presence = mapAwarenessEntriesToPresence(
      [
        {
          clientId: 1,
          state: createAwarenessState(
            { id: 'user-a', name: 'Alex', color: '#22c55e' },
            'room-a',
          ),
        },
        {
          clientId: 2,
          state: { invalid: true },
        },
      ],
      'room-b',
      1,
    )

    expect(presence).toEqual([])
  })

  it('sorts the current user first', () => {
    const presence = mapAwarenessEntriesToPresence(
      [
        {
          clientId: 2,
          state: createAwarenessState(
            { id: 'user-b', name: 'Sam', color: '#06b6d4' },
            'demo-room',
          ),
        },
        {
          clientId: 1,
          state: createAwarenessState(
            { id: 'user-a', name: 'Alex', color: '#22c55e' },
            'demo-room',
          ),
        },
      ],
      'demo-room',
      2,
    )

    expect(presence.map((entry) => entry.name)).toEqual(['Sam', 'Alex'])
    expect(presence[0].isCurrentUser).toBe(true)
  })

  it('defaults activity to idle when none is provided', () => {
    const presence = mapAwarenessEntriesToPresence(
      [
        {
          clientId: 1,
          state: createAwarenessState(
            { id: 'user-a', name: 'Alex', color: '#22c55e' },
            'demo-room',
          ),
        },
      ],
      'demo-room',
      99,
    )

    expect(presence[0]?.activity).toBe('idle')
  })
})
