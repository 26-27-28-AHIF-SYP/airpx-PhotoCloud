package at.airpx;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.empty;

import at.airpx.workloads.account.Account;
import at.airpx.workloads.album.Album;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.junit.TestProfile;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import java.time.LocalDateTime;
import java.util.UUID;
import org.junit.jupiter.api.Test;

@QuarkusTest
@TestProfile(BackendTestProfile.class)
class AlbumResourceTest {
    @Inject EntityManager entityManager;

    @Test
    void unauthenticatedRequestIsRejected() {
        given().when().get("/api/albums").then().statusCode(401);
    }

    @Test
    void invalidTokenIsRejected() {
        given().auth().oauth2("invalid").when().get("/api/albums").then().statusCode(401);
    }

    @Test
    void authenticatedUserDoesNotSeeAnotherUsersAlbums() {
        String username = "album" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
        String email = username + "@example.com";
        given().contentType("application/json").body("""
                {"username":"%s","email":"%s","password":"securePassword123"}
                """.formatted(username, email)).post("/api/auth/register").then().statusCode(201);
        String token = given().contentType("application/json").body("""
                {"email":"%s","password":"securePassword123"}
                """.formatted(email)).post("/api/auth/login").then().statusCode(200).extract().path("accessToken");

        String owner = "owner" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
        QuarkusTransaction.requiringNew().run(() -> {
            Account account = new Account(owner, owner + "@example.com", "not-a-login-hash");
            entityManager.persist(account);
            Album album = new Album();
            album.setName("Private album");
            album.setCreatedAt(LocalDateTime.now());
            album.setOwner(account);
            entityManager.persist(album);
        });

        given().auth().oauth2(token).when().get("/api/albums").then().statusCode(200).body("", empty());
    }
}
