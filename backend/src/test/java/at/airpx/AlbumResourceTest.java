package at.airpx;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.nullValue;

import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.junit.TestProfile;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.junit.jupiter.api.Test;

@QuarkusTest
@TestProfile(BackendTestProfile.class)
class AlbumResourceTest {
    private static final byte[] PNG_SIGNATURE = {(byte) 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a};

    private String token(String email, String password) {
        return given().contentType("application/json")
                .body("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}")
                .post("/api/auth/login")
                .then()
                .statusCode(200)
                .extract()
                .path("accessToken");
    }

    private String newUserToken() {
        String username = "album" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        String email = username + "@example.com";
        given().contentType("application/json")
                .body("{\"username\":\"" + username + "\",\"email\":\"" + email
                        + "\",\"password\":\"securePassword123\"}")
                .post("/api/auth/register")
                .then()
                .statusCode(201);
        return token(email, "securePassword123");
    }

    private long createAlbum(String token, String name) {
        return given().auth()
                .oauth2(token)
                .contentType("application/json")
                .body("{\"name\":\"" + name + "\"}")
                .post("/api/albums")
                .then()
                .statusCode(201)
                .extract()
                .jsonPath()
                .getLong("id");
    }

    private long uploadPicture(String token, Long albumId) {
        byte[] randomData = UUID.randomUUID().toString().getBytes(StandardCharsets.UTF_8);
        byte[] content = new byte[PNG_SIGNATURE.length + randomData.length];
        System.arraycopy(PNG_SIGNATURE, 0, content, 0, PNG_SIGNATURE.length);
        System.arraycopy(randomData, 0, content, PNG_SIGNATURE.length, randomData.length);

        var request = given().auth()
                .oauth2(token)
                .multiPart("file", "album-photo.png", content, "image/png");
        if (albumId != null) request.multiPart("albumId", String.valueOf(albumId));
        return request.post("/api/pictures")
                .then()
                .statusCode(201)
                .extract()
                .jsonPath()
                .getLong("id");
    }

    @Test
    void albumEndpointRequiresAuthentication() {
        given().when().get("/api/albums").then().statusCode(401);
    }

    @Test
    void authenticatedAccountGetsAnEmptyAlbumList() {
        given().auth().oauth2(newUserToken())
                .when()
                .get("/api/albums")
                .then()
                .statusCode(200)
                .body("$", empty());
    }

    @Test
    void albumEndpointsValidateNames() {
        String owner = newUserToken();
        given().auth()
                .oauth2(owner)
                .contentType("application/json")
                .body("{\"name\":\" \"}")
                .post("/api/albums")
                .then()
                .statusCode(400);
    }

    @Test
    void ownerCanCreateRenameListAndDeleteAlbum() {
        String owner = newUserToken();
        long albumId = createAlbum(owner, "Holiday");
        given().auth()
                .oauth2(owner)
                .get("/api/albums")
                .then()
                .statusCode(200)
                .body("find { it.id == %d }.name".formatted(albumId), equalTo("Holiday"));

        given().auth()
                .oauth2(owner)
                .contentType("application/json")
                .body("{\"name\":\"Summer trip\"}")
                .put("/api/albums/" + albumId)
                .then()
                .statusCode(200)
                .body("name", equalTo("Summer trip"));

        given().auth()
                .oauth2(newUserToken())
                .contentType("application/json")
                .body("{\"name\":\"Stolen\"}")
                .put("/api/albums/" + albumId)
                .then()
                .statusCode(404);

        given().auth().oauth2(owner).delete("/api/albums/" + albumId).then().statusCode(204);
        given().auth()
                .oauth2(owner)
                .get("/api/albums")
                .then()
                .statusCode(200)
                .body("find { it.id == %d }".formatted(albumId), nullValue());
    }

    @Test
    void deletingAlbumCanMovePicturesOrDeleteThemPermanently() {
        String owner = newUserToken();
        long sourceAlbumId = createAlbum(owner, "source-" + UUID.randomUUID());
        long targetAlbumId = createAlbum(owner, "target-" + UUID.randomUUID());
        long pictureId = uploadPicture(owner, sourceAlbumId);

        given().auth()
                .oauth2(owner)
                .queryParam("moveToAlbumId", targetAlbumId)
                .delete("/api/albums/" + sourceAlbumId)
                .then()
                .statusCode(204);
        given().auth().oauth2(owner).get("/api/pictures/" + pictureId).then().statusCode(200);

        given().auth().oauth2(owner).delete("/api/albums/" + targetAlbumId).then().statusCode(204);
        given().auth().oauth2(owner).get("/api/pictures/" + pictureId).then().statusCode(404);
    }

    @Test
    void albumCannotBeDeletedByAnotherAccount() {
        String owner = newUserToken();
        long albumId = createAlbum(owner, "private-" + UUID.randomUUID());

        given().auth()
                .oauth2(newUserToken())
                .delete("/api/albums/" + albumId)
                .then()
                .statusCode(404);
        given().auth().oauth2(owner).delete("/api/albums/" + albumId).then().statusCode(204);
    }

    @Test
    void addingAndRemovingPicturesWorksAndAlbumDeletionRemovesItsPictures() {
        String owner = newUserToken();
        long albumId = createAlbum(owner, "Photos");
        long pictureId = uploadPicture(owner, null);

        given().auth()
                .oauth2(owner)
                .post("/api/albums/%d/pictures/%d".formatted(albumId, pictureId))
                .then()
                .statusCode(204);
        given().auth()
                .oauth2(owner)
                .delete("/api/albums/%d/pictures/%d".formatted(albumId, pictureId))
                .then()
                .statusCode(204);
        given().auth()
                .oauth2(owner)
                .post("/api/albums/%d/pictures/%d".formatted(albumId, pictureId))
                .then()
                .statusCode(204);

        given().auth().oauth2(owner).delete("/api/albums/" + albumId).then().statusCode(204);
        given().auth().oauth2(owner).get("/api/pictures/" + pictureId).then().statusCode(404);
    }
}
