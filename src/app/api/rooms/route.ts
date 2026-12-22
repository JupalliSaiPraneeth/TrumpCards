import { NextResponse } from "next/server";
import { createRoom, RoomError } from "@/lib/roomStore";

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { name?: string };
    const result = await createRoom(typeof body.name === "string" ? body.name : "");
    return NextResponse.json(result, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    if (err instanceof RoomError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create room." }, { status: 500 });
  }
}
