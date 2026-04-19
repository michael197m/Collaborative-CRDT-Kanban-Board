import type { BoardSnapshot } from '../../lib/board/types'

export type BoardColumnViewModel = BoardSnapshot['columns'][number]
export type BoardCardViewModel = BoardColumnViewModel['cards'][number]

