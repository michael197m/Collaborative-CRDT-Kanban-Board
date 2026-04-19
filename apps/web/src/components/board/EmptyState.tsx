interface EmptyStateProps {
  label: string
  hint?: string
}

export function EmptyState({ label, hint }: EmptyStateProps) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-slate-950/35 p-4 text-center">
      <p className="text-sm font-medium text-slate-300">{label}</p>
      {hint ? <p className="mt-2 text-xs text-slate-500">{hint}</p> : null}
    </div>
  )
}
