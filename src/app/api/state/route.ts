import { NextResponse } from "next/server";
import { getCareHomeState } from "@/lib/care-home/store";

export async function GET() {
  return NextResponse.json(getCareHomeState(), { status: 200 });
}
