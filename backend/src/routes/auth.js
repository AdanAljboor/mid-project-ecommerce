import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import Joi from 'joi';
import pool from '../db/connection.js';
import { JWT_SECRET } from '../config.js';

const router = Router();

const registerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).max(100).required()
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

router.post('/register', async (req, res, next) => {
  try {
    const { value, error } = registerSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    const exists = await pool.query('SELECT 1 FROM users WHERE email=$1', [value.email]);
    if (exists.rowCount) return res.status(409).json({ message: 'Email already used' });

    const hash = await bcrypt.hash(value.password, 10);
    const { rows } = await pool.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1,$2,$3) RETURNING id,name,email,role,created_at',
      [value.name, value.email, hash]
    );

    const token = jwt.sign({ id: rows[0].id, email: rows[0].email, role: rows[0].role }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ user: rows[0], token });
  } catch (e) { next(e); }
});

router.post('/login', async (req, res, next) => {
  try {
    const { value, error } = loginSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    const { rows } = await pool.query('SELECT * FROM users WHERE email=$1', [value.email]);
    if (!rows.length) return res.status(401).json({ message: 'Invalid credentials' });

    const ok = await bcrypt.compare(value.password, rows[0].password_hash);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

    const token = jwt.sign({ id: rows[0].id, email: rows[0].email, role: rows[0].role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({
      user: { id: rows[0].id, name: rows[0].name, email: rows[0].email, role: rows[0].role, created_at: rows[0].created_at },
      token
    });
  } catch (e) { next(e); }
});

export default router;
