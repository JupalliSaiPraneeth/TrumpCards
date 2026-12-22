import { NextResponse } from "next/server";
import { performRoomAction, RoomError } from "@/lib/roomStore";
import type { RoomActionPayload } from "@/types/room";

export async function POST(
  req: Request,
  context: { params: Promise<{ roomId: string }> }
) {
  try {
    const { roomId } = await context.params;
    const body = (await req.json().catch(() => ({}))) as {
      playerId?: string;
      token?: string;
    } & RoomActionPayload;

    if (!body.action) {
      return NextResponse.json({ error: "Missing action." }, { status: 400 });
    }

    const snapshot = await performRoomAction(
      roomId,
      body.playerId ?? "",
      body.token ?? "",
      body
    );
    return NextResponse.json({ snapshot }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof RoomError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Action failed." }, { status: 500 });
  }
}
