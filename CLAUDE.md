# Individual Data Visualizer (IDV) App - Agent Guidelines

## Project Overview

This is the DHIS2 Individual Data Visualizer (IDV) application built with React, TypeScript, Vite, Redux Toolkit, and DHIS2 UI components. The application visualizes individual (event, enrollment and tracked entity) data within the DHIS2 ecosystem.

### Project Stage

The app is released and used in production, both as a standalone app and as a dashboard plugin.
Avoiding regressions comes first:

- **Stay in the scope of the task.** Don't refactor code the task doesn't need. If you spot tech
  debt or a refactor worth doing, mention it instead of doing it.
- **Keep changes small and safe.** Prefer the least invasive fix. A change to shared code (the
  metadata store, the save/load translation, the analytics request, the plugin path) affects
  every visualization: check its callers and cover the behaviour that must not change with tests.
- **Visualizations saved by IDV exist in production.** Changes to how a visualization is loaded,
  normalized or saved must keep them working, not only the legacy Event Reports and Line Listing
  ones. Don't change the saved shape unless the task asks for it.
- **Keep README and other documentation in sync with code changes**: when you change behavior,
  structure, or setup steps, update the relevant docs in the same change rather than waiting for
  an explicit ask.

## DHIS2 App Shell Structure

This is a DHIS2 "App Shell App" with a special build structure:

### .d2 Directory (GENERATED - DO NOT EDIT)

- **Location**: `.d2/shell/` contains generated files for the App Shell
- **Purpose**: Files in `.d2/shell/src/` are duplicates of the main `src/` directory but wrapped in the DHIS2 AppShell
- **AppShell Context**: Components in `.d2/` have access to additional React Contexts provided by DHIS2 (authentication, data engine, etc.)
- **IMPORTANT**: **Never write or modify files in `.d2/` directory** - they are generated automatically during build
- **Editing**: Always edit files in the main `src/` directory, changes will be reflected in `.d2/` during rebuild

### Generated TypeScript Types (DO NOT EDIT)

- **Location**: `src/types/dhis2-openapi-schemas/`
- **Contents**: Auto-generated TypeScript types from DHIS2 OpenAPI specifications
- **Files**: `generated.ts` (main types) and `index.ts` (exports)
- **Usage**: Import types from `@types` alias, not directly from this directory
- **Regeneration**: Run `pnpm generate-types` to regenerate from OpenAPI specs
- **DO NOT**: Edit these files manually - they will be overwritten

### Build Process

1. Source code in `src/` is the primary development location
2. During build, files are copied to `.d2/shell/` and wrapped with AppShell
3. AppShell provides DHIS2-specific contexts and runtime
4. Generated types provide TypeScript definitions for DHIS2 API

### Provider boundary: app vs plugin

The app (`src/app.ts`) and the dashboard plugin (`src/dashboard-plugin.tsx`) are
two entry points with deliberately different provider stacks.

- The **app** mounts a wide range of providers in the app-wrapper — the Redux
  store, `AppCachedDataProvider`, the metadata store, and more.
- The **plugin** mounts only `PluginCachedDataProvider` and the **plugin-side
  metadata store provider** (`PluginMetadataProvider`). It must not mount the
  Redux store (`StoreProvider`) or `AppCachedDataProvider` — those pull the
  app's cached data (`systemSettings`, org units, org unit levels) into every
  plugin instance on a dashboard.

**The rule:** `PluginWrapper` and everything below it in the component tree may
depend only on the metadata store provider, the shared cached data and the
providers supplied by the DHIS2 app-shell / app-adapter (the data engine and
`useDataQuery`, config, alerts, etc.). It must not touch the app's Redux store —
no `useAppSelector`, `useAppDispatch`, or RTK-query hooks (`useRtkQuery`) — and
not the app-only cached data (`useAppCachedData`, `useSystemSettings`,
`useRootOrgUnits`, `useOrgUnitLevels`).

The shared cached data is the `CachedData` type, which both
`AppCachedDataProvider` and `PluginCachedDataProvider` provide; read it with
`useCachedData` or a hook for one of its fields, such as `useCurrentUser`. Data
that is metadata, like the relative period names, reaches the shared components
through the metadata store.

### The current user

The app-shell exposes `/api/me` through `useCurrentUserInfo`, unconverted: its
`keyUiLocale` and `keyDbLocale` are in DHIS2's Java format (`pt_BR`), which
`Intl` rejects. Only the cached data providers call `useCurrentUserInfo`
(enforced by ESLint), and both turn the result into the current user with
`toCurrentUser` (in `cached-data/current-user.ts`), which also converts both
locales to BCP 47 tags (`pt-BR`). So the app and the plugin get the same user.
Everything else reads it with `useCurrentUser`, in the app and the plugin alike:
the locale, the display property and the rest of the user's settings come from
there and nowhere else.

Consequences that follow from this:

- Fetch inside the plugin path with app-runtime's `useDataQuery` / `useDataEngine`
  (provided by the app-adapter), never the RTK-query hooks (which live in the
  store).
- Editor-only actions that need the store (e.g. opening the dimension modal on a
  column-header click) are injected as callbacks by the app, not dispatched from
  inside a shared component. A shared component in the plugin path takes such a
  handler as an optional prop; the app canvas provides it, the plugin and the
  interpretation modal do not.

## Where helpers live in `src/modules`

A helper lives in the domain of what it **produces**, not the domains it reads from (a function
that reads a visualization but returns dimensions belongs with the dimension helpers). Code not
owned by any one domain — generic, cross-cutting utilities — goes in `modules/utils`; keep that
bar high so it stays a small set of genuine utilities, not a catch-all for anything awkward to
place. A domain that outgrows a single file becomes a folder of sibling files; import the specific
file you need (`@modules/<domain>/<file>`). Avoid `index.ts` barrels — Vite's performance guide
advises against them, since importing one API forces every re-exported module (and its side
effects) to load. This is a guideline, not an absolute — the occasional helper won't have a clean
"output" domain.

## Code Conventions

### Communicating with the user

- Write plainly. Short sentences, common words, no filler.
- Explain things the way you would to a colleague, not in dense prose.
- No hedging or clever phrasing that has to be re-read to parse.
- Prefer a few clear lines over a wall of text.

### Code Style

- **Self-documenting code over comments**: Prefer well-named intermediate variables and
  small helpers over explanatory comments. If a block needs a comment to explain what it
  does, first ask whether extracting a named variable or function would make the comment
  unnecessary.
- **When to comment**: Before writing any comment (file-level, function-level, or inline),
  name which category it falls in:
  (a) domain/business context that can't be inferred from the code, or
  (b) code that is genuinely hard to comprehend on its own.
  If you can't pin it to (a) or (b), don't write it. Default position is no comment.
  Never write a comment that restates what the next line does, and never write prose
  that simply summarises a file's or function's purpose — the name and types do that.
- **Never include time-bound information**: No references to previous implementations,
  refactor history, future plans, removed alternatives, or comparisons to other helpers that
  may move/disappear. Comments describe what's there and why — not how the code evolved.
- **Multi-line comments always use `/* */`**. Never stack multiple `//` lines for a block
  comment.
- **JSDoc**: Reserve for public API surfaces that genuinely benefit from a brief description.

### TypeScript & Imports

- **Strict mode**: TypeScript strict mode is enabled in tsconfig
- **Path aliases**: Always use path aliases (`@hooks`, `@components`, `@api/*`, `@types`) - **never use relative parent imports** (`../`)
- **Type imports**: Use `import type` for type-only imports (`@typescript-eslint/consistent-type-imports`)
- **No default exports**: Never use default exports (`import/no-default-export` error)
- **Generated types**: Import from `@types` alias, not directly from `src/types/dhis2-openapi-schemas/`
- **No `any`**: Avoid `any` unless absolutely necessary - use proper typing

### React Components

- **Functional components**: Use functional components with hooks
- **Restricted hooks**:
    - DHIS2 app-runtime hooks (`useDataQuery`, `useDataMutation`) are restricted - use RTK hooks from `src/hooks` instead
    - React Redux hooks are restricted - use typed hooks from `src/hooks` (`useAppDispatch`, `useAppSelector`)
- **DHIS2 UI components**: Use DHIS2 UI components where possible for consistency
- **Component size**: Keep components focused and small
- **Styling**: Use CSS modules for styling

### State Management

- **Redux Toolkit**: Use Redux Toolkit slices in `src/store/`
- **Typed hooks**: Use typed hooks from `src/hooks` for Redux access (`useAppDispatch`, `useAppSelector`)
- **Async logic**: Follow RTK best practices for async logic (createAsyncThunk or RTK Query)
- **Custom hooks**: Extract reusable logic into custom hooks (see `src/hooks/`)

### Naming Conventions

- **Components**: PascalCase (`EventChart.tsx`)
- **Hooks**: camelCase with `use` prefix (`useEventData.ts`)
- **Types**: PascalCase (`EventDataItem`)
- **Files**: kebab-case for utilities, PascalCase for components
- **CSS Modules**: kebab-case (e.g., `event-chart.module.css`)

### Testing Guidelines

- **Test behavior, not implementation details**: assert on what callers observe, not on private state, internal call sequences, or how a result was produced.
- **Cover new functionality**: when adding or changing logic, add tests in the same change — including edge cases and error conditions, not just the happy path.
- **Tests describe the current logic, not its history**: a test asserts what the code does now. When a change removes or simplifies behaviour, delete or rewrite the tests for it. Don't add tests that pin the removed behaviour ("no longer does X", "does not re-add Y"). Only keep a negative assertion if it's a real rule of the current code that a reader would expect to hold. Test names follow the same rule as comments: no "still", "anymore", "previously", "regression test for fix".

#### Unit Tests (Vitest)

- **Files**: `*.spec.ts` or `*.spec.tsx`
- **Location**: Co-located with source or in `__tests__` directories
- **Import**: Import testing utilities from 'vitest', not global
- **Testing Library**: Use `@testing-library/react` for component testing
- **Coverage**: Write tests for utilities and complex logic
- **Mocking**: Mock DHIS2 API calls appropriately
- **Resets**: Don't hand-write a `beforeEach` to undo mocks or stubs. `clearMocks`,
  `unstubEnvs` and `unstubGlobals` are on in `vitest.config.mts`, so call history and
  `vi.stubEnv`/`vi.stubGlobal` are already reset before every test. Resets that Vitest has
  no flag for — clearing `localStorage`, restoring real timers — belong in
  `vitest.setup.ts` if they apply everywhere, or in the spec if they don't. Clearing
  _within_ a single test is still explicit.

#### Component Tests (Cypress)

- **Files**: `*.cy.tsx`
- **Commands**: Use `@testing-library/cypress` commands
- **Purpose**: Test component behavior in isolation

#### E2E Tests (Cypress)

- **Files**: `*.cy.ts`
- **Commands**: Use `@dhis2/cypress-commands` for DHIS2-specific commands
- **Purpose**: Test critical user flows
- **Environment**: Test against DHIS2 instances (see `cypress.env.json`)

#### Testing Hooks with Timing Dependencies (Debounce, setTimeout, etc.)

Testing Library's `waitFor()` uses real timers internally and conflicts with fake timers, so
timing-dependent hook tests need a specific setup. See the `testing-with-fake-timers` skill.

## DHIS2-Specific Considerations

- **App runtime hooks**: Use DHIS2 app runtime hooks (`useDataQuery`, `useDataMutation`, `useConfig`, etc.) through RTK wrappers
- **Design system**: Follow DHIS2 design system and patterns
- **Internationalization**: Use DHIS2 i18n utilities for all user-facing strings
- **Testing environments**: Test against DHIS2 instances (development and production)
- **Authentication**: Handle DHIS2 authentication and authorization properly
- **Browser testing**: Drive the running app with **claude-in-chrome** (works in both terminal and desktop Claude Code; the developer sets it up via the Claude browser extension — see README). If it isn't connected, ask the human to set it up. Read `cypress.env.json` (gitignored) for the DHIS2 server URL and login credentials. The dev server on `localhost:3000` shows a login form requiring Server, Username, and Password
- **Deployment**: App can be deployed as both a standalone app and a plugin

## Understanding the DHIS2 Web API

Never rely on training data for DHIS2 API specifics — endpoint paths, parameters, response
shapes, and filter syntax all change between versions. Look them up against the target
instance: see the `dhis2-api-lookup` skill for the three-tier procedure (OpenAPI spec →
probe the live API → read the `dhis2-core` source).

### Same fields everywhere

The same metadata object can reach the metadata store through several requests: the sidebar, the
data source select, a loaded visualization. Each kind of object has one field-list helper in
`@modules/query` (`getProgramFields`, `getTrackedEntityTypeFields`, `getAggregatableDimensionFields`,
…), and every request for that object uses it, so an item carries the same fields whichever way it
came in. A new request for such an object uses the existing helper; a field one consumer needs is
added to the helper, not to a single request.

### DHIS2 instances

| Instance | URL                                       | Allowed                                                        |
| -------- | ----------------------------------------- | -------------------------------------------------------------- |
| Dev      | `https://dev.im.dhis2.org/idv-playground` | Anything: create, edit and delete visualizations to try things |
| E2E      | `https://e2e.im.dhis2.org/idv-playground` | GET requests only, apart from running the Cypress E2E suite    |

The E2E suite writes to the instance it runs against, the same as CI does, and that is allowed.
Never send a request to a production server. The credentials in `cypress.env.json` work on both
instances.

## Plugins and MCP Servers

The following are enabled for this project via `.claude/settings.json`:

### Plugins (marketplace)

- **TypeScript LSP** (`typescript-lsp`): Automatic TypeScript diagnostics after file edits with full project context. See [Claude Code Setup in README](#) for per-developer installation.
- **Context7** (`context7`): Library and framework documentation search. **Usage**: Use proactively when answering questions about specific library/framework APIs; otherwise trigger with `use context7`.

### MCP Servers (manual)

- **Grep by Vercel** (`grep_*`): Fast code search across GitHub repositories. **Usage**: Trigger-based only — add `use the grep tool` to your prompts when you want cross-repo search.

**Browser automation**: Use **claude-in-chrome** (terminal or desktop Claude Code; requires the developer to install and connect the Claude browser extension — see README). If you need to drive the browser and it isn't set up, you may ask the human to set it up for you.

**GitHub**: Use the `gh` CLI via Bash for all GitHub operations (issues, PRs, code search, actions). Requires the [GitHub CLI](https://cli.github.com/) to be installed and authenticated (`gh auth login`).

**Linting**: ESLint, Stylelint, and Prettier are run automatically via PostToolUse hooks. For manual checks, use `pnpm exec eslint <file-path>`.

## Git Workflow

**IMPORTANT FOR AI AGENTS**: **DO NOT stage files or create commits**. The user reviews diffs, stages changes, and commits. Your role is to modify code files only - all git operations (staging, committing, pushing) are the user's responsibility.

### Git Hooks

The project has `lint-staged` configured in `package.json` for pre-commit checks (ESLint, Prettier, Stylelint). Git hooks live in the tracked `.hooks/` directory; `scripts/postinstall.sh` wires them up by pointing `core.hooksPath` at it.

### Commit Guidelines

- **Format**: Follow conventional commits (`feat:`, `fix:`, `refactor:`, etc.)
- **Branches**: Use feature branches for development
- **PRs**: Pull requests should include tests for new functionality
- **Atomicity**: Keep commits focused and atomic
- **Testing**: Run tests before committing (`pnpm test`, `pnpm lint`)

## Additional Notes

- **Generated files**: Files in `.d2/` and `src/types/dhis2-openapi-schemas/` are auto-generated - **do not edit manually**
- **Cypress environment**: `cypress.env.json` is gitignored - use `cypress.env.template.json` as a reference
- **Dual deployment**: The app can be deployed as both a standalone app and a plugin
- **Path aliases**: Always prefer path aliases over relative imports for better maintainability
- **DHIS2 platform**: Leverage DHIS2 Platform capabilities and conventions throughout development

## DHIS2 Program Dimension IDs

Dimensions in DHIS2 programs are identified by **compound IDs** — dot-separated strings that
encode program, stage, and dimension context. This system surfaces throughout the codebase: in
visualization objects, the layout, the sidebar, the Redux store (`visUiConfig` slice), and the
metadata provider. Understanding it is essential when working with any program dimension.

### Dimension types

- **Tracked entity attribute dimensions** are independent of program/stage context, but are keyed
  `trackedEntityTypeId.dimensionId` whenever a tracked entity type is in play (see below). The
  analytics API returns their headers unprefixed, so `analyticsHeaderToCanonicalDimensionId` adds
  the prefix back, reading `dimensionType` off the layout to spot them.
- **Program dimensions** are context-dependent and use compound IDs (see below).

### Program types

- **Event programs** (`programType: 'WITHOUT_REGISTRATION'`) always have exactly one stage.
- **Tracker programs** (`WITH_REGISTRATION`) may have many stages. A bare `programId.dimensionId`
  key is ambiguous for tracker programs — prefer `stageId.dimensionId` or the fully explicit
  `programId.stageId.dimensionId` form.
- `ProgramStage` always carries a `program: { id: string }` back-reference, so the owning
  program can be resolved from a stage without a separate lookup.

### Backend vs frontend compound ID formats

The DHIS2 backend uses **different compound ID formats** across endpoints. The frontend normalizes
this inconsistency by adopting the analytics format as its canonical internal representation.

**Analytics API** (`/api/analytics/events/query/{programId}`): returns `stageId.dimensionId` in
response headers and `metaData.dimensions` keys. The program is implicit in the request URL, so
the stage is the only prefix needed to disambiguate dimensions.

**eventVisualizations API** (`/api/eventVisualizations`): uses `programId.stageId.dimensionId`
(or `programId.dimensionId`) in the persisted `columnDimensions`/`rowDimensions`/`filterDimensions`
string arrays. On the populated `columns`/`rows`/`filters` objects, `program` and `programStage`
are transient fields (not persisted) — they are resolved at read time from the qualified dimension
strings and from hydrated Hibernate associations.

**Frontend canonical form**: `stageId.dimensionId` — matching the analytics API. This is the
format used in Redux state (metadata keys, layout arrays, `visUiConfig`). The frontend chose this
format because analytics data flows continuously during rendering, while the visualization API is
only hit on save/load. The translation cost is paid once at the API boundary (see below).

### Compound ID forms (frontend canonical)

| Form                            | Example                      | When used                                                                  |
| ------------------------------- | ---------------------------- | -------------------------------------------------------------------------- |
| `stageId.dimensionId`           | `Zj7UnCAulEk.ou`             | Stage dimensions, whatever the outputType — this is the **canonical** form |
| `programId.dimensionId`         | `eBAyeGv0exc.ou`             | Enrollment-level dimensions (e.g. enrollment date, org unit, status)       |
| `programId.stageId.dimensionId` | `eBAyeGv0exc.Zj7UnCAulEk.ou` | API form only; collapsed to `stageId.dimensionId` on ingest                |

A repetition index `[n]` may be appended to the stage segment: `ps1[0].ou`.

The first segment of a 2-segment ID is a stage, a program or a tracked entity type. The metadata
store tells them apart by looking the segment up, not by the outputType. Stage ids are unique, so a
stage dimension needs no program prefix, also in a tracked entity visualization that spans several
programs.

3-segment keys (`programId.stageId.dimensionId`) are collapsed to `stageId.dimensionId` on ingest
via pure string manipulation (drop the first segment), whatever the outputType. `programId.dimensionId`
keys are stored as-is because they are semantically tied to the program (enrollment scope), not to
any stage.

### Fixed dimensions

Fixed dimensions are the structural dimensions that exist for every program/stage (org units,
dates, statuses). They are built by shared helpers in `src/modules/dimension/fixed.ts`
(`getStageFixedDimensions`, `getEnrollmentFixedDimensions`, `getTrackedEntityTypeFixedDimensions`)
and consumed by both the sidebar cards and the metadata provider.

| Scope      | Dimension ID     | Compound ID notation       | Display name source                                          | Sidebar card |
| ---------- | ---------------- | -------------------------- | ------------------------------------------------------------ | ------------ |
| Stage      | `ou`             | `stageId.ou`               | `program.displayOrgUnitLabel` or "Event org. unit"           | Stage        |
| Stage      | `eventDate`      | `stageId.eventDate`        | `stage.displayExecutionDateLabel` or "Event date"            | Stage        |
| Stage      | `scheduledDate`  | `stageId.scheduledDate`    | `stage.displayDueDateLabel` or "Scheduled date"              | Stage        |
| Stage      | `eventStatus`    | `stageId.eventStatus`      | "Event status"                                               | Stage        |
| Enrollment | `ou`             | `programId.ou`             | `program.displayOrgUnitLabel` or "Enrollment org. unit"      | Enrollment   |
| Enrollment | `enrollmentDate` | `programId.enrollmentDate` | `program.displayEnrollmentDateLabel` or "Date of enrollment" | Enrollment   |
| Enrollment | `incidentDate`   | `programId.incidentDate`   | `program.displayIncidentDateLabel` or "Incident date"        | Enrollment   |
| Enrollment | `programStatus`  | `programId.programStatus`  | "Enrollment status"                                          | Enrollment   |
| TEI        | `ou`             | `trackedEntityTypeId.ou`   | "Registration org. unit"                                     | Registration |

Non-fixed dimensions use compound or plain IDs depending on their type:

- **Data elements, categories, COGS** → compound: `stageId.dimensionId`. The sidebar fetches
  them per stage from `analytics/events/query/dimensions`, which returns data elements as
  `stageId.dimensionId` but categories and COGS plain; `createStageTransformer` keys them all
  `stageId.dimensionId`, so a loaded one shows as selected
- **Program indicators** → **plain** `dimensionId` (no prefix, even though their dimension
  records carry `program`/`programStage` context)
- **Tracked entity attributes** → `trackedEntityTypeId.dimensionId` whenever there is a
  tracked entity type (a tracker program or a tracked entity type data source), whatever the
  outputType: the same attribute can belong to several tracked entity types, and the sidebar
  keys attributes this way. Plain `dimensionId` only when there is no tracked entity type
- **Metadata dims** (`lastUpdated`, `createdBy`, `lastUpdatedBy`, `created`, `completed`)
  → plain `dimensionId`

`getCompoundDimensionId` in `src/modules/dimension/ids.ts` constructs the canonical app-local
compound ID from a `DimensionRecord`. It applies these rules in order:

1. `PROGRAM_INDICATOR` → always plain `dimensionId`; `PROGRAM_ATTRIBUTE` →
   `trackedEntityTypeId.dimensionId` when a tracked entity type is given, otherwise plain
2. Enrollment-scoped IDs (`enrollmentOu`, `enrollmentDate`, `incidentDate`, `programStatus`)
   → `programId.dimensionId`
3. Has `programStage` → `stageId.dimensionId`
4. Has `program` → `programId.dimensionId`
5. TEI with `trackedEntityTypeId` → `trackedEntityTypeId.dimensionId`
6. Otherwise → plain `dimensionId`

**The tracked entity type behind the prefix**: callers pass `getAttributeTetId`
(`@modules/visualization/tracked-entity-type`) as the `trackedEntityTypeId`. It is the
visualization's own `trackedEntityType` for TRACKED_ENTITY_INSTANCE, and the tracker program's
tracked entity type (from `programDimensions`) for EVENT/ENROLLMENT. Only TRACKED_ENTITY_INSTANCE
visualizations carry a `trackedEntityType` field: the backend reads it as marking a
multi-program visualization whatever the outputType (`EventVisualization.isMultiProgram()`),
which changes how it rebuilds the `ou` dimension. `resolveTeiFields` (`@modules/layout`)
therefore sets it only for TRACKED_ENTITY_INSTANCE.

**Org unit scopes**: the app uses distinct dimension IDs for different org unit scopes:

- **Event org unit**: `ou` with `programStage` → compound `stageId.ou`
- **Enrollment org unit**: `enrollmentOu` → compound `programId.enrollmentOu`. It is saved as
  `enrollmentOu` with a program qualifier whatever the outputType or visType. A saved
  visualization may carry it as `ou` with a program but no programStage, as Line Listing saves
  it; `normalizeApiSavedVisualization` renames that to `enrollmentOu` on load and marks the
  visualization legacy, since Line Listing does not know `enrollmentOu`.
- **Registration org unit**: `ou` with `trackedEntityType` (no program/stage) → compound
  `tetId.ou`, whatever the outputType. It shares the `ou` dimension ID with the event org unit;
  the prefix (stageId vs trackedEntityTypeId) distinguishes them, and so does the absence of a
  `programId`. The backend calls it bare `ou` for TRACKED_ENTITY_INSTANCE and has its own name
  for it in EVENT and ENROLLMENT: `registrationOu` (with a program qualifier) in
  eventVisualizations, `REGISTRATION_OU` in the analytics request and `registrationou` as the
  response header (`registrationouname` in a line list).

**Org unit POST translation by outputType**: `toEventVisualizationDimensionId` maps the
app-local org unit IDs to the eventVisualizations POST dimension on save:

| Org unit     | Saved as                                                                  |
| ------------ | ------------------------------------------------------------------------- |
| Event        | `ou` with program and programStage                                        |
| Enrollment   | `enrollmentOu` with program                                               |
| Registration | `ou` for TRACKED_ENTITY_INSTANCE, `registrationOu` with program otherwise |

`buildAxis` qualifies `registrationOu` with the layout's program. In EVENT and ENROLLMENT
visualizations the backend keeps one item list for every `ou` dimension, so the enrollment org
unit must not be saved as `ou`: its items would be merged with the event org unit's.

The reverse (load) direction is shape-based. `normalizeApiSavedVisualization` rewrites an `ou`
with a `program` but no `programStage` to `enrollmentOu` and marks the visualization legacy.
`toAppLocalDimensions` rewrites `registrationOu` to `ou`, dropping its program qualifier
so it reads like the TEI registration OU. The stage event OU (`{dimension: 'ou', programStage:
{id}}`) and the TEI registration OU (`{dimension: 'ou'}`, no program/stage) stay `ou`.

### Save/load translation at the visualization API boundary

**Legacy on load**: a legacy visualization can only be saved as a copy. Loading marks a
visualization legacy when saving it in place would break it in the Line Listing app or change what
it shows there. A rewrite that saves back something the Line Listing app reads the same way does
not, such as dropping `legend: { showKey: false }`. When in doubt, mark it: a false legacy only
costs the user a copy, a missed one breaks the original in the Line Listing app. Only Line Listing
tracked entity line lists can load without the flag; event and enrollment line lists carry a
top-level program, which marks them legacy.

**Loading** (API → frontend), in order:

1. `normalizeApiSavedVisualization` (`@modules/visualization/normalize-legacy`) brings the API
   payload to app shape: upgrades legacy dimensions, strips the dropped legacy dimensions
   (`DROPPED_LEGACY_DIMENSIONS` in `@modules/dimension/ids`) and renames an enrollment org unit
   saved as `ou` to `enrollmentOu`. It also keeps the top-level
   `aggregationType` with the cell `value`: it drops the type when there is no value, fills a
   missing one with `DEFAULT`, and turns `DEFAULT` into AVERAGE for an item that aggregates by NONE
   (see [Cell value aggregation type](#cell-value-aggregation-type)).
   A legacy pivot table keeps its one stage at the root and saves a data element value without a
   stage, so the root stage is moved onto the value; attribute values get none. The
   `PROGRAM_DATA_ELEMENT` → `DATA_ELEMENT` mapping is not its concern — that runs per analytics
   request, in `transformDimensions` (`@modules/dimension/translation`). It also turns the sort
   into a header name (see [Sorting a line list](#sorting-a-line-list)), drops a `legend` with
   no strategy or style: older apps save `{ showKey: false }` when no legend is used, and strips
   the program prefix from dimension items (see [Dimension items](#dimension-items)).
2. `getVisualizationUiConfig` (`@modules/visualization/ui-config`) derives `visUiConfig` — layout
   arrays, items, conditions, sorting and options — from the normalized visualization. It applies two
   dimension translations on the way:
    - `toAppLocalDimensions` (`@modules/dimension/translation`) renames `registrationOu` to `ou`.
    - `getCompoundDimensionId` (`@modules/dimension/ids`) builds the canonical app-local compound ID
      from each `DimensionRecord`, reading its `program` and `programStage`. A stage dimension
      becomes `stageId.dimensionId` (dropping the programId) whatever the outputType; an
      enrollment-level one `programId.dimensionId`.

    The metadata provider (`@modules/metadata/visualization`) applies the same two translations when
    it registers a loaded visualization's dimensions.

**Saving** (frontend → API), in order:

1. `buildAxis` (`@modules/layout`) rebuilds each axis from the layout's compound IDs, calling
   `toEventVisualizationDimensionId` (`@modules/dimension/translation`) for the POST dimension ID
   and emitting separate `program` and `programStage` objects. See the org unit mapping table
   above for the outputType/visType rules it applies.
2. `getSaveableVisualization` (`@modules/visualization/save`) drops the non-persisted dimension
   props (`dimensionType`, `valueType`) and the `legacy` flag.
3. The backend's `mergeAnalyticalObject` hydrates the stage from the database (including its parent
   program via `loadProgramForStage`), then `getQualifiedDimension` rebuilds the persisted string as
   `programId.stageId.dimensionId`.

### Dimension items

A dimension's items (periods, statuses, org units) are plain IDs everywhere in the app:
`LAST_12_MONTHS`, `2025`, `ACTIVE`. The dimension itself carries the program and stage. The app
requests every dimension through `dimension=`, where analytics wants plain items
(`IpHINAT79UW.ENROLLMENT_DATE:LAST_12_MONTHS`).

The Line Listing app saves the period and status items of a program dimension in a tracked entity
line list as `programId.itemId` (`IpHINAT79UW.LAST_12_MONTHS`). It sends them as request parameters
(`enrollmentDate=IpHINAT79UW.LAST_12_MONTHS`), which need the prefix. Inside `dimension=`
analytics rejects it (E7135), so `normalizeApiSavedVisualization` strips a prefix that is the
dimension's own program on load. This app saves the plain item, which the Line Listing app can't
request (E4014), so the step marks the visualization legacy.

### `programDimensions` field on eventVisualizations

`programDimensions` is a **computed, read-only** field — not persisted. On each GET, the backend
(`EventVisualizationController.postProcessResponseEntity`) iterates all `DimensionalObject`s in
`columns`, `rows`, and `filters`, extracts distinct program references, and fetches the full
`Program` objects. It provides clients with a convenience list of all programs referenced in the
layout. POSTing this field has no effect.

### Metadata store ordering

When adding metadata to the store in a **single batch** (via `addMetadata`), plain items (programs,
stages) are always processed before compound-key items, so context is available for field
enrichment. When adding items **one at a time**, add programs and stages before any dimensions that
reference them.

### `DimensionMetadataItem` key fields

| Field             | Description                                                                                    |
| ----------------- | ---------------------------------------------------------------------------------------------- |
| `id`              | The **compound** ID (canonical form: `stageId.dimId`), or plain ID for non-compound dimensions |
| `dimensionId`     | The **plain** (last) segment — always set on `DimensionMetadataItem`                           |
| `programId`       | ID of the owning program (if applicable)                                                       |
| `programStageId`  | ID of the owning stage (if applicable)                                                         |
| `repetitionIndex` | Repetition index extracted from `[n]` suffix                                                   |
| `optionSetId`     | ID reference to the option set (if applicable)                                                 |
| `legendSetId`     | ID reference to the legend set (if applicable)                                                 |
| `legendSetIds`    | IDs of every legend set assigned to the data item, i.e. the grouping options available         |

## Cell value aggregation type

A pivot table can show a cell value: a numeric data element or attribute, aggregated in each cell.
Two fields share the name `aggregationType`:

- The top-level `aggregationType` is how the visualization aggregates the cell value. It is
  persisted, and only means something together with `value`.
- The item's own aggregation type is on `dataElementValueDimension` or `attributeValueDimension`
  (see below). It is read, never written.

Only some aggregation types work for a cell value; analytics rejects the others or returns wrong
data. The lists are in `@constants/aggregation-types`:

- **Supported**: SUM, AVERAGE, COUNT, MIN, MAX, STDDEV, VARIANCE, and `DEFAULT`.
- **Event only** (`EVENT_ONLY_AGGREGATION_TYPES`): LAST, LAST_AVERAGE_ORG_UNIT, FIRST,
  FIRST_AVERAGE_ORG_UNIT. Enrollment aggregate doesn't support them, so `getOutputTypeTooltipConfig`
  disables the Enrollment output type while the cell value uses one, also through `DEFAULT`.
- Every other type (NONE, CUSTOM, LAST_IN_PERIOD, MIN_SUM_ORG_UNIT, …) is unsupported. The menu
  doesn't offer it.

`DEFAULT` means "whatever the item aggregates by". It is saved as `DEFAULT` and sent to analytics as
`DEFAULT`, so the visualization keeps following the item and analytics decides what that is. The
app resolves `DEFAULT` to a real type (`resolveAggregationType` in
`@modules/dimension/aggregation-type`) to show an aggregation name and to check the Enrollment rule.

An item whose own type is unsupported (many attributes aggregate by NONE, which analytics rejects
with E7265) has no type to follow. `replaceDefaultForUnsupportedItem` turns `DEFAULT` into AVERAGE
for such an item in three places:

- **Picking the value**: AVERAGE is stored, not `DEFAULT`, so the visualization keeps showing the
  same values if the item later gets a supported type. This reads the item's own type from the
  metadata store (see [Cell value identity](#cell-value-identity)).
- **Loading**: `normalizeApiSavedVisualization` rewrites it, through
  `replaceUnsupportedAggregationType`, which also turns an unsupported saved type into AVERAGE. ER
  let users save both. Neither sets `legacy`: Line Listing has no pivot tables, and the
  visualization shows the same values.
- **The analytics request** (`getCellValueAnalyticsRequestParams`): a visualization saved with
  `DEFAULT` can still meet an unsupported item when the item's type changed after saving.

### Cell value identity

The API returns `value` as `{ id, programStage }` only, and that is all the app keeps of it
(`CellValueRef`). The item's name, value type and own aggregation type come back on
`dataElementValueDimension` or `attributeValueDimension`, whichever the backend resolved the id to;
which one is set is the only thing that says the item's type. A program indicator can't be the cell
value (it is blocked outside line lists).

Everything else about the item is read from the metadata store, where it is keyed like a layout
dimension: `stageId.id` for a data element, `tetId.id` for a tracked entity attribute (plain `id`
when there is no tracked entity type).

- **Registering**: `extractValueMetadata` (`@modules/metadata/visualization`) builds the key and
  the item from the saved payload via `getCellValueItem` (`@modules/dimension/cell-value`), the
  only place that knows the item's type.
- **Reading**: `getCellValueMetadataItemOrThrow` (`@modules/dimension/cell-value`) finds the item
  from the id and stage alone: a value without a stage is looked up under the tracked entity type
  first, then plain. The title, the analytics request and `getVisualizationUiConfig` use it, so the
  value's metadata must be in the store before the ui config is derived from a visualization.
- **Legacy**: an ER pivot table keeps its one stage at the root, so on load
  `normalizeApiSavedVisualization` moves it onto a data element value.
- **From the layout**: the `columns`/`rows`/`filters` objects don't carry an item's name or own
  aggregation type, so a loaded layout item gets them from `dataElementDimensions` /
  `attributeDimensions`, the lists the backend builds those layout dimensions from.

## Sorting a line list

A line list is sorted by one column. Analytics sorts by the column's **header name**
(`stageId.eventdate`, `enrollmentdate`, `programId.enrollmentdate`), and the header name of a column
changes with the outputType, `showHierarchy` and the repetition index. So the sort has two forms
(helpers in `@modules/visualization/sorting`):

- **`visUiConfig.sorting`** names the column by its canonical dimension ID, plus the repetition
  index for a repeated column. This is the source of truth, like the rest of the layout.
- **`currentVis.sorting`** is the header name, which is what the analytics request, the column
  header arrow and the saved visualization use.

`buildCurrentVisFromVisUiConfig` turns the first into the second for the line list it builds, and
drops the sort when that line list has no such column (removed, moved to filters, repetition gone,
or a pivot table). Update then clears the dropped sort from `visUiConfig` too, so it does not come
back with its column. Clicking a column header (`tSetCurrentVisSorting`) sets both forms and
applies only the sort, not other pending changes.

On load, `normalizeApiSavedVisualization` turns the saved sort into a header name and drops it when
it names no column. The Line Listing app saves a column whose header has no prefix under its
dimension ID (`eventDate`), which analytics rejects (E7224); this app saves the header name, which
the Line Listing app reads as well. The Line Listing app saves an event line list sorted by the event
org unit with the hierarchy shown as the bare `ounamehierarchy`; on load it becomes the column's
header name, `stageId.ounamehierarchy`. In a tracked entity line list the Line Listing app saves a
stage item sort as `programId.stageId.dimensionId`; on load it becomes the header name
`stageId.dimensionId`. Any change to the saved sort marks the visualization legacy, as saving it in
place can break or lose the sort in the Line Listing app.

## Grouping values by legend

A numeric data item that has legend sets assigned can be grouped by legend. The chosen legend set
is stored as `legendSet` on the dimension's `conditionsByDimension` entry, and reaches the analytics
API as a `-<legendSetId>` suffix on the dimension (`stageId.dimId-legendSetId`), which
`@dhis2/analytics` builds from `DimensionRecord.legendSet`. Response values then come back as legend
IDs, named via `metaData.items`.

- **Availability**: the sidebar's `analytics/*/query/dimensions` endpoint does not return
  `legendSets`, so they are fetched per data item from `dataElements`/`trackedEntityAttributes`
  (`@api/legend-sets-api`) and cached in the metadata store as `legendSetIds`.
- **Not for program indicators**: analytics doesn't apply a program indicator's legend set: grouping
  returns plain numbers and a legend filter is ignored, so the app offers neither. On load,
  `normalizeApiSavedVisualization` drops a program indicator's legend set together with its legend
  filter. Dropping a legend set that can't apply marks the visualization legacy.
- **Defaults**: pivot tables default to the first legend set, line lists to no grouping (the absence
  of state). Seeded by `tSeedDefaultGrouping` (`@store/thunks`) when a dimension is added to the
  layout, or its modal is opened while it is not in the layout, keyed off presence so an explicit
  choice is never overwritten. A dimension already in the layout keeps the grouping the table shows,
  also after switching from a line list.
- **Filtering**: grouping and filtering share the conditions entry, so
  `setVisUiConfigGroupingByDimension` drops the filter whenever the grouping changes. A grouped
  dimension filters by legend (`IN:legendId;legendId`) through a transfer instead of by raw value.
- **Legacy**: a saved `legendSet` without a filter is grouping. The Line Listing app saved it when
  a user picked a legend set but no legends, and showed the legend names.
- **Colouring**: a line list with the "By data item" legend strategy colours each numeric column
  with the legend set assigned to its data item, read from `metaData.items[<header name>].legendSet`
  in the analytics response, not from the layout. A grouped column is not coloured: its header
  carries the grouping `legendSet` and its values are legend IDs.

## Testing & Linting Workflow for AI Agents

**Golden rule**: during development, lint/test only the files you touched. Before finishing, always run `pnpm test` and `pnpm lint`.

### Per-file commands (during development)

- **Vitest**: `pnpm exec vitest run <file-path>`
- **ESLint**: `pnpm exec eslint <file-path>` (add `--fix` to auto-fix)
- **Stylelint**: `pnpm exec stylelint <file-path> --max-warnings=0` (add `--fix` to auto-fix)
- **Prettier**: `pnpm exec prettier --write <file-path>`

ESLint, Stylelint, and Prettier run automatically via PostToolUse hooks after Edit/Write. Files modified via Bash are **not** auto-formatted — run Prettier manually after.

### TypeScript

File-specific `tsc` is not possible (path aliases, project references). Use the `typescript-lsp` plugin for diagnostics, or run `./scripts/check-typescript.sh` (covers both `tsconfig.json` and `cypress/tsconfig.json`).

### Before finishing

```bash
pnpm test     # all unit tests
pnpm lint     # ESLint, Stylelint, Prettier, TypeScript, ls-lint
```

If lint fails on formatting/auto-fixable issues, run `pnpm format` then re-run `pnpm lint`. Type errors and logic issues require manual fixes.
