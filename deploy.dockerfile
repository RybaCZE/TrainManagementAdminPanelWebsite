FROM node:24-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

EXPOSE 3001

CMD ["node", "-e", "import('./build/index.js').then(m => m.default({host: '0.0.0.0', port: 3001}))"]