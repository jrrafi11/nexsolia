import { NextRequest, NextResponse } from 'next/server';
import { searchProducts } from '@/lib/search';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || searchParams.get('s') || searchParams.get('query') || '';
    const limitParam = searchParams.get('limit');
    const limit = limitParam ? parseInt(limitParam, 10) : 8;
    const categorySlug = searchParams.get('category') || undefined;
    const brandSlug = searchParams.get('brand') || undefined;

    if (!q.trim()) {
      return NextResponse.json({
        query: '',
        total: 0,
        products: [],
        categories: [],
        brands: [],
        tookMs: 0,
      });
    }

    const results = await searchProducts(q, {
      limit,
      categorySlug,
      brandSlug,
    });

    return NextResponse.json(results, {
      headers: {
        'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
      },
    });
  } catch (error: any) {
    if (error?.digest === 'NEXT_PRERENDER_INTERRUPTED') {
      throw error;
    }
    console.error('Search API error:', error);
    return NextResponse.json(
      {
        error: 'Failed to perform search',
        message: error.message,
        products: [],
        total: 0,
      },
      { status: 500 }
    );
  }
}
