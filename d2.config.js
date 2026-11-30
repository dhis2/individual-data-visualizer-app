/** @type {import('@dhis2/cli-app-scripts').D2Config} */
const config = {
    type: 'app',
    // Bundled with DHIS2 core, which serves it from /dhis-web-<name>
    coreApp: true,
    name: 'individual-data-visualizer',
    // The app's ID on the App Hub, where the release workflow publishes it
    id: 'b28f1f31-6f9d-487a-b314-0940110e224d',
    title: 'Individual Data Visualizer',
    /* The app needs 2.43.3, but the App Management app compares this with
     * the server's major.minor only, so on 2.43 servers '2.43.3' would hide
     * the app as incompatible. ServerVersionGate blocks 2.43.0-2.43.2. */
    minDHIS2Version: '2.43',
    direction: 'auto',
    pwa: {
        enabled: true,
    },

    pluginType: 'DASHBOARD',

    entryPoints: {
        app: './src/app.ts',
        plugin: './src/dashboard-plugin.tsx',
    },

    viteConfigExtensions: 'vite-extensions.config.mts',
}

module.exports = config
