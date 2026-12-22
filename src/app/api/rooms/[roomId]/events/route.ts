import { RoomError, subscribeToRoom } from "@/lib/roomStore";

export async function GET(
  req: Request,
  context: { params: Promise<{ roomId: string }> }
) {
  const { roomId } = await context.params;
  const url = new URL(req.url);
  const playerId = url.searchParams.get("playerId") ?? "";
  const token = url.searchParams.get("token") ?? "";

  if (!playerId || !token) {
    return new Response(JSON.stringify({ error: "Missing player credentials." }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    start(controller) {
      const send = (chunk: string) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          // Stream closed
        }
      };

      try {
        unsubscribe = subscribeToRoom(roomId, playerId, token, (snapshot) => {
          send(`data: ${JSON.stringify(snapshot)}\n\n`);
        });
      } catch (err) {
        const message = err instanceof RoomError ? err.message : "Room unavailable.";
        send(`event: room_error\ndata: ${JSON.stringify({ error: message })}\n\n`);
        controller.close();
        return;
      }

      heartbeat = setInterval(() => {
        send(": ping\n\n");
      }, 15000);

      req.signal.addEventListener("abort", () => {
        if (heartbeat) clearInterval(heartbeat);
        unsubscribe?.();
        try {
          controller.close();
        } catch {
          // Already closed
        }
      });
    },
    cancel() {
      if (heartbeat) clearInterval(heartbeat);
      unsubscribe?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
