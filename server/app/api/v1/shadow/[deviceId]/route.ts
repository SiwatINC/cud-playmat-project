import { NextRequest, NextResponse } from "next/server";
import { shadowStore } from "@/lib/server/services/shadowStore";
import "@/lib/server/init"; // Ensure services are initialized

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ deviceId: string }> }
) {
  const { deviceId } = await params;
  const data = await shadowStore.get(deviceId);
  return NextResponse.json({ data });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ deviceId: string }> }
) {
  try {
    const { deviceId } = await params;
    const body = await request.json();
    await shadowStore.update(deviceId, body.data);
    return NextResponse.json({ status: "ok" });
  } catch (error) {
    console.error("[API] Shadow update error:", error);
    return NextResponse.json(
      { status: "error", message: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ deviceId: string }> }
) {
  try {
    const { deviceId } = await params;
    await shadowStore.delete(deviceId);
    return NextResponse.json({ status: "ok" });
  } catch (error) {
    console.error("[API] Shadow delete error:", error);
    return NextResponse.json(
      { status: "error", message: "Internal server error" },
      { status: 500 }
    );
  }
}
