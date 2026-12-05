FROM node:24-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY app ./app

EXPOSE 8000

CMD ["node", "app/server.js"]
