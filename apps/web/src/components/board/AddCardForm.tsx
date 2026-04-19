import { useEffect, useState } from 'react'

type ColumnOption = {
  id: string
  title: string
}

interface AddCardFormProps {
  columns: ColumnOption[]
  onSubmit: (input: {
    columnId: string
    title: string
    description: string
  }) => void
}

export function AddCardForm({ columns, onSubmit }: AddCardFormProps) {
  const [columnId, setColumnId] = useState(columns[0]?.id ?? '')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const isDisabled = columns.length === 0

  useEffect(() => {
    if (!columns.some((column) => column.id === columnId)) {
      setColumnId(columns[0]?.id ?? '')
    }
  }, [columnId, columns])

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const trimmedTitle = title.trim()
    const trimmedDescription = description.trim()

    if (!trimmedTitle || !columnId) {
      return
    }

    onSubmit({
      columnId,
      title: trimmedTitle,
      description: trimmedDescription,
    })

    setTitle('')
    setDescription('')
  }

  return (
    <form
      className="grid gap-3 rounded-2xl border border-white/10 bg-slate-950/50 p-4 lg:grid-cols-[1.1fr_1.6fr_auto]"
      onSubmit={handleSubmit}
    >
      <label className="flex flex-col gap-2 text-sm text-slate-300">
        Column
        <select
          className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400/50"
          disabled={isDisabled}
          onChange={(event) => setColumnId(event.target.value)}
          value={columnId}
        >
          {columns.length === 0 ? (
            <option value="">Create a column first</option>
          ) : (
            columns.map((column) => (
              <option key={column.id} value={column.id}>
                {column.title}
              </option>
            ))
          )}
        </select>
      </label>

      <div className="grid gap-3 sm:grid-cols-[1fr_1.2fr]">
        <label className="flex flex-col gap-2 text-sm text-slate-300">
          Card title
          <input
            className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/50"
            disabled={isDisabled}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={isDisabled ? 'Create a column first' : 'Add a card title'}
            value={title}
          />
        </label>

        <label className="flex flex-col gap-2 text-sm text-slate-300">
          Description
          <input
            className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/50"
            disabled={isDisabled}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Optional description"
            value={description}
          />
        </label>
      </div>

      <div className="flex items-end">
        <button
          className="w-full rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300"
          disabled={isDisabled}
          type="submit"
        >
          Add card
        </button>
      </div>
    </form>
  )
}
