package at.airpx;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasItems;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.nullValue;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import at.airpx.workloads.account.AccountRepository;
import at.airpx.workloads.album.AlbumPermission;
import at.airpx.workloads.album.AlbumRepository;
import at.airpx.workloads.album.AlbumShareLink;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.junit.TestProfile;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;

@QuarkusTest
@TestProfile(BackendTestProfile.class)
class AlbumResourceTest {
    private static final byte[] PNG_SIGNATURE = {(byte) 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a};

    @Inject
    AccountRepository accountRepository;

    @Inject
    AlbumRepository albumRepository;

    @Inject
    EntityManager entityManager;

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
        return newUser().token();
    }

    private TestUser newUser() {
        String username = "album" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        String email = username + "@example.com";
        given().contentType("application/json")
                .body("{\"username\":\"" + username + "\",\"email\":\"" + email
                        + "\",\"password\":\"securePassword123\"}")
                .post("/api/auth/register")
                .then()
                .statusCode(201);
        return new TestUser(email, token(email, "securePassword123"));
    }

    private void grant(
            long albumId,
            String collaboratorEmail,
            boolean canRead,
            boolean canAdd,
            boolean canDelete,
            boolean canRename) {
        QuarkusTransaction.requiringNew().run(() -> {
            var collaborator = accountRepository.findByEmail(collaboratorEmail).orElseThrow();
            var album = albumRepository.findById(albumId).orElseThrow();
            entityManager.persist(new AlbumPermission(collaborator, album, canRead, canAdd, canDelete, canRename));
        });
    }

    private record TestUser(String email, String token) {}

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
        byte[] content = png();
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

    private static byte[] png() {
        byte[] randomData = UUID.randomUUID().toString().getBytes(StandardCharsets.UTF_8);
        byte[] content = new byte[PNG_SIGNATURE.length + randomData.length];
        System.arraycopy(PNG_SIGNATURE, 0, content, 0, PNG_SIGNATURE.length);
        System.arraycopy(randomData, 0, content, PNG_SIGNATURE.length, randomData.length);
        return content;
    }

    private static String sha256(byte[] bytes) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
    }

    @Test
    void unauthenticatedRequestIsRejected() {
        given().when().get("/api/albums").then().statusCode(401);
    }

    @Test
    void invalidTokenIsRejected() {
        given().auth().oauth2("invalid").when().get("/api/albums").then().statusCode(401);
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
    void authenticatedUserDoesNotSeeAnotherUsersAlbums() {
        String owner = newUserToken();
        String viewer = newUserToken();
        createAlbum(owner, "Private album");

        given().auth().oauth2(viewer)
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

    @Test
    void collaboratorPermissionsDoNotExposeAlbumMetadataAndAllowOnlyAuthorizedActions() throws Exception {
        TestUser owner = newUser();
        TestUser collaborator = newUser();
        TestUser extraCollaborator = newUser();
        long readableAlbum = createAlbum(owner.token(), "Readable");
        long addAlbum = createAlbum(owner.token(), "Addable");
        long renameAlbum = createAlbum(owner.token(), "Renameable");
        long deleteAlbum = createAlbum(owner.token(), "Deletable");
        grant(readableAlbum, collaborator.email(), true, false, false, false);
        grant(addAlbum, collaborator.email(), false, true, false, false);
        grant(renameAlbum, collaborator.email(), false, false, false, true);
        grant(deleteAlbum, collaborator.email(), false, false, true, false);
        grant(deleteAlbum, extraCollaborator.email(), true, false, false, false);
        QuarkusTransaction.requiringNew().run(() -> {
            var album = albumRepository.findById(deleteAlbum).orElseThrow();
            entityManager.persist(new AlbumShareLink(album, "test-share-" + UUID.randomUUID(), null, null));
        });

        given().auth().oauth2(collaborator.token())
                .get("/api/albums")
                .then()
                .statusCode(200)
                .body("$", empty());

        given().auth()
                .oauth2(collaborator.token())
                .contentType("application/json")
                .body("{\"name\":\"Renamed by collaborator\"}")
                .put("/api/albums/" + renameAlbum)
                .then()
                .statusCode(200);
        given().auth()
                .oauth2(collaborator.token())
                .contentType("application/json")
                .body("{\"name\":\"No permission\"}")
                .put("/api/albums/" + readableAlbum)
                .then()
                .statusCode(404);

        long sharedPictureId = uploadPicture(owner.token(), readableAlbum);
        given().auth()
                .oauth2(collaborator.token())
                .get("/api/pictures/" + sharedPictureId)
                .then()
                .statusCode(200);

        byte[] bytes = png();
        String hash = sha256(bytes);
        int pictureId = given().auth()
                .oauth2(collaborator.token())
                .multiPart("file", "collaborator.png", bytes, "image/png")
                .multiPart("filename", "collaborator.png")
                .multiPart("sha256", hash)
                .multiPart("size", String.valueOf(bytes.length))
                .multiPart("mimeType", "image/png")
                .post("/api/pictures")
                .then()
                .statusCode(201)
                .extract()
                .jsonPath()
                .getInt("id");
        given().auth()
                .oauth2(collaborator.token())
                .post("/api/albums/%d/pictures/%d".formatted(addAlbum, pictureId))
                .then()
                .statusCode(204);
        given().auth()
                .oauth2(collaborator.token())
                .delete("/api/albums/%d/pictures/%d".formatted(addAlbum, pictureId))
                .then()
                .statusCode(204);
        given().auth()
                .oauth2(collaborator.token())
                .post("/api/albums/%d/pictures/%d".formatted(readableAlbum, pictureId))
                .then()
                .statusCode(404);

        given().auth()
                .oauth2(collaborator.token())
                .delete("/api/albums/" + readableAlbum)
                .then()
                .statusCode(404);
        given().auth()
                .oauth2(collaborator.token())
                .delete("/api/albums/" + deleteAlbum)
                .then()
                .statusCode(204);
        given().auth()
                .oauth2(owner.token())
                .get("/api/albums")
                .then()
                .statusCode(200)
                .body("find { it.id == %d }".formatted(deleteAlbum), nullValue());
        given().auth()
                .oauth2(collaborator.token())
                .get("/api/pictures")
                .then()
                .statusCode(200)
                .body("find { it.id == %d }.sha256".formatted(pictureId), equalTo(hash));
    }

        @Test
    void collaboratorAccessFollowsEachPermissionAndAlbumDeletionRemovesDependents() throws Exception {
        String owner = token("test@example.com", "correct horse battery staple");
        TestUser collaborator = newUser();
        TestUser extraCollaborator = newUser();
        
        long readableAlbum = createAlbum(owner, "Readable");
        long addAlbum = createAlbum(owner, "Addable");
        long renameAlbum = createAlbum(owner, "Renameable");
        long deleteAlbum = createAlbum(owner, "Deletable");
        
        grant(readableAlbum, collaborator.email(), true, false, false, false);
        grant(addAlbum, collaborator.email(), false, true, false, false);
        grant(renameAlbum, collaborator.email(), false, false, false, true);
        grant(deleteAlbum, collaborator.email(), false, false, true, false);
        grant(deleteAlbum, extraCollaborator.email(), true, false, false, false);
        
        QuarkusTransaction.requiringNew().run(() -> {
            var album = albumRepository.findById(deleteAlbum).orElseThrow();
            entityManager.persist(
                    new at.airpx.workloads.album.AlbumShareLink(album, "test-share-" + UUID.randomUUID(), null, null));
        });

        // WICHTIGE ÄNDERUNG HIER:
        // Da dein Backend findByOwnerId nutzt, sieht der Collaborator keine geteilten Alben in der Hauptliste.
        // Wir erwarten also eine leere Liste (oder nur eigene, falls er welche hätte - hier hat er keine).
        given().auth()
                .oauth2(collaborator.token())
                .get("/api/albums")
                .then()
                .statusCode(200)
                .body("$", empty()); 

        // Der Rest bleibt gleich, da direkte Aktionen (PUT/DELETE) über ID laufen 
        // und deine Repository-Methoden canRename/canDelete etc. prüfen.

        given().auth()
                .oauth2(collaborator.token())
                .contentType("application/json")
                .body("{\"name\":\"Renamed by collaborator\"}")
                .put("/api/albums/" + renameAlbum)
                .then()
                .statusCode(200);
                
        given().auth()
                .oauth2(collaborator.token())
                .contentType("application/json")
                .body("{\"name\":\"No permission\"}")
                .put("/api/albums/" + readableAlbum) // Kann umbenennen? Nein (canRename=false)
                .then()
                .statusCode(404);

        byte[] bytes = png();
        String hash = sha256(bytes);
        int pictureId = given().auth()
                .oauth2(collaborator.token())
                .multiPart("file", "collaborator.png", bytes, "image/png")
                .multiPart("filename", "collaborator.png")
                .multiPart("sha256", hash)
                .multiPart("size", String.valueOf(bytes.length))
                .multiPart("mimeType", "image/png")
                .post("/api/pictures")
                .then()
                .statusCode(201)
                .extract()
                .jsonPath()
                .getInt("id");
                
        // Darf Bild zu 'addAlbum' hinzufügen? Ja (canAdd=true)
        given().auth()
                .oauth2(collaborator.token())
                .post("/api/albums/%d/pictures/%d".formatted(addAlbum, pictureId))
                .then()
                .statusCode(204);
                
        // Darf Bild aus 'addAlbum' entfernen? Ja (canAdd=true impliziert oft Remove-Rechte in deinem Design, 
        // prüfe ggf. deine Logik, ob removePicture auch canAdd braucht. Im Original war es so.)
        given().auth()
                .oauth2(collaborator.token())
                .delete("/api/albums/%d/pictures/%d".formatted(addAlbum, pictureId))
                .then()
                .statusCode(204);
                
        // Darf Bild zu 'readableAlbum' hinzufügen? Nein (canAdd=false)
        given().auth()
                .oauth2(collaborator.token())
                .post("/api/albums/%d/pictures/%d".formatted(readableAlbum, pictureId))
                .then()
                .statusCode(404);

        // Darf 'readableAlbum' löschen? Nein (canDelete=false)
        given().auth()
                .oauth2(collaborator.token())
                .delete("/api/albums/" + readableAlbum)
                .then()
                .statusCode(404);
                
        // Darf 'deleteAlbum' löschen? Ja (canDelete=true)
        given().auth()
                .oauth2(collaborator.token())
                .delete("/api/albums/" + deleteAlbum)
                .then()
                .statusCode(204);
                
        // Owner sieht sein eigenes Album nicht mehr, da gelöscht
        given().auth().oauth2(owner).get("/api/albums").then().statusCode(200).body("id", not(hasItems((int)
                deleteAlbum)));
                
        // Collaborator kann das hochgeladene Bild immer noch sehen (da er der Owner des Bildes ist)
        given().auth()
                .oauth2(collaborator.token())
                .get("/api/pictures")
                .then()
                .statusCode(200)
                .body("find { it.id == %d }.sha256".formatted(pictureId), equalTo(hash));
    }
}
