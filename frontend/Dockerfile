
# Build React application
FROM node:24-alpine AS build

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build

# Production Nginx image
FROM nginx:alpine

# Copy production frontend assets
COPY --from=build /app/dist /usr/share/nginx/html

# Copy custom Nginx configurations
COPY nginx/nginx.conf /etc/nginx/nginx.conf
COPY nginx/default.conf /etc/nginx/conf.d/default.conf

# Nginx listens on an unprivileged port
EXPOSE 8080

# Run as the existing non-root Nginx account
USER 101:101

ENTRYPOINT ["nginx"]
CMD ["-g", "daemon off;"]