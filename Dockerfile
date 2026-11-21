FROM --platform=$BUILDPLATFORM node:24-bookworm-slim AS frontend-build

WORKDIR /workspace

# Backend sources are needed because the frontend build writes into src/main/resources.
COPY src ./src

# Copy only the frontend files required for the Vite build.
COPY frontend/package.json frontend/package-lock.json ./frontend/
COPY frontend/tsconfig.json frontend/tsconfig.app.json frontend/tsconfig.node.json ./frontend/
COPY frontend/vite.config.ts frontend/index.html ./frontend/
COPY frontend/src ./frontend/src
COPY frontend/img ./frontend/img
COPY frontend/public ./frontend/public

WORKDIR /workspace/frontend
RUN npm ci \
    && npm run build:quarkus


FROM --platform=$BUILDPLATFORM maven:3.9.11-eclipse-temurin-25 AS backend-build

WORKDIR /workspace

COPY pom.xml .
COPY --from=frontend-build /workspace/src ./src

RUN mvn -Dskip.frontend=true -DskipTests package


FROM eclipse-temurin:25-jre

WORKDIR /app

# The app listens on all interfaces.
ENV QUARKUS_HTTP_HOST=0.0.0.0 \
    QUARKUS_HTTP_PORT=8080

COPY --from=backend-build /workspace/target/quarkus-app/ ./

EXPOSE 8080

VOLUME ["/data"]

CMD ["java", "-Djava.util.logging.manager=org.jboss.logmanager.LogManager", "-jar", "/app/quarkus-run.jar"]
