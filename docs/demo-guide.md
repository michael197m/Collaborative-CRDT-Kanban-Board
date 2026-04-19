# Demo Guide

## Two-Tab Collaboration Flow

1. Start the sync server:

   ```bash
   npm run dev --workspace @crdt-kanban/sync-server
   ```

2. Start the frontend:

   ```bash
   npm run dev --workspace @crdt-kanban/web
   ```

3. Open the same room in two tabs:

   ```text
   http://127.0.0.1:5173/?room=demo-room
   ```

4. In tab A:
   Create a new card in `Backlog`.

5. In tab B:
   Drag the card to `In Progress`.

6. In tab A:
   Open the editor for that card and change the description.

7. Observe:
   Presence updates, editing indicators, and synchronized board state across both tabs.

## Offline / Reconnect Flow

1. With both tabs open in the same room, stop the sync server or disconnect one tab.
2. Make edits in the disconnected tab.
3. Make different edits in the connected tab if available.
4. Restore the connection or restart the sync server.
5. Verify the board converges after reconnect.

## Expected v1 Behavior

- Board content persists in browser IndexedDB.
- Presence is ephemeral and disappears when tabs close.
- Sync server room state is in memory only and resets when the server stops.
