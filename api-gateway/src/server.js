require("dotenv").config();

const express = require("express");
const cors = require("cors");

const {
  createProxyMiddleware
} = require("http-proxy-middleware");

const app = express();

app.use(cors());

app.get("/health", (req, res) => {
  res.json({
    service: "api-gateway",
    status: "OK"
  });
});

// User + Auth Service
app.use(
  createProxyMiddleware({
    pathFilter: "/api/auth",
    target: process.env.USER_ORDER_SERVICE_URL,
    changeOrigin: true
  })
);

// Order Service
app.use(
  createProxyMiddleware({
    pathFilter: "/api/orders",
    target: process.env.USER_ORDER_SERVICE_URL,
    changeOrigin: true
  })
);

// Restaurant Service
app.use(
  createProxyMiddleware({
    pathFilter: "/api/restaurants",
    target: process.env.RESTAURANT_SERVICE_URL,
    changeOrigin: true
  })
);

app.use(
  createProxyMiddleware({
    pathFilter: "/api/riders",
    target: process.env.DELIVERY_SERVICE_URL || "http://localhost:5003",
    changeOrigin: true
  })
);

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
});
