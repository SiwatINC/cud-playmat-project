import { NextResponse } from "next/server";
import { mqttService } from "@/lib/server/services/mqtt";
import "@/lib/server/init"; // Ensure services are initialized

export async function GET() {
  return NextResponse.json({
    status: "ok",
    mqtt: mqttService.isConnected(),
  });
}
