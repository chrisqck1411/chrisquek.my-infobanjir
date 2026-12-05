import { afterEach, describe, expect, it, vi } from "vitest";
import { consumeLinkToken } from "../src/supabase.js";
import { parseStartToken, MSG_LINKED, MSG_HELP } from "../src/telegram.js";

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

describe("parseStartToken", () => {
  it("extracts the token from /start", () => {
    expect(parseStartToken("/start abc123")).toBe("abc123");
    expect(parseStartToken("/start KEL-xyz_789")).toBe("KEL-xyz_789");
  });

  it("returns null for bare /start or other text", () => {
    expect(parseStartToken("/start")).toBeNull();
    expect(parseStartToken("/startgroup abc")).toBeNull();
    expect(parseStartToken("hello")).toBeNull();
  });
});

describe("bot messages", () => {
  it("are BM and reference the portal", () => {
    expect(MSG_LINKED).toContain("dipautkan");
    expect(MSG_HELP).toContain("infobanjir.chrisquek.my");
  });
});

describe("consumeLinkToken", () => {
  it("links the chat, deletes the token, returns the user", async () => {
    const calls: string[] = [];
    const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
      const s = String(url);
      calls.push(`${init?.method ?? "GET"} ${s}`);
      if (s.includes("telegram_link_tokens?token=eq.good")) {
        return jsonResponse([
          { user_id: "u-1", created_at: new Date().toISOString() },
        ]);
      }
      return jsonResponse([]);
    });
    vi.stubGlobal("fetch", fetchMock);

    const userId = await consumeLinkToken(cfg, "good", 111, Date.now());
    expect(userId).toBe("u-1");
    expect(calls.some((c) => c.startsWith("POST"))).toBe(true);
    expect(calls.some((c) => c.startsWith("DELETE"))).toBe(true);
  });

  it("returns null for an unknown token", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse([])),
    );
    expect(await consumeLinkToken(cfg, "nope", 111, Date.now())).toBeNull();
  });

  it("rejects and cleans up an expired token", async () => {
    const calls: string[] = [];
    const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
      const s = String(url);
      calls.push(`${init?.method ?? "GET"} ${s}`);
      if (s.includes("telegram_link_tokens?token=eq.old")) {
        return jsonResponse([
          {
            user_id: "u-1",
            created_at: new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString(),
          },
        ]);
      }
      return jsonResponse([]);
    });
    vi.stubGlobal("fetch", fetchMock);

    expect(await consumeLinkToken(cfg, "old", 111, Date.now())).toBeNull();
    // Expired token is deleted, but no link POST happens.
    expect(calls.some((c) => c.startsWith("DELETE"))).toBe(true);
    expect(calls.some((c) => c.startsWith("POST"))).toBe(false);
  });
});
