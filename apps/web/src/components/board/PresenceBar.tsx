import { useEffect, useState } from 'react'

import type { LocalUserIdentity, PresenceState } from '../../lib/board/types'

interface PresenceBarProps {
  localIdentity: LocalUserIdentity
  presence: PresenceState[]
  onIdentityChange: (identity: LocalUserIdentity) => void
}

export function PresenceBar({
  localIdentity,
  presence,
  onIdentityChange,
}: PresenceBarProps) {
  const [draftName, setDraftName] = useState(localIdentity.name)
  const [draftColor, setDraftColor] = useState(localIdentity.color)
  const otherUsers = presence.filter((entry) => !entry.isCurrentUser)

  useEffect(() => {
    setDraftName(localIdentity.name)
    setDraftColor(localIdentity.color)
  }, [localIdentity.color, localIdentity.name])

  return (
    <div
      className="rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3"
      onClick={(event) => event.stopPropagation()}
    >
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
        Presence
      </p>
      <div className="mt-3 flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2">
            {presence.map((user) => (
              <div
                key={`${user.clientId}-${user.userId}`}
                aria-label={user.name}
                className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-slate-950 text-xs font-semibold text-slate-950"
                style={{ backgroundColor: user.color }}
                title={user.name}
              >
                {user.name.slice(0, 1)}
              </div>
            ))}
          </div>
          <p className="text-sm text-slate-300">
            {otherUsers.length === 0
              ? 'Only you are here right now.'
              : `${otherUsers.length} collaborator${otherUsers.length === 1 ? '' : 's'} online.`}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
          <label className="flex flex-col gap-2 text-sm text-slate-300">
            Display name
            <input
              className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none transition focus:border-cyan-400/50"
              onChange={(event) => setDraftName(event.target.value)}
              onBlur={() =>
                onIdentityChange({
                  ...localIdentity,
                  name: draftName.trim() || localIdentity.name,
                  color: draftColor,
                })
              }
              value={draftName}
            />
          </label>

          <label className="flex flex-col gap-2 text-sm text-slate-300">
            Color
            <input
              className="h-11 w-full rounded-xl border border-white/10 bg-slate-900 p-1"
              onChange={(event) => {
                const color = event.target.value
                setDraftColor(color)
                onIdentityChange({
                  ...localIdentity,
                  name: draftName.trim() || localIdentity.name,
                  color,
                })
              }}
              type="color"
              value={draftColor}
            />
          </label>

          <div className="flex flex-col gap-2 text-sm text-slate-300">
            <span>Active</span>
            <div className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-slate-200">
              {presence.length}
            </div>
          </div>
        </div>

        {otherUsers.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {otherUsers.map((user) => (
              <div
                key={`${user.clientId}-${user.userId}`}
                className="rounded-full border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-slate-200"
              >
                <span
                  className="mr-2 inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: user.color }}
                />
                {user.name}
                {` ${user.activity}`}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}
