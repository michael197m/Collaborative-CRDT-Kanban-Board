import { useState } from 'react'

interface AddColumnFormProps {
  onSubmit: (input: { title: string }) => void
}

export function AddColumnForm({ onSubmit }: AddColumnFormProps) {
  const [title, setTitle] = useState('')

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const trimmedTitle = title.trim()

    if (!trimmedTitle) {
      return
    }

    onSubmit({ title: trimmedTitle })
    setTitle('')
  }

  return (
    <form
      className="grid gap-3 rounded-2xl border border-white/10 bg-slate-950/50 p-4 sm:grid-cols-[1fr_auto]"
      onSubmit={handleSubmit}
    >
      <label className="flex flex-col gap-2 text-sm text-slate-300">
        New column
        <input
          className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/50"
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Add a column title"
          value={title}
        />
      </label>

      <div className="flex items-end">
        <button
          className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-cyan-300/40 hover:text-cyan-200"
          type="submit"
        >
          Create column
        </button>
      </div>
    </form>
  )
}
