# Zomato Microservices Backend

A simple Zomato-style food ordering backend built using **Node.js microservices**.

## Architecture

- **API Gateway** (`api-gateway`, port `4000`) — routes requests to services
- **User Order Service** (`services/user-order-service`, port `5001`) — PostgreSQL (`pg`), JWT auth, orders, RabbitMQ publisher
- **Restaurant Service** (`services/restaurant-service`, port `5002`) — MongoDB (`mongoose`), restaurants & foods, RabbitMQ consumer

## Setup & Run

1. Install dependencies in each service:
   - `cd services/user-order-service && npm install`
   - `cd services/restaurant-service && npm install`
   - `cd api-gateway && npm install`
2. Configure `.env` in each service (PostgreSQL `zomato_users`, MongoDB, RabbitMQ).
3. Start in order:
   - `services/user-order-service`: `npm run dev`
   - `services/restaurant-service`: `npm run dev`
   - `api-gateway`: `npm run dev`
