FROM node:18-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json* ./

RUN npm install

COPY . .

RUN npx vite build && npx vite build --config vite.admin.config.ts

FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY --from=builder /app/dist-admin /usr/share/nginx/html/admin

RUN mv /usr/share/nginx/html/admin/admin-index.html /usr/share/nginx/html/admin/index.html

COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80 81

CMD ["nginx", "-g", "daemon off;"]
