import { Router } from 'express';
import Joi from 'joi';
import pool from '../db/connection.js';
import { requireAuth } from '../middlewares/auth.js';

const router = Router();

const productSchema = Joi.object({
  name: Joi.string().min(2).max(200).required(),
  description: Joi.string().allow('', null),
  price: Joi.number().min(0).required(),
  image_url: Joi.string().uri().allow('', null)
});

router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT * FROM products ORDER BY id DESC');
    res.json(rows);
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT * FROM products WHERE id=$1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Not found' });
    res.json(rows[0]);
  } catch (e) { next(e); }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { value, error } = productSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    const { rows } = await pool.query(
      'INSERT INTO products (name, description, price, image_url) VALUES ($1,$2,$3,$4) RETURNING *',
      [value.name, value.description || null, value.price, value.image_url || null]
    );
    res.status(201).json(rows[0]);
  } catch (e) { next(e); }
});

router.put('/:id', requireAuth, async (req, res, next) => {
  try {
    const { value, error } = productSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    const { rows } = await pool.query(
      'UPDATE products SET name=$1, description=$2, price=$3, image_url=$4 WHERE id=$5 RETURNING *',
      [value.name, value.description || null, value.price, value.image_url || null, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Not found' });
    res.json(rows[0]);
  } catch (e) { next(e); }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM products WHERE id=$1', [req.params.id]);
    if (!rowCount) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (e) { next(e); }
});

export default router;
