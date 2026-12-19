import { env } from "../config/env.js";
import {
  ProviderError,
  type Adapter,
  type RequestAI,
} from "./providers/common.js";
import { cloudflare } from "./providers/cloudflare.js";
import { gemini } from "./providers/gemini.js";
import { gptOss } from "./providers/gptOss.js";
import { nvidia } from "./providers/nvidia.js";
import { openrouter } from "./providers/openrouter.js";
type Pool = { keys: string[]; run: Adapter };
export class KeyManager {
  private attempts: number[] = [];
  private groups;
  constructor(
    pools: Pool[],
    private limit = 100,
    private now: () => number = Date.now,
  ) {
    this.groups = pools.map(({ keys, run }) => ({
      run,
      cursor: 0,
      slots: keys.map((key) => ({ key, until: 0 })),
    }));
  }
  async request(input: RequestAI): Promise<string | null> {
    const start = this.now();
    for (const group of this.groups) {
      const { slots, cursor } = group;
      for (let i = 0; i < slots.length; i++) {
        const idx = (cursor + i) % slots.length;
        const slot = slots[idx]!;
        const t = this.now();
        if (slot.until > t) continue;
        this.attempts = this.attempts.filter((a) => a > t - 3600000);
        if (this.attempts.length >= this.limit || t - start >= 10000)
          return null;
        this.attempts.push(t);
        group.cursor = (idx + 1) % slots.length;
        try {
          return await group.run(slot.key, input);
        } catch (err) {
          const status = err instanceof ProviderError ? err.status : 503;
          slot.until =
            this.now() + (status === 429 || status >= 500 ? 60000 : 300000);
        }
      }
    }
    return null;
  }
}
export function configuredAI(c: typeof env) {
  const pools = {
    gemini: {
      keys: c.GEMINI_MODEL ? c.GEMINI_API_KEYS : [],
      run: gemini(c.GEMINI_MODEL),
    },
    openrouter: {
      keys: c.OPENROUTER_MODEL ? c.OPENROUTER_API_KEYS : [],
      run: openrouter(c.OPENROUTER_MODEL),
    },
    cloudflare: {
      keys:
        c.CLOUDFLARE_ACCOUNT_ID && c.CLOUDFLARE_MODEL
          ? c.CLOUDFLARE_API_KEYS
          : [],
      run: cloudflare(c.CLOUDFLARE_ACCOUNT_ID, c.CLOUDFLARE_MODEL),
    },
    nvidia: {
      keys: c.NVIDIA_NIM_MODEL ? c.NVIDIA_API_KEYS : [],
      run: nvidia(c.NVIDIA_NIM_MODEL),
    },
    gpt_oss: { keys: c.GPT_OSS_API_KEYS, run: gptOss(c.GPT_OSS_MODEL) },
  };
  return new KeyManager(
    c.AI_PROVIDER_ORDER.map((p) => pools[p]),
    c.AI_MAX_REQUESTS_PER_HOUR,
  );
}
