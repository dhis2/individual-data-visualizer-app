---
name: dhis2-api-lookup
description: Look up real DHIS2 Web API details (endpoint paths, query parameters, response shapes, filter syntax) instead of relying on training data. Use when working with any /api/ endpoint - analytics, tracker, org units, eventVisualizations - or when an API call returns an unexpected shape.
---

# Understanding the DHIS2 Web API

AI models frequently hallucinate DHIS2 API details — endpoint paths, query parameters, response
shapes, and filter syntax all evolve between versions. Do not rely on training data for DHIS2 API
specifics. Instead, consult the actual API of the target instance using the approaches below.

Use the instances listed under "DHIS2 instances" in CLAUDE.md, with the credentials from
`cypress.env.json` (gitignored), and follow the rules there on which requests each one allows.

### Tier 1: OpenAPI spec (endpoint structure, parameters, types)

Fetch the OpenAPI spec scoped to the endpoint you need, so you get only the relevant section:

```bash
curl -H 'Accept: application/x-yaml' -u <user>:<pass> \
  "<server>/api/openapi.yaml?scope=path:/api/<resource>"
```

- **The `Accept` header is required**: without it the YAML endpoint answers 406. `openapi.json`
  works without it.
- **`scope=path:` matches a controller's base path exactly**, not as a prefix. An empty
  `paths: {}` means no controller is mounted there, not that the endpoint is missing: try the
  controller's path. For example `scope=path:/api/analytics/events` covers
  `/api/analytics/events/query/{program}`, while `scope=path:/api/analytics` and
  `scope=path:/api/analytics/events/query` both come back empty.
- **Without `scope`** the spec is the whole API (several MB). Don't read it in full: to find which
  base path to scope to, list the paths from the JSON spec:

    ```bash
    curl -s -u <user>:<pass> "<server>/api/openapi.json" \
      | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>console.log(Object.keys(JSON.parse(d).paths).filter(p=>p.includes(process.argv[1])).join("\n")))' <text>
    ```

A scoped spec can still be a few hundred KB, so search it with `grep` rather than reading it
whole.

This gives you endpoint paths, HTTP methods, query parameters, and request/response schemas —
accurate for the exact server version. Use this as the first step when working with any DHIS2
API endpoint.

### Tier 2: Probe the live API (verify actual response shapes)

When the OpenAPI spec doesn't fully answer the question — especially for complex endpoints like
`/api/analytics` where responses vary based on query parameters — make requests against the dev
instance to see actual data:

```bash
curl -u <user>:<pass> "<server>/api/<resource>?<params>"
```

**Rules:**

- **Which requests**: see "DHIS2 instances" in CLAUDE.md. The dev instance allows any request,
  the E2E instance only GET. Never use a production server
- **Limit response size** — use `pageSize=1` or `pageSize=5` and `fields=` filtering to avoid
  flooding context with large responses

This is useful for understanding actual response shapes, testing filter syntax, verifying which
fields are returned, and exploring dimension/analytics data structures.

### Tier 3: Read the DHIS2 backend source (controller logic)

When you need to understand _how_ the API works — filter combination logic, validation rules,
side effects, or behavior not captured in specs — read the Java source code of the DHIS2 backend.

```bash
npx opensrc dhis2/dhis2-core --modify
```

This clones the DHIS2 backend source into `./opensrc/repos/github.com/dhis2/dhis2-core/`.
The directory is gitignored. Controllers are in `dhis-2/dhis-web-api/`, DTOs and models in
`dhis-2/dhis-api/`. Search for the controller class (e.g. `AnalyticsController`,
`OrganisationUnitController`).

If the user specifies a DHIS2 version, target that branch: `npx opensrc dhis2/dhis2-core#2.41 --modify`.

Use an Explore subagent to search the cloned source — the codebase is large and reading Java
inline floods context. The subagent can extract the API contract and return a compact summary.
