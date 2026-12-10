import { NextResponse } from "next/server";
import { incomingDeviceMessageSchema } from "@/lib/care-home/schema";
import { getCareHomeState, processDeviceMessage } from "@/lib/care-home/store";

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

  const parsed = incomingDeviceMessageSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid device message payload",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const result = processDeviceMessage(parsed.data);

  return NextResponse.json(result, { status: 200 });
}

export async function GET() {
  return NextResponse.json(getCareHomeState(), { status: 200 });
}
