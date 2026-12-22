import { NextResponse } from "next/server";
import { RoomError, startRoomGame } from "@/lib/roomStore";

export async function POST(
  req: Request,
  context: { params: Promise<{ roomId: string }> }
) {
  try {
    const { roomId } = await context.params;
    const body = (await req.json().catch(() => ({}))) as {
      playerId?: string;
      token?: string;
    };
    const snapshot = await startRoomGame(roomId, body.playerId ?? "", body.token ?? "");
    return NextResponse.json({ snapshot }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof RoomError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to start game." }, { status: 500 });
  }
}
