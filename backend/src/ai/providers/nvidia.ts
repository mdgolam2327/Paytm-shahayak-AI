import { completion } from "./common.js";
export const nvidia = (model: string) =>
  completion("https://integrate.api.nvidia.com/v1/chat/completions", model);
