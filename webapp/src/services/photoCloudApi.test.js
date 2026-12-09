import assert from "node:assert/strict";
import test from "node:test";
import { createPhotoCloudApi } from "./photoCloudApi.js";

function jsonResponse(body, { status = 200, headers = {} } = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

test("login posts credentials to the configured API root", async () => {
  let request;
  const api = createPhotoCloudApi({
    baseUrl: "http://localhost:8080/api/",
    fetchImpl: async (url, options) => {
      request = { url, options };
      return jsonResponse({
        accessToken: "test-token",
        tokenType: "Bearer",
        expiresAt: "2026-12-03T20:00:00Z",
        username: "test-user",
        email: "user@example.at",
        role: "USER",
      });
    },
  });

  const session = await api.login("user@example.at", "password");

  assert.equal(request.url, "http://localhost:8080/api/auth/login");
  assert.equal(request.options.method, "POST");
  assert.deepEqual(JSON.parse(request.options.body), {
    email: "user@example.at",
    password: "password",
  });
  assert.equal(session.accessToken, "test-token");
});

test("picture listing sends bearer auth and follows the backend page headers", async () => {
  const requests = [];
  const api = createPhotoCloudApi({
    baseUrl: "/api",
    accessToken: "test-token",
    fetchImpl: async (url, options) => {
      requests.push({ url, options });
      const page = Number(new URL(url, "http://localhost").searchParams.get("page"));
      return jsonResponse(
        page === 1 ? [{ id: 1 }, { id: 2 }] : [{ id: 3 }],
        {
          headers: {
            "X-Total-Count": "3",
            "X-Page-Size": "2",
          },
        },
      );
    },
  });

  const pictures = await api.listPictures();

  assert.deepEqual(pictures, [{ id: 1 }, { id: 2 }, { id: 3 }]);
  assert.equal(requests.length, 2);
  assert.equal(requests[0].url, "/api/pictures?page=1&size=100");
  assert.equal(requests[1].url, "/api/pictures?page=2&size=100");
  assert.equal(requests[0].options.headers.get("Authorization"), "Bearer test-token");
});

test("album listing sends bearer auth to the configured API", async () => {
  let request;
  const api = createPhotoCloudApi({
    baseUrl: "/api",
    accessToken: "test-token",
    fetchImpl: async (url, options) => {
      request = { url, options };
      return jsonResponse([]);
    },
  });

  assert.deepEqual(await api.listAlbums(), []);
  assert.equal(request.url, "/api/albums");
  assert.equal(request.options.headers.get("Authorization"), "Bearer test-token");
});

test("album creation and deletion use owner-scoped mutation endpoints", async () => {
  const requests = [];
  const api = createPhotoCloudApi({
    baseUrl: "/api",
    accessToken: "test-token",
    fetchImpl: async (url, options) => {
      requests.push({ url, options });
      return options.method === "POST"
        ? jsonResponse({ id: 8, name: "Trip" }, { status: 201 })
        : new Response(null, { status: 204 });
    },
  });

  assert.deepEqual(await api.createAlbum("Trip"), { id: 8, name: "Trip" });
  await api.deleteAlbum(8, { moveToAlbumId: 12 });

  assert.equal(requests[0].url, "/api/albums");
  assert.equal(requests[0].options.method, "POST");
  assert.deepEqual(JSON.parse(requests[0].options.body), { name: "Trip" });
  assert.equal(requests[1].url, "/api/albums/8?moveToAlbumId=12");
  assert.equal(requests[1].options.method, "DELETE");
  assert.equal(requests[1].options.headers.get("Authorization"), "Bearer test-token");
});

test("admin user listing sends bearer auth to the protected endpoint", async () => {
  let request;
  const api = createPhotoCloudApi({
    baseUrl: "/api",
    accessToken: "admin-token",
    fetchImpl: async (url, options) => {
      request = { url, options };
      return jsonResponse([]);
    },
  });

  assert.deepEqual(await api.listAdminUsers(), []);
  assert.equal(request.url, "/api/admin/users");
  assert.equal(request.options.headers.get("Authorization"), "Bearer admin-token");
});

test("admin user mutations create accounts, update roles and delete accounts", async () => {
  const requests = [];
  const api = createPhotoCloudApi({
    baseUrl: "/api",
    accessToken: "admin-token",
    fetchImpl: async (url, options) => {
      requests.push({ url, options });
      return options.method === "DELETE"
        ? new Response(null, { status: 204 })
        : jsonResponse({ id: 5, role: "ADMIN" }, { status: options.method === "POST" ? 201 : 200 });
    },
  });
  const newUser = {
    username: "new-user",
    email: "new@example.com",
    password: "securePassword123",
    role: "USER",
  };

  assert.equal((await api.createAdminUser(newUser)).id, 5);
  assert.equal((await api.changeAdminUserRole(5, "ADMIN")).role, "ADMIN");
  await api.deleteAdminUser(5);

  assert.deepEqual(requests.map(({ url, options }) => [url, options.method]), [
    ["/api/admin/users", "POST"],
    ["/api/admin/users/5/role", "PUT"],
    ["/api/admin/users/5", "DELETE"],
  ]);
  assert.deepEqual(JSON.parse(requests[0].options.body), newUser);
});

test("uploads multipart data without overriding the browser content type", async () => {
  let request;
  const api = createPhotoCloudApi({
    baseUrl: "/api",
    accessToken: "test-token",
    fetchImpl: async (url, options) => {
      request = { url, options };
      return jsonResponse({ id: 9 });
    },
  });
  const file = new Blob(["image-data"], { type: "image/png" });
  Object.defineProperty(file, "name", { value: "sample.png" });

  await api.uploadPicture(file);

  assert.equal(request.url, "/api/pictures");
  assert.equal(request.options.headers.get("Authorization"), "Bearer test-token");
  assert.equal(request.options.headers.has("Content-Type"), false);
  assert.equal(request.options.body.get("filename"), "sample.png");
  assert.equal(request.options.body.get("mimeType"), "image/png");
  assert.equal(request.options.body.get("size"), String(file.size));
});

test("picture downloads request image content with bearer auth", async () => {
  let request;
  const image = new Blob(["image-data"], { type: "image/jpeg" });
  const api = createPhotoCloudApi({
    baseUrl: "/api",
    accessToken: "test-token",
    fetchImpl: async (url, options) => {
      request = { url, options };
      return new Response(image, { headers: { "Content-Type": "image/jpeg" } });
    },
  });

  const result = await api.loadPicture(23);

  assert.equal(request.url, "/api/pictures/23");
  assert.equal(request.options.headers.get("Authorization"), "Bearer test-token");
  assert.equal(request.options.headers.get("Accept"), "image/jpeg, image/png, image/webp");
  assert.equal(result.type, "image/jpeg");
});

test("picture deletion sends an authenticated DELETE request", async () => {
  let request;
  const api = createPhotoCloudApi({
    baseUrl: "/api",
    accessToken: "test-token",
    fetchImpl: async (url, options) => {
      request = { url, options };
      return new Response(null, { status: 204 });
    },
  });

  await api.deletePicture(23);

  assert.equal(request.url, "/api/pictures/23");
  assert.equal(request.options.method, "DELETE");
  assert.equal(request.options.headers.get("Authorization"), "Bearer test-token");
});

test("picture album changes send the selected album and operation", async () => {
  const calls = [];
  const api = createPhotoCloudApi({
    baseUrl: "/api",
    accessToken: "token-123",
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return new Response(JSON.stringify({ id: 23, albumIds: [9] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    },
  });

  const result = await api.updatePictureAlbum(23, { albumId: 9, operation: "move" });

  assert.equal(calls[0].url, "/api/pictures/23/albums");
  assert.equal(calls[0].options.method, "PUT");
  assert.equal(calls[0].options.headers.get("Authorization"), "Bearer token-123");
  assert.deepEqual(JSON.parse(calls[0].options.body), { albumId: 9, operation: "MOVE" });
  assert.deepEqual(result.albumIds, [9]);
});

test("API errors retain the backend message and HTTP status", async () => {
  const api = createPhotoCloudApi({
    baseUrl: "/api",
    fetchImpl: async () => jsonResponse({ message: "invalid email or password" }, { status: 401 }),
  });

  await assert.rejects(api.login("user@example.at", "wrong"), {
    name: "ApiError",
    message: "invalid email or password",
    status: 401,
  });
});
