# API conventions

Route handlers parse requests, enforce the caller's role, and pass work to the application services. Services check classroom permissions and validate data before calling repositories. The browser uses a verified Supabase session cookie. State-changing API calls require the configured application origin.

See [the project README](../../../README.md) for local setup and the OpenAPI endpoint.
