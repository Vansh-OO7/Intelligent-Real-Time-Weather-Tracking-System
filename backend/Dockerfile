# syntax=docker/dockerfile:1
# -----------------------------------------------------------------------------
# Production Dockerfile for Node.js + Express Backend
# Intelligent Real-Time Weather Tracking System
# Targeted for Render Docker Web Service deployment
# -----------------------------------------------------------------------------

FROM node:22-alpine

# Set working directory inside container
WORKDIR /usr/src/app

# Set production environment
ENV NODE_ENV=production

# Install only production dependencies using the existing lockfile
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

# Copy application source code
COPY src/ ./src/

# Switch to standard non-root user included in Node.js official image
USER node

# Expose default application port (Render provides dynamic PORT at runtime)
EXPOSE 5000

# Start production server
CMD ["node", "src/server.js"]
