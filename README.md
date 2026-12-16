# Individual Data Visualizer (IDV) app and plugin

[![CI](https://github.com/dhis2/individual-data-visualizer-app/actions/workflows/verify-pr.yml/badge.svg)](https://github.com/dhis2/individual-data-visualizer-app/actions/workflows/verify-pr.yml)
[![release](https://github.com/dhis2/individual-data-visualizer-app/actions/workflows/release.yml/badge.svg)](https://github.com/dhis2/individual-data-visualizer-app/actions/workflows/release.yml)

**[Live demo](https://latest.individual-data-visualizer.netlify.dhis2.org)** (standalone build, requires a DHIS2 backend)

This project was bootstrapped with [DHIS2 Application Platform](https://github.com/dhis2/app-platform).

## Available Scripts

In the project directory, you can run:

### `pnpm install`

This will install the required dependencies and on the first `postinstall` it will do the following:

1. Generate TypesScript types from the DHIS2 Core OpenAPI specs and store them in `./types/dhis2-openapi-schemas/`
2. Point git's `core.hooksPath` at the tracked `.hooks/` directory, whose hooks run on `pre-commit`, `pre-push` and `commit-msg`
3. Copy `cypress.env.template.json` to `cypress.env.json` so that the Cypress E2E suite can run successfully

### `pnpm start`

Runs the app in the development mode. Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

The page will reload if you make edits. You will also see any lint errors in the console.

### `pnpm test`

Launches the test runner and runs all available unit tests found in `/src` using vitest. Using `pnpm test:watch` will run the tests in watch mode.

The tests load the translations generated in `src/locales`, so that plural forms work. `pnpm start` and `pnpm build` generate them; on a fresh clone, or after changing `i18n/en.pot`, run `pnpm d2-app-scripts i18n generate` first.

### `pnpm build`

Builds the app for production to the `build` folder. It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include hashes. A deployable `.zip` file can be found in `build/bundle`.

See the section about [building](https://platform.dhis2.nu/#/scripts/build) for more information.

### `pnpm deploy`

Deploys the built app in the `build` folder to a running DHIS2 instance. This command will prompt you to enter a server URL as well as the username and password of a DHIS2 user with the App Management authority.

You must run `pnpm build` before running `pnpm deploy`.

See the section about [deploying](https://platform.dhis2.nu/#/scripts/deploy) for more information.

### `pnpm lint` / `pnpm format`

These commands run ESLint, Stylelint and Prettier (plus a TypeScript and ls-lint check in `pnpm lint`). `pnpm format` also attempts to fix/format the violations it finds.

### `pnpm cy:open` / `pnpm cy:run`

Run the Cypress E2E test suite, either in the Cypress GUI or in the terminal. The visualizations the suite needs on top of the DB dump are imported with the scripts in [`visualization-metadata-import/`](./visualization-metadata-import/README.md).

### `pnpm generate-types`

Will (re)generate the TypesScript types from the DHIS2 Core OpenAPI schemas.

## Releases

Every `feat`, `fix` or `perf` commit merged to master cuts a release. The [release workflow](.github/workflows/release.yml) runs [semantic-release](https://semantic-release.org), which works out the next version from the commit messages since the last release tag, writes it to `package.json` and `CHANGELOG.md`, and has dhis2-bot commit both to master. Other commit types, such as `chore`, `refactor` or `test`, don't release. A `feat` bumps the minor version and a `fix` or `perf` the patch version. A `BREAKING CHANGE:` footer in the commit message bumps the major version, whatever the commit type. With squash merges, put it at the end of the merge commit's message, for example by ending the PR description with it. Spell it exactly `BREAKING CHANGE:`: `BREAKING CHANGES:` or a `## BREAKING CHANGES` header is ignored. The text after it, up to the next footer such as `Co-authored-by:`, ends up under "BREAKING CHANGES" in the release notes.

The installable `.zip` is attached to each [GitHub release](https://github.com/dhis2/individual-data-visualizer-app/releases) and published to the [App Hub](https://apps.dhis2.org). The build is also copied to [d2-ci](https://github.com/d2-ci/individual-data-visualizer-app), where DHIS2 core picks it up to bundle the app. The `master` branch there has the latest release, and each release also gets its own branch, such as `v1.2.3`, for core's patch branches to pin.

A release also deploys the app to Netlify production and to the [idv-playground](https://dev.im.dhis2.org/idv-playground) IM instance. To try a branch or PR as an installed app, run the [IM deploy workflow](.github/workflows/deploy-to-im-instance.yml) by hand. It takes a branch, tag, commit or PR number and the URL of the instance.

### When a release run fails

If the release workflow fails after dhis2-bot pushed the `chore(release): cut x.y.z` commit, re-running it does nothing: it checks out the commit that started it, which is now behind master, so semantic-release finds nothing to release. Finish the release by hand instead:

- If the `vx.y.z` tag is missing, create and push it on the release commit. Without it, the next release gets the same version. Tags can't be moved or deleted, so check the commit first.
- Create the GitHub release on the tag, with the `.zip` from `pnpm build` on that tag attached.
- Upload the same `.zip` to the App Hub as a new version, if it isn't there yet.
- Run the [Netlify production](.github/workflows/netlify-deploy-master.yml) and [IM deploy](.github/workflows/deploy-to-im-instance.yml) workflows with the tag as ref.

d2-ci only gets a release from the release workflow, so it catches up with the next release.

## Contribution Guide

All changes to the app are done via PRs which need to be approved by a member of Team Analytics. All new features require decent test coverage, using a suitable combination of unit and e2e tests. When working on the app, please keep the guidelines below in mind.

### Getting Started

Before making your first contribution, please:

1. **Set up your development environment** by running `pnpm install` (this will also run the `postinstall` script)
2. **Run the tests** with `pnpm test` to ensure everything is working
3. **Start the development server** with `pnpm start` to familiarize yourself with the app
4. **Read through the architectural guidelines** below to understand the codebase structure

### Claude Code Setup (optional)

If you use [Claude Code](https://claude.ai/code) for AI-assisted development, the project includes shared configuration in `.claude/settings.json` (PostToolUse hooks for auto-formatting and linting). These work automatically.

Per-developer setup (one-time):

```bash
# 1. TypeScript LSP — provides automatic type-checking diagnostics after edits
npm install -g typescript-language-server
# Do NOT install typescript globally — the language server uses the project's node_modules/typescript

# 2. GitHub CLI — used for all GitHub operations (issues, PRs, actions)
# Install: https://cli.github.com/
gh auth login

# 3. Browser automation for testing the running app — claude-in-chrome. It works in BOTH the
# terminal and desktop Claude Code, but you must set it up: install the Claude browser
# extension and connect it to Claude Code.
# https://chromewebstore.google.com/detail/claude/fcoeoabgfenejglbffodgkkbkcdhcgfn
# Once connected, Claude can drive your browser to load http://localhost:3000.

# 4. Inside Claude Code, install and activate plugins
/plugin install typescript-lsp@claude-plugins-official
/reload-plugins
```

### Development Workflow

1. **Create a feature branch** from `main`
2. **Make your changes** following the guidelines below
3. **Write or update tests** to maintain good test coverage
4. **Run linting and formatting** with `pnpm lint` and `pnpm format`
5. **Test your changes** with both unit tests (`pnpm test`) and e2e tests (`pnpm cy:run`)
6. **Create a pull request** for Team Analytics review

### Code Organisation

Organise code by feature/domain, not by filetype. Within `src/modules`, a helper lives in the domain of what it **produces**, not the domains it reads from (a function that reads a visualization but returns dimensions belongs with the dimension helpers). Code that isn't owned by any one domain — generic, cross-cutting utilities — goes in `modules/utils`; keep that bar high so it stays a small set of genuine utilities rather than a catch-all for anything awkward to place. When a domain outgrows a single file it becomes a folder of sibling files, and you import the specific file you need (`@modules/<domain>/<file>`). Avoid `index.ts` barrels — [Vite advises against them](https://vite.dev/guide/performance#avoid-barrel-files) because importing a single API forces every re-exported module (and its side effects) to be loaded. Treat all of this as a guideline, not an absolute — the occasional helper won't have a clean "output" domain.

### TypeScript Types

This project uses TypeScript extensively. Understanding our type organization is crucial for effective development. When working with types, you'll encounter several distinct categories:

1. **Generated types**: We have a script that runs automatically on postinstall and can be triggered manually, which generates a vast amount of types from the DHIS2 Core OpenAPI Specs. These are not under source control and you should not import them directly (this is enforced via an ESLint rule). Instead, you should import them into the app-global file, which gives you the opportunity to override some types with handcrafted type definitions.
2. **App-global types**: Types that are likely to be used all over the app and/or not specific to a feature should be created or re-exported from here. In the `tsconfig.json` we have added a "path" with the name `@types` to this file. This means you can use `import type { SomeType } from '@types'`, which is quite ergonomic since you don't have to think about directory traversal. Note that this is TypeScript-only feature at the moment, so it only works for type imports using the `import type ..` syntax.
3. **Feature-specific types**: Often you will be creating types that are specific to a particular feature, so they are only used by one or several colocated files. You don't need to re-export these from the App-global types, just keep them local.
4. **Analytics types**: These are present at the time of writing but should get removed at a later date. Since the Analytics library is written in JavaScript and no type definitions are available, and because the event-analytics-app is the first TypeScript app for Team Analytics, we add type definitions for the Analytics library here in `src/types/analytics`. Once more projects start using TypeScript, or whenever we have a complete type definition for the Analytics library, we will move the types over to `@dhis2/analytics`.

### State Management

Global app state is managed by Redux, using Redux Toolkit. You should typically create state "slices" using the `createSlice` API which is the approach recommended by Redux Toolkit. You should then export slice reducers and add them to the store, as demonstrated in the Redux Toolkit [quick start example](https://redux-toolkit.js.org/tutorials/quick-start).

When accessing the store and dispatching actions, you would normally use the `useSelector` and `useDispatch` hooks. However, since this is a TypeScript project, you should use the analogue `useAppSelector` and `useAppDispatch` hooks from `/src/hooks`. These are essentially the same hooks but with the types of our app's store as explained [here](https://redux-toolkit.js.org/tutorials/typescript#define-typed-hooks). To ensure you use these hooks consistently, we enforce this via an ESLint restricted-imports rule to prevent importing the hooks from `@reduxjs/toolkit`.

### Interaction with the DHIS2 Core Web API

Redux Toolkit comes with a powerful data fetching and caching tool called RTK Query. In this app, RTK Query is integrated with the DHIS2 Data Engine from `@dhis2/app-service-data` as follows:

- The `engine` (Data Engine) is injected into `thunk.extraArgument` when creating the Redux store.
- A [custom base query](https://redux-toolkit.js.org/rtk-query/usage/customizing-queries#customizing-queries-with-basequery) is implemented to call `engine.query` or `engine.mutate`.
- Two generic endpoints are added to the API for generic queries and mutations.

You should interact with the DHIS2 Core Web API using the `useRtkQuery`, `useRtkMutation`, and `useRtkLazyQuery` hooks exported from `/src/hooks`. **Do not use** `useDataQuery` or `useDataMutation` from `@dhis2/app-service-data` directly—this is enforced by ESLint rules.

The `useRtkQuery` and `useRtkMutation` hooks are similar to those from `@dhis2/app-service-data`, with a few key differences:

- The hooks from `@dhis2/app-service-data` accept a second positional `options` object, while the RTK Query hooks do not. However, for each options field, there is usually a more ergonomic alternative in RTK Query:
    - Since `useRtkQuery` and `useRtkMutation` accept dynamically constructed query/mutation objects, the `variables` field is redundant (as are the callback forms of the `id` and `params` fields).
    - To perform a lazy query, use the `useRtkLazyQuery` hook.
    - Instead of `onSuccess`/`onError` callbacks, use `useEffect` to monitor state transitions, or use the `trigger().unwrap()` function returned from `useRtkLazyQuery` for promise-based handling.
- The `useDataQuery` hook only accepts a nested query definition (e.g., `{ me: { resource: 'me' } }`), but `useRtkQuery` also accepts a simple query object (e.g., `{ resource: 'me' }`). This makes accessing response data more straightforward (e.g., `data.name` instead of `data.me.name`).
- The data returned from the hook is slightly different; see the [Redux Toolkit Hooks docs](https://redux-toolkit.js.org/rtk-query/api/created-api/hooks) for details.

#### Custom Endpoints

While the generic hooks are suitable for most use cases, you can also create custom endpoints with auto-generated hooks by adding endpoints in `/src/api/api.ts` or using the `injectEndpoints` or `enhanceEndpoints` functions as [documented here](https://redux-toolkit.js.org/rtk-query/api/created-api/code-splitting). Each custom endpoint can declare its own `queryFn`, where it can access the `engine`, metadata store, and app cached data via the `api.extra` argument. Custom endpoints can also specify their own data types, so consuming components do not have to declare them.

**When to create a custom endpoint:**

- Analytics requests, where you want to create an analytics request instance in the function body.
- Chained requests, where the response from one request is needed to initiate another.
- Requests to resources outside the DHIS2 Web API scope (not on `${baseUrl}/api/${version}`).
- Common requests that occur in multiple places in the codebase, to avoid repetition and prevent duplicate requests.
- Paginated requests (infinite queries), which may benefit from a dedicated endpoint.
- Requests to the [Gist API](https://docs.dhis2.org/en/develop/using-the-api/dhis-core-version-master/metadata-gist.html).

#### Using `useRtkQuery`

<details>
<summary>Show code</summary>

```typescript
import type { MeDto, PickWithFieldFilters } from '@types'
import { useRtkQuery } from '../../hooks'

const fieldsFilter = ['id', 'name', 'email', 'settings'] as const

type CurrentUserData = PickWithFieldFilters<MeDto, typeof fieldsFilter>

export const UserProfileExample = () => {
    const { data, isLoading, isError, error } = useRtkQuery<CurrentUserData>({
        resource: 'me',
        params: {
            fields: [...fieldsFilter],
        },
    })

    // The TS compiler would flag this up because data is possibly undefined here
    // console.log(data.name)

    if (isLoading) {
        // Both `error` and `data` will be undefined here
        console.log(data, error)
        return <div>Loading user profile...</div>
    }
    if (isError) {
        // `error` will be of type EngineError and `data` will is possibly undefined
        console.log(data, error)
        return <div>Error loading profile: {error.message}</div>
    }

    // No need to access data?.name the TS compiler knows that data is defined
    // because isError and isLoading are false
    return <div>Welcome, {data.name}!</div>
}
```

</details>

The example above uses a "simple query definition": the query is a simple object with a `resource` field. If you would like to request multiple resources in parallel it is also possible to provide a nested object, in the same shape as you would pass to `useDataQuery` from `@dhis2/app-service-data`, for example:

<details>
<summary>Show code</summary>

```typescript
// Declare a nested data type
type QueryData = {
    me: MeDto
    systemSettings: SystemSettings
}
// Pass it to the hook
const { data, isLoading, isError, error } = useRtkQuery<QueryData>({
    me: { resource: 'me' },
    systemSettings: { resource: 'systemSettings' },
})
// In the end you would be able to do
console.log(data.me.name, data.systemSettings.keyAccountExpiresInDays)
```

</details>

#### Using `useRtkLazyQuery`

This hook offers the same functionality as `useDataQuery` from `@dhis2/app-service-data`, but it works quite differently. Instead of passing the query arguments to the hook, you pass them to the `trigger` function returned from the hook.

<details>
<summary>Show code</summary>

```typescript
import type { MeDto, PickWithFieldFilters } from '@types'
import { useRtkLazyQuery } from '../../hooks'

const fieldsFilter = ['id', 'name', 'email', 'settings'] as const

type CurrentUserData = PickWithFieldFilters<MeDto, typeof fieldsFilter>

export const LazyUserProfileExample = () => {
    const [trigger, { data, error, isError, isLoading, isUninitialized }] =
        useRtkLazyQuery<CurrentUserData>()

    if (isUninitialized) {
        return (
            <button
                onClick={() =>
                    trigger({
                        resource: 'me',
                        params: { fields: [...fieldsFilter] },
                    })
                }
                disabled={isLoading}
            >
                Load User Profile
            </button>
        )
    }

    if (isLoading) {
        return <div>Loading user profile...</div>
    }

    if (isError) {
        return <div>Error loading profile: {error.message}</div>
    }

    return <div>Welcome, {data.name}!</div>
}
```

</details>

#### Using `useRtkMutation`

The `useRtkMutation` is a bit more flexible than the `useDataMutation` hook from `@dhis2/app-service-data`. Because you simply pass the arguments to the returned `trigger` (AKA as `mutate`), you can in theory reuse the same hook instance for various mutations.

<details>
<summary>Show code</summary>

```typescript
import { useState, useCallback } from 'react'
import { useRtkMutation } from '../../hooks'

export const DashboardExample = () => {
    const [dashboardName, setDashboardName] = useState('')
    const [dashboardId, setDashboardId] = useState('')
    const [trigger, { data, error, isLoading, isSuccess, isError }] =
        useRtkMutation()

    // Handle input change
    const handleNameChange = useCallback((e) => {
        setDashboardName(e.target.value)
    }, [])

    // Create dashboard
    const handleCreate = useCallback(() => {
        trigger({
            resource: 'dashboards',
            type: 'create',
            data: { name: dashboardName },
        }).then((response) => {
            if (response.data?.response.uid) {
                setDashboardId(String(response.data.response.uid))
            }
        })
    }, [dashboardName, trigger])

    // Edit dashboard
    const handleEdit = useCallback(() => {
        trigger({
            resource: 'dashboards',
            type: 'update',
            id: dashboardId,
            data: { name: dashboardName },
        })
    }, [dashboardId, dashboardName, trigger])

    // Delete dashboard
    const handleDelete = useCallback(() => {
        trigger({
            resource: 'dashboards',
            type: 'delete',
            id: dashboardId,
        }).then(() => {
            setDashboardId('')
            setDashboardName('')
        })
    }, [dashboardId, trigger])

    return (
        <div>
            <input
                name="name"
                placeholder="Dashboard Name"
                value={dashboardName}
                onChange={handleNameChange}
                disabled={isLoading}
            />
            {!dashboardId ? (
                <button
                    onClick={handleCreate}
                    disabled={isLoading || !dashboardName}
                >
                    Create
                </button>
            ) : (
                <>
                    <button
                        onClick={handleEdit}
                        disabled={isLoading || !dashboardName}
                    >
                        Edit
                    </button>
                    <button onClick={handleDelete} disabled={isLoading}>
                        Delete
                    </button>
                </>
            )}
            <div>
                {isLoading && <p>Loading...</p>}
                {isSuccess && dashboardId && (
                    <pre>{JSON.stringify(data, null, 2)}</pre>
                )}
                {isError && (
                    <p style={{ color: 'red' }}>{error?.message || 'Error'}</p>
                )}
            </div>
        </div>
    )
}
```

</details>

#### Using `injectEndpoints` for an analytics requests

<details>
<summary>Show code</summary>

```typescript
import type { MeDto } from '@types'
import { api } from '../../api/api'
import type { BaseQueryApiWithExtraArg } from '../../api/custom-base-query'
import { parseEngineError } from '../../api/parse-engine-error'

export const meApi = api.injectEndpoints({
    endpoints: (builder) => ({
        getMe: builder.query<MeDto, void>({
            async queryFn(_args, apiArg: BaseQueryApiWithExtraArg) {
                const engine = apiArg.extra.engine
                try {
                    const data = await engine.query({ me: { resource: 'me' } })
                    const me = data.me as MeDto
                    return { data: me }
                } catch (error) {
                    return { error: parseEngineError(error) }
                }
            },
        }),
    }),
})

export const EndpointUserProfileExample: React.FC = () => {
    const { data, error, isLoading } = meApi.useGetMeQuery()

    if (isLoading) {
        return <div>loading</div>
    }
    if (error) {
        return <div>error</div>
    }
    if (data) {
        return <div>Welcome, {data.name}!</div>
    }
    return null
}
```

</details>

### Working with Metadata

In some other Analytics apps, metadata is stored in the Redux store, but this can be problematic: frequent updates to metadata often cause unnecessary re-renders. In this app, metadata is kept separate in a custom store implemented using a React Context Provider and the `useSyncExternalStore` hook. The store and its hooks are heavily optimized to only register relevant changes. Before updating an item, a deep-equality check is performed, and the hooks are designed to trigger a re-render only if a subscribed metadata item actually changes.

The app is wrapped in the `MetadataProvider`, which manages an instance of the metadata store. You have several hooks available to interact with it:

- `useMetadataItem`: Access a single metadata item; triggers a re-render if that item is updated.
- `useMetadataItems`: Access multiple metadata items; triggers a re-render if any of these items are updated.
- `useAddMetadata`: Returns a stable function to add metadata to the store (will never cause a re-render).
- `useMetadataStore`: Returns a stable reference to the store, providing access to `getMetadataItem`, `getMetadataItems`, and `addMetadata`. Use `getMetadataItem` for reading metadata during iteration, but note that these items will not update automatically. If you are rendering a list with metadata that could change while the list is "statically" displayed, do not use this hook. Instead, extract each list item into a component and use `useMetadataItem` in each component.

Function signatures and return types can be found in `src/app-wrapper/metadata-provider.tsx`, or will become apparent when you use the hooks.

In addition to being available via hooks, you can also access the metadata store in RTK Query endpoint query functions via `api.extra.metadataStore`. This object is populated by the return value of `useMetadataStore`.

### Cached Data

Data that stays the same for the app's lifecycle is loaded once, before anything else renders, by a cached data provider. The app and the dashboard plugin each have one, because the plugin needs less data:

- `AppCachedDataProvider` (inside `AppWrapper`) loads system settings, root org units, org unit levels, the relative period names and which programs have program indicators the user can read. The current user is not fetched here; it is taken from the `/api/me` response the app-shell already loads, via `toCurrentUser`, which also converts the user's locales to a form `Intl` accepts. Read it with `useAppCachedData`, or with these hooks for single properties:
    - `useSystemSettings`
    - `useRootOrgUnits`
    - `useOrgUnitLevels`
    - `useIsProgramWithProgramIndicators`: whether the sidebar shows a program's program indicators card. The program indicators are counted for all programs at once through the Gist API. If that request fails, the app still loads. A program without a count, because the request failed or the program was created after the app loaded, counts as having program indicators.
- `PluginCachedDataProvider` (in `src/dashboard-plugin.tsx`) provides only the relative period names and the current user.

Each one calls its own hooks (an app-runtime query, `useRelativePeriodsNames` from `@dhis2/analytics`, …), transforms the results, and passes the transformed data, plus any error, to `CachedDataProvider` (`src/components/app-wrapper/cached-data/`). That component shows a loader while the data is `undefined`, an error instead of the app if loading failed, and otherwise puts the data in a context shared by the app and the plugin. That context is typed as `CachedData`: the fields both providers fill, read with `useCachedData` or `useCurrentUser`. Both providers build the current user the same way (`toCurrentUser`), so the app and the plugin read the same settings, including the user's locale and display property. The app's `AppCachedData` is `CachedData` plus its own fields, read with `useAppCachedData` and the hooks above. `useAppCachedData` throws when the data comes from the plugin, so the plugin can't use the app's data by mistake.

The relative period names end up in the metadata store, so components read them from there, not from the cached data.

### Browser Navigation

The `AppWrapper` contains a `StoreToLocationSyncer` component that keeps the `navigation` slice in the Redux store in sync with the browser URL. This synchronization is bidirectional:

- When a user navigates using the browser's back/forward buttons or address bar, the `navigation` state is updated.
- When the `navigation` state is updated, the browser's address bar and history stack are updated accordingly.

A few conventions to note:

- `visualizationId` will always be populated in the store; the value `new` signifies that no saved AO is selected.
- A blank URL `/` and `/new` are treated equally, so accessing the app at `#/` will not redirect to `#/new`.

### Debug Mode

The app's debug tooling (verbose logging via [`loglevel`](https://github.com/pimterry/loglevel), Redux DevTools, and the metadata-store `window` globals) is gated behind a single log level. Defaults:

- `pnpm start` (`NODE_ENV=development`): level `info` — logger output is visible, Redux DevTools attaches, `window.getMetadataStore()` is exposed.
- Production builds (Netlify previews, installed instances): level `error` — only real errors emit; devtools are silent.
- Tests (`NODE_ENV=test`): level `silent` — no logger output, no devtools. Tests routinely exercise error paths, so emitting error logs by default would clutter the output.

To override the default in any environment, set `IDV_LOG_LEVEL` to one of `trace`, `debug`, `info`, `warn`, `error`, or `silent`. The boolean tools (Redux DevTools, metadata-store globals) are enabled at `trace`/`debug`/`info` and disabled at `warn`/`error`/`silent`.

**In the browser** (e.g. on a Netlify preview or an installed instance), set the `localStorage` key and reload:

```js
localStorage.setItem('IDV_LOG_LEVEL', 'debug')
// then reload the page
```

**In a test run** (or any Node-side invocation), use the environment variable:

```bash
IDV_LOG_LEVEL=debug pnpm test
```

If both are set, `localStorage` wins over the env var.

In app code, log via the shared logger instead of `console.*` (the `no-console` ESLint rule enforces this):

```ts
import { logger } from '@modules/logger'

logger.debug('LL req', req)
logger.error(error)
```

### Simulating the dashboard plugin

The dev server serves both the app and the dashboard plugin. With `pnpm start` running, open
http://localhost:3000/plugin-host.html and log in to see a dev-only page that runs
the real dashboard plugin in an iframe the way a dashboard would.

Paste a visualization id to render it. The filter toggle sends a dashboard
filter to the plugin; since the plugin applies none, it only shows the "filters
not applied" notice.

### Version-specific e2e tests

Most e2e tests should pass against every supported DHIS2 version, so tagging is exclusion-based: an untagged test runs against all versions, and a `@skip-<minor version>` tag names a version the test is **excluded on** — not a version it targets.

```ts
// runs against every version
it('shows the landing page', () => {})

// runs against every version except 2.43
it('shows the new empty state', { tags: ['@skip-43'] }, () => {})

// runs against every version except 2.43 and 2.45
it('shows the temporary warning', { tags: ['@skip-43', '@skip-45'] }, () => {})
```

Filtering is done by [@cypress/grep](https://github.com/cypress-io/cypress/tree/develop/npm/grep). The version under test comes from `dhis2InstanceVersion` in `cypress.env.json` (`API_VERSION` on CI), and `cypress/plugins/select-by-version-tags.ts` turns it into the tag filter `-@skip-<version>`, where the leading `-` is grep's "not" operator.

Because each test run targets a single backend, the filter is always one negation.

Three things to be aware of:

- A test for a feature added in a given version should be tagged for the versions **below** it, so it keeps running against every version released later. Tagging the version the feature arrived in would exclude it from exactly the runs that matter.
- A tag pins a single version, so a test that must stop running above some version needs a tag for each new release. Forgetting one means the test runs where it shouldn't and fails, which is at least visible in the run.
- Excluded tests are omitted from the results rather than reported as pending, so they do not show up in the run summary at all. A tag on a `describe` applies to the tests inside it, but only at run time: a spec in which every test is excluded is still loaded and then reports zero tests. That is harmless — it counts as a passing spec — but the spec still appears in the run.
