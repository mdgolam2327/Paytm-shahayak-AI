import { completion } from "./common.js";
export const cloudflare = (account: string, model: string) =>
  completion(
    "https://api.cloudflare.com/client/v4/accounts/" +
      account +
      "/ai/v1/chat/completions",
    model,
  );
