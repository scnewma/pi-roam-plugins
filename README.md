# pi-roam-plugins

My [Pi Roam](https://www.npmjs.com/package/@earendil-works/pi-roam) plugins, one folder each.

- [copy-block](copy-block/README.md): right-click a table or block quote in a transcript to copy it as Markdown.
- [codex-usage](codex-usage/README.md): show ChatGPT subscription usage below the session input.
- [mobile-sign-in](mobile-sign-in/README.md): paste a device link in the signed-out Home Screen app.

## Install

```sh
pi-roam plugin install ~/supabase/scnewma/pi-roam-plugins
```

Pi loads the plugins from this folder. After an edit, press Apply on the Plugins page.

## Develop

```sh
npm install --ignore-scripts
npm run format
npm run check   # needs Node 26.15.1 or newer
npm test
```

To add a plugin, make `<name>/` with a `plugin.json`, a `plugin.ts` and its facets (`web.tsx`, `server.ts`, …), and list it in `package.json` under `chord.plugins`.
