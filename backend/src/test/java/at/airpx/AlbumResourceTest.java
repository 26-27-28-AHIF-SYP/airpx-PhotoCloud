package at.airpx;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.equalTo;

import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.junit.TestProfile;
import io.restassured.response.Response;
import java.util.UUID;
import org.junit.jupiter.api.Test;

@QuarkusTest
@TestProfile(BackendTestProfile.class)
class AlbumResourceTest {
    private static final byte[] PNG_CONTENT = {
        (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1
    };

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

    @Test
    void ownerCanCreateAndDeleteAnEmptyAlbum() {
        String token = adminToken();
        String albumName = "album-" + UUID.randomUUID();
        long albumId = given().auth()
                .oauth2(token)
                .contentType("application/json")
                .body("{\"name\":\"" + albumName + "\"}")
                .post("/api/albums")
                .then()
                .statusCode(201)
                .extract()
                .jsonPath()
                .getLong("id");

        given().auth().oauth2(token)
                .get("/api/albums")
                .then()
                .statusCode(200)
                .body("find { it.id == %d }.name".formatted(albumId), equalTo(albumName));
        given().auth().oauth2(token).delete("/api/albums/" + albumId).then().statusCode(204);
    }

    @Test
    void deletingAlbumCanMovePicturesOrDeleteThemPermanently() {
        String token = adminToken();
        long sourceAlbumId = createAlbum(token, "source-" + UUID.randomUUID());
        long targetAlbumId = createAlbum(token, "target-" + UUID.randomUUID());
        long pictureId = given().auth()
                .oauth2(token)
                .multiPart("file", "album-photo.png", PNG_CONTENT, "image/png")
                .multiPart("albumId", String.valueOf(sourceAlbumId))
                .post("/api/pictures")
                .then()
                .statusCode(201)
                .extract()
                .jsonPath()
                .getLong("id");

        given().auth()
                .oauth2(token)
                .queryParam("moveToAlbumId", targetAlbumId)
                .delete("/api/albums/" + sourceAlbumId)
                .then()
                .statusCode(204);
        given().auth().oauth2(token).get("/api/pictures/" + pictureId).then().statusCode(200);

        given().auth().oauth2(token).delete("/api/albums/" + targetAlbumId).then().statusCode(204);
        given().auth().oauth2(token).get("/api/pictures/" + pictureId).then().statusCode(404);
    }

    @Test
    void albumCannotBeDeletedByAnotherAccount() {
        String ownerToken = adminToken();
        long albumId = createAlbum(ownerToken, "private-" + UUID.randomUUID());
        String otherUsername = "album" + UUID.randomUUID().toString().replace("-", "");
        String otherEmail = otherUsername + "@example.com";
        given().contentType("application/json")
                .body("""
                        {"username":"%s","email":"%s","password":"securePassword123"}
                        """.formatted(otherUsername, otherEmail))
                .post("/api/auth/register")
                .then()
                .statusCode(201);
        String otherToken = given().contentType("application/json")
                .body("""
                        {"email":"%s","password":"securePassword123"}
                        """.formatted(otherEmail))
                .post("/api/auth/login")
                .then()
                .statusCode(200)
                .extract()
                .path("accessToken");

        given().auth().oauth2(otherToken).delete("/api/albums/" + albumId).then().statusCode(404);
        given().auth().oauth2(ownerToken).delete("/api/albums/" + albumId).then().statusCode(204);
    }

    private long createAlbum(String token, String name) {
        Response response = given().auth()
                .oauth2(token)
                .contentType("application/json")
                .body("{\"name\":\"" + name + "\"}")
                .post("/api/albums");
        response.then().statusCode(201);
        return response.jsonPath().getLong("id");
    }
}
