FROM node:24-alpine AS build

WORKDIR /app

# Copy workspace manifests for layer caching — dependencies are only
# reinstalled when package manifests or lockfile change.
COPY package.json package-lock.json* ./
COPY apps/backend/package.json ./apps/backend/
COPY apps/frontend/package.json ./apps/frontend/
COPY apps/worker/package.json ./apps/worker/

# --ignore-scripts skips backend postinstall (`prisma generate`) which is
# irrelevant for the worker image build.
RUN npm ci --ignore-scripts

# Copy worker source and compile TypeScript to dist/.
COPY apps/worker ./apps/worker
RUN npm run build --workspace=apps/worker

FROM node:24-alpine AS runtime

WORKDIR /app
ENV NODE_ENV=production

# Install runtime dependencies from lockfile (deterministic install).
COPY package.json package-lock.json* ./
COPY apps/backend/package.json ./apps/backend/
COPY apps/frontend/package.json ./apps/frontend/
COPY apps/worker/package.json ./apps/worker/
RUN npm ci --omit=dev --ignore-scripts

# Copy only compiled worker output into runtime image.
COPY --from=build /app/apps/worker/dist ./apps/worker/dist

CMD ["node", "apps/worker/dist/main.js"]
