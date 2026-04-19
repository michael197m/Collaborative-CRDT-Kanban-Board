export interface BoardMeta {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  nextColumnId: number
  nextCardId: number
}

export interface Column {
  id: string
  title: string
  cardIds: string[]
}

export interface Card {
  id: string
  title: string
  description: string
  columnId: string
  createdAt: string
  updatedAt: string
}

export interface PresenceState {
  clientId: number
  userId: string
  name: string
  color: string
  roomId: string
  activity: 'idle' | 'viewing' | 'editing' | 'dragging'
  selectedCardId: string | null
  editingCardId: string | null
  cursor: {
    x: number
    y: number
  } | null
  isCurrentUser: boolean
}

export interface AwarenessState {
  user: {
    id: string
    name: string
    color: string
  }
  roomId: string
  activity: 'idle' | 'viewing' | 'editing' | 'dragging'
  selectedCardId: string | null
  editingCardId: string | null
  cursor: {
    x: number
    y: number
  } | null
}

export interface LocalUserIdentity {
  id: string
  name: string
  color: string
}

export interface BoardSnapshot {
  boardMeta: BoardMeta
  columns: Array<
    Column & {
      cards: Card[]
    }
  >
  columnById: Record<string, Column>
  cardById: Record<string, Card>
}
