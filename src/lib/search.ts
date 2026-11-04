import { pool, pgConnected, ensureInit } from './db';
import { getAllProducts, type CatalogProduct } from './catalog';
import { cleanQuery, maxWordSimilarity } from './search-utils';

export interface SearchResultItem {
  id: number;
  name: string;
  slug: string;
  sku: string;
  price: number;
  regularPrice: number;
  salePrice: number | null;
  currencySymbol: string;
  inStock: boolean;
  stockText: string;
  primaryImage: string;
  hoverImage: string | null;
  categories: { id?: number; name: string; slug: string }[];
  brands: { id?: number; name: string; slug: string }[];
  score: number;
}

export interface SearchFacet {
  name: string;
  slug: string;
  count: number;
}

export interface SearchResponse {
  query: string;
  total: number;
  products: SearchResultItem[];
  categories: SearchFacet[];
  brands: SearchFacet[];
  tookMs: number;
}

/**
 * Elasticsearch-grade search combining PostgreSQL trigrams (pg_trgm),
 * exact prefix matches, multi-field weighted scoring, and fuzzy fallback.
 */
export async function searchProducts(
  rawQuery: string,
  options: {
    limit?: number;
    offset?: number;
    categorySlug?: string;
    brandSlug?: string;
  } = {}
): Promise<SearchResponse> {
  const t0 = Date.now();
  const query = cleanQuery(rawQuery);
  const limit = Math.min(Math.max(options.limit || 8, 1), 50);
  const offset = Math.max(options.offset || 0, 0);

  if (!query) {
    return {
      query: '',
      total: 0,
      products: [],
      categories: [],
      brands: [],
      tookMs: 0,
    };
  }

  await ensureInit();

  if (pgConnected && pool) {
    try {
      return await searchPostgres(query, limit, offset, options);
    } catch (err) {
      console.error('PostgreSQL search error, falling back to in-memory search:', err);
    }
  }

  // Fallback to in-memory fuzzy search
  return searchInMemory(query, limit, offset, options, t0);
}

async function searchPostgres(
  q: string,
  limit: number,
  offset: number,
  options: { categorySlug?: string; brandSlug?: string }
): Promise<SearchResponse> {
  const t0 = Date.now();
  const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);

  // Build parameterized conditions
  const params: any[] = [q]; // $1 = full query string

  let tokenClauses: string[] = [];
  tokens.forEach((t) => {
    const pIdx = params.length + 1;
    params.push(t);
    tokenClauses.push(`(
      LOWER(p.name) LIKE '%' || $${pIdx} || '%'
      OR LOWER(coalesce(p.sku, '')) LIKE '%' || $${pIdx} || '%'
      OR p.categories::text ILIKE '%' || $${pIdx} || '%'
      OR p.brands::text ILIKE '%' || $${pIdx} || '%'
      OR word_similarity($${pIdx}, p.name) >= 0.38
    )`);
  });

  let filterClauses: string[] = [];
  if (options.categorySlug) {
    const pIdx = params.length + 1;
    params.push(`%"slug":"${options.categorySlug}"%`);
    filterClauses.push(`p.categories::text LIKE $${pIdx}`);
  }
  if (options.brandSlug) {
    const pIdx = params.length + 1;
    params.push(`%"slug":"${options.brandSlug}"%`);
    filterClauses.push(`p.brands::text LIKE $${pIdx}`);
  }

  const whereAnd = [
    tokenClauses.length > 0 ? `(${tokenClauses.join(' AND ')})` : 'TRUE',
    ...filterClauses,
  ].join(' AND ');

  const sql = `
    WITH scored AS (
      SELECT 
        p.id, p.name, p.slug, p.sku, p.price, p.regular_price, p.sale_price,
        p.currency_symbol, p.in_stock, p.stock_text, p.primary_image, p.hover_image,
        p.categories, p.brands,
        (
          -- Exact full title match (highest boost)
          CASE WHEN LOWER(p.name) = LOWER($1) THEN 300.0 ELSE 0 END +
          -- Starts with full query
          CASE WHEN LOWER(p.name) LIKE LOWER($1) || '%' THEN 150.0 ELSE 0 END +
          -- Contains full query
          CASE WHEN LOWER(p.name) LIKE '%' || LOWER($1) || '%' THEN 80.0 ELSE 0 END +
          -- Exact SKU
          CASE WHEN LOWER(coalesce(p.sku, '')) = LOWER($1) THEN 200.0 ELSE 0 END +
          CASE WHEN LOWER(coalesce(p.sku, '')) LIKE '%' || LOWER($1) || '%' THEN 60.0 ELSE 0 END +
          -- Fuzzy word similarity (Elasticsearch style typo tolerance)
          (word_similarity($1, p.name) * 120.0) +
          -- Category & Brand match boosts
          (CASE WHEN p.categories::text ILIKE '%' || $1 || '%' THEN 45.0 ELSE 0 END) +
          (CASE WHEN p.brands::text ILIKE '%' || $1 || '%' THEN 45.0 ELSE 0 END) +
          -- In-stock products ranked higher
          (CASE WHEN p.in_stock THEN 15.0 ELSE 0 END)
        ) AS score
      FROM nexsolia_products p
      WHERE ${whereAnd}
    )
    SELECT * FROM scored
    ORDER BY score DESC, in_stock DESC, id ASC;
  `;

  let res = await pool!.query(sql, params);

  // If strict AND returned 0 results and multiple tokens, fallback to relaxed OR search
  if (res.rows.length === 0 && tokens.length > 1) {
    const orWhere = [
      `(${tokenClauses.join(' OR ')})`,
      ...filterClauses,
    ].join(' AND ');

    const fallbackSql = `
      WITH scored AS (
        SELECT 
          p.id, p.name, p.slug, p.sku, p.price, p.regular_price, p.sale_price,
          p.currency_symbol, p.in_stock, p.stock_text, p.primary_image, p.hover_image,
          p.categories, p.brands,
          (
            CASE WHEN LOWER(p.name) LIKE '%' || LOWER($1) || '%' THEN 60.0 ELSE 0 END +
            (word_similarity($1, p.name) * 100.0) +
            (CASE WHEN p.categories::text ILIKE '%' || $1 || '%' THEN 30.0 ELSE 0 END) +
            (CASE WHEN p.brands::text ILIKE '%' || $1 || '%' THEN 30.0 ELSE 0 END) +
            (CASE WHEN p.in_stock THEN 10.0 ELSE 0 END)
          ) AS score
        FROM nexsolia_products p
        WHERE ${orWhere}
      )
      SELECT * FROM scored
      WHERE score > 15.0
      ORDER BY score DESC, in_stock DESC, id ASC;
    `;
    res = await pool!.query(fallbackSql, params);
  }

  const allMatched = res.rows;
  const total = allMatched.length;

  // Aggregate category facets
  const catCountMap = new Map<string, { name: string; count: number }>();
  const brandCountMap = new Map<string, { name: string; count: number }>();

  for (const row of allMatched) {
    const cats = Array.isArray(row.categories)
      ? row.categories
      : JSON.parse(row.categories || '[]');
    for (const c of cats) {
      if (c && c.slug) {
        const cur = catCountMap.get(c.slug) || { name: c.name, count: 0 };
        cur.count++;
        catCountMap.set(c.slug, cur);
      }
    }

    const brs = Array.isArray(row.brands)
      ? row.brands
      : JSON.parse(row.brands || '[]');
    for (const b of brs) {
      if (b && b.slug) {
        const cur = brandCountMap.get(b.slug) || { name: b.name, count: 0 };
        cur.count++;
        brandCountMap.set(b.slug, cur);
      }
    }
  }

  const categories: SearchFacet[] = Array.from(catCountMap.entries())
    .map(([slug, data]) => ({ slug, name: data.name, count: data.count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const brands: SearchFacet[] = Array.from(brandCountMap.entries())
    .map(([slug, data]) => ({ slug, name: data.name, count: data.count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const paged = allMatched.slice(offset, offset + limit);

  const products: SearchResultItem[] = paged.map((r: any) => ({
    id: Number(r.id),
    name: r.name,
    slug: r.slug,
    sku: r.sku || '',
    price: Number(r.price) || 0,
    regularPrice: Number(r.regular_price) || Number(r.price) || 0,
    salePrice: r.sale_price ? Number(r.sale_price) : null,
    currencySymbol: r.currency_symbol && r.currency_symbol !== 'EGP' ? r.currency_symbol : '৳',
    inStock: Boolean(r.in_stock),
    stockText: r.stock_text || (r.in_stock ? 'In stock' : 'Out of stock'),
    primaryImage: r.primary_image || '',
    hoverImage: r.hover_image || null,
    categories: Array.isArray(r.categories) ? r.categories : JSON.parse(r.categories || '[]'),
    brands: Array.isArray(r.brands) ? r.brands : JSON.parse(r.brands || '[]'),
    score: Number(r.score || 0),
  }));

  return {
    query: q,
    total,
    products,
    categories,
    brands,
    tookMs: Date.now() - t0,
  };
}

/**
 * High-speed in-memory fuzzy search fallback
 */
function searchInMemory(
  q: string,
  limit: number,
  offset: number,
  options: { categorySlug?: string; brandSlug?: string },
  startTime: number
): SearchResponse {
  const catalog = getAllProducts();
  const lowerQ = q.toLowerCase();
  const tokens = lowerQ.split(/\s+/).filter(Boolean);

  const scored: (SearchResultItem & { score: number })[] = [];

  for (const p of catalog) {
    if (options.categorySlug && !p.categories.some((c) => c.slug === options.categorySlug)) {
      continue;
    }
    if (options.brandSlug && !p.brands.some((b) => b.slug === options.brandSlug)) {
      continue;
    }

    const pName = p.name.toLowerCase();
    const pSku = p.sku.toLowerCase();
    const pCatNames = p.categories.map((c) => c.name.toLowerCase()).join(' ');
    const pBrandNames = p.brands.map((b) => b.name.toLowerCase()).join(' ');

    let score = 0;

    if (pName === lowerQ) score += 300;
    else if (pName.startsWith(lowerQ)) score += 150;
    else if (pName.includes(lowerQ)) score += 80;

    if (pSku === lowerQ) score += 200;
    else if (pSku.includes(lowerQ)) score += 60;

    // Token matching
    let allTokensMatched = true;
    for (const t of tokens) {
      if (pName.includes(t)) {
        score += 35;
      } else if (pCatNames.includes(t)) {
        score += 25;
      } else if (pBrandNames.includes(t)) {
        score += 25;
      } else if (pSku.includes(t)) {
        score += 20;
      } else {
        // High-precision fuzzy word similarity for typo tolerance
        const sim = maxWordSimilarity(t, `${pName} ${pCatNames} ${pBrandNames}`);
        if (sim >= 0.45) {
          score += sim * 30;
        } else {
          allTokensMatched = false;
        }
      }
    }

    if (allTokensMatched) score += 40;
    if (p.inStock) score += 15;

    if (score > 25) {
      scored.push({
        id: p.id,
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        price: p.price,
        regularPrice: p.regularPrice,
        salePrice: p.salePrice,
        currencySymbol: p.currencySymbol && p.currencySymbol !== 'EGP' ? p.currencySymbol : '৳',
        inStock: p.inStock,
        stockText: p.stockText,
        primaryImage: p.primaryImage,
        hoverImage: p.hoverImage,
        categories: p.categories,
        brands: p.brands,
        score,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score || (b.inStock ? 1 : 0) - (a.inStock ? 1 : 0));

  const total = scored.length;
  const paged = scored.slice(offset, offset + limit);

  return {
    query: q,
    total,
    products: paged,
    categories: [],
    brands: [],
    tookMs: Date.now() - startTime,
  };
}
