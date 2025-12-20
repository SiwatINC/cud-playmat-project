import { NextRequest, NextResponse } from "next/server";
import { shadowStore } from "@/lib/server/services/shadowStore";
import "@/lib/server/init"; // Ensure services are initialized

export async function GET() {
  const data = await shadowStore.getAll();
  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    await shadowStore.updateAll(body.data);
    return NextResponse.json({ status: "ok" });
  } catch (error) {
    console.error("[API] Shadow update error:", error);
    return NextResponse.json(
      { status: "error", message: "Internal server error" },
      { status: 500 }
    );
  }
}
