import type { AwarenessState, LocalUserIdentity, PresenceState } from './types'

interface AwarenessEntry {
  clientId: number
  state: unknown
}

export function createAwarenessState(
  identity: LocalUserIdentity,
  roomId: string,
  input?: Partial<
    Pick<AwarenessState, 'activity' | 'selectedCardId' | 'editingCardId' | 'cursor'>
  >,
): AwarenessState {
  return {
    user: {
      id: identity.id,
      name: identity.name,
      color: identity.color,
    },
    roomId,
    activity: input?.activity ?? 'idle',
    selectedCardId: input?.selectedCardId ?? null,
    editingCardId: input?.editingCardId ?? null,
    cursor: input?.cursor ?? null,
  }
}

export function mapAwarenessEntriesToPresence(
  entries: AwarenessEntry[],
  roomId: string,
  currentClientId: number,
): PresenceState[] {
  return entries
    .map((entry) => toPresenceState(entry, roomId, currentClientId))
    .filter((presence): presence is PresenceState => presence !== null)
    .sort((left, right) => {
      if (left.isCurrentUser !== right.isCurrentUser) {
        return left.isCurrentUser ? -1 : 1
      }

      return left.name.localeCompare(right.name)
    })
}

function toPresenceState(
  entry: AwarenessEntry,
  roomId: string,
  currentClientId: number,
): PresenceState | null {
  const awareness = entry.state

  if (!isAwarenessState(awareness) || awareness.roomId !== roomId) {
    return null
  }

  return {
    clientId: entry.clientId,
    userId: awareness.user.id,
    name: awareness.user.name,
    color: awareness.user.color,
    roomId: awareness.roomId,
    activity: awareness.activity,
    selectedCardId: awareness.selectedCardId,
    editingCardId: awareness.editingCardId,
    cursor: awareness.cursor,
    isCurrentUser: entry.clientId === currentClientId,
  }
}

function isAwarenessState(value: unknown): value is AwarenessState {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Partial<AwarenessState>

  return (
    typeof candidate.roomId === 'string' &&
    typeof candidate.activity === 'string' &&
    typeof candidate.user?.id === 'string' &&
    typeof candidate.user?.name === 'string' &&
    typeof candidate.user?.color === 'string'
  )
}
