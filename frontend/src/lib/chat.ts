import type { Draft } from "@/types";

export type ChatMessage = { role: "user" | "assistant"; content: string };
type Event =
  | { name: "tool"; data: { name: string } }
  | { name: "status" | "error"; data: { message: string } }
  | { name: "answer"; data: { text: string } }
  | {
      name: "action";
      data:
        | { type: "navigate"; target: string }
        | ({ type: "draft" } & Pick<Draft, "title" | "body" | "tags">);
    };

// Match the server's limits in UTF-8 bytes. Keep complete turns in context
// and leave stopped or failed questions visible only in the local transcript.
export function conversation(messages: ChatMessage[]) {
  const encoder = new TextEncoder();
  let budget = 32000;
  const kept: ChatMessage[] = [];
  for (let i = messages.length - 1; i >= 0 && kept.length < 9; i--) {
    const item = messages[i];
    const expected = kept.length % 2 === 0 ? "user" : "assistant";
    if (item.role !== expected) continue;
    const bytes = encoder.encode(item.content).length;
    if (bytes > 12000 || bytes > budget) break;
    budget -= bytes;
    kept.unshift(item);
  }
  if (kept[0]?.role === "assistant") kept.shift();
  return kept;
}

export async function* readEvents(response: Response): AsyncGenerator<Event> {
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error || "暂时连不上小潘，请稍后再试");
  }
  if (
    !response.body ||
    !response.headers.get("content-type")?.includes("text/event-stream")
  )
    throw new Error("暂时无法接收回复，请重新发送");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let answered = false;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer = (buffer + value).replace(/\r\n/g, "\n");
      let boundary: number;
      while ((boundary = buffer.indexOf("\n\n")) >= 0) {
        const fields = buffer.slice(0, boundary).split("\n");
        buffer = buffer.slice(boundary + 2);
        const name = fields
          .find((l) => l.startsWith("event:"))
          ?.slice(6)
          .trim();
        const payload = fields.find((l) => l.startsWith("data:"))?.slice(5);
        if (
          !name ||
          !payload ||
          !["status", "error", "action", "tool", "answer"].includes(name)
        )
          continue;
        const event = { name, data: JSON.parse(payload) } as Event;
        if (event.name === "answer") answered = true;
        yield event;
      }
    }
    if (!answered) throw new Error("连接中断，没能收到完整回复，请重试");
  } finally {
    await reader.cancel().catch(() => {});
  }
}
