import { afterEach, describe, expect, it, vi } from "vitest";
import { telegramTargetsForStation } from "../src/supabase.js";

const cfg = { url: "https://test.supabase.co", serviceKey: "test-key" };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("telegramTargetsForStation", () => {
  it("returns [] and makes one query when no subscriptions exist", async () => {
    const fetchMock = vi.fn(async () => jsonResponse([]));
    vi.stubGlobal("fetch", fetchMock);

    const targets = await telegramTargetsForStation(cfg, "KEL:26296");

    expect(targets).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = String(fetchMock.mock.calls[0]![0]);
    expect(url).toContain("/rest/v1/subscriptions?select=user_id");
    expect(url).toContain("station_key=eq.KEL%3A26296");
    expect(url).toContain("channel=eq.telegram");
  });

  it("fetches telegram_links by user_id list in a second query", async () => {
    const fetchMock = vi.fn(async (url: string | URL) => {
      const s = String(url);
      if (s.includes("subscriptions")) {
        return jsonResponse([{ user_id: "u-1" }, { user_id: "u-2" }]);
      }
      if (s.includes("telegram_links")) {
        return jsonResponse([
          { user_id: "u-1", chat_id: 111 },
          { user_id: "u-2", chat_id: 222 },
        ]);
      }
      throw new Error(`unexpected url: ${s}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const targets = await telegramTargetsForStation(cfg, "KEL:26296");

    expect(targets).toEqual([
      { userId: "u-1", chatId: 111 },
      { userId: "u-2", chatId: 222 },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[1]![0])).toContain(
      "telegram_links?select=user_id,chat_id&user_id=in.(u-1,u-2)",
    );
  });

  it("skips subscribed users that have no telegram link", async () => {
    const fetchMock = vi.fn(async (url: string | URL) => {
      const s = String(url);
      if (s.includes("subscriptions")) {
        return jsonResponse([{ user_id: "u-1" }, { user_id: "u-2" }]);
      }
      return jsonResponse([{ user_id: "u-1", chat_id: 111 }]);
    });
    vi.stubGlobal("fetch", fetchMock);

    const targets = await telegramTargetsForStation(cfg, "KEL:26296");
    expect(targets).toEqual([{ userId: "u-1", chatId: 111 }]);
  });

  it("includes the response body in the error", async () => {
    const fetchMock = vi.fn(
      async () => new Response('{"message":"boom"}', { status: 400 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      telegramTargetsForStation(cfg, "KEL:26296"),
    ).rejects.toThrow('subscriptions GET HTTP 400: {"message":"boom"}');
  });
});
