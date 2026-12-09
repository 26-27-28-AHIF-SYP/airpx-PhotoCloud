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
