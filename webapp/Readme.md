# AirPx PhotoCloud

Responsive React/Vite client for registering, signing in, and viewing, uploading,
and downloading the authenticated user's photos. Bearer tokens are kept in
`sessionStorage` for the browser tab and are discarded on logout, expiry, or an API
`401` response. The client does not persist or log private photo data.

## Public pages

- `/` is the public landing page.
- `/login` provides server sign-in.
- `/register` and `/getstarted` are setup guidance pages; they do not create an
  account or save submitted values.

## Local development

```sh
npm ci
npm run dev
```

Vite proxies relative `/api` requests to `http://localhost:8080`. Set
`VITE_API_BASE_URL` in a local `.env` file to use a different API base URL; see
[`.env.example`](.env.example). Never include credentials in that URL. The
Compose web container and API share a host through Nginx's `/api` proxy.

Account registration calls `POST /api/auth/register`; after registration, the user
can sign in via `POST /api/auth/login`. The client uses the backend's `/api/pictures`
API, including the authenticated `POST /api/pictures/missing` duplicate check for
uploads. It fetches original files for the gallery because the backend does not
provide a thumbnail endpoint. Albums are listed from the authenticated, owner-scoped
`/api/albums` endpoint. Creating or editing albums and managing shares are not
available in the current backend.

For a direct cross-origin API deployment, configure `CORS_ORIGINS` in
`backend/.env` with the exact trusted browser origins. Local development only
allows the explicitly listed Vite hosts in the Quarkus dev profile.

The authenticated Admin view is a **Demo / Mockdaten** UI only; it does not call
the backend's admin routes. The backend now provides role-protected account
management under `/api/admin/users`. The UI also does not expose album editing
or sharing, even though authenticated album and photo-management routes exist in
the backend. The implemented backend uses `/api/pictures`; it does not expose
`/api/photos` aliases or a thumbnail route.
