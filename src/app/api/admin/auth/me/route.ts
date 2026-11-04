import { NextRequest, NextResponse } from "next/server";
import {
  getSessionFromRequest,
  ROLE_PERMISSIONS,
  ROLE_LABELS,
} from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { authenticated: false, error: "Not authenticated" },
      { status: 401 }
    );
  }

  return NextResponse.json({
    authenticated: true,
    user: session,
    permissions: ROLE_PERMISSIONS[session.role],
    roleMeta: ROLE_LABELS[session.role],
  });
}

