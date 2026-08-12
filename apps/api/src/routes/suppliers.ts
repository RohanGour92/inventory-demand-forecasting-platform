import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../config/db';
import { allowRoles, requireAuth } from '../middleware/auth';

export const suppliersRouter = Router();
suppliersRouter.use(requireAuth);
suppliersRouter.get('/', async (_req,res) => { const [rows] = await pool.query(`SELECT * FROM suppliers ORDER BY name`); res.json(rows); });
const Supplier=z.object({name:z.string().min(2),email:z.string().email().optional().or(z.literal('')),phone:z.string().optional()});
suppliersRouter.post('/', allowRoles('ADMIN','MANAGER'), async(req,res)=>{
 const p=Supplier.safeParse(req.body); if(!p.success) return res.status(400).json({message:'Invalid supplier'});
 const [r]=await pool.query<any>(`INSERT INTO suppliers(name,email,phone) VALUES(?,?,?)`,[p.data.name,p.data.email||null,p.data.phone||null]);
 res.status(201).json({id:r.insertId,...p.data});
});
