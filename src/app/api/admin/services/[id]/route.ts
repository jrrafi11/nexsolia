import { NextRequest, NextResponse } from "next/server";
import { updateService, deleteService } from "@/lib/erp";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numId = Number(id);
    if (!Number.isFinite(numId)) {
      return NextResponse.json({ success: false, error: "Invalid ID" }, { status: 400 });
    }
    const body = await request.json();
    const service = await updateService(numId, body);
    if (!service) {
      return NextResponse.json({ success: false, error: "Service not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, service });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to update service" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numId = Number(id);
    if (!Number.isFinite(numId)) {
      return NextResponse.json({ success: false, error: "Invalid ID" }, { status: 400 });
    }
    await deleteService(numId);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to delete service" },
      { status: 500 }
    );
  }
}
