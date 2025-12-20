import { NextRequest, NextResponse } from "next/server";
import { deviceTracker } from "@/lib/server/services/deviceTracker";
import "@/lib/server/init"; // Ensure services are initialized

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ deviceId: string }> }
) {
  const { deviceId } = await params;
  const status = deviceTracker.getStatus(deviceId);
  return NextResponse.json(status);
}
