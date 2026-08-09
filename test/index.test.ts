import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { afterEach, describe, expect, it, vi } from "vitest";
import piEventTimestamps, {
  ENTRY_TYPE,
  EVENT_NAME,
  type EventTimestampData,
  formatRfc3339,
  SCHEMA_VERSION,
} from "../src/index.js";

type EventHandler = (event: unknown, context: unknown) => void;
type EntryRenderer = (
  entry: { data?: unknown },
  options: unknown,
  theme: { fg: (color: string, text: string) => string },
) => { render: (width: number) => string[] } | undefined;

function setup() {
  const appendEntry = vi.fn();
  const registerEntryRenderer = vi.fn();
  const on = vi.fn();
  const sendMessage = vi.fn();

  piEventTimestamps({ appendEntry, registerEntryRenderer, on, sendMessage } as unknown as ExtensionAPI);

  return {
    appendEntry,
    on,
    sendMessage,
    renderer: registerEntryRenderer.mock.calls[0]?.[1] as EntryRenderer,
    agentSettled: on.mock.calls[0]?.[1] as EventHandler,
    registerEntryRenderer,
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("RFC 3339 formatting", () => {
  it("formats local date, time, seconds, and a positive UTC offset", () => {
    const timestamp = Date.parse("2026-08-09T17:42:08.987Z");

    expect(formatRfc3339(timestamp, 8 * 60)).toBe("2026-08-10T01:42:08+08:00");
  });

  it("formats negative non-hour UTC offsets", () => {
    const timestamp = Date.parse("2026-08-09T17:42:08Z");

    expect(formatRfc3339(timestamp, -(5 * 60 + 30))).toBe("2026-08-09T12:12:08-05:30");
  });
});

describe("pi event timestamps", () => {
  it("registers one durable renderer and the agent_settled hook", () => {
    const { on, registerEntryRenderer } = setup();

    expect(registerEntryRenderer).toHaveBeenCalledOnce();
    expect(registerEntryRenderer).toHaveBeenCalledWith(ENTRY_TYPE, expect.any(Function));
    expect(on).toHaveBeenCalledOnce();
    expect(on).toHaveBeenCalledWith(EVENT_NAME, expect.any(Function));
  });

  it("appends a versioned custom entry at the settlement time without model messages", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-09T17:42:08.987Z"));
    const { agentSettled, appendEntry, sendMessage } = setup();

    agentSettled({}, {});

    expect(appendEntry).toHaveBeenCalledOnce();
    expect(appendEntry).toHaveBeenCalledWith(ENTRY_TYPE, {
      schemaVersion: SCHEMA_VERSION,
      event: EVENT_NAME,
      occurredAt: formatRfc3339(Date.now()),
    } satisfies EventTimestampData);
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it("renders the stable event prefix and stored timestamp", () => {
    const { renderer } = setup();
    const data: EventTimestampData = {
      schemaVersion: SCHEMA_VERSION,
      event: EVENT_NAME,
      occurredAt: "2026-08-10T01:42:08+08:00",
    };
    const theme = { fg: vi.fn((_color: string, text: string) => `dim:${text}`) };

    const rendered = renderer({ data }, {}, theme);

    expect(theme.fg).toHaveBeenCalledWith(
      "dim",
      "[pi-event:agent_settled] at=2026-08-10T01:42:08+08:00",
    );
    expect(rendered?.render(200)[0]?.trimEnd()).toBe(
      "dim:[pi-event:agent_settled] at=2026-08-10T01:42:08+08:00",
    );
  });

  it("does not render malformed persisted entries", () => {
    const { renderer } = setup();
    const theme = { fg: vi.fn((_color: string, text: string) => text) };

    expect(renderer({ data: { event: EVENT_NAME } }, {}, theme)).toBeUndefined();
    expect(theme.fg).not.toHaveBeenCalled();
  });
});
