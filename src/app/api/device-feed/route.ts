import { NextResponse } from "next/server";
import { handleFeedPayload } from "@/lib/device-feed/processor";

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 400 }
    );
  }

  const outcome = await handleFeedPayload(payload);

  if (!outcome.ok) {
    return NextResponse.json(
      {
        error: outcome.error,
        ...(outcome.details ? { details: outcome.details } : {}),
      },
      { status: outcome.status }
    );
  }

  return NextResponse.json(outcome.result, { status: 200 });
}
