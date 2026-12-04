FROM amazoncorretto:27 AS build
WORKDIR /app
RUN dnf install -y unzip && dnf clean all
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
COPY src/ src/
RUN ./mvnw --batch-mode --no-transfer-progress -DskipTests package

FROM amazoncorretto:27
WORKDIR /app
COPY --from=build /app/target/demo-0.0.1-SNAPSHOT.jar app.jar
ENV SERVER_ADDRESS=0.0.0.0 SERVER_PORT=10000
EXPOSE 10000
USER 10001
ENTRYPOINT ["java", "-jar", "app.jar"]
