import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Text } from "@earendil-works/pi-tui";

export const EVENT_NAME = "agent_settled" as const;
export const ENTRY_TYPE = `pi-event-timestamps/${EVENT_NAME}` as const;
export const SCHEMA_VERSION = 1 as const;

export interface EventTimestampData {
  schemaVersion: typeof SCHEMA_VERSION;
  event: typeof EVENT_NAME;
  occurredAt: string;
}

function pad(value: number, width = 2): string {
  return String(value).padStart(width, "0");
}

export function formatRfc3339(
  timestamp: number,
  offsetMinutes = -new Date(timestamp).getTimezoneOffset(),
): string {
  if (!Number.isFinite(timestamp)) throw new RangeError("timestamp must be finite");
  if (!Number.isInteger(offsetMinutes)) throw new RangeError("offsetMinutes must be an integer");

  const shifted = new Date(timestamp + offsetMinutes * 60_000);
  const date = [
    pad(shifted.getUTCFullYear(), 4),
    pad(shifted.getUTCMonth() + 1),
    pad(shifted.getUTCDate()),
  ].join("-");
  const time = [
    pad(shifted.getUTCHours()),
    pad(shifted.getUTCMinutes()),
    pad(shifted.getUTCSeconds()),
  ].join(":");
  const sign = offsetMinutes < 0 ? "-" : "+";
  const absoluteOffset = Math.abs(offsetMinutes);
  const offset = `${sign}${pad(Math.floor(absoluteOffset / 60))}:${pad(absoluteOffset % 60)}`;

  return `${date}T${time}${offset}`;
}

function isEventTimestampData(data: unknown): data is EventTimestampData {
  if (!data || typeof data !== "object") return false;
  const candidate = data as Partial<EventTimestampData>;
  return (
    candidate.schemaVersion === SCHEMA_VERSION &&
    candidate.event === EVENT_NAME &&
    typeof candidate.occurredAt === "string"
  );
}

export default function piEventTimestamps(pi: ExtensionAPI): void {
  pi.registerEntryRenderer<EventTimestampData>(ENTRY_TYPE, (entry, _options, theme) => {
    if (!isEventTimestampData(entry.data)) return undefined;
    const label = `[pi-event:${entry.data.event}] at=${entry.data.occurredAt}`;
    return new Text(theme.fg("dim", label), 0, 0);
  });

  pi.on("agent_settled", () => {
    pi.appendEntry<EventTimestampData>(ENTRY_TYPE, {
      schemaVersion: SCHEMA_VERSION,
      event: EVENT_NAME,
      occurredAt: formatRfc3339(Date.now()),
    });
  });
}
