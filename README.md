# Zomato Microservices Backend

A simple Zomato-style food ordering backend built using **Node.js microservices**.

## Architecture

- **API Gateway** (`api-gateway`, port `4000`) — routes requests to services
- **User Order Service** (`services/user-order-service`, port `5001`) — PostgreSQL (`pg`), JWT auth, orders, RabbitMQ publisher
- **Restaurant Service** (`services/restaurant-service`, port `5002`) — MongoDB (`mongoose`), restaurants & foods, RabbitMQ consumer
- **Delivery Service** (`services/delivery-service`, port `5003`) — MongoDB delivery-partner directory

## Setup & Run

1. Install dependencies in each service:
   - `cd services/user-order-service && npm install`
   - `cd services/restaurant-service && npm install`
   - `cd services/delivery-service && npm install`
   - `cd api-gateway && npm install`
2. Configure `.env` in each service (PostgreSQL `zomato_users`, MongoDB, RabbitMQ). Copy `services/delivery-service/.env.example` to `.env` and set `MONGO_URI` to the configured MongoDB connection string. Riders use the separate `zomato_delivery` database by default.
3. Start in order:
   - `services/user-order-service`: `npm run dev`
   - `services/restaurant-service`: `npm run dev`
   - `services/delivery-service`: `npm run dev`
   - `api-gateway`: `npm run dev`

## Demo Data

Run `npm run seed:demo -- --dry-run` from `services/restaurant-service` to
validate the dataset without connecting to a database. Then run `npm run
seed:demo` from the same directory to create or update the repeatable dataset
in the MongoDB configured in that service's `.env`:

- 200 restaurants
- 150 food items per restaurant (30,000 total)
- 100 delivery partners in the `zomato_delivery` database

The seed is idempotent and verifies counts after writing. It does not seed users
or orders in PostgreSQL. The gateway exposes delivery-partner data at
`GET http://localhost:4000/api/riders` (optional `city`, `status`, `page`, and
`limit` query parameters) and `GET /api/riders/:id`. The delivery service target
defaults to `http://localhost:5003`; override it with `DELIVERY_SERVICE_URL`.

## Frontend

The responsive React/Vite app is in `frontend/` and uses the API Gateway
(`http://localhost:4000/api` by default).

1. Start the backend services and API Gateway as described above.
2. In a separate terminal, run:
   - `cd frontend`
   - `npm install`
   - `npm run dev`
3. Open the Vite URL printed in the terminal (usually `http://localhost:5173`).

To use a different gateway URL, set `VITE_API_BASE_URL` in `frontend/.env`.
The app supports the restaurant, menu, auth, and order endpoints. Seeded
restaurants and foods include images, cuisines, descriptions, ratings, and
prices for the discovery and menu views.
