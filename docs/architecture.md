# Architecture

The platform uses a simple service-oriented architecture suitable for a portfolio demonstration:

1. React web client calls the Express API.
2. Express owns authentication, products, suppliers, stock movements and dashboard aggregation.
3. MySQL stores transactional inventory data.
4. Redis caches dashboard summaries.
5. The Python FastAPI service receives historical daily sales values and returns a lightweight demand forecast.

The stock movement table is append-only and acts as the primary audit trail for inventory changes.
