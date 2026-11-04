import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Pool } from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..', '..');

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:nexsolia_db_pass_2026@127.0.0.1:5434/nexsolia_db';
const pool = new Pool({
  connectionString,
  connectionTimeoutMillis: 5000,
});

async function main() {
  console.log('--- Updating Media URLs to Local Storage Path (/uploads/...) ---');

  // 1. PostgreSQL Updates
  const client = await pool.connect();
  try {
    console.log('[PostgreSQL] Updating nexsolia_products...');
    const p1 = await client.query(`
      UPDATE nexsolia_products 
      SET primary_image = REPLACE(REPLACE(primary_image, 'https://aura.eg/wp-content/uploads/', '/uploads/'), '/wp-content/uploads/', '/uploads/')
      WHERE primary_image LIKE '%aura.eg%' OR primary_image LIKE '%/wp-content/uploads/%'
    `);
    console.log(`  Updated primary_image: ${p1.rowCount} rows`);

    const p2 = await client.query(`
      UPDATE nexsolia_products 
      SET hover_image = REPLACE(REPLACE(hover_image, 'https://aura.eg/wp-content/uploads/', '/uploads/'), '/wp-content/uploads/', '/uploads/')
      WHERE hover_image LIKE '%aura.eg%' OR hover_image LIKE '%/wp-content/uploads/%'
    `);
    console.log(`  Updated hover_image: ${p2.rowCount} rows`);

    const p3 = await client.query(`
      UPDATE nexsolia_products 
      SET gallery = replace(replace(gallery::text, 'https://aura.eg/wp-content/uploads/', '/uploads/'), '/wp-content/uploads/', '/uploads/')::jsonb
      WHERE gallery::text LIKE '%aura.eg%' OR gallery::text LIKE '%/wp-content/uploads/%'
    `);
    console.log(`  Updated gallery: ${p3.rowCount} rows`);

    const p4 = await client.query(`
      UPDATE nexsolia_products 
      SET description = REPLACE(REPLACE(description, 'https://aura.eg/wp-content/uploads/', '/uploads/'), '/wp-content/uploads/', '/uploads/')
      WHERE description LIKE '%aura.eg%' OR description LIKE '%/wp-content/uploads/%'
    `);
    console.log(`  Updated description: ${p4.rowCount} rows`);

    const p5 = await client.query(`
      UPDATE nexsolia_products 
      SET short_description = REPLACE(REPLACE(short_description, 'https://aura.eg/wp-content/uploads/', '/uploads/'), '/wp-content/uploads/', '/uploads/')
      WHERE short_description LIKE '%aura.eg%' OR short_description LIKE '%/wp-content/uploads/%'
    `);
    console.log(`  Updated short_description: ${p5.rowCount} rows`);

    console.log('[PostgreSQL] Updating nexsolia_categories...');
    const c1 = await client.query(`
      UPDATE nexsolia_categories 
      SET image = REPLACE(REPLACE(image, 'https://aura.eg/wp-content/uploads/', '/uploads/'), '/wp-content/uploads/', '/uploads/')
      WHERE image LIKE '%aura.eg%' OR image LIKE '%/wp-content/uploads/%'
    `);
    console.log(`  Updated image: ${c1.rowCount} rows`);

    const c2 = await client.query(`
      UPDATE nexsolia_categories 
      SET description = REPLACE(REPLACE(description, 'https://aura.eg/wp-content/uploads/', '/uploads/'), '/wp-content/uploads/', '/uploads/')
      WHERE description LIKE '%aura.eg%' OR description LIKE '%/wp-content/uploads/%'
    `);
    console.log(`  Updated description: ${c2.rowCount} rows`);

    console.log('[PostgreSQL] Updating nexsolia_brands...');
    const b1 = await client.query(`
      UPDATE nexsolia_brands 
      SET logo = REPLACE(REPLACE(logo, 'https://aura.eg/wp-content/uploads/', '/uploads/'), '/wp-content/uploads/', '/uploads/')
      WHERE logo LIKE '%aura.eg%' OR logo LIKE '%/wp-content/uploads/%'
    `);
    console.log(`  Updated logo: ${b1.rowCount} rows`);
  } finally {
    client.release();
    await pool.end();
  }

  // 2. JSON Stores
  const jsonFiles = [
    'src/data/aura-catalog-lite.json',
    'src/data/aura-product-details.json',
    'src/data/products-store.json',
    'src/data/categories-store.json',
    'src/data/brands-store.json'
  ];

  for (const rel of jsonFiles) {
    const full = path.join(rootDir, rel);
    if (fs.existsSync(full)) {
      const original = fs.readFileSync(full, 'utf8');
      const updated = original
        .replaceAll('https://aura.eg/wp-content/uploads/', '/uploads/')
        .replaceAll('/wp-content/uploads/', '/uploads/');
      if (original !== updated) {
        fs.writeFileSync(full, updated, 'utf8');
        console.log(`[JSON] Replaced URLs in ${rel}`);
      } else {
        console.log(`[JSON] No aura.eg or wp-content URLs found in ${rel}`);
      }
    }
  }

  // 3. Layout Fonts
  const layoutPath = path.join(rootDir, 'src/app/layout.tsx');
  if (fs.existsSync(layoutPath)) {
    const original = fs.readFileSync(layoutPath, 'utf8');
    const updated = original
      .replaceAll('https://aura.eg/wp-content/uploads/', '/uploads/')
      .replaceAll('/wp-content/uploads/', '/uploads/');
    if (original !== updated) {
      fs.writeFileSync(layoutPath, updated, 'utf8');
      console.log(`[Code] Replaced font URLs in src/app/layout.tsx`);
    } else {
      console.log(`[Code] No aura.eg or wp-content URLs found in src/app/layout.tsx`);
    }
  }

  console.log('\n✅ All URLs successfully updated to local storage paths!');
}

main().catch(err => {
  console.error('Fatal error in updater:', err);
  process.exit(1);
});

