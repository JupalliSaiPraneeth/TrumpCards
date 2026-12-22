import { NextResponse } from "next/server";
import { getRoomSnapshot, RoomError } from "@/lib/roomStore";

export async function GET(
  req: Request,
  context: { params: Promise<{ roomId: string }> }
) {
  try {
    const { roomId } = await context.params;
    const url = new URL(req.url);
    const playerId = url.searchParams.get("playerId") ?? "";
    const token = url.searchParams.get("token") ?? "";
    const sinceParam = url.searchParams.get("since");
    const since = sinceParam ? Number(sinceParam) : NaN;

    if (!playerId || !token) {
      return NextResponse.json(
        { error: "Missing player credentials." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    const snapshot = await getRoomSnapshot(roomId, playerId, token);

    if (Number.isFinite(since) && since === snapshot.version) {
      return NextResponse.json(
        { unchanged: true, version: snapshot.version, storageMode: snapshot.storageMode },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      { snapshot },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof RoomError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.status, headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json(
      { error: "Failed to fetch room." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
