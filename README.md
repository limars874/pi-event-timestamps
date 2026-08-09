# pi-event-timestamps

A small [Pi](https://github.com/earendil-works/pi) extension that persists machine-searchable timestamps for selected lifecycle events without adding them to model context.

The initial release records only `agent_settled`, which Pi emits after the agent has fully settled and no automatic retry, compaction, or queued continuation remains.

## Display

Each completed run adds a dim line below the final assistant response:

```text
[pi-event:agent_settled] at=2026-08-10T01:42:08+08:00
```

The timestamp uses RFC 3339 with local date, seconds, and an explicit UTC offset. Milliseconds and ambiguous time-zone abbreviations are omitted.

## Persistence

The extension stores a TUI-only custom session entry:

```json
{
  "customType": "pi-event-timestamps/agent-settled",
  "data": {
    "schemaVersion": 1,
    "event": "agent_settled",
    "occurredAt": "2026-08-10T01:42:08+08:00"
  }
}
```

Custom entries survive `/reload` and `/resume`, but Pi excludes them from model context. If the extension is disabled, the entries remain in the session and become visible again when the renderer is restored.

Search all Pi sessions with:

```bash
rg -F 'pi-event-timestamps/agent-settled' ~/.pi/agent/sessions
```

## Install

Pin a reviewed commit so package updates cannot move the checkout:

```bash
pi install git:github.com/limars874/pi-event-timestamps@<commit-sha>
```

Pi records the package in `~/.pi/agent/settings.json` and clones it under `~/.pi/agent/git/github.com/limars874/pi-event-timestamps`.

## Development

```bash
npm install
npm run lint
npm run typecheck
npm test
npm run build
```

## License

MIT
