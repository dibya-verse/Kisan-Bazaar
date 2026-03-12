FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
COPY . .
RUN npm ci
RUN npx prisma generate
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "src/index.js"]
