import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { pool } from '../config/db';

export const authRouter = Router();
const Login = z.object({ email: z.string().email(), password: z.string().min(6) });

authRouter.post('/login', async (req, res) => {
  const parsed = Login.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Invalid login payload' });
  const [rows] = await pool.query<any[]>(`SELECT id,name,email,password_hash,role FROM users WHERE email=? LIMIT 1`, [parsed.data.email]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(parsed.data.password, user.password_hash))) return res.status(401).json({ message: 'Invalid credentials' });
  const payload = { id: user.id, email: user.email, role: user.role };
  const token = jwt.sign(payload, process.env.JWT_SECRET || 'replace-this-in-production', { expiresIn: '8h' });
  res.json({ token, user: { ...payload, name: user.name } });
});
