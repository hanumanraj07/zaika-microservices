# Zomato Microservices Backend

A Zomato-style food ordering backend built with **Node.js**, **Express 5**, **PostgreSQL**, **MongoDB**, **RabbitMQ**, and an **API Gateway**.

## Architecture

```text
Client / Postman
       |
       v
  API Gateway (:4000)
   /             \
  v               v
User Order      Restaurant
Service (:5001) Service (:5002)
  |               |
  v               v
PostgreSQL      MongoDB
  |               ^
  +--> RabbitMQ --+
     (order_events)
```

## Services & Endpoints

### 1. API Gateway (`api-gateway/`, Port `4000`)
Proxies requests to the downstream services using `http-proxy-middleware`:
- `GET /health` — Gateway health check
- `/api/auth/*` → `http://localhost:5001`
- `/api/orders/*` → `http://localhost:5001`
- `/api/restaurants/*` → `http://localhost:5002`

### 2. User Order Service (`services/user-order-service/`, Port `5001`)
Uses **PostgreSQL** (`pg`), **JWT**, **bcryptjs**, and **RabbitMQ** (`amqplib` publisher). Auto-creates `users` and `orders` tables on startup.
- `GET /health`
- `POST /api/auth/register` — Register a user
- `POST /api/auth/login` — Login and receive a JWT
- `POST /api/orders` — Create an order (JWT required; publishes `order.created`)
- `GET /api/orders` — List authenticated user's orders (JWT required)
- `GET /api/orders/:id` — Get a single order (JWT required)
- `PATCH /api/orders/:id/cancel` — Cancel a `PLACED` order (JWT required; publishes `order.cancelled`)

### 3. Restaurant Service (`services/restaurant-service/`, Port `5002`)
Uses **MongoDB** (`mongoose`) and **RabbitMQ** (`amqplib` consumer listening on `order_events`).
- `GET /health`
- `POST /api/restaurants` — Create a restaurant
- `GET /api/restaurants` — List restaurants
- `GET /api/restaurants/:id` — Get a single restaurant
- `POST /api/restaurants/:restaurantId/foods` — Add a food item to a restaurant
- `GET /api/restaurants/:restaurantId/foods` — List food items for a restaurant

## Setup & Running

### Prerequisites
- **Node.js** (v22+)
- **PostgreSQL** (database `zomato_users`)
- **MongoDB** (local or MongoDB Atlas)
- **RabbitMQ** (e.g., Docker `rabbitmq:3-management` on port `5672`)

### 1. Install Dependencies
```bash
cd services/user-order-service && npm install
cd ../restaurant-service && npm install
cd ../../api-gateway && npm install
```

### 2. Configure `.env` Files
- `api-gateway/.env`: `PORT=4000`, `USER_ORDER_SERVICE_URL=http://localhost:5001`, `RESTAURANT_SERVICE_URL=http://localhost:5002`
- `services/user-order-service/.env`: `PORT=5001`, PostgreSQL credentials (`DB_NAME=zomato_users`), `JWT_SECRET`, `RABBITMQ_URL`
- `services/restaurant-service/.env`: `PORT=5002`, `MONGO_URI`, `RABBITMQ_URL`

### 3. Start Services (in order)
1. Start PostgreSQL, MongoDB (if local), and RabbitMQ.
2. Start User Order Service: `cd services/user-order-service && npm run dev`
3. Start Restaurant Service: `cd services/restaurant-service && npm run dev`
4. Start API Gateway: `cd api-gateway && npm run dev`

## Status
- All three services (`api-gateway`, `user-order-service`, `restaurant-service`) are implemented, dependencies installed, and end-to-end tested (auth, restaurants, foods, orders, cancellation, and RabbitMQ `order.created` / `order.cancelled` events).
