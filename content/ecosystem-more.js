/* More ecosystem: ES Modules vs CommonJS, Monorepos & Workspaces.
 * Same format as described at the top of content/topics.js. */
window.TOPIC_GROUPS = window.TOPIC_GROUPS || {};
window.TOPIC_GROUPS.ecosystemMore = [

  /* ================================================================== */
  {
    id: 'esm-cjs',
    group: 'Ecosystem',
    title: 'ES Modules vs. CommonJS',
    summary: 'Two module systems live side by side in Node.js. Use ES modules, and know how to read the other.',
    keywords: 'esm commonjs cjs require module.exports import export type module mjs cjs mts cts __dirname import.meta nodenext dual package top-level await',
    intro: `Node.js was created before JavaScript had modules, so it invented its own: <strong>CommonJS</strong>, with
      <code>require</code> and <code>module.exports</code>. The language later standardised <strong>ES modules</strong>
      (<code>import</code>/<code>export</code>). New code should use ES modules, but you'll meet CommonJS in older packages,
      tutorials and config files, and a few rules decide which one a file is.`,
    sections: [
      {
        id: 'syntax',
        title: 'The two syntaxes',
        compare: {
          sel: { file: 'CommonJS (old)', lang: 'ts' },
          pw: { file: 'ES modules (use this)' },
          segs: [
            [`const { readFile } = require('node:fs/promises');`, `import { readFile } from 'node:fs/promises';`],
            [`const express = require('express');`, `import express from 'express';`],
            [`module.exports = { slug };`, `export { slug };`],
            [`module.exports = createApp;`, `export default createApp;`],
            [`const path = require('node:path');
const file = path.join(__dirname, 'data.json');`, `const file = new URL('data.json', import.meta.url);
// or: path.join(import.meta.dirname, 'data.json')`],
            [`// no top-level await: wrap it in an async function`, `const config = await loadConfig();     // allowed at the top level`],
          ],
        },
      },
      {
        id: 'which',
        title: 'Which one is a file?',
        body: `<p>Node decides by the file extension first, then by the nearest <code>package.json</code>.</p>
          <div class="table-wrap"><table class="cheat"><thead><tr><th>Extension</th><th>Without "type"</th><th>With "type": "module"</th></tr></thead><tbody>
          <tr><td><code>.mjs</code>, <code>.mts</code></td><td>ES module</td><td>ES module</td></tr>
          <tr><td><code>.cjs</code>, <code>.cts</code></td><td>CommonJS</td><td>CommonJS</td></tr>
          <tr><td><code>.js</code>, <code>.ts</code></td><td>CommonJS (newer Node.js versions switch to ES module if the file uses <code>import</code>)</td><td>ES module</td></tr>
          </tbody></table></div>`,
        callout: {
          type: 'tip',
          body: `Set <code>"type": "module"</code> in <code>package.json</code> and <code>"module": "nodenext"</code> in
            <code>tsconfig.json</code>, as in <a href="#/setup/config">Project files</a>. TypeScript then applies Node's
            exact rules, including the <code>.js</code> extension on relative imports.`,
        },
      },
      {
        id: 'mixing',
        title: 'Mixing the two',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`// ESM importing a CommonJS package`, `import lodash from 'lodash';            // module.exports arrives as the default export`],
            [`// CommonJS loading an ES module`, `const { slug } = require('./slug.mjs');   // works in current Node.js versions`],
            [`// any module system loading any module`, `const { slug } = await import('./slug.js');   // dynamic import: works everywhere`],
          ],
        },
        callout: {
          type: 'warn',
          body: `Errors such as <code>ERR_REQUIRE_ESM</code>, <code>Cannot use import statement outside a module</code> or
            <code>require is not defined in ES module scope</code> all mean the same thing: one file was loaded as the
            other kind. Check the extension and <code>"type"</code> first.`,
        },
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'monorepos',
    group: 'Ecosystem',
    title: 'Monorepos & Workspaces',
    summary: 'Maven multi-module builds become npm or pnpm workspaces, plus TypeScript project references.',
    keywords: 'monorepo multi-module maven parent pom modules workspace npm pnpm yarn project references composite tsc --build turborepo nx',
    intro: `A Maven parent POM with <code>&lt;modules&gt;</code> lets several modules live in one repository and depend on each
      other. npm, pnpm and Yarn call this <strong>workspaces</strong>: each package has its own
      <code>package.json</code>, and the package manager links them together so they import each other by name.`,
    sections: [
      {
        id: 'layout',
        title: 'Layout',
        compare: {
          sel: { file: 'Maven', lang: 'text' },
          pw: { file: 'npm workspaces', lang: 'text' },
          segs: [
            [`shop/
  pom.xml                <- parent, lists <modules>
  core/pom.xml
  api/pom.xml            <- depends on core`, `shop/
  package.json           <- "workspaces": ["packages/*"]
  tsconfig.base.json
  packages/core/package.json
  packages/api/package.json   <- depends on @shop/core`],
          ],
        },
      },
      {
        id: 'packages',
        title: 'Depending on another package',
        compare: {
          sel: { file: 'api/pom.xml', lang: 'xml' },
          pw: { file: 'packages/api/package.json', lang: 'json' },
          segs: [
            [`<dependency>
  <groupId>com.shop</groupId>
  <artifactId>core</artifactId>
  <version>\${project.version}</version>
</dependency>`, `{
  "name": "@shop/api",
  "dependencies": {
    "@shop/core": "*"
  }
}`],
            [`import com.shop.core.Money;`, `import { Money } from '@shop/core';`],
          ],
        },
        callout: {
          type: 'tip',
          body: `pnpm is popular for monorepos: it's faster, uses less disk space, and writes the dependency as
            <code>"workspace:*"</code>, which can only ever point at the local package.`,
        },
      },
      {
        id: 'commands',
        title: 'Running commands',
        compare: {
          sel: { file: 'terminal', lang: 'shell' },
          pw: { file: 'terminal', lang: 'shell' },
          segs: [
            [`mvn install                         # every module`, `npm run build --workspaces`],
            [`mvn -pl api -am test                # one module and what it needs`, `npm run test --workspace=@shop/api`],
            [`# one install for the whole build`, `npm install                         # at the root: installs every package`],
          ],
        },
      },
      {
        id: 'references',
        title: 'TypeScript project references',
        body: `<p>Project references let <code>tsc</code> build packages in dependency order and skip the ones that haven't
          changed, like Maven's reactor.</p>`,
        compare: {
          sel: { file: 'pom.xml', lang: 'xml' },
          pw: { file: 'packages/api/tsconfig.json', lang: 'json' },
          segs: [
            [`<parent>
  <artifactId>shop-parent</artifactId>
</parent>`, `{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": { "composite": true, "outDir": "dist" },`],
            [`<!-- depends on core -->`, `  "references": [{ "path": "../core" }]
}`],
            [`mvn compile`, `npx tsc --build packages/api      # builds core first, if it changed`],
          ],
        },
        callout: {
          type: 'pw',
          body: `For large repositories, Turborepo or Nx add a build cache and run tasks in parallel, much as Gradle does.`,
        },
      },
    ],
  },
];
