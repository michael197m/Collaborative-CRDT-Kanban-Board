import type { LocalUserIdentity } from './types'

const STORAGE_KEY = 'crdt-kanban:user-identity'
const DEFAULT_NAME_PREFIX = 'Guest'
const DEFAULT_COLORS = [
  '#22c55e',
  '#06b6d4',
  '#f59e0b',
  '#f97316',
  '#e879f9',
  '#38bdf8',
] as const

export function getOrCreateLocalUserIdentity(
  storage: Pick<Storage, 'getItem' | 'setItem'> = window.localStorage,
): LocalUserIdentity {
  const storedValue = storage.getItem(STORAGE_KEY)

  if (storedValue) {
    const parsed = parseStoredIdentity(storedValue)

    if (parsed) {
      return parsed
    }
  }

  const identity = createLocalUserIdentity()
  storage.setItem(STORAGE_KEY, JSON.stringify(identity))

  return identity
}

export function persistLocalUserIdentity(
  identity: LocalUserIdentity,
  storage: Pick<Storage, 'setItem'> = window.localStorage,
) {
  storage.setItem(STORAGE_KEY, JSON.stringify(identity))
}

export function createLocalUserIdentity(): LocalUserIdentity {
  const id = createRandomId()
  const nameSuffix = id.slice(-4).toUpperCase()

  return {
    id,
    name: `${DEFAULT_NAME_PREFIX} ${nameSuffix}`,
    color: DEFAULT_COLORS[Math.floor(Math.random() * DEFAULT_COLORS.length)],
  }
}

function parseStoredIdentity(value: string): LocalUserIdentity | null {
  try {
    const parsed = JSON.parse(value) as Partial<LocalUserIdentity>

    if (
      typeof parsed.id === 'string' &&
      typeof parsed.name === 'string' &&
      typeof parsed.color === 'string'
    ) {
      return {
        id: parsed.id,
        name: parsed.name,
        color: parsed.color,
      }
    }
  } catch {
    return null
  }

  return null
}

function createRandomId() {
  return `user-${Math.random().toString(36).slice(2, 10)}`
}

