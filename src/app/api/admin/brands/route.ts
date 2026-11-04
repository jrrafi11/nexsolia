import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { getDbBrands, createDbBrand } from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized", message: "Admin authentication required." },
      { status: 401 }
    );
  }

  try {
    const brands = await getDbBrands();
    return NextResponse.json({ success: true, brands });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: `Failed to fetch brands: ${error.message}` },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized", message: "Admin authentication required." },
      { status: 401 }
    );
  }

  if (session.role === "order_manager" || session.role === "viewer") {
    return NextResponse.json(
      { error: "Forbidden", message: "You do not have permission to manage brands." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const { name, slug, logo, description, website, sort_order } = body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return NextResponse.json(
        { success: false, error: "Brand name is required." },
        { status: 400 }
      );
    }

    const brand = await createDbBrand({
      name: name.trim(),
      slug: slug ? slug.trim() : undefined,
      logo: logo || "",
      description: description || "",
      website: website || "",
      sort_order: Number(sort_order) || 0,
    });

    return NextResponse.json({
      success: true,
      message: "Brand created successfully.",
      brand,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: `Failed to create brand: ${error.message}` },
      { status: 500 }
    );
  }
}

