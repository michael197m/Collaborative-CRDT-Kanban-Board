import { useEffect, useState } from 'react'

import type { Card } from '../../lib/board/types'

interface EditCardModalProps {
  card: Card | null
  onClose: () => void
  onDelete: (cardId: string) => void
  onSave: (card: Card, input: { title: string; description: string }) => void
}

export function EditCardModal({
  card,
  onClose,
  onDelete,
  onSave,
}: EditCardModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    setTitle(card?.title ?? '')
    setDescription(card?.description ?? '')
    setConfirmDelete(false)
  }, [card])

  if (!card) {
    return null
  }

  const trimmedTitle = title.trim()
  const trimmedDescription = description.trim()
  const isUnchanged =
    trimmedTitle === card.title && trimmedDescription === card.description

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-3xl border border-white/10 bg-slate-900 p-6 shadow-2xl shadow-slate-950/40">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-300">
              Edit Card
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-white">
              {card.title}
            </h2>
          </div>
          <button
            className="rounded-full border border-white/10 px-3 py-1.5 text-sm text-slate-300 transition hover:text-white"
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </div>

        <form
          className="mt-6 flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault()

            if (!trimmedTitle) {
              return
            }

            onSave(card, {
              title: trimmedTitle,
              description: trimmedDescription,
            })
          }}
        >
          <label className="flex flex-col gap-2 text-sm text-slate-300">
            Title
            <input
              autoFocus
              className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400/50"
              onChange={(event) => setTitle(event.target.value)}
              value={title}
            />
          </label>

          <label className="flex flex-col gap-2 text-sm text-slate-300">
            Description
            <textarea
              className="min-h-32 rounded-xl border border-white/10 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400/50"
              onChange={(event) => setDescription(event.target.value)}
              value={description}
            />
          </label>

          <div className="flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-2">
              <button
                className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-2.5 text-sm font-medium text-rose-200 transition hover:border-rose-300/40 hover:text-white"
                onClick={() => setConfirmDelete((current) => !current)}
                type="button"
              >
                {confirmDelete ? 'Cancel delete' : 'Delete card'}
              </button>
              {confirmDelete ? (
                <button
                  className="rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-400"
                  onClick={() => onDelete(card.id)}
                  type="button"
                >
                  Confirm delete
                </button>
              ) : null}
            </div>

            <div className="flex gap-3">
              <button
                className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:text-white"
                onClick={onClose}
                type="button"
              >
                Cancel
              </button>
              <button
                className="rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300"
                disabled={!trimmedTitle || isUnchanged}
                type="submit"
              >
                {isUnchanged ? 'No changes' : 'Save changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
