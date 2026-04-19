# Collaborative CRDT Kanban Board

This project is a local-first collaborative Kanban board demo built with React, TypeScript, and Yjs.

It demonstrates how to build a small real-time app where multiple browser windows can:

- join the same board room
- create, edit, delete, and move cards
- see updates live through websocket sync
- recover local state from IndexedDB after refresh
- observe lightweight presence and editing indicators

## What This Project Does

The frontend stores the board itself in Yjs shared types. That means the board content is represented as a CRDT document instead of ordinary client state.

The app uses:

- `Yjs` for the shared board document
- `y-websocket` for real-time sync between connected clients
- `y-indexeddb` for browser-side offline persistence
- Yjs awareness for ephemeral presence data such as who is in the room and which card they are viewing or editing

The sync server is intentionally thin. It only relays Yjs updates between clients and keeps room data in memory while the server is running.

## Stack

- Frontend: React + TypeScript + Vite
- Styling: Tailwind CSS
- CRDT engine: Yjs
- Sync: y-websocket
- Offline persistence: y-indexeddb
- Drag and drop: dnd-kit
- Sync server: Node.js + ws

## Repo Layout

```text
apps/
  web/          React frontend
  sync-server/  Local y-websocket server
docs/
  architecture.md
  demo-guide.md
```

## How To Run It

Install dependencies once from the repo root:

```bash
npm install
```

Start the sync server in one terminal:

```bash
npm run dev --workspace @crdt-kanban/sync-server
```

Start the frontend in a second terminal:

```bash
npm run dev --workspace @crdt-kanban/web
```

Typical local endpoints:

- frontend: `http://127.0.0.1:5173`
- websocket sync server: `ws://127.0.0.1:1234`
- sync server health endpoint: `http://127.0.0.1:1234/health`

## Running A Shared Room

Open the same room in two browser windows, for example:

```text
http://127.0.0.1:5173/?room=demo-room
```

Then verify:

1. Add a card in one window.
2. Confirm it appears in the second window.
3. Move it in the second window.
4. Confirm the first window updates live.
5. Open the card editor and observe presence / editing indicators.

## Persistence Behavior

Persisted locally in the browser:

- board document through IndexedDB
- local temporary user identity for presence display

Only stored in memory on the sync server:

- active room state while the server process is running
- websocket connections
- awareness / presence state

That means browser refreshes recover well, but restarting the sync server clears its in-memory room state unless clients still have local IndexedDB copies to reshare.

## Useful Commands

Run frontend tests:

```bash
npm run test --workspace @crdt-kanban/web
```

Build the frontend:

```bash
npm run build --workspace @crdt-kanban/web
```

Check the sync server health endpoint:

```bash
curl http://127.0.0.1:1234/health
```

## Notes

- No database in v1
- No authentication in v1
- No Docker in v1
- The sync server does not contain board-specific business logic
- Presence is ephemeral and not stored as board history
