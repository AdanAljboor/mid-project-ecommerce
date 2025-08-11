import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from './connection.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function seed() {
  const file = path.join(__dirname, 'products.json');
  const raw = fs.readFileSync(file, 'utf-8');
  const data = JSON.parse(raw);

  for (const p of data) {
    await pool.query(
      'INSERT INTO products (name, description, price, image_url) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING',
      [p.name, p.description || null, Number(p.price), p.image_url || null]
    );
  }
  console.log('Products seeded');
  await pool.end();
}

seed().catch(async (e) => {
  console.error(e);
  await pool.end();
  process.exit(1);
});
