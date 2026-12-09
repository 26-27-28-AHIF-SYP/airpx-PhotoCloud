export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function joinUrl(baseUrl, path) {
  return `${baseUrl.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

function readErrorMessage(body, status) {
  if (!body) return `Serveranfrage fehlgeschlagen (HTTP ${status}).`;

  try {
    const parsed = JSON.parse(body);
    if (parsed && typeof parsed.message === "string" && parsed.message.trim()) {
      return parsed.message;
    }
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }

  return body;
}

async function readJson(response) {
  try {
    return await response.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new ApiError("Der Server hat eine ungültige JSON-Antwort gesendet.", response.status);
    }
    throw error;
  }
}

function requireArray(value, name) {
  if (!Array.isArray(value)) {
    throw new ApiError(`Der Server hat eine ungültige ${name}-Antwort gesendet.`, 200);
  }
  return value;
}

export function createPhotoCloudApi({ baseUrl, accessToken, tokenType = "Bearer", fetchImpl = fetch }) {
  if (!baseUrl?.trim()) {
    throw new Error("Für den API-Client ist eine Serveradresse erforderlich.");
  }

  async function request(path, { method, body, signal, accept = "application/json" } = {}) {
    const headers = new Headers({ Accept: accept });
    if (accessToken) headers.set("Authorization", `${tokenType} ${accessToken}`);

    const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
    if (body !== undefined && !isFormData) {
      headers.set("Content-Type", "application/json");
    }

    const response = await fetchImpl(joinUrl(baseUrl, path), {
      method: method ?? (body === undefined ? "GET" : "POST"),
      headers,
      body,
      signal,
    });

    if (!response.ok) {
      throw new ApiError(
        readErrorMessage(await response.text(), response.status),
        response.status,
      );
    }

    return response;
  }

  async function listPictures({ signal } = {}) {
    const pageSize = 100;
    const firstResponse = await request(`/pictures?page=1&size=${pageSize}`, { signal });
    const firstPage = requireArray(await readJson(firstResponse), "Fotolisten");
    const total = Number(firstResponse.headers.get("X-Total-Count"));
    const effectivePageSize =
      Number(firstResponse.headers.get("X-Page-Size")) || pageSize;
    const pageCount = Number.isFinite(total)
      ? Math.ceil(total / effectivePageSize)
      : 1;
    const pictures = [...firstPage];

    for (let page = 2; page <= pageCount; page += 1) {
      const response = await request(`/pictures?page=${page}&size=${pageSize}`, { signal });
      const items = requireArray(await readJson(response), "Fotolisten");
      if (!items.length) break;
      pictures.push(...items);
    }

    return pictures;
  }

  return {
    async login(email, password) {
      const response = await request("/auth/login", {
        body: JSON.stringify({ email, password }),
      });
      const session = await readJson(response);
      if (
        !session ||
        typeof session !== "object" ||
        typeof session.accessToken !== "string" ||
        typeof session.tokenType !== "string" ||
        typeof session.expiresAt !== "string" ||
        typeof session.username !== "string" ||
        typeof session.email !== "string" ||
        !["USER", "ADMIN"].includes(session.role)
      ) {
        throw new ApiError("Der Server hat ungültige Anmeldedaten zurückgegeben.", response.status);
      }
      return session;
    },

    async register(username, email, password) {
      const response = await request("/auth/register", {
        body: JSON.stringify({ username, email, password }),
      });
      return readJson(response);
    },

    async listAlbums({ signal } = {}) {
      const response = await request("/albums", { signal });
      return requireArray(await readJson(response), "Albumlisten");
    },

    async createAlbum(name) {
      const response = await request("/albums", {
        body: JSON.stringify({ name }),
      });
      return readJson(response);
    },

    async deleteAlbum(albumId, { moveToAlbumId, signal } = {}) {
      const moveQuery = moveToAlbumId == null
        ? ""
        : `?moveToAlbumId=${encodeURIComponent(moveToAlbumId)}`;
      await request(`/albums/${encodeURIComponent(albumId)}${moveQuery}`, {
        method: "DELETE",
        signal,
      });
    },

    async listAdminUsers() {
      const response = await request("/admin/users");
      return requireArray(await readJson(response), "Nutzerlisten");
    },

    async createAdminUser(user) {
      const response = await request("/admin/users", {
        body: JSON.stringify(user),
      });
      return readJson(response);
    },

    async changeAdminUserRole(userId, role) {
      const response = await request(`/admin/users/${encodeURIComponent(userId)}/role`, {
        method: "PUT",
        body: JSON.stringify({ role }),
      });
      return readJson(response);
    },

    async deleteAdminUser(userId) {
      await request(`/admin/users/${encodeURIComponent(userId)}`, {
        method: "DELETE",
      });
    },

    listPictures,

    async findMissingHashes(hashes) {
      const response = await request("/pictures/missing", {
        body: JSON.stringify({ hashes }),
      });
      const result = await readJson(response);
      if (!result || !Array.isArray(result.missingHashes)) {
        throw new ApiError("Der Server hat eine ungültige Hash-Antwort gesendet.", response.status);
      }
      return result.missingHashes;
    },

    async uploadPicture(file, { signal } = {}) {
      const formData = new FormData();
      formData.append("file", file, file.name);
      formData.append("filename", file.name);
      formData.append("size", String(file.size));
      if (file.type) formData.append("mimeType", file.type);

      const response = await request("/pictures", { body: formData, signal });
      return readJson(response);
    },

    async loadPicture(pictureId, { signal } = {}) {
      const response = await request(
        `/pictures/${encodeURIComponent(pictureId)}`,
        { signal, accept: "image/jpeg, image/png, image/webp" },
      );
      return response.blob();
    },

    async deletePicture(pictureId) {
      await request(`/pictures/${encodeURIComponent(pictureId)}`, {
        method: "DELETE",
      });
    },

    async updatePictureAlbum(pictureId, { albumId, operation }) {
      const response = await request(
        `/pictures/${encodeURIComponent(pictureId)}/albums`,
        {
          method: "PUT",
          body: JSON.stringify({ albumId, operation: operation.toUpperCase() }),
        },
      );
      return readJson(response);
    },
  };
}
