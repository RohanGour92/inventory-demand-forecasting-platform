import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../config/db';
import { allowRoles, requireAuth } from '../middleware/auth';
import type { AuthRequest } from '../types';

export const productsRouter = Router();
productsRouter.use(requireAuth);

productsRouter.get('/', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const like = `%${q}%`;
  const [rows] = await pool.query<any[]>(`
    SELECT p.*, s.name supplier_name,
      CASE WHEN p.stock_qty <= p.reorder_level THEN 1 ELSE 0 END AS low_stock
    FROM products p LEFT JOIN suppliers s ON s.id=p.supplier_id
    WHERE (?='' OR p.name LIKE ? OR p.sku LIKE ? OR p.category LIKE ?)
    ORDER BY p.id DESC`, [q, like, like, like]);
  res.json(rows);
});

const Product = z.object({
  sku: z.string().min(2), name: z.string().min(2), category: z.string().min(2),
  supplierId: z.number().int().positive().nullable().optional(), unitPrice: z.number().nonnegative(),
  stockQty: z.number().int().nonnegative().default(0), reorderLevel: z.number().int().nonnegative().default(10)
});

productsRouter.post('/', allowRoles('ADMIN','MANAGER'), async (req, res) => {
  const parsed = Product.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Invalid product', issues: parsed.error.flatten() });
  const p = parsed.data;
  const [r] = await pool.query<any>(`INSERT INTO products(sku,name,category,supplier_id,unit_price,stock_qty,reorder_level) VALUES(?,?,?,?,?,?,?)`, [p.sku,p.name,p.category,p.supplierId ?? null,p.unitPrice,p.stockQty,p.reorderLevel]);
  res.status(201).json({ id: r.insertId, ...p });
});

const Stock = z.object({ type: z.enum(['IN','OUT','ADJUSTMENT']), quantity: z.number().int(), note: z.string().max(255).optional() });
productsRouter.post('/:id/stock', allowRoles('ADMIN','MANAGER'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const parsed = Stock.safeParse(req.body);
  if (!parsed.success || !Number.isInteger(id)) return res.status(400).json({ message: 'Invalid stock request' });
  const { type, quantity, note } = parsed.data;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query<any[]>(`SELECT stock_qty FROM products WHERE id=? FOR UPDATE`, [id]);
    if (!rows.length) { await conn.rollback(); return res.status(404).json({ message: 'Product not found' }); }
    const current = Number(rows[0].stock_qty);
    const next = type === 'IN' ? current + Math.abs(quantity) : type === 'OUT' ? current - Math.abs(quantity) : current + quantity;
    if (next < 0) { await conn.rollback(); return res.status(400).json({ message: 'Insufficient stock' }); }
    await conn.query(`UPDATE products SET stock_qty=? WHERE id=?`, [next,id]);
    await conn.query(`INSERT INTO stock_movements(product_id,movement_type,quantity,note,created_by) VALUES(?,?,?,?,?)`, [id,type,quantity,note || null,req.user?.id || null]);
    if (type === 'OUT') await conn.query(`INSERT INTO daily_sales(product_id,sale_date,quantity) VALUES(?,CURDATE(),?) ON DUPLICATE KEY UPDATE quantity=quantity+VALUES(quantity)`, [id,Math.abs(quantity)]);
    await conn.commit();
    res.json({ productId:id, previousStock:current, stockQty:next });
  } catch (e) {
    await conn.rollback(); throw e;
  } finally { conn.release(); }
});

productsRouter.get('/:id/movements', async (req, res) => {
  const [rows] = await pool.query<any[]>(`SELECT sm.*,u.name created_by_name FROM stock_movements sm LEFT JOIN users u ON u.id=sm.created_by WHERE sm.product_id=? ORDER BY sm.id DESC LIMIT 100`, [Number(req.params.id)]);
  res.json(rows);
});
