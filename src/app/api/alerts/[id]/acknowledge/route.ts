import { NextResponse } from "next/server";
import { acknowledgeAlertById } from "@/lib/device-feed/processor";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const decodedId = decodeURIComponent(id);

  let staffName = "Care Staff";
  try {
    const body = (await request.json()) as { acknowledgedBy?: unknown };
    if (
      typeof body?.acknowledgedBy === "string" &&
      body.acknowledgedBy.trim().length > 0
    ) {
      staffName = body.acknowledgedBy.trim();
    }
  } catch {
    // Optional body; default to "Care Staff"
  }

  try {
    const updated = await acknowledgeAlertById(decodedId, staffName);
    if (!updated) {
      return NextResponse.json({ error: "Alert not found" }, { status: 404 });
    }
    return NextResponse.json({ alert: updated }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to acknowledge alert",
      },
      { status: 503 }
    );
  }
}
