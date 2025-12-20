import { NextRequest, NextResponse } from "next/server";
import { mqttService } from "@/lib/server/services/mqtt";
import { config } from "@/lib/server/config";
import "@/lib/server/init"; // Ensure services are initialized

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ deviceId: string }> }
) {
  try {
    const { deviceId } = await params;
    const body = await request.json();
    const { command, payload } = body;

    if (!command || payload === undefined) {
      return NextResponse.json(
        { status: "error", message: "Missing command or payload" },
        { status: 400 }
      );
    }

    const topic = `${config.topics.cmdPrefix}/${deviceId}/${command}`;
    const success = await mqttService.publish(topic, payload);

    if (!success) {
      return NextResponse.json(
        { status: "error", message: "Failed to publish command" },
        { status: 500 }
      );
    }

    return NextResponse.json({ status: "ok", topic, payload });
  } catch (error) {
    console.error("[API] Command error:", error);
    return NextResponse.json(
      { status: "error", message: "Internal server error" },
      { status: 500 }
    );
  }
}
