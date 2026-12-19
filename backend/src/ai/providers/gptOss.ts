import { completion } from "./common.js";
export const gptOss = (model: string) =>
  completion(
    "https://api.groq.com/openai/v1/chat/completions",
    model || "openai/gpt-oss-20b",
  );
