FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/package.json
COPY apps/api-gateway/package.json apps/api-gateway/package.json
COPY services/user-order-service/package.json services/user-order-service/package.json
COPY services/restaurant-service/package.json services/restaurant-service/package.json
COPY services/delivery-service/package.json services/delivery-service/package.json
COPY packages/platform/package.json packages/platform/package.json
RUN npm ci
COPY apps apps
COPY services services
COPY packages packages
COPY scripts scripts
RUN npm run build
USER node
CMD ["npm","start"]
