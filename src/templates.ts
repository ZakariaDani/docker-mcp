export type AppKind = "node-service" | "frontend-spa" | "spring-boot-maven" | "python-service";

/** Dockerfile templates for common app types. `port` is the port the app listens on. */
export const templates: Record<AppKind, (port: number) => string> = {
  "node-service": port => `FROM node:22-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
USER node
EXPOSE ${port}
CMD ["npm", "start"]
`,
  // Runs `npm run build` and serves /dist with nginx.
  "frontend-spa": port => `FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
# Vite output is dist/. For CRA change this to /app/build.
COPY --from=build /app/dist /usr/share/nginx/html
# SPA fallback so client-side routes resolve to index.html
RUN printf 'server {\\n  listen ${port};\\n  root /usr/share/nginx/html;\\n  location / { try_files $uri /index.html; }\\n}\\n' > /etc/nginx/conf.d/default.conf
EXPOSE ${port}
`,
  "spring-boot-maven": port => `FROM maven:3-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q dependency:go-offline
COPY src ./src
RUN mvn -q package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE ${port}
ENTRYPOINT ["java", "-jar", "app.jar"]
`,
  "python-service": port => `FROM python:3.12-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE ${port}
CMD ["python", "main.py"]
`
};
