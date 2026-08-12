# Inventory & Demand Forecasting Platform

A production-style portfolio project for inventory operations, stock movement tracking, low-stock monitoring, supplier/product management, and demand forecasting.

## Stack
- React + TypeScript + Vite
- Node.js + Express + TypeScript
- MySQL
- Redis
- Python + FastAPI forecasting service
- JWT authentication + RBAC
- Docker Compose
- GitLab CI + GitHub Actions

## Features
- Admin login with JWT
- Product and supplier management
- Stock-in / stock-out / adjustment workflows
- Inventory movement history and audit trail
- Low-stock alerts
- Dashboard KPIs
- Demand forecast generated from recent sales history
- Search and filtering
- Redis-backed dashboard caching
- Dockerized local environment

## Demo credentials
- Email: `admin@example.com`
- Password: `Admin123!`

## Quick start
```bash
cp .env.example .env
docker compose up --build
```
Open `http://localhost:8080`.

API health: `http://localhost:4000/api/health`
Forecast health: `http://localhost:8000/health`

## Important portfolio note
This is an independent demonstration project. It does not contain proprietary employer source code, production customer data, or confidential business logic.

## Repository layout
```text
apps/api        Express/TypeScript API
apps/web        React/TypeScript frontend
services/forecast  Python FastAPI forecasting service
docs            architecture notes
```

## Main API routes
- `POST /api/auth/login`
- `GET /api/dashboard`
- `GET|POST /api/products`
- `POST /api/products/:id/stock`
- `GET /api/products/:id/movements`
- `GET|POST /api/suppliers`
- `POST /api/forecast/:productId`

## Security
- JWT authentication
- Role checks for write operations
- Helmet headers
- Input validation with Zod
- Parameterized SQL queries
- Password hashing with bcrypt

## CI
Both GitLab CI and GitHub Actions run API/web TypeScript builds and Python syntax validation.
