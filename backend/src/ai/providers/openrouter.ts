import { completion } from "./common.js";
export const openrouter = (model: string) =>
  completion("https://openrouter.ai/api/v1/chat/completions", model);
