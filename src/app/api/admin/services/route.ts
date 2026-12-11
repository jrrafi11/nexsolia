import { NextRequest, NextResponse } from "next/server";
import { listServices, createService } from "@/lib/erp";

export async function GET(request: NextRequest) {
  try {
    const activeOnly = new URL(request.url).searchParams.get("active") === "true";
    const services = await listServices(activeOnly);
    return NextResponse.json({ success: true, services });
  } catch (error: any) {
    if (error?.digest === "NEXT_PRERENDER_INTERRUPTED") throw error;
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to load services" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.name || !String(body.name).trim()) {
      return NextResponse.json(
        { success: false, error: "Service name is required" },
        { status: 400 }
      );
    }
    const service = await createService(body);
    return NextResponse.json({ success: true, service }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to create service" },
      { status: 500 }
    );
  }
}
