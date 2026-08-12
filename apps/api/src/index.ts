import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { pool } from './config/db';
import { redis } from './config/redis';
import { bootstrapDatabase } from './services/bootstrap';
import { authRouter } from './routes/auth';
import { productsRouter } from './routes/products';
import { suppliersRouter } from './routes/suppliers';
import { dashboardRouter } from './routes/dashboard';
import { forecastRouter } from './routes/forecast';

async function start(){
  await pool.query('SELECT 1');
  await bootstrapDatabase();
  if(!redis.isOpen) await redis.connect();
  const app=express();
  app.use(helmet()); app.use(cors()); app.use(express.json());
  app.get('/api/health', async(_req,res)=>{ const [[db]]=await pool.query<any[]>('SELECT 1 ok'); res.json({status:'healthy',mysql:db.ok===1,redis:redis.isReady}); });
  app.use('/api/auth',authRouter);
  app.use('/api/products',productsRouter);
  app.use('/api/suppliers',suppliersRouter);
  app.use('/api/dashboard',dashboardRouter);
  app.use('/api/forecast',forecastRouter);
  app.use((err:any,_req:any,res:any,_next:any)=>{ console.error(err); res.status(500).json({message:'Internal server error'}); });
  const port=Number(process.env.PORT || 4000);
  app.listen(port,()=>console.log(`Inventory API listening on ${port}`));
}

start().catch(err=>{console.error(err);process.exit(1)});
