import { z } from "zod";
export type RequestAI = { system: string; data: string };
export type Adapter = (key: string, input: RequestAI) => Promise<string>;
export class ProviderError extends Error {
  constructor(readonly status: number) {
    super("AI service unavailable");
  }
}
export async function post(
  url: string,
  headers: Record<string, string>,
  body: unknown,
): Promise<unknown> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    redirect: "error",
    signal: AbortSignal.timeout(4500),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new ProviderError(response.status);
  }
  return response.json();
}
export const completion =
  (url: string, model: string): Adapter =>
  async (key, { system, data }) => {
    const result = await post(
      url,
      { Authorization: "Bearer " + key },
      {
        model,
        temperature: 0,
        max_tokens: 512,
        messages: [
          { role: "system", content: system },
          { role: "user", content: data },
        ],
      },
    );
    return z
      .object({
        choices: z.array(
          z.object({ message: z.object({ content: z.string().max(4096) }) }),
        ),
      })
      .parse(result).choices[0]!.message.content;
  };
