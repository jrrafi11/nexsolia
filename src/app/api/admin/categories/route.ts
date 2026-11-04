import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { getDbCategories, createDbCategory } from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized", message: "Admin authentication required." },
      { status: 401 }
    );
  }

  try {
    const categories = await getDbCategories();
    return NextResponse.json({ success: true, categories });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: `Failed to fetch categories: ${error.message}` },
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
      { error: "Forbidden", message: "You do not have permission to manage categories." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const { name, slug, parent_id, parent_slug, description, image, sort_order } = body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return NextResponse.json(
        { success: false, error: "Category name is required." },
        { status: 400 }
      );
    }

    const category = await createDbCategory({
      name: name.trim(),
      slug: slug ? slug.trim() : undefined,
      parent_id: Number(parent_id) || 0,
      parent_slug: parent_slug || null,
      description: description || "",
      image: image || "",
      sort_order: Number(sort_order) || 0,
    });

    return NextResponse.json({
      success: true,
      message: "Category created successfully.",
      category,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: `Failed to create category: ${error.message}` },
      { status: 500 }
    );
  }
}

