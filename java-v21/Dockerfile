FROM maven:3.9.9-eclipse-temurin-21-alpine AS builder
WORKDIR /build
COPY pom.xml .
COPY src ./src
RUN mvn -q -B package -DskipTests

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=builder /build/target/linux-jedi-v21-core.jar /app/linux-jedi-v21-core.jar
ENV PORT=8081 \
    JAVA_OPTS="-XX:+UseZGC -XX:+ZGenerational -Xms64m -Xmx256m"
EXPOSE 8081
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/linux-jedi-v21-core.jar"]
