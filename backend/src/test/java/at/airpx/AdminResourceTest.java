package at.airpx;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.notNullValue;

import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.junit.TestProfile;
import io.restassured.response.Response;
import java.util.UUID;
import org.junit.jupiter.api.Test;

@QuarkusTest
@TestProfile(BackendTestProfile.class)
class AdminResourceTest {
    private String adminToken() {
        return given().contentType("application/json")
                .body("""
                        {"email":"test@example.com","password":"correct horse battery staple"}
                        """)
                .post("/api/auth/login")
                .then()
                .statusCode(200)
                .extract()
                .path("accessToken");
    }

    private long createUser(String token, String role) {
        String suffix = UUID.randomUUID().toString().replace("-", "");
        return given().auth()
                .oauth2(token)
                .contentType("application/json")
                .body("""
                        {"username":"admin%s","email":"admin%s@example.com","password":"securePassword123","role":"%s"}
                        """.formatted(suffix, suffix, role))
                .post("/api/admin/users")
                .then()
                .statusCode(201)
                .body("id", notNullValue())
                .extract()
                .jsonPath()
                .getLong("id");
    }

    private String login(String email) {
        return given().contentType("application/json")
                .body("""
                        {"email":"%s","password":"securePassword123"}
                        """.formatted(email))
                .post("/api/auth/login")
                .then()
                .statusCode(200)
                .extract()
                .path("accessToken");
    }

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
        String token = adminToken();

        given().auth()
                .oauth2(token)
                .when()
                .get("/api/admin/users")
                .then()
                .statusCode(200)
                .body("email", hasItem("test@example.com"));
    }

    @Test
    void adminCanCreateChangeRoleAndDeleteAnEmptyUser() {
        String adminToken = adminToken();
        String suffix = UUID.randomUUID().toString().replace("-", "");
        String email = "managed" + suffix + "@example.com";
        Response created = given().auth()
                .oauth2(adminToken)
                .contentType("application/json")
                .body("""
                        {"username":"managed%s","email":"%s","password":"securePassword123","role":"USER"}
                        """.formatted(suffix, email))
                .post("/api/admin/users");
        created.then().statusCode(201).body("role", equalTo("USER"));
        long userId = created.jsonPath().getLong("id");
        String userToken = login(email);

        given().auth()
                .oauth2(adminToken)
                .contentType("application/json")
                .body("{\"role\":\"ADMIN\"}")
                .put("/api/admin/users/" + userId + "/role")
                .then()
                .statusCode(200)
                .body("role", equalTo("ADMIN"));
        given().auth().oauth2(userToken).get("/api/albums").then().statusCode(401);
        String promotedToken = login(email);

        given().auth()
                .oauth2(adminToken)
                .contentType("application/json")
                .body("{\"role\":\"USER\"}")
                .put("/api/admin/users/" + userId + "/role")
                .then()
                .statusCode(200)
                .body("role", equalTo("USER"));
        given().auth().oauth2(promotedToken).get("/api/albums").then().statusCode(401);

        given().auth()
                .oauth2(adminToken)
                .delete("/api/admin/users/" + userId)
                .then()
                .statusCode(204);
    }

    @Test
    void adminCannotDeleteAnAccountWithAnAlbum() {
        String adminToken = adminToken();
        long userId = createUser(adminToken, "USER");
        String email = given().auth()
                .oauth2(adminToken)
                .get("/api/admin/users")
                .then()
                .statusCode(200)
                .extract()
                .jsonPath()
                .getString("find { it.id == %d }.email".formatted(userId));
        String userToken = login(email);
        given().auth()
                .oauth2(userToken)
                .contentType("application/json")
                .body("{\"name\":\"owned-album\"}")
                .post("/api/albums")
                .then()
                .statusCode(201);

        given().auth()
                .oauth2(adminToken)
                .delete("/api/admin/users/" + userId)
                .then()
                .statusCode(409)
                .body("message", equalTo("account cannot be deleted while it has photos, albums, or related data"));
    }

    @Test
    void administratorCannotDeleteTheirOwnAccount() {
        String adminToken = adminToken();
        long adminId = given().auth()
                .oauth2(adminToken)
                .get("/api/admin/users")
                .then()
                .statusCode(200)
                .extract()
                .jsonPath()
                .getLong("find { it.email == 'test@example.com' }.id");

        given().auth()
                .oauth2(adminToken)
                .delete("/api/admin/users/" + adminId)
                .then()
                .statusCode(409);
    }
}
