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
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;
  let aborted = false;

  const stream = new ReadableStream({
    async start(controller) {
      const send = (chunk: string) => {
        if (aborted) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          // Stream closed
        }
      };

      const cleanup = () => {
        aborted = true;
        if (heartbeat) {
          clearInterval(heartbeat);
          heartbeat = null;
        }
        unsubscribe?.();
        unsubscribe = null;
      };

      req.signal.addEventListener("abort", () => {
        cleanup();
        try {
          controller.close();
        } catch {
          // Already closed
        }
      });

      try {
        unsubscribe = await subscribeToRoom(roomId, playerId, token, (snapshot) => {
          send(`data: ${JSON.stringify(snapshot)}\n\n`);
        });
      } catch (err) {
        const message = err instanceof RoomError ? err.message : "Room unavailable.";
        const status = err instanceof RoomError ? err.status : 500;
        send(`event: room_error\ndata: ${JSON.stringify({ error: message, status })}\n\n`);
        cleanup();
        try {
          controller.close();
        } catch {
          // Already closed
        }
        return;
      }

      if (aborted) {
        cleanup();
        return;
      }

      heartbeat = setInterval(() => {
        send(": ping\n\n");
      }, 15000);
    },
    cancel() {
      aborted = true;
      if (heartbeat) {
        clearInterval(heartbeat);
        heartbeat = null;
      }
      unsubscribe?.();
      unsubscribe = null;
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
