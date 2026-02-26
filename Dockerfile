# Stage 1: Build the frontend
FROM node:20-alpine AS build

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm install

# Copy source code
COPY . .

# Build the Vite app
RUN npm run build

# Stage 2: Production environment
FROM node:20-alpine

WORKDIR /app

# Copy dependencies and install only production ones
COPY package*.json ./
RUN npm install --omit=dev

# Copy built assets from the build stage
COPY --from=build /app/dist ./dist

# Copy server files
COPY server.ts .
COPY storyworld.db .

# Expose the port the app runs on
EXPOSE 3000

# Set production environment
ENV NODE_ENV=production

# Start the server
CMD ["node", "server.ts"]
