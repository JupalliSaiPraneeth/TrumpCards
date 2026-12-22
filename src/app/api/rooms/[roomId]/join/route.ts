import { NextResponse } from "next/server";
import { joinRoom, RoomError } from "@/lib/roomStore";

export async function POST(
  req: Request,
  context: { params: Promise<{ roomId: string }> }
) {
  try {
    const { roomId } = await context.params;
    const body = (await req.json().catch(() => ({}))) as { name?: string };
    const result = joinRoom(roomId, typeof body.name === "string" ? body.name : "");
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof RoomError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to join room." }, { status: 500 });
  }
}
