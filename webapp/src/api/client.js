const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/+$/, "");
let token = null;
let onUnauthorized = () => {};

export function setUnauthorizedHandler(handler) { onUnauthorized = handler; }
export function clearAccessToken() { token = null; }
function headers(extra = {}) {
  return { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...extra };
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers: headers(options.headers), cache: "no-store" });
  if (response.status === 401) { clearAccessToken(); onUnauthorized(); }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || `Request failed (${response.status})`);
  }
  return response;
}

export async function login(email, password) {
  const response = await request("/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
  const result = await response.json();
  if (!result?.accessToken) throw new Error("Login response did not include an access token.");
  token = result.accessToken;
  return result;
}

export async function register(username, email, password) {
  const response = await request("/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, email, password }),
  });
  return response.json();
}

export async function listPictures(page = 1) {
  const response = await request(`/pictures?page=${page}&size=100`);
  const pictures = await response.json();
  if (!Array.isArray(pictures)) throw new Error("Unexpected photo list response.");
  return { pictures, total: Number(response.headers.get("X-Total-Count") || pictures.length), page };
}

export async function listAlbums() {
  const response = await request("/albums");
  return response.json();
}

export async function listAdminUsers() {
  const response = await request("/admin/users");
  return response.json();
}

export async function createAdminUser(user) {
  const response = await request("/admin/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(user),
  });
  return response.json();
}

export async function changeAdminUserRole(userId, role) {
  const response = await request(`/admin/users/${encodeURIComponent(userId)}/role`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role }),
  });
  return response.json();
}

export async function deleteAdminUser(userId) {
  await request(`/admin/users/${encodeURIComponent(userId)}`, { method: "DELETE" });
}

export async function findMissingHashes(hashes) {
  if (!hashes.length) return [];
  const response = await request("/pictures/missing", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ hashes }),
  });
  return response.json().then((result) => result.missingHashes || []);
}

export async function uploadPicture(file, onProgress, sha256, albumId) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE_URL}/pictures`);
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.upload.onprogress = (event) => { if (event.lengthComputable) onProgress(Math.round(event.loaded / event.total * 100)); };
    xhr.onload = () => {
      if (xhr.status === 401) { clearAccessToken(); onUnauthorized(); }
      if (xhr.status >= 200 && xhr.status < 300) resolve(JSON.parse(xhr.responseText));
else { let message = ""; try { message = JSON.parse(xhr.responseText || "{}").message; } catch { /* ignore malformed error body */ } reject(new Error(message || `Upload failed (${xhr.status})`)); }
    };
    xhr.onerror = () => reject(new Error("Upload failed. Check your connection."));
    const form = new FormData();
    form.append("file", file, file.name);
    form.append("filename", file.name);
    form.append("size", String(file.size));
    if (sha256) form.append("sha256", sha256);
    if (albumId) form.append("albumId", albumId);
    if (file.type) form.append("mimeType", file.type);
    xhr.send(form);
  });
}

export async function downloadPicture(picture) {
  const response = await request(`/pictures/${picture.id}`);
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = picture.filename || `photo-${picture.id}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function loadPicture(picture) {
  const response = await request(`/pictures/${picture.id}`);
  return URL.createObjectURL(await response.blob());
}
