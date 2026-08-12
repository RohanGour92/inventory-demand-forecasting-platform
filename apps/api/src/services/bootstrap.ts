import bcrypt from 'bcryptjs';
import { pool } from '../config/db';

const schema = [
`CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('ADMIN','MANAGER','VIEWER') NOT NULL DEFAULT 'VIEWER',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)`,
`CREATE TABLE IF NOT EXISTS suppliers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  email VARCHAR(160),
  phone VARCHAR(40),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)`,
`CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sku VARCHAR(80) UNIQUE NOT NULL,
  name VARCHAR(180) NOT NULL,
  category VARCHAR(120) NOT NULL,
  supplier_id INT NULL,
  unit_price DECIMAL(12,2) NOT NULL DEFAULT 0,
  stock_qty INT NOT NULL DEFAULT 0,
  reorder_level INT NOT NULL DEFAULT 10,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL
)`,
`CREATE TABLE IF NOT EXISTS stock_movements (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  movement_type ENUM('IN','OUT','ADJUSTMENT') NOT NULL,
  quantity INT NOT NULL,
  note VARCHAR(255),
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
)`,
`CREATE TABLE IF NOT EXISTS daily_sales (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  sale_date DATE NOT NULL,
  quantity INT NOT NULL,
  UNIQUE KEY uq_product_sale_date (product_id, sale_date),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
)`
];

export async function bootstrapDatabase() {
  for (const sql of schema) await pool.query(sql);

  const [users] = await pool.query<any[]>(`SELECT id FROM users WHERE email=? LIMIT 1`, ['admin@example.com']);
  if (!users.length) {
    const hash = await bcrypt.hash('Admin123!', 10);
    await pool.query(`INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,?)`, ['Portfolio Admin', 'admin@example.com', hash, 'ADMIN']);
  }

  const [suppliers] = await pool.query<any[]>(`SELECT id FROM suppliers LIMIT 1`);
  let supplierId: number;
  if (!suppliers.length) {
    const [r] = await pool.query<any>(`INSERT INTO suppliers(name,email,phone) VALUES(?,?,?)`, ['Demo Supplies Pvt Ltd', 'sales@example.com', '+91-9000000000']);
    supplierId = r.insertId;
  } else supplierId = suppliers[0].id;

  const [products] = await pool.query<any[]>(`SELECT id FROM products LIMIT 1`);
  if (!products.length) {
    const demo = [
      ['SKU-1001','Wireless Keyboard','Accessories',1499,42,12],
      ['SKU-1002','USB-C Dock','Accessories',3999,8,10],
      ['SKU-1003','27-inch Monitor','Displays',18999,17,8]
    ];
    for (const p of demo) {
      const [r] = await pool.query<any>(`INSERT INTO products(sku,name,category,supplier_id,unit_price,stock_qty,reorder_level) VALUES(?,?,?,?,?,?,?)`, [p[0],p[1],p[2],supplierId,p[3],p[4],p[5]]);
      const pid = r.insertId;
      for (let i=30;i>=1;i--) {
        const qty = Math.max(1, Math.round(4 + Math.sin(i/4)*2 + (31-i)*0.05));
        await pool.query(`INSERT INTO daily_sales(product_id,sale_date,quantity) VALUES(?, DATE_SUB(CURDATE(), INTERVAL ? DAY), ?)`, [pid, i, qty]);
      }
    }
  }
}
