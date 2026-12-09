package at.airpx;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasItem;

import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.junit.TestProfile;
import java.util.UUID;
import org.junit.jupiter.api.Test;

@QuarkusTest
@TestProfile(BackendTestProfile.class)
class AdminResourceTest {
    @Test
    void adminUsersRequireAuthentication() {
        given().when().get("/api/admin/users").then().statusCode(401);
    }

    @Test
    void regularAccountCannotReadAdminUsers() {
        String suffix = UUID.randomUUID().toString().replace("-", "");
        String username = "member" + suffix;
        String email = username + "@example.com";
        String password = "securePassword123";

        given().contentType("application/json")
                .body("""
                        {"username":"%s","email":"%s","password":"%s"}
                        """.formatted(username, email, password))
                .when()
                .post("/api/auth/register")
                .then()
                .statusCode(201);

        String token = given().contentType("application/json")
                .body("""
                        {"email":"%s","password":"%s"}
                        """.formatted(email, password))
                .when()
                .post("/api/auth/login")
                .then()
                .statusCode(200)
                .body("role", equalTo("USER"))
                .extract()
                .path("accessToken");

        given().auth().oauth2(token).when().get("/api/admin/users").then().statusCode(403);
    }

    @Test
    void adminCanListRealAccounts() {
        String token = given().contentType("application/json")
                .body("""
                        {"email":"test@example.com","password":"correct horse battery staple"}
                        """)
                .when()
                .post("/api/auth/login")
                .then()
                .statusCode(200)
                .body("role", equalTo("ADMIN"))
                .extract()
                .path("accessToken");

        given().auth().oauth2(token)
                .when()
                .get("/api/admin/users")
                .then()
                .statusCode(200)
                .body("email", hasItem("test@example.com"));
    }
}
