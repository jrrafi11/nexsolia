import { Pool } from 'pg';
import fs from 'fs';
import path from 'path';

export interface ProductItem {
  id: number;
  original_id?: number;
  name: string;
  slug: string;
  type?: string;
  sku?: string;
  price: number;
  regular_price: number;
  sale_price?: number | null;
  currency_symbol?: string;
  on_sale?: boolean;
  discount_percent?: number;
  in_stock: boolean;
  stock_count: number;
  stock_text?: string;
  primary_image: string;
  hover_image?: string;
  gallery: string[];
  categories: { id: number; name: string; slug: string }[];
  brands: { id: number; name: string; slug: string }[];
  short_description?: string;
  description?: string;
  attributes?: { name: string; options: string[] }[];
  created_at?: string;
  updated_at?: string;
}

export interface OrderItem {
  product_id: number;
  name: string;
  slug: string;
  price: number;
  quantity: number;
  image: string;
}

export interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  shipping_address: string;
  city: string;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  total_amount: number;
  payment_method: string;
  notes?: string;
  items: OrderItem[];
  created_at: string;
  updated_at: string;
}

const PRODUCTS_STORE_PATH = path.join(process.cwd(), 'src', 'data', 'products-store.json');
const ORDERS_STORE_PATH = path.join(process.cwd(), 'src', 'data', 'orders-store.json');
const CATALOG_LITE_PATH = path.join(process.cwd(), 'src', 'data', 'aura-catalog-lite.json');
const CATALOG_DETAILS_PATH = path.join(process.cwd(), 'src', 'data', 'aura-product-details.json');

// Initialize PG Pool
export let pool: Pool | null = null;
export let pgConnected = false;
let initPromise: Promise<void> | null = null;

export function getPool(): Pool | null {
  if (pool) return pool;
  const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:nexsolia_db_pass_2026@127.0.0.1:5434/nexsolia_db';
  try {
    pool = new Pool({
      connectionString,
      connectionTimeoutMillis: 8000,
      idleTimeoutMillis: 30000,
      max: 25,
    });
    // Prevent unhandled errors from crashing the Node runtime
    pool.on('error', () => { });
    return pool;
  } catch {
    return null;
  }
}

// Check PG connection and init tables
export async function initDatabase(): Promise<{ isPostgres: boolean; message: string }> {
  const p = getPool();
  if (!p) {
    initLocalStore();
    return { isPostgres: false, message: 'Running on local persistent JSON store (PostgreSQL connection string unconfigured).' };
  }

  // Gracefully catch connection failure so AggregateError never bubbles to React 19's serializer
  const client = await p.connect().catch(() => null);
  if (!client) {
    pgConnected = false;
    initLocalStore();
    return {
      isPostgres: false,
      message: 'PostgreSQL offline or unreachable. Using high-performance synchronized local storage mode.',
    };
  }

  try {
    pgConnected = true;

    // Create tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS nexsolia_products (
        id SERIAL PRIMARY KEY,
        original_id INTEGER,
        name TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        type TEXT DEFAULT 'simple',
        sku TEXT,
        price NUMERIC(12, 2) DEFAULT 0,
        regular_price NUMERIC(12, 2) DEFAULT 0,
        sale_price NUMERIC(12, 2),
        currency_symbol VARCHAR(10) DEFAULT '৳',
        on_sale BOOLEAN DEFAULT false,
        discount_percent INTEGER DEFAULT 0,
        in_stock BOOLEAN DEFAULT true,
        stock_count INTEGER DEFAULT 10,
        stock_text TEXT DEFAULT 'In stock',
        primary_image TEXT,
        hover_image TEXT,
        gallery JSONB DEFAULT '[]'::jsonb,
        categories JSONB DEFAULT '[]'::jsonb,
        brands JSONB DEFAULT '[]'::jsonb,
        short_description TEXT,
        description TEXT,
        attributes JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS nexsolia_orders (
        id SERIAL PRIMARY KEY,
        order_number TEXT UNIQUE NOT NULL,
        customer_name TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        customer_email TEXT,
        shipping_address TEXT NOT NULL,
        city TEXT DEFAULT 'Dhaka',
        status TEXT DEFAULT 'pending',
        total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
        payment_method TEXT DEFAULT 'Cash on Delivery',
        notes TEXT,
        items JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS nexsolia_categories (
        id SERIAL PRIMARY KEY,
        original_id INTEGER,
        name VARCHAR(255) NOT NULL,
        slug VARCHAR(255) UNIQUE NOT NULL,
        parent_id INTEGER DEFAULT 0,
        parent_slug VARCHAR(255),
        description TEXT,
        image TEXT,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS nexsolia_brands (
        id SERIAL PRIMARY KEY,
        original_id INTEGER,
        name VARCHAR(255) NOT NULL,
        slug VARCHAR(255) UNIQUE NOT NULL,
        logo TEXT,
        description TEXT,
        website TEXT,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Check count of products
    const res = await client.query('SELECT COUNT(*) FROM nexsolia_products');
    const count = parseInt(res.rows[0].count, 10);
    if (count === 0) {
      await seedPostgres(client);
    }

    client.release();
    return { isPostgres: true, message: 'Connected to PostgreSQL database successfully.' };
  } catch (err: unknown) {
    try {
      client.release();
    } catch { }
    pgConnected = false;
    initLocalStore();
    const errMsg = err instanceof Error ? err.message : String(err);
    return {
      isPostgres: false,
      message: `PostgreSQL offline (${errMsg}). Using high-performance synchronized local storage mode.`,
    };
  }
}

async function seedPostgres(client: any) {
  const products = loadCatalogMerged();
  for (const p of products) {
    await client.query(
      `INSERT INTO nexsolia_products (
        id, original_id, name, slug, type, sku, price, regular_price, sale_price,
        currency_symbol, on_sale, discount_percent, in_stock, stock_count, stock_text,
        primary_image, hover_image, gallery, categories, brands,
        short_description, description, attributes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)
      ON CONFLICT (slug) DO UPDATE SET
        name = EXCLUDED.name,
        type = EXCLUDED.type,
        sku = EXCLUDED.sku,
        price = EXCLUDED.price,
        regular_price = EXCLUDED.regular_price,
        sale_price = EXCLUDED.sale_price,
        currency_symbol = EXCLUDED.currency_symbol,
        on_sale = EXCLUDED.on_sale,
        discount_percent = EXCLUDED.discount_percent,
        in_stock = EXCLUDED.in_stock,
        stock_count = EXCLUDED.stock_count,
        stock_text = EXCLUDED.stock_text,
        primary_image = EXCLUDED.primary_image,
        hover_image = EXCLUDED.hover_image,
        gallery = EXCLUDED.gallery,
        categories = EXCLUDED.categories,
        brands = EXCLUDED.brands,
        short_description = EXCLUDED.short_description,
        description = EXCLUDED.description,
        attributes = EXCLUDED.attributes,
        updated_at = NOW()`,
      [
        p.id,
        p.original_id || p.id,
        p.name,
        p.slug,
        p.type || 'simple',
        p.sku || '',
        p.price || 0,
        p.regular_price || p.price || 0,
        p.sale_price || null,
        p.currency_symbol && p.currency_symbol !== 'EGP' ? p.currency_symbol : '৳',
        p.on_sale || false,
        p.discount_percent || 0,
        p.in_stock ?? true,
        p.stock_count ?? 15,
        p.stock_text || (p.in_stock ? 'In stock' : 'Out of stock'),
        p.primary_image || '',
        p.hover_image || '',
        JSON.stringify(p.gallery || []),
        JSON.stringify(p.categories || []),
        JSON.stringify(p.brands || []),
        p.short_description || '',
        p.description || '',
        JSON.stringify(p.attributes || []),
      ]
    );
  }

  const sampleOrders = getInitialOrders(products);
  for (const o of sampleOrders) {
    await client.query(
      `INSERT INTO nexsolia_orders (
        order_number, customer_name, customer_phone, customer_email,
        shipping_address, city, status, total_amount, payment_method, notes, items, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      ON CONFLICT (order_number) DO NOTHING`,
      [
        o.order_number,
        o.customer_name,
        o.customer_phone,
        o.customer_email,
        o.shipping_address,
        o.city,
        o.status,
        o.total_amount,
        o.payment_method,
        o.notes,
        JSON.stringify(o.items),
        o.created_at,
        o.updated_at,
      ]
    );
  }
}

// Local Store Management
function loadCatalogMerged(): ProductItem[] {
  let liteItems: any[] = [];
  let detailMap: Record<string, any> = {};

  try {
    if (fs.existsSync(CATALOG_LITE_PATH)) {
      const data = JSON.parse(fs.readFileSync(CATALOG_LITE_PATH, 'utf-8'));
      liteItems = data.products || [];
    }
  } catch (e) {
    console.error('Error reading lite catalog:', e);
  }

  try {
    if (fs.existsSync(CATALOG_DETAILS_PATH)) {
      detailMap = JSON.parse(fs.readFileSync(CATALOG_DETAILS_PATH, 'utf-8'));
    }
  } catch (e) {
    console.error('Error reading details catalog:', e);
  }

  return liteItems.map((item, idx) => {
    const detail = detailMap[item.slug] || detailMap[item.id] || {};
    const stockQty = Math.floor(Math.abs(Math.sin(item.id || idx)) * 40) + 5;
    const inStock = item.inStock !== undefined ? Boolean(item.inStock) : (item.in_stock !== false && stockQty > 0);
    const primaryImg = item.primaryImage || item.primary_image || '';
    const hoverImg = item.hoverImage || item.hover_image || primaryImg;
    const regularPrice = Number(item.regularPrice ?? item.regular_price ?? item.price ?? 0);
    const price = Number(item.price ?? regularPrice ?? 0);
    const salePrice = item.salePrice !== undefined && item.salePrice !== null ? Number(item.salePrice) : (item.sale_price !== undefined && item.sale_price !== null ? Number(item.sale_price) : null);
    const onSale = Boolean(item.onSale ?? item.on_sale ?? false);
    const discountPercent = Number(item.discountPercent ?? item.discount_percent ?? 0);
    const stockText = item.stockText || item.stock_text || (inStock ? 'In stock' : 'Out of stock');
    const gallery = (detail.gallery && detail.gallery.length > 0)
      ? detail.gallery
      : (primaryImg ? [{ src: primaryImg, thumb: primaryImg, alt: item.name }] : []);

    return {
      id: item.id || idx + 1,
      original_id: item.id,
      name: item.name,
      slug: item.slug,
      type: item.type || 'simple',
      sku: item.sku || `NEX-AURA-${item.id || idx + 1}`,
      price,
      regular_price: regularPrice,
      sale_price: salePrice,
      currency_symbol: item.currencySymbol && item.currencySymbol !== 'EGP' ? item.currencySymbol : '৳',
      on_sale: onSale,
      discount_percent: discountPercent,
      in_stock: inStock,
      stock_count: stockQty,
      stock_text: stockText,
      primary_image: primaryImg,
      hover_image: hoverImg,
      gallery,
      categories: item.categories || [],
      brands: item.brands || [],
      short_description: detail.shortDescription || detail.short_description || `High-performance smart automation device engineered for Nexsolia smart ecosystem integration.`,
      description: detail.description || `<p>${item.name} delivers precision engineering, intelligent control, and seamless integration into modern smart residential and commercial spaces.</p>`,
      attributes: detail.attributes || (item.attrLabels ? item.attrLabels.map((l: string) => ({ name: 'Brand', terms: [l] })) : []),
      created_at: new Date(Date.now() - (431 - idx) * 3600000 * 4).toISOString(),
      updated_at: new Date().toISOString(),
    };
  });
}

function getInitialOrders(products: ProductItem[]): Order[] {
  const p1 = products[0] || { id: 1, name: 'Smart Switch 2-Gang', slug: 'smart-switch', price: 4500, primary_image: '' };
  const p2 = products[1] || { id: 2, name: 'Intelligent Gateway Hub', slug: 'smart-hub', price: 12500, primary_image: '' };
  const p3 = products[2] || { id: 3, name: 'Curtain Motor Zigbee', slug: 'curtain-motor', price: 8900, primary_image: '' };

  return [
    {
      id: 1,
      order_number: 'NEX-1049',
      customer_name: 'Tanvir Hossain',
      customer_phone: '+880 1711-234567',
      customer_email: 'tanvir.h@gmail.com',
      shipping_address: 'House 42, Road 11, Block D, Banani',
      city: 'Dhaka',
      status: 'processing',
      total_amount: p1.price * 2 + p2.price,
      payment_method: 'Cash on Delivery',
      notes: 'Please call before delivery. Deliver after 4:00 PM.',
      items: [
        { product_id: p1.id, name: p1.name, slug: p1.slug, price: p1.price, quantity: 2, image: p1.primary_image },
        { product_id: p2.id, name: p2.name, slug: p2.slug, price: p2.price, quantity: 1, image: p2.primary_image },
      ],
      created_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
      updated_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    },
    {
      id: 2,
      order_number: 'NEX-1048',
      customer_name: 'Dr. Shahriar Rahman',
      customer_phone: '+880 1819-987654',
      customer_email: 'shahriar.doc@yahoo.com',
      shipping_address: 'Apartment 7B, Concord Tower, Gulshan-2',
      city: 'Dhaka',
      status: 'pending',
      total_amount: p3.price * 3,
      payment_method: 'bKash / Nagad',
      notes: 'Urgent installation needed for duplex residence.',
      items: [
        { product_id: p3.id, name: p3.name, slug: p3.slug, price: p3.price, quantity: 3, image: p3.primary_image },
      ],
      created_at: new Date(Date.now() - 1000 * 60 * 480).toISOString(),
      updated_at: new Date(Date.now() - 1000 * 60 * 480).toISOString(),
    },
    {
      id: 3,
      order_number: 'NEX-1047',
      customer_name: 'Farzana Karim',
      customer_phone: '+880 1912-345678',
      customer_email: 'farzana.karim@outlook.com',
      shipping_address: 'Plot 15, Sector 7, Uttara Model Town',
      city: 'Dhaka',
      status: 'completed',
      total_amount: p2.price + p1.price,
      payment_method: 'Bank Transfer',
      notes: 'Successfully installed and commissioned by Nexsolia tech team.',
      items: [
        { product_id: p2.id, name: p2.name, slug: p2.slug, price: p2.price, quantity: 1, image: p2.primary_image },
        { product_id: p1.id, name: p1.name, slug: p1.slug, price: p1.price, quantity: 1, image: p1.primary_image },
      ],
      created_at: new Date(Date.now() - 1000 * 60 * 1440 * 2).toISOString(),
      updated_at: new Date(Date.now() - 1000 * 60 * 1440).toISOString(),
    },
    {
      id: 4,
      order_number: 'NEX-1046',
      customer_name: 'Nayeem Chowdhury',
      customer_phone: '+880 1610-882244',
      customer_email: 'nayeem.c@chittagong.net',
      shipping_address: 'Nasirabad Housing Society, Road 3',
      city: 'Chittagong',
      status: 'completed',
      total_amount: p1.price * 4,
      payment_method: 'Cash on Delivery',
      notes: 'Courier delivery via Sundarban.',
      items: [
        { product_id: p1.id, name: p1.name, slug: p1.slug, price: p1.price, quantity: 4, image: p1.primary_image },
      ],
      created_at: new Date(Date.now() - 1000 * 60 * 1440 * 4).toISOString(),
      updated_at: new Date(Date.now() - 1000 * 60 * 1440 * 3).toISOString(),
    },
    {
      id: 5,
      order_number: 'NEX-1045',
      customer_name: 'Mahmudul Hasan',
      customer_phone: '+880 1715-443322',
      customer_email: 'm.hasan@nextech.com.bd',
      shipping_address: 'Dhanmondi 27, House 19',
      city: 'Dhaka',
      status: 'cancelled',
      total_amount: p3.price,
      payment_method: 'Cash on Delivery',
      notes: 'Customer changed product model preference to 4-gang zigbee switch.',
      items: [
        { product_id: p3.id, name: p3.name, slug: p3.slug, price: p3.price, quantity: 1, image: p3.primary_image },
      ],
      created_at: new Date(Date.now() - 1000 * 60 * 1440 * 6).toISOString(),
      updated_at: new Date(Date.now() - 1000 * 60 * 1440 * 5).toISOString(),
    },
  ];
}

export function initLocalStore() {
  let products: ProductItem[] = [];
  if (!fs.existsSync(PRODUCTS_STORE_PATH)) {
    products = loadCatalogMerged();
    fs.writeFileSync(PRODUCTS_STORE_PATH, JSON.stringify(products, null, 2), 'utf-8');
  } else {
    try {
      products = JSON.parse(fs.readFileSync(PRODUCTS_STORE_PATH, 'utf-8'));
    } catch {
      products = loadCatalogMerged();
    }
  }

  if (!fs.existsSync(ORDERS_STORE_PATH)) {
    const orders = getInitialOrders(products);
    fs.writeFileSync(ORDERS_STORE_PATH, JSON.stringify(orders, null, 2), 'utf-8');
  }
}

function readLocalProducts(): ProductItem[] {
  if (!fs.existsSync(PRODUCTS_STORE_PATH)) {
    initLocalStore();
  }
  try {
    const content = fs.readFileSync(PRODUCTS_STORE_PATH, 'utf-8');
    return JSON.parse(content);
  } catch (e) {
    console.error('Error reading products store:', e);
    return [];
  }
}

function writeLocalProducts(products: ProductItem[]) {
  fs.writeFileSync(PRODUCTS_STORE_PATH, JSON.stringify(products, null, 2), 'utf-8');
}

function readLocalOrders(): Order[] {
  if (!fs.existsSync(ORDERS_STORE_PATH)) {
    initLocalStore();
  }
  try {
    const content = fs.readFileSync(ORDERS_STORE_PATH, 'utf-8');
    return JSON.parse(content);
  } catch (e) {
    console.error('Error reading orders store:', e);
    return [];
  }
}

function writeLocalOrders(orders: Order[]) {
  fs.writeFileSync(ORDERS_STORE_PATH, JSON.stringify(orders, null, 2), 'utf-8');
}

// Ensure init runs once
export async function ensureInit() {
  if (!initPromise) {
    initPromise = initDatabase().then(() => { });
  }
  await initPromise;
}

// ==========================================
// PUBLIC DATABASE ACCESS METHODS
// ==========================================

export async function getDbStatus(): Promise<{
  connected: boolean;
  engine: 'postgres' | 'local_store';
  productCount: number;
  orderCount: number;
}> {
  await ensureInit();
  if (pgConnected && pool) {
    try {
      const pRes = await pool.query('SELECT COUNT(*) FROM nexsolia_products');
      const oRes = await pool.query('SELECT COUNT(*) FROM nexsolia_orders');
      return {
        connected: true,
        engine: 'postgres',
        productCount: parseInt(pRes.rows[0].count, 10),
        orderCount: parseInt(oRes.rows[0].count, 10),
      };
    } catch {
      // Fallback
    }
  }

  const prods = readLocalProducts();
  const ords = readLocalOrders();
  return {
    connected: false,
    engine: 'local_store',
    productCount: prods.length,
    orderCount: ords.length,
  };
}

export async function getProducts(params?: {
  search?: string;
  category?: string;
  brand?: string;
  stock?: string;
  page?: number;
  limit?: number;
}): Promise<{ products: ProductItem[]; total: number; page: number; totalPages: number }> {
  await ensureInit();

  const parsedPage = Number(params?.page);
  const page = Math.max(1, Number.isFinite(parsedPage) ? Math.floor(parsedPage) : 1);
  const limit = Math.max(1, params?.limit || 20);

  if (pgConnected && pool) {
    try {
      let conditions: string[] = [];
      let values: any[] = [];
      let idx = 1;

      if (params?.search) {
        conditions.push(`(name ILIKE $${idx} OR sku ILIKE $${idx} OR slug ILIKE $${idx})`);
        values.push(`%${params.search}%`);
        idx++;
      }

      if (params?.category) {
        conditions.push(
          `EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(categories, '[]'::jsonb)) AS c WHERE LOWER(c->>'slug') = LOWER($${idx}) OR LOWER(c->>'name') = LOWER($${idx}))`
        );
        values.push(params.category);
        idx++;
      }

      if (params?.brand) {
        conditions.push(
          `EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(brands, '[]'::jsonb)) AS b WHERE LOWER(b->>'slug') = LOWER($${idx}) OR LOWER(b->>'name') = LOWER($${idx}))`
        );
        values.push(params.brand);
        idx++;
      }

      if (params?.stock === 'in_stock') {
        conditions.push(`in_stock = true`);
      } else if (params?.stock === 'out_of_stock') {
        conditions.push(`in_stock = false`);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const countRes = await pool.query(`SELECT COUNT(*) FROM nexsolia_products ${whereClause}`, values);
      const total = parseInt(countRes.rows[0].count, 10);

      const offset = (page - 1) * limit;
      values.push(limit, offset);
      const dataRes = await pool.query(
        `SELECT * FROM nexsolia_products ${whereClause} ORDER BY id ASC LIMIT $${idx} OFFSET $${idx + 1}`,
        values
      );

      return {
        products: dataRes.rows.map((r: any) => ({
          ...r,
          price: Number(r.price),
          regular_price: Number(r.regular_price),
          sale_price: r.sale_price ? Number(r.sale_price) : null,
          gallery: typeof r.gallery === 'string' ? JSON.parse(r.gallery) : r.gallery,
          categories: typeof r.categories === 'string' ? JSON.parse(r.categories) : r.categories,
          brands: typeof r.brands === 'string' ? JSON.parse(r.brands) : r.brands,
          attributes: typeof r.attributes === 'string' ? JSON.parse(r.attributes) : r.attributes,
        })),
        total,
        page,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      };
    } catch (err) {
      console.warn('PG query failed, falling back to local store:', err);
    }
  }

  // Local Store Query
  let items = readLocalProducts();

  if (params?.search) {
    const s = params.search.toLowerCase();
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(s) ||
        (p.sku && p.sku.toLowerCase().includes(s)) ||
        p.slug.toLowerCase().includes(s)
    );
  }

  if (params?.category) {
    const catSlug = params.category.toLowerCase();
    items = items.filter((p) => p.categories?.some((c) => c.slug.toLowerCase() === catSlug || c.name.toLowerCase() === catSlug));
  }

  if (params?.brand) {
    const brandSlug = params.brand.toLowerCase();
    items = items.filter((p) => p.brands?.some((b) => b.slug.toLowerCase() === brandSlug || b.name.toLowerCase() === brandSlug));
  }

  if (params?.stock === 'in_stock') {
    items = items.filter((p) => p.in_stock);
  } else if (params?.stock === 'out_of_stock') {
    items = items.filter((p) => !p.in_stock);
  }

  const total = items.length;
  const offset = (page - 1) * limit;
  const paginated = items.slice(offset, offset + limit);

  return {
    products: paginated,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getProductById(id: number | string): Promise<ProductItem | null> {
  await ensureInit();
  const numId = Number(id);

  if (pgConnected && pool) {
    try {
      const res = await pool.query('SELECT * FROM nexsolia_products WHERE id = $1 LIMIT 1', [numId]);
      if (res.rows.length > 0) {
        const r = res.rows[0];
        return {
          ...r,
          price: Number(r.price),
          regular_price: Number(r.regular_price),
          sale_price: r.sale_price ? Number(r.sale_price) : null,
          gallery: typeof r.gallery === 'string' ? JSON.parse(r.gallery) : r.gallery,
          categories: typeof r.categories === 'string' ? JSON.parse(r.categories) : r.categories,
          brands: typeof r.brands === 'string' ? JSON.parse(r.brands) : r.brands,
          attributes: typeof r.attributes === 'string' ? JSON.parse(r.attributes) : r.attributes,
        };
      }
    } catch {
      // Fallback
    }
  }

  const items = readLocalProducts();
  return items.find((p) => p.id === numId || String(p.id) === String(id)) || null;
}

export async function getProductBySlug(slug: string): Promise<ProductItem | null> {
  await ensureInit();
  const normalizedSlug = slug.toLowerCase().trim();

  if (pgConnected && pool) {
    try {
      const res = await pool.query('SELECT * FROM nexsolia_products WHERE slug = $1 LIMIT 1', [normalizedSlug]);
      if (res.rows.length > 0) {
        const r = res.rows[0];
        return {
          ...r,
          price: Number(r.price),
          regular_price: Number(r.regular_price),
          sale_price: r.sale_price ? Number(r.sale_price) : null,
          gallery: typeof r.gallery === 'string' ? JSON.parse(r.gallery) : r.gallery,
          categories: typeof r.categories === 'string' ? JSON.parse(r.categories) : r.categories,
          brands: typeof r.brands === 'string' ? JSON.parse(r.brands) : r.brands,
          attributes: typeof r.attributes === 'string' ? JSON.parse(r.attributes) : r.attributes,
        };
      }
    } catch {
      // Fallback
    }
  }

  const items = readLocalProducts();
  return items.find((p) => p.slug.toLowerCase() === normalizedSlug) || null;
}

export interface CatalogProductItem {
  id: number;
  name: string;
  slug: string;
  type: string;
  sku: string;
  price: number;
  regularPrice: number;
  salePrice: number;
  currencySymbol: string;
  priceRange: { min: number; max: number } | null;
  onSale: boolean;
  discountPercent: number;
  inStock: boolean;
  stockText: string;
  primaryImage: string;
  hoverImage: string | null;
  categories: { id: number; name: string; slug: string }[];
  brands: { id: number; name: string; slug: string }[];
  attrLabels: string[];
  primary_image?: string;
  hover_image?: string | null;
  regular_price?: number;
  sale_price?: number | null;
  on_sale?: boolean;
  discount_percent?: number;
  in_stock?: boolean;
  stock_text?: string;
  currency_symbol?: string;
}

export function toCatalogProduct(r: any): CatalogProductItem {
  const safeUrl = (url: string): string => {
    if (!url) return '';
    try {
      return encodeURI(decodeURI(url));
    } catch {
      return encodeURI(url);
    }
  };

  const extractImg = (img: any): string => {
    if (!img) return '';
    let url = '';
    if (typeof img === 'string') url = img;
    else if (typeof img === 'object') url = img.src || img.thumb || img.url || '';
    else url = String(img);
    return safeUrl(url);
  };
  const primaryImg = extractImg(r.primary_image || r.primaryImage);
  const hoverImg = extractImg(r.hover_image || r.hoverImage) || primaryImg;
  const inStock = r.in_stock !== undefined ? Boolean(r.in_stock) : (r.inStock !== undefined ? Boolean(r.inStock) : true);
  const regularPrice = Number(r.regular_price ?? r.regularPrice ?? r.price ?? 0);
  const price = Number(r.price ?? regularPrice ?? 0);
  const salePrice = Number(r.sale_price ?? r.salePrice ?? price);
  const onSale = Boolean(r.on_sale ?? r.onSale ?? (salePrice < regularPrice));
  const discountPercent = Number(r.discount_percent ?? r.discountPercent ?? 0);
  const categories = Array.isArray(r.categories) ? r.categories : (typeof r.categories === 'string' ? JSON.parse(r.categories || '[]') : []);
  const brands = Array.isArray(r.brands) ? r.brands : (typeof r.brands === 'string' ? JSON.parse(r.brands || '[]') : []);
  const rawAttrs = Array.isArray(r.attributes) ? r.attributes : (typeof r.attributes === 'string' ? JSON.parse(r.attributes || '[]') : []);
  const attrLabels = rawAttrs.map((a: any) => a.name || a.terms?.[0] || String(a));

  const currencySym = (r.currency_symbol && r.currency_symbol !== 'EGP') 
    ? r.currency_symbol 
    : (r.currencySymbol && r.currencySymbol !== 'EGP') 
      ? r.currencySymbol 
      : '৳';

  return {
    id: Number(r.id),
    name: r.name || '',
    slug: r.slug || '',
    type: r.type || 'simple',
    sku: r.sku || '',
    price,
    regularPrice,
    salePrice,
    currencySymbol: currencySym,
    priceRange: null,
    onSale,
    discountPercent,
    inStock,
    stockText: r.stock_text || r.stockText || (inStock ? 'In stock' : 'Out of stock'),
    primaryImage: primaryImg,
    hoverImage: hoverImg || null,
    categories,
    brands,
    attrLabels,
    primary_image: primaryImg,
    hover_image: hoverImg || null,
    regular_price: regularPrice,
    sale_price: salePrice,
    on_sale: onSale,
    discount_percent: discountPercent,
    in_stock: inStock,
    stock_text: r.stock_text || r.stockText || (inStock ? 'In stock' : 'Out of stock'),
    currency_symbol: currencySym,
  };
}

export async function getAllShopProducts(): Promise<CatalogProductItem[]> {
  await ensureInit();

  if (pgConnected && pool) {
    try {
      const res = await pool.query('SELECT * FROM nexsolia_products ORDER BY id ASC');
      return res.rows.map(toCatalogProduct);
    } catch (err) {
      console.warn('PostgreSQL query for shop products failed, falling back to local store:', err);
    }
  }

  const items = readLocalProducts();
  return items.map(toCatalogProduct);
}

export async function getAllDbProducts(): Promise<ProductItem[]> {
  await ensureInit();

  if (pgConnected && pool) {
    try {
      const res = await pool.query('SELECT * FROM nexsolia_products ORDER BY id ASC');
      return res.rows.map((r: any) => ({
        ...r,
        price: Number(r.price),
        regular_price: Number(r.regular_price),
        sale_price: r.sale_price ? Number(r.sale_price) : null,
        gallery: typeof r.gallery === 'string' ? JSON.parse(r.gallery) : r.gallery,
        categories: typeof r.categories === 'string' ? JSON.parse(r.categories) : r.categories,
        brands: typeof r.brands === 'string' ? JSON.parse(r.brands) : r.brands,
        attributes: typeof r.attributes === 'string' ? JSON.parse(r.attributes) : r.attributes,
      }));
    } catch (err) {
      console.warn('PostgreSQL fetch all products failed, falling back to local store:', err);
    }
  }

  return readLocalProducts();
}

export async function getDbProductDetailsBySlug(slug: string): Promise<{
  product: CatalogProductItem;
  details: {
    shortDescription: string;
    description: string;
    gallery: { src: string; thumb: string; alt: string }[];
    attributes: { name: string; terms: string[] }[];
  };
} | null> {
  await ensureInit();
  const clean = decodeURIComponent(slug).toLowerCase().trim();

  let p: any = null;

  if (pgConnected && pool) {
    try {
      const res = await pool.query('SELECT * FROM nexsolia_products WHERE LOWER(slug) = $1 LIMIT 1', [clean]);
      if (res.rows.length > 0) {
        p = res.rows[0];
      }
    } catch (err) {
      console.warn('PostgreSQL fetch product by slug failed:', err);
    }
  }

  if (!p) {
    const items = readLocalProducts();
    p = items.find((item) => item.slug.toLowerCase() === clean);
  }

  if (!p) return null;

  const safeUrl = (url: string): string => {
    if (!url) return '';
    try {
      return encodeURI(decodeURI(url));
    } catch {
      return encodeURI(url);
    }
  };

  const catProd = toCatalogProduct(p);
  const galleryRaw = Array.isArray(p.gallery) ? p.gallery : (typeof p.gallery === 'string' ? JSON.parse(p.gallery || '[]') : []);
  const formattedGallery = galleryRaw.map((g: any) => {
    if (typeof g === 'string') {
      const u = safeUrl(g);
      return { src: u, thumb: u, alt: catProd.name };
    }
    const src = safeUrl(g.src || catProd.primaryImage);
    const thumb = safeUrl(g.thumb || g.src || catProd.primaryImage);
    return {
      src,
      thumb,
      alt: g.alt || catProd.name,
    };
  });

  const attributesRaw = Array.isArray(p.attributes) ? p.attributes : (typeof p.attributes === 'string' ? JSON.parse(p.attributes || '[]') : []);
  const formattedAttributes = attributesRaw.map((a: any) => ({
    name: a.name || 'Specification',
    terms: Array.isArray(a.terms) ? a.terms : Array.isArray(a.options) ? a.options : [String(a)],
  }));

  return {
    product: catProd,
    details: {
      shortDescription: p.short_description || '',
      description: p.description || '',
      gallery: formattedGallery.length > 0 ? formattedGallery : [{ src: catProd.primaryImage, thumb: catProd.primaryImage, alt: catProd.name }],
      attributes: formattedAttributes,
    },
  };
}

export async function createProduct(data: Partial<ProductItem>): Promise<ProductItem> {
  await ensureInit();

  const items = readLocalProducts();
  const newId = items.length > 0 ? Math.max(...items.map((p) => p.id)) + 1 : 1;
  const slug = (data.slug || data.name?.toLowerCase().replace(/[^a-z0-9]+/g, '-') || `product-${newId}`).replace(/^-+|-+$/g, '');

  const newProduct: ProductItem = {
    id: newId,
    original_id: newId,
    name: data.name || 'New Smart Product',
    slug,
    type: data.type || 'simple',
    sku: data.sku || `NEX-${newId}`,
    price: Number(data.price) || 0,
    regular_price: Number(data.regular_price) || Number(data.price) || 0,
    sale_price: data.sale_price ? Number(data.sale_price) : null,
    currency_symbol: data.currency_symbol && data.currency_symbol !== 'EGP' ? data.currency_symbol : '৳',
    on_sale: !!data.on_sale,
    discount_percent: data.discount_percent || 0,
    in_stock: data.in_stock ?? true,
    stock_count: Number(data.stock_count) ?? 10,
    stock_text: (data.in_stock ?? true) ? 'In stock' : 'Out of stock',
    primary_image: data.primary_image || '',
    hover_image: data.hover_image || data.primary_image || '',
    gallery: data.gallery || (data.primary_image ? [data.primary_image] : []),
    categories: data.categories || [],
    brands: data.brands || [],
    short_description: data.short_description || '',
    description: data.description || '',
    attributes: data.attributes || [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  // Save to local store
  items.unshift(newProduct);
  writeLocalProducts(items);

  // If PG connected, also insert to PG
  if (pgConnected && pool) {
    try {
      await pool.query(
        `INSERT INTO nexsolia_products (
          id, original_id, name, slug, type, sku, price, regular_price, sale_price,
          currency_symbol, on_sale, discount_percent, in_stock, stock_count, stock_text,
          primary_image, hover_image, gallery, categories, brands,
          short_description, description, attributes, created_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25)`,
        [
          newProduct.id,
          newProduct.original_id,
          newProduct.name,
          newProduct.slug,
          newProduct.type,
          newProduct.sku,
          newProduct.price,
          newProduct.regular_price,
          newProduct.sale_price,
          newProduct.currency_symbol,
          newProduct.on_sale,
          newProduct.discount_percent,
          newProduct.in_stock,
          newProduct.stock_count,
          newProduct.stock_text,
          newProduct.primary_image,
          newProduct.hover_image,
          JSON.stringify(newProduct.gallery),
          JSON.stringify(newProduct.categories),
          JSON.stringify(newProduct.brands),
          newProduct.short_description,
          newProduct.description,
          JSON.stringify(newProduct.attributes),
          newProduct.created_at,
          newProduct.updated_at,
        ]
      );
    } catch (e) {
      console.warn('PG insert error:', e);
    }
  }

  return newProduct;
}

export async function updateProduct(id: number | string, data: Partial<ProductItem>): Promise<ProductItem | null> {
  await ensureInit();
  const numId = Number(id);
  const items = readLocalProducts();
  const index = items.findIndex((p) => p.id === numId);

  if (index === -1) return null;

  const existing = items[index];
  const updated: ProductItem = {
    ...existing,
    ...data,
    id: existing.id,
    price: data.price !== undefined ? Number(data.price) : existing.price,
    regular_price: data.regular_price !== undefined ? Number(data.regular_price) : existing.regular_price,
    sale_price: data.sale_price !== undefined ? (data.sale_price ? Number(data.sale_price) : null) : existing.sale_price,
    stock_count: data.stock_count !== undefined ? Number(data.stock_count) : existing.stock_count,
    in_stock: data.in_stock !== undefined ? Boolean(data.in_stock) : existing.in_stock,
    updated_at: new Date().toISOString(),
  };

  updated.stock_text = updated.in_stock ? (updated.stock_count > 0 ? 'In stock' : 'Out of stock') : 'Out of stock';

  items[index] = updated;
  writeLocalProducts(items);

  if (pgConnected && pool) {
    try {
      await pool.query(
        `UPDATE nexsolia_products SET
          name = $1, slug = $2, type = $3, sku = $4, price = $5, regular_price = $6, sale_price = $7,
          on_sale = $8, discount_percent = $9, in_stock = $10, stock_count = $11, stock_text = $12,
          primary_image = $13, hover_image = $14, gallery = $15, categories = $16, brands = $17,
          short_description = $18, description = $19, attributes = $20, updated_at = NOW()
        WHERE id = $21`,
        [
          updated.name,
          updated.slug,
          updated.type,
          updated.sku,
          updated.price,
          updated.regular_price,
          updated.sale_price,
          updated.on_sale,
          updated.discount_percent,
          updated.in_stock,
          updated.stock_count,
          updated.stock_text,
          updated.primary_image,
          updated.hover_image,
          JSON.stringify(updated.gallery),
          JSON.stringify(updated.categories),
          JSON.stringify(updated.brands),
          updated.short_description,
          updated.description,
          JSON.stringify(updated.attributes),
          numId,
        ]
      );
    } catch (e) {
      console.warn('PG update error:', e);
    }
  }

  return updated;
}

export async function deleteProduct(id: number | string): Promise<boolean> {
  await ensureInit();
  const numId = Number(id);
  const items = readLocalProducts();
  const filtered = items.filter((p) => p.id !== numId);

  if (filtered.length === items.length) return false;

  writeLocalProducts(filtered);

  if (pgConnected && pool) {
    try {
      await pool.query('DELETE FROM nexsolia_products WHERE id = $1', [numId]);
    } catch (e) {
      console.warn('PG delete error:', e);
    }
  }

  return true;
}

// ==========================================
// ORDERS MANAGEMENT METHODS
// ==========================================

export async function getOrders(params?: {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{ orders: Order[]; total: number; page: number; totalPages: number }> {
  await ensureInit();

  const page = Math.max(1, params?.page || 1);
  const limit = Math.max(1, params?.limit || 20);

  if (pgConnected && pool) {
    try {
      let conditions: string[] = [];
      let values: any[] = [];
      let idx = 1;

      if (params?.search) {
        conditions.push(`(order_number ILIKE $${idx} OR customer_name ILIKE $${idx} OR customer_phone ILIKE $${idx})`);
        values.push(`%${params.search}%`);
        idx++;
      }

      if (params?.status && params.status !== 'all') {
        conditions.push(`status = $${idx}`);
        values.push(params.status);
        idx++;
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const countRes = await pool.query(`SELECT COUNT(*) FROM nexsolia_orders ${whereClause}`, values);
      const total = parseInt(countRes.rows[0].count, 10);

      const offset = (page - 1) * limit;
      values.push(limit, offset);
      const dataRes = await pool.query(
        `SELECT * FROM nexsolia_orders ${whereClause} ORDER BY created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
        values
      );

      return {
        orders: dataRes.rows.map((r: any) => ({
          ...r,
          total_amount: Number(r.total_amount),
          items: typeof r.items === 'string' ? JSON.parse(r.items) : r.items,
        })),
        total,
        page,
        totalPages: Math.ceil(total / limit),
      };
    } catch {
      // Fallback
    }
  }

  let items = readLocalOrders();

  if (params?.search) {
    const s = params.search.toLowerCase();
    items = items.filter(
      (o) =>
        o.order_number.toLowerCase().includes(s) ||
        o.customer_name.toLowerCase().includes(s) ||
        o.customer_phone.toLowerCase().includes(s)
    );
  }

  if (params?.status && params.status !== 'all') {
    items = items.filter((o) => o.status === params.status);
  }

  const total = items.length;
  const offset = (page - 1) * limit;
  const paginated = items.slice(offset, offset + limit);

  return {
    orders: paginated,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getOrderById(id: number | string): Promise<Order | null> {
  await ensureInit();
  const numId = Number(id);

  if (pgConnected && pool) {
    try {
      const res = await pool.query('SELECT * FROM nexsolia_orders WHERE id = $1 LIMIT 1', [numId]);
      if (res.rows.length > 0) {
        const r = res.rows[0];
        return {
          ...r,
          total_amount: Number(r.total_amount),
          items: typeof r.items === 'string' ? JSON.parse(r.items) : r.items,
        };
      }
    } catch {
      // Fallback
    }
  }

  const items = readLocalOrders();
  return items.find((o) => o.id === numId || String(o.id) === String(id)) || null;
}

export async function createOrder(data: Partial<Order>): Promise<Order> {
  await ensureInit();
  const items = readLocalOrders();
  const newId = items.length > 0 ? Math.max(...items.map((o) => o.id)) + 1 : 1;
  const orderNumber = data.order_number || `NEX-${1040 + newId}`;

  const newOrder: Order = {
    id: newId,
    order_number: orderNumber,
    customer_name: data.customer_name || 'Walk-in Client',
    customer_phone: data.customer_phone || '+880 1700-000000',
    customer_email: data.customer_email || '',
    shipping_address: data.shipping_address || 'Dhaka, Bangladesh',
    city: data.city || 'Dhaka',
    status: data.status || 'pending',
    total_amount: Number(data.total_amount) || 0,
    payment_method: data.payment_method || 'Cash on Delivery',
    notes: data.notes || '',
    items: data.items || [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  items.unshift(newOrder);
  writeLocalOrders(items);

  if (pgConnected && pool) {
    try {
      await pool.query(
        `INSERT INTO nexsolia_orders (
          id, order_number, customer_name, customer_phone, customer_email,
          shipping_address, city, status, total_amount, payment_method, notes, items, created_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
        [
          newOrder.id,
          newOrder.order_number,
          newOrder.customer_name,
          newOrder.customer_phone,
          newOrder.customer_email,
          newOrder.shipping_address,
          newOrder.city,
          newOrder.status,
          newOrder.total_amount,
          newOrder.payment_method,
          newOrder.notes,
          JSON.stringify(newOrder.items),
          newOrder.created_at,
          newOrder.updated_at,
        ]
      );
      // Deduct stock in real-time for ordered items
      if (Array.isArray(newOrder.items)) {
        for (const itm of newOrder.items) {
          const qty = Math.max(1, Number(itm.quantity) || 1);
          const itmId = itm.product_id;
          const itmSlug = (itm as any).slug;
          if (itmId || itmSlug) {
            await pool.query(
              `UPDATE nexsolia_products
               SET 
                 stock_count = GREATEST(0, stock_count - $1),
                 in_stock = CASE WHEN GREATEST(0, stock_count - $1) = 0 THEN false ELSE in_stock END,
                 stock_text = CASE WHEN GREATEST(0, stock_count - $1) = 0 THEN 'Out of stock' ELSE stock_text END,
                 updated_at = NOW()
               WHERE id = $2 OR slug = $3`,
              [qty, itmId || 0, itmSlug || '']
            ).catch(() => {});
          }
        }
      }
    } catch (e) {
      console.warn('PG order insert error:', e);
    }
  }

  return newOrder;
}

export async function updateOrderStatus(id: number | string, status: Order['status'], notes?: string): Promise<Order | null> {
  await ensureInit();
  const numId = Number(id);
  const items = readLocalOrders();
  const index = items.findIndex((o) => o.id === numId);

  if (index === -1) return null;

  items[index].status = status;
  if (notes !== undefined) {
    items[index].notes = notes;
  }
  items[index].updated_at = new Date().toISOString();

  writeLocalOrders(items);

  if (pgConnected && pool) {
    try {
      await pool.query(
        `UPDATE nexsolia_orders SET status = $1, notes = COALESCE($2, notes), updated_at = NOW() WHERE id = $3`,
        [status, notes, numId]
      );
    } catch (e) {
      console.warn('PG order status update error:', e);
    }
  }

  return items[index];
}

export async function deleteOrder(id: number | string): Promise<boolean> {
  await ensureInit();
  const numId = Number(id);
  const items = readLocalOrders();
  const filtered = items.filter((o) => o.id !== numId);

  if (filtered.length === items.length) return false;

  writeLocalOrders(filtered);

  if (pgConnected && pool) {
    try {
      await pool.query('DELETE FROM nexsolia_orders WHERE id = $1', [numId]);
    } catch (e) {
      console.warn('PG order delete error:', e);
    }
  }

  return true;
}

// ==========================================
// ADMIN DASHBOARD STATS
// ==========================================

export async function getAdminStats() {
  await ensureInit();

  if (pgConnected && pool) {
    try {
      const pRes = await pool.query(`
        SELECT 
          COUNT(*)::int as total,
          COUNT(*) FILTER (WHERE in_stock = true)::int as in_stock,
          COUNT(*) FILTER (WHERE in_stock = false)::int as out_of_stock,
          COUNT(*) FILTER (WHERE in_stock = true AND stock_count <= 5)::int as low_stock
        FROM nexsolia_products
      `);
      const oRes = await pool.query(`
        SELECT 
          COUNT(*)::int as total,
          COUNT(*) FILTER (WHERE status = 'pending')::int as pending,
          COUNT(*) FILTER (WHERE status = 'processing')::int as processing,
          COUNT(*) FILTER (WHERE status = 'completed')::int as completed,
          COUNT(*) FILTER (WHERE status = 'cancelled')::int as cancelled,
          COALESCE(SUM(total_amount) FILTER (WHERE status != 'cancelled'), 0)::numeric as revenue
        FROM nexsolia_orders
      `);
      const recentOrdersRes = await pool.query(`
        SELECT * FROM nexsolia_orders ORDER BY created_at DESC LIMIT 5
      `);
      const lowStockRes = await pool.query(`
        SELECT * FROM nexsolia_products WHERE in_stock = true AND stock_count <= 5 ORDER BY stock_count ASC LIMIT 6
      `);

      const pData = pRes.rows[0];
      const oData = oRes.rows[0];

      return {
        totalProducts: pData.total,
        inStockProducts: pData.in_stock,
        outOfStockProducts: pData.out_of_stock,
        lowStockProducts: pData.low_stock,
        totalOrders: oData.total,
        pendingOrders: oData.pending,
        processingOrders: oData.processing,
        completedOrders: oData.completed,
        cancelledOrders: oData.cancelled,
        totalRevenue: Number(oData.revenue),
        recentOrders: recentOrdersRes.rows.map((r: any) => ({
          ...r,
          total_amount: Number(r.total_amount),
          items: typeof r.items === 'string' ? JSON.parse(r.items) : r.items,
        })),
        lowStockList: lowStockRes.rows.map((r: any) => ({
          ...r,
          price: Number(r.price),
          regular_price: Number(r.regular_price),
          gallery: typeof r.gallery === 'string' ? JSON.parse(r.gallery) : r.gallery,
          categories: typeof r.categories === 'string' ? JSON.parse(r.categories) : r.categories,
          brands: typeof r.brands === 'string' ? JSON.parse(r.brands) : r.brands,
        })),
      };
    } catch (e) {
      console.warn('PG admin stats query error, falling back to local store:', e);
    }
  }

  const prods = readLocalProducts();
  const ords = readLocalOrders();

  const totalProducts = prods.length;
  const inStockProducts = prods.filter((p) => p.in_stock).length;
  const outOfStockProducts = totalProducts - inStockProducts;
  const lowStockProducts = prods.filter((p) => p.in_stock && p.stock_count <= 5).length;

  const totalOrders = ords.length;
  const pendingOrders = ords.filter((o) => o.status === 'pending').length;
  const processingOrders = ords.filter((o) => o.status === 'processing').length;
  const completedOrders = ords.filter((o) => o.status === 'completed').length;
  const cancelledOrders = ords.filter((o) => o.status === 'cancelled').length;

  const totalRevenue = ords
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + (o.total_amount || 0), 0);

  return {
    totalProducts,
    inStockProducts,
    outOfStockProducts,
    lowStockProducts,
    totalOrders,
    pendingOrders,
    processingOrders,
    completedOrders,
    cancelledOrders,
    totalRevenue,
    recentOrders: ords.slice(0, 5),
    lowStockList: prods.filter((p) => p.stock_count <= 5).slice(0, 6),
  };
}

// ==========================================
// CATEGORY MANAGEMENT
// ==========================================
export interface DbCategory {
  id: number;
  original_id?: number | null;
  name: string;
  slug: string;
  parent_id: number;
  parent_slug: string | null;
  description: string;
  image: string;
  sort_order?: number;
  product_count?: number;
  created_at?: string;
  updated_at?: string;
}

const CATEGORIES_STORE_PATH = path.join(process.cwd(), 'src', 'data', 'categories-store.json');
const BRANDS_STORE_PATH = path.join(process.cwd(), 'src', 'data', 'brands-store.json');

function readLocalCategories(): DbCategory[] {
  try {
    if (!fs.existsSync(CATEGORIES_STORE_PATH)) return [];
    return JSON.parse(fs.readFileSync(CATEGORIES_STORE_PATH, 'utf-8')) || [];
  } catch {
    return [];
  }
}

function writeLocalCategories(cats: DbCategory[]): void {
  try {
    fs.writeFileSync(CATEGORIES_STORE_PATH, JSON.stringify(cats, null, 2), 'utf-8');
  } catch (e) {
    console.error('Failed to write local categories store:', e);
  }
}

export async function getDbCategories(): Promise<DbCategory[]> {
  await ensureInit();
  const pool = getPool();
  if (pool) {
    try {
      const res = await pool.query(`
        SELECT c.*,
          (
            SELECT COUNT(*) 
            FROM nexsolia_products p 
            WHERE p.categories::text ILIKE '%' || c.slug || '%'
          ) AS product_count
        FROM nexsolia_categories c
        ORDER BY c.parent_id ASC, c.name ASC
      `);
      return res.rows.map((r: any) => ({
        id: r.id,
        original_id: r.original_id,
        name: r.name,
        slug: r.slug,
        parent_id: Number(r.parent_id) || 0,
        parent_slug: r.parent_slug || null,
        description: r.description || '',
        image: r.image || '',
        sort_order: r.sort_order || 0,
        product_count: parseInt(r.product_count || '0', 10),
        created_at: r.created_at ? new Date(r.created_at).toISOString() : '',
        updated_at: r.updated_at ? new Date(r.updated_at).toISOString() : '',
      }));
    } catch (e) {
      console.warn('PG getDbCategories error:', e);
    }
  }
  return readLocalCategories();
}

export async function getDbCategoryById(id: number | string): Promise<DbCategory | null> {
  await ensureInit();
  const pool = getPool();
  const numId = parseInt(String(id), 10);
  if (pool && !isNaN(numId)) {
    try {
      const res = await pool.query(
        `SELECT * FROM nexsolia_categories WHERE id = $1 OR original_id = $1 LIMIT 1`,
        [numId]
      );
      if (res.rows.length > 0) {
        const r = res.rows[0];
        return {
          id: r.id,
          original_id: r.original_id,
          name: r.name,
          slug: r.slug,
          parent_id: Number(r.parent_id) || 0,
          parent_slug: r.parent_slug || null,
          description: r.description || '',
          image: r.image || '',
          sort_order: r.sort_order || 0,
          created_at: r.created_at ? new Date(r.created_at).toISOString() : '',
          updated_at: r.updated_at ? new Date(r.updated_at).toISOString() : '',
        };
      }
    } catch {}
  }
  const local = readLocalCategories();
  return local.find((c) => String(c.id) === String(id) || c.slug === String(id)) || null;
}

export async function createDbCategory(data: Partial<DbCategory>): Promise<DbCategory> {
  await ensureInit();
  const pool = getPool();
  const name = (data.name || '').trim();
  const slug = (
    data.slug ||
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
  ).trim();
  const parent_id = Number(data.parent_id) || 0;
  let parent_slug = data.parent_slug || null;

  if (parent_id > 0 && !parent_slug && pool) {
    try {
      const pRes = await pool.query(
        `SELECT slug FROM nexsolia_categories WHERE id = $1 OR original_id = $1 LIMIT 1`,
        [parent_id]
      );
      if (pRes.rows.length > 0) {
        parent_slug = pRes.rows[0].slug;
      }
    } catch {}
  }

  if (pool) {
    const res = await pool.query(
      `INSERT INTO nexsolia_categories (name, slug, parent_id, parent_slug, description, image, sort_order, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
       RETURNING *`,
      [
        name,
        slug,
        parent_id,
        parent_slug,
        data.description || '',
        data.image || '',
        data.sort_order || 0,
      ]
    );
    const r = res.rows[0];
    return {
      id: r.id,
      original_id: r.original_id,
      name: r.name,
      slug: r.slug,
      parent_id: Number(r.parent_id) || 0,
      parent_slug: r.parent_slug || null,
      description: r.description || '',
      image: r.image || '',
      sort_order: r.sort_order || 0,
      product_count: 0,
      created_at: new Date(r.created_at).toISOString(),
      updated_at: new Date(r.updated_at).toISOString(),
    };
  }

  // Local fallback
  const local = readLocalCategories();
  const newId = local.length > 0 ? Math.max(...local.map((c) => c.id)) + 1 : 1;
  const newCat: DbCategory = {
    id: newId,
    name,
    slug,
    parent_id,
    parent_slug,
    description: data.description || '',
    image: data.image || '',
    sort_order: data.sort_order || 0,
    product_count: 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  local.push(newCat);
  writeLocalCategories(local);
  return newCat;
}

export async function updateDbCategory(
  id: number | string,
  data: Partial<DbCategory>
): Promise<DbCategory | null> {
  await ensureInit();
  const pool = getPool();
  const numId = parseInt(String(id), 10);

  if (pool && !isNaN(numId)) {
    const updates: string[] = ['updated_at = NOW()'];
    const values: any[] = [];
    let pIdx = 1;

    if (data.name !== undefined) {
      updates.push(`name = $${pIdx++}`);
      values.push(data.name.trim());
    }
    if (data.slug !== undefined) {
      updates.push(`slug = $${pIdx++}`);
      values.push(data.slug.trim());
    }
    if (data.parent_id !== undefined) {
      updates.push(`parent_id = $${pIdx++}`);
      const pid = Number(data.parent_id) || 0;
      values.push(pid);

      let pslug = data.parent_slug || null;
      if (pid > 0 && !pslug) {
        const pRes = await pool.query(
          `SELECT slug FROM nexsolia_categories WHERE id = $1 OR original_id = $1 LIMIT 1`,
          [pid]
        );
        if (pRes.rows.length > 0) pslug = pRes.rows[0].slug;
      }
      updates.push(`parent_slug = $${pIdx++}`);
      values.push(pslug);
    }
    if (data.description !== undefined) {
      updates.push(`description = $${pIdx++}`);
      values.push(data.description);
    }
    if (data.image !== undefined) {
      updates.push(`image = $${pIdx++}`);
      values.push(data.image);
    }
    if (data.sort_order !== undefined) {
      updates.push(`sort_order = $${pIdx++}`);
      values.push(data.sort_order);
    }

    values.push(numId);
    const q = `UPDATE nexsolia_categories SET ${updates.join(', ')} WHERE id = $${pIdx} RETURNING *`;
    const res = await pool.query(q, values);
    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    return {
      id: r.id,
      original_id: r.original_id,
      name: r.name,
      slug: r.slug,
      parent_id: Number(r.parent_id) || 0,
      parent_slug: r.parent_slug || null,
      description: r.description || '',
      image: r.image || '',
      sort_order: r.sort_order || 0,
      created_at: new Date(r.created_at).toISOString(),
      updated_at: new Date(r.updated_at).toISOString(),
    };
  }

  const local = readLocalCategories();
  const idx = local.findIndex((c) => c.id === numId);
  if (idx === -1) return null;
  const current = local[idx];
  Object.assign(current, data, { updated_at: new Date().toISOString() });
  writeLocalCategories(local);
  return current;
}

export async function deleteDbCategory(id: number | string): Promise<boolean> {
  await ensureInit();
  const pool = getPool();
  const numId = parseInt(String(id), 10);
  if (pool && !isNaN(numId)) {
    // Unlink secondary categories referencing this parent
    await pool.query(
      `UPDATE nexsolia_categories SET parent_id = 0, parent_slug = NULL WHERE parent_id = $1`,
      [numId]
    );
    await pool.query(`DELETE FROM nexsolia_categories WHERE id = $1`, [numId]);
    return true;
  }
  const local = readLocalCategories();
  const idx = local.findIndex((c) => c.id === numId);
  if (idx === -1) return false;
  local.splice(idx, 1);
  writeLocalCategories(local);
  return true;
}

// ==========================================
// BRAND MANAGEMENT
// ==========================================
export interface DbBrand {
  id: number;
  original_id?: number | null;
  name: string;
  slug: string;
  logo: string;
  description: string;
  website: string;
  sort_order?: number;
  product_count?: number;
  created_at?: string;
  updated_at?: string;
}

function readLocalBrands(): DbBrand[] {
  try {
    if (!fs.existsSync(BRANDS_STORE_PATH)) return [];
    return JSON.parse(fs.readFileSync(BRANDS_STORE_PATH, 'utf-8')) || [];
  } catch {
    return [];
  }
}

function writeLocalBrands(brands: DbBrand[]): void {
  try {
    fs.writeFileSync(BRANDS_STORE_PATH, JSON.stringify(brands, null, 2), 'utf-8');
  } catch (e) {
    console.error('Failed to write local brands store:', e);
  }
}

export async function getDbBrands(): Promise<DbBrand[]> {
  await ensureInit();
  const pool = getPool();
  if (pool) {
    try {
      const res = await pool.query(`
        SELECT b.*,
          (
            SELECT COUNT(*) 
            FROM nexsolia_products p 
            WHERE p.brands::text ILIKE '%' || b.slug || '%'
          ) AS product_count
        FROM nexsolia_brands b
        ORDER BY b.name ASC
      `);
      return res.rows.map((r: any) => ({
        id: r.id,
        original_id: r.original_id,
        name: r.name,
        slug: r.slug,
        logo: r.logo || '',
        description: r.description || '',
        website: r.website || '',
        sort_order: r.sort_order || 0,
        product_count: parseInt(r.product_count || '0', 10),
        created_at: r.created_at ? new Date(r.created_at).toISOString() : '',
        updated_at: r.updated_at ? new Date(r.updated_at).toISOString() : '',
      }));
    } catch (e) {
      console.warn('PG getDbBrands error:', e);
    }
  }
  return readLocalBrands();
}

export async function getDbBrandById(id: number | string): Promise<DbBrand | null> {
  await ensureInit();
  const pool = getPool();
  const numId = parseInt(String(id), 10);
  if (pool && !isNaN(numId)) {
    try {
      const res = await pool.query(
        `SELECT * FROM nexsolia_brands WHERE id = $1 LIMIT 1`,
        [numId]
      );
      if (res.rows.length > 0) {
        const r = res.rows[0];
        return {
          id: r.id,
          original_id: r.original_id,
          name: r.name,
          slug: r.slug,
          logo: r.logo || '',
          description: r.description || '',
          website: r.website || '',
          sort_order: r.sort_order || 0,
          created_at: r.created_at ? new Date(r.created_at).toISOString() : '',
          updated_at: r.updated_at ? new Date(r.updated_at).toISOString() : '',
        };
      }
    } catch {}
  }
  const local = readLocalBrands();
  return local.find((b) => String(b.id) === String(id) || b.slug === String(id)) || null;
}

export async function createDbBrand(data: Partial<DbBrand>): Promise<DbBrand> {
  await ensureInit();
  const pool = getPool();
  const name = (data.name || '').trim();
  const slug = (
    data.slug ||
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
  ).trim();

  if (pool) {
    const res = await pool.query(
      `INSERT INTO nexsolia_brands (name, slug, logo, description, website, sort_order, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
       RETURNING *`,
      [
        name,
        slug,
        data.logo || '',
        data.description || '',
        data.website || '',
        data.sort_order || 0,
      ]
    );
    const r = res.rows[0];
    return {
      id: r.id,
      original_id: r.original_id,
      name: r.name,
      slug: r.slug,
      logo: r.logo || '',
      description: r.description || '',
      website: r.website || '',
      sort_order: r.sort_order || 0,
      product_count: 0,
      created_at: new Date(r.created_at).toISOString(),
      updated_at: new Date(r.updated_at).toISOString(),
    };
  }

  const local = readLocalBrands();
  const newId = local.length > 0 ? Math.max(...local.map((b) => b.id)) + 1 : 1;
  const newBrand: DbBrand = {
    id: newId,
    name,
    slug,
    logo: data.logo || '',
    description: data.description || '',
    website: data.website || '',
    sort_order: data.sort_order || 0,
    product_count: 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  local.push(newBrand);
  writeLocalBrands(local);
  return newBrand;
}

export async function updateDbBrand(
  id: number | string,
  data: Partial<DbBrand>
): Promise<DbBrand | null> {
  await ensureInit();
  const pool = getPool();
  const numId = parseInt(String(id), 10);

  if (pool && !isNaN(numId)) {
    const updates: string[] = ['updated_at = NOW()'];
    const values: any[] = [];
    let pIdx = 1;

    if (data.name !== undefined) {
      updates.push(`name = $${pIdx++}`);
      values.push(data.name.trim());
    }
    if (data.slug !== undefined) {
      updates.push(`slug = $${pIdx++}`);
      values.push(data.slug.trim());
    }
    if (data.logo !== undefined) {
      updates.push(`logo = $${pIdx++}`);
      values.push(data.logo);
    }
    if (data.description !== undefined) {
      updates.push(`description = $${pIdx++}`);
      values.push(data.description);
    }
    if (data.website !== undefined) {
      updates.push(`website = $${pIdx++}`);
      values.push(data.website);
    }
    if (data.sort_order !== undefined) {
      updates.push(`sort_order = $${pIdx++}`);
      values.push(data.sort_order);
    }

    values.push(numId);
    const q = `UPDATE nexsolia_brands SET ${updates.join(', ')} WHERE id = $${pIdx} RETURNING *`;
    const res = await pool.query(q, values);
    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    return {
      id: r.id,
      original_id: r.original_id,
      name: r.name,
      slug: r.slug,
      logo: r.logo || '',
      description: r.description || '',
      website: r.website || '',
      sort_order: r.sort_order || 0,
      created_at: new Date(r.created_at).toISOString(),
      updated_at: new Date(r.updated_at).toISOString(),
    };
  }

  const local = readLocalBrands();
  const idx = local.findIndex((b) => b.id === numId);
  if (idx === -1) return null;
  const current = local[idx];
  Object.assign(current, data, { updated_at: new Date().toISOString() });
  writeLocalBrands(local);
  return current;
}

export async function deleteDbBrand(id: number | string): Promise<boolean> {
  await ensureInit();
  const pool = getPool();
  const numId = parseInt(String(id), 10);
  if (pool && !isNaN(numId)) {
    await pool.query(`DELETE FROM nexsolia_brands WHERE id = $1`, [numId]);
    return true;
  }
  const local = readLocalBrands();
  const idx = local.findIndex((b) => b.id === numId);
  if (idx === -1) return false;
  local.splice(idx, 1);
  writeLocalBrands(local);
  return true;
}

// ==========================================
// REAL-TIME STOCK MANAGEMENT
// ==========================================
export async function updateDbProductStock(
  idOrSlug: number | string,
  data: { stock_count?: number; in_stock?: boolean; stock_text?: string }
): Promise<{ success: boolean; product?: ProductItem; error?: string }> {
  await ensureInit();
  const pool = getPool();
  const isNumeric = !isNaN(Number(idOrSlug));
  const numId = isNumeric ? parseInt(String(idOrSlug), 10) : 0;
  const slug = String(idOrSlug);

  let newStockCount: number | undefined = undefined;
  if (data.stock_count !== undefined) {
    newStockCount = Math.max(0, parseInt(String(data.stock_count), 10) || 0);
  }

  let inStock: boolean | undefined = data.in_stock;
  if (inStock === undefined && newStockCount !== undefined) {
    inStock = newStockCount > 0;
  }

  let stockText = data.stock_text;
  if (!stockText && inStock !== undefined) {
    if (inStock) {
      const count = newStockCount !== undefined ? newStockCount : 10;
      stockText = count <= 5 ? `Only ${count} left in stock` : 'In stock';
    } else {
      stockText = 'Out of stock';
    }
  }

  if (pool) {
    try {
      const updates: string[] = ['updated_at = NOW()'];
      const values: any[] = [];
      let pIdx = 1;

      if (newStockCount !== undefined) {
        updates.push(`stock_count = $${pIdx++}`);
        values.push(newStockCount);
      }
      if (inStock !== undefined) {
        updates.push(`in_stock = $${pIdx++}`);
        values.push(inStock);
      }
      if (stockText !== undefined) {
        updates.push(`stock_text = $${pIdx++}`);
        values.push(stockText);
      }

      values.push(isNumeric ? numId : slug);
      const whereField = isNumeric ? `id = $${pIdx}` : `slug = $${pIdx}`;
      const q = `UPDATE nexsolia_products SET ${updates.join(', ')} WHERE ${whereField} RETURNING *`;
      const res = await pool.query(q, values);

      if (res.rows.length === 0) {
        return { success: false, error: 'Product not found' };
      }

      const r = res.rows[0];
      const prod: ProductItem = {
        id: r.id,
        original_id: r.original_id,
        name: r.name,
        slug: r.slug,
        type: r.type,
        sku: r.sku,
        price: Number(r.price),
        regular_price: Number(r.regular_price),
        sale_price: r.sale_price ? Number(r.sale_price) : null,
        currency_symbol: r.currency_symbol,
        on_sale: r.on_sale,
        discount_percent: r.discount_percent,
        in_stock: r.in_stock,
        stock_count: r.stock_count,
        stock_text: r.stock_text,
        primary_image: r.primary_image,
        hover_image: r.hover_image,
        gallery: typeof r.gallery === 'string' ? JSON.parse(r.gallery) : r.gallery,
        categories: typeof r.categories === 'string' ? JSON.parse(r.categories) : r.categories,
        brands: typeof r.brands === 'string' ? JSON.parse(r.brands) : r.brands,
        short_description: r.short_description,
        description: r.description,
        attributes: typeof r.attributes === 'string' ? JSON.parse(r.attributes) : r.attributes,
        created_at: new Date(r.created_at).toISOString(),
        updated_at: new Date(r.updated_at).toISOString(),
      };

      return { success: true, product: prod };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  }

  // Local fallback
  const local = readLocalProducts();
  const prod = local.find((p) => p.id === numId || p.slug === slug);
  if (!prod) return { success: false, error: 'Product not found' };

  if (newStockCount !== undefined) prod.stock_count = newStockCount;
  if (inStock !== undefined) prod.in_stock = inStock;
  if (stockText !== undefined) prod.stock_text = stockText;
  prod.updated_at = new Date().toISOString();
  writeLocalProducts(local);
  return { success: true, product: prod };
}

export async function getDbProductLiveStock(idOrSlug: string | number): Promise<{
  id: number;
  slug: string;
  in_stock: boolean;
  stock_count: number;
  stock_text: string;
} | null> {
  const pool = getPool();
  const isNum = !isNaN(Number(idOrSlug));
  if (pool) {
    try {
      const q = isNum
        ? `SELECT id, slug, in_stock, stock_count, stock_text FROM nexsolia_products WHERE id = $1 LIMIT 1`
        : `SELECT id, slug, in_stock, stock_count, stock_text FROM nexsolia_products WHERE slug = $1 LIMIT 1`;
      const res = await pool.query(q, [
        isNum ? parseInt(String(idOrSlug), 10) : String(idOrSlug),
      ]);
      if (res.rows.length > 0) {
        const r = res.rows[0];
        return {
          id: r.id,
          slug: r.slug,
          in_stock: Boolean(r.in_stock),
          stock_count: Number(r.stock_count) || 0,
          stock_text: r.stock_text || (r.in_stock ? 'In stock' : 'Out of stock'),
        };
      }
    } catch {}
  }
  const local = readLocalProducts();
  const p = local.find(
    (x) => String(x.id) === String(idOrSlug) || x.slug === String(idOrSlug)
  );
  if (p) {
    return {
      id: p.id,
      slug: p.slug,
      in_stock: Boolean(p.in_stock),
      stock_count: Number(p.stock_count) || 0,
      stock_text: p.stock_text || (p.in_stock ? 'In stock' : 'Out of stock'),
    };
  }
  return null;
}

