import { NextResponse } from "next/server";
import { deviceTracker } from "@/lib/server/services/deviceTracker";
import "@/lib/server/init"; // Ensure services are initialized

export async function GET() {
  const statuses = deviceTracker.getAllStatuses();
  return NextResponse.json({ devices: statuses });
}
