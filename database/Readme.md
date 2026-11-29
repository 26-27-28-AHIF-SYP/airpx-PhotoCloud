# Database

There is no standalone database module, schema build, or database test command.
The deployed schema is managed by the backend's Flyway migrations in
`../backend/src/main/resources/db/migration/`; Hibernate validates it in the
production profile.

The current core schema includes accounts, pictures and their stored-file
metadata, albums and album-picture relationships, album permissions/share-link
records, contacts, and tag/recognition metadata. Existing tables for album
permissions and share links do not mean those features have a complete REST API.
For current endpoint behavior and ownership rules, see
[`../backend/README.md`](../backend/README.md) and
[`../docs/api/openapi.yaml`](../docs/api/openapi.yaml).

For local schema changes, update the backend entities and add a Flyway migration.
Do not use Hibernate `update` as a production migration strategy.
