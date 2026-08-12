import { Router } from 'express';
import { pool } from '../config/db';
import { redis } from '../config/redis';
import { requireAuth } from '../middleware/auth';

export const dashboardRouter = Router();
dashboardRouter.use(requireAuth);
dashboardRouter.get('/', async (_req,res)=>{
  const cacheKey='dashboard:v1';
  const cached=await redis.get(cacheKey);
  if(cached) return res.json(JSON.parse(cached));
  const [[summary]] = await pool.query<any[]>(`SELECT COUNT(*) productCount, COALESCE(SUM(stock_qty),0) unitsInStock, COALESCE(SUM(stock_qty*unit_price),0) inventoryValue, SUM(stock_qty<=reorder_level) lowStockCount FROM products`);
  const [lowStock] = await pool.query<any[]>(`SELECT id,sku,name,stock_qty,reorder_level FROM products WHERE stock_qty<=reorder_level ORDER BY stock_qty ASC LIMIT 8`);
  const [recentMovements] = await pool.query<any[]>(`SELECT sm.id,p.name product_name,sm.movement_type,sm.quantity,sm.created_at FROM stock_movements sm JOIN products p ON p.id=sm.product_id ORDER BY sm.id DESC LIMIT 8`);
  const data={summary,lowStock,recentMovements};
  await redis.setEx(cacheKey,20,JSON.stringify(data));
  res.json(data);
});
