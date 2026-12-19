import { expect, it, vi, afterEach } from "vitest";
import { configuredAI, KeyManager } from "../ai/keyManager.js";
import { ProviderError } from "../ai/providers/common.js";
import { parseEnv } from "../config/env.js";
const input = { system: "test", data: "{}" };
afterEach(() => {
  vi.unstubAllGlobals();
});
it.each([429, 500, 503])(
  "isolates failed key after %i and retries after cooldown",
  async (status) => {
    let t = 1;
    const calls: string[] = [];
    const manager = new KeyManager(
      [
        {
          keys: ["a", "b"],
          run: async (k) => {
            calls.push(k);
            if (k === "a" && t < 60000) throw new ProviderError(status);
            return "ok";
          },
        },
      ],
      10,
      () => t,
    );
    expect(await manager.request(input)).toBe("ok");
    await manager.request(input);
    expect(calls).toEqual(["a", "b", "b"]);
    t += 60001;
    await manager.request(input);
    expect(calls.at(-1)).toBe("a");
  },
);
it("falls through providers, counts failed attempts and resets hourly", async () => {
  let t = 0;
  const run = vi.fn(async () => {
    throw new ProviderError(429);
  });
  const manager = new KeyManager(
    [
      { keys: ["a"], run },
      { keys: ["b"], run: async () => "second" },
    ],
    2,
    () => t,
  );
  expect(await manager.request(input)).toBe("second");
  expect(await manager.request(input)).toBeNull();
  t = 3600001;
  expect(await manager.request(input)).toBe("second");
  expect(run).toHaveBeenCalledTimes(2);
});
it("returns null on exhaustion and when unconfigured", async () => {
  expect(await new KeyManager([]).request(input)).toBeNull();
  expect(
    await new KeyManager([
      {
        keys: ["a"],
        run: async () => {
          throw Error();
        },
      },
    ]).request(input),
  ).toBeNull();
});
it("rotates healthy keys", async () => {
  const m = new KeyManager([
    { keys: ["first", "second"], run: async (k) => k },
  ]);
  expect(await Promise.all([m.request(input), m.request(input)])).toEqual([
    "first",
    "second",
  ]);
});
it("exercises all five adapter formats using mocked HTTP responses", async () => {
  const calls: string[] = [];
  vi.stubGlobal("fetch", async (url: string, opts: RequestInit) => {
    calls.push(new URL(url).hostname);
    expect(url).not.toContain("mock-key");
    expect(JSON.stringify(opts.headers)).toContain("mock-key");
    if (calls.length < 5) return new Response("", { status: 503 });
    return Response.json({ choices: [{ message: { content: "ok" } }] });
  });
  const cfg = parseEnv({
    GEMINI_API_KEYS: "mock-key",
    GEMINI_MODEL: "test",
    CLOUDFLARE_ACCOUNT_ID: "a".repeat(32),
    CLOUDFLARE_API_KEYS: "mock-key",
    CLOUDFLARE_MODEL: "test",
    OPENROUTER_API_KEYS: "mock-key",
    OPENROUTER_MODEL: "test",
    NVIDIA_API_KEYS: "mock-key",
    NVIDIA_NIM_MODEL: "test",
    GPT_OSS_API_KEYS: "mock-key",
  });
  expect(await configuredAI(cfg).request(input)).toBe("ok");
  expect(calls).toEqual([
    "generativelanguage.googleapis.com",
    "openrouter.ai",
    "api.cloudflare.com",
    "integrate.api.nvidia.com",
    "api.groq.com",
  ]);
  vi.stubGlobal("fetch", async () =>
    Response.json({
      candidates: [{ content: { parts: [{ text: "gemini" }] } }],
    }),
  );
  expect(await configuredAI(cfg).request(input)).toBe("gemini");
});
