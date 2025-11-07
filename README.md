
# Mock E-Commerce Full Stack App (Vibe Commerce) - Deliverable

Structure:
- backend/   -> Express + SQLite server (APIs as requested)
- frontend/  -> React (Vite) app

APIs implemented:
- GET /api/products
- POST /api/cart
- DELETE /api/cart/:id
- GET /api/cart
- PUT /api/cart/:id
- POST /api/checkout
- GET /api/receipts

Setup:
1. Start backend:
   cd backend
   npm install
   npm start

2. Start frontend:
   cd frontend
   npm install
   npm run start

Notes:
- The backend uses an sqlite DB file (backend/data.db) for persistence.
Link of the Video  https://youtu.be/zHva8_5KwZ8
