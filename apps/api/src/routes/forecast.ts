import { Router } from 'express';
import { pool } from '../config/db';
import { requireAuth } from '../middleware/auth';

export const forecastRouter = Router();
forecastRouter.use(requireAuth);
forecastRouter.post('/:productId', async (req,res)=>{
  const productId=Number(req.params.productId);
  const periods=Math.min(30,Math.max(3,Number(req.body?.periods || 7)));
  const [sales]=await pool.query<any[]>(`SELECT DATE_FORMAT(sale_date,'%Y-%m-%d') sale_date, quantity FROM daily_sales WHERE product_id=? ORDER BY sale_date ASC LIMIT 90`,[productId]);
  if(!sales.length) return res.status(404).json({message:'No sales history found'});
  const response=await fetch(`${process.env.FORECAST_URL || 'http://localhost:8000'}/forecast`,{
    method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({daily_sales:sales.map(s=>Number(s.quantity)),periods})
  });
  if(!response.ok) return res.status(502).json({message:'Forecast service unavailable'});
  const forecast=await response.json();
  res.json({productId,history:sales,forecast});
});
