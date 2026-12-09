package at.airpx;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.equalTo;

import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.junit.TestProfile;
import org.junit.jupiter.api.Test;

@QuarkusTest
@TestProfile(BackendTestProfile.class)
class AlbumResourceTest {
    @Test
    void albumEndpointRequiresAuthentication() {
        given().when().get("/api/albums").then().statusCode(401);
    }

    @Test
    void authenticatedAccountGetsAnEmptyAlbumList() {
        String token = given().contentType("application/json")
                .body("""
                        {"email":"test@example.com","password":"correct horse battery staple"}
                        """)
                .when()
                .post("/api/auth/login")
                .then()
                .statusCode(200)
                .extract()
                .path("accessToken");

        given().auth().oauth2(token)
                .when()
                .get("/api/albums")
                .then()
                .statusCode(200)
                .body("$", empty());
    }
}
