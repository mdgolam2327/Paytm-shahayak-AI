import { z } from "zod";
import { post, type Adapter } from "./common.js";
export function gemini(model: string): Adapter {
  return async (key, { system, data }) => {
    const r = await post(
      "https://generativelanguage.googleapis.com/v1beta/models/" +
        encodeURIComponent(model) +
        ":generateContent",
      { "x-goog-api-key": key },
      {
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: data }] }],
        generationConfig: {
          temperature: 0,
          maxOutputTokens: 1024,
          responseMimeType: "application/json",
        },
      },
    );
    return z
      .object({
        candidates: z.array(
          z.object({
            content: z.object({
              parts: z.array(z.object({ text: z.string().max(4096) })),
            }),
          }),
        ),
      })
      .parse(r)
      .candidates[0]!.content.parts.at(-1)!.text;
  };
}
