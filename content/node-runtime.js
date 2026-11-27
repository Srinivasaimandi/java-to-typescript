/* Node.js Runtime: Working with JSON, Files/Env/CLI, HTTP Calls, Runtimes & Versions, Debugging.
 * Same format as described at the top of content/topics.js. */
window.TOPIC_GROUPS = window.TOPIC_GROUPS || {};
window.TOPIC_GROUPS.nodeRuntime = [

  /* ================================================================== */
  {
    id: 'json',
    group: 'Node.js Runtime',
    title: 'Working with JSON',
    summary: 'Jackson becomes JSON.parse and JSON.stringify, with zod to check that incoming data fits its type.',
    keywords: 'json jackson gson objectmapper parse stringify serialize deserialize validate zod schema safeparse date jsonproperty tojson reviver',
    intro: `JSON is JavaScript's own object syntax, so reading and writing it needs no library: <code>JSON.parse</code> and
      <code>JSON.stringify</code> are built in. What's missing is Jackson's check that the data fits a class. Types are
      erased, so you add that check yourself, usually with a schema library such as
      <a href="https://zod.dev" target="_blank" rel="noopener">zod</a>.`,
    sections: [
      {
        id: 'basics',
        title: 'ObjectMapper → JSON',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`ObjectMapper mapper = new ObjectMapper();`, ''],
            [`String json = mapper.writeValueAsString(order);`, `const json = JSON.stringify(order);`],
            [`mapper.writerWithDefaultPrettyPrinter().writeValueAsString(order)`, `JSON.stringify(order, null, 2)`],
            [`JsonNode node = mapper.readTree(json);
String id = node.get("id").asText();`, `const data: unknown = JSON.parse(json);
// unknown: check it before using it (next section)`],
            [`Order order = mapper.readValue(json, Order.class);`, `const order = OrderSchema.parse(JSON.parse(json));`],
          ],
        },
        callout: {
          type: 'warn',
          body: `<code>JSON.parse</code> returns <code>any</code>, which switches off type checking for everything it touches.
            Assign the result to <code>unknown</code>, or pass it straight to a schema, so the compiler makes you check it.`,
        },
      },
      {
        id: 'zod',
        title: 'Validating with zod',
        body: `<p>A zod schema is both a validator and a type: write the schema once and derive the type from it, so the two
          can't drift apart. It plays the part of the Jackson class plus Bean Validation annotations.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`record Order(
    @NotBlank String id,
    @Email String email,
    @Min(1) int quantity,
    String note,                 // may be missing
    Instant placedAt
) {}`, `import { z } from 'zod';

const OrderSchema = z.object({
  id: z.string().min(1),
  email: z.email(),
  quantity: z.number().int().min(1),
  note: z.string().optional(),
  placedAt: z.iso.datetime(),
});
type Order = z.infer<typeof OrderSchema>;`],
            [`Order o = mapper.readValue(json, Order.class);   // throws on bad data`, `const o = OrderSchema.parse(JSON.parse(json));   // throws a ZodError`],
            [`Set<ConstraintViolation<Order>> errors = validator.validate(o);`, `const result = OrderSchema.safeParse(data);
if (!result.success) {
  console.error(z.prettifyError(result.error));
} else {
  save(result.data);             // typed as Order
}`],
          ],
        },
        callout: {
          type: 'tip',
          body: `Validate wherever data enters your program: HTTP request bodies, API responses, files, environment variables
            and message queues. Inside the program, trust the types.`,
        },
      },
      {
        id: 'types',
        title: "What JSON can and can't carry",
        body: `<p>JSON has strings, numbers, booleans, <code>null</code>, arrays and objects, and nothing else. Jackson converts
          other types with modules and annotations; <code>JSON.stringify</code> either converts them its own way or drops them.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`Instant → "2026-03-15T10:00:00Z" (with JavaTimeModule)`, `JSON.stringify({ at: new Date() })     // '{"at":"2026-03-15T10:00:00.000Z"}'`],
            [`// and back again, automatically`, `JSON.parse(json).at                    // a string, not a Date`],
            [`// null fields → null (or left out with @JsonInclude(NON_NULL))`, `JSON.stringify({ a: undefined, b: null })   // '{"b":null}'`],
            [`Map<String, Integer> → {"a": 1}`, `JSON.stringify(new Map([['a', 1]]))    // '{}': convert with Object.fromEntries first`],
            [`long → 9007199254740993`, `JSON.stringify({ n: 1n })               // throws: BigInt can't be serialised`],
          ],
        },
        callout: {
          type: 'tip',
          body: `To turn date strings back into <code>Date</code> objects while validating, use
            <code>z.coerce.date()</code> in the schema.`,
        },
      },
      {
        id: 'mapping',
        title: 'Renaming fields and custom output',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`record User(
    @JsonProperty("user_id") String userId,
    String name
) {}`, `const UserSchema = z
  .object({ user_id: z.string(), name: z.string() })
  .transform(({ user_id, ...rest }) => ({ userId: user_id, ...rest }));

type User = z.output<typeof UserSchema>;   // { userId: string; name: string }`],
            [`@JsonIgnore String passwordHash;`, `JSON.stringify(user, (key, value) => (key === 'passwordHash' ? undefined : value))`],
            [`@JsonValue
String toJson() { return code; }`, `class Currency {
  constructor(readonly code: string) {}
  toJSON() { return this.code; }    // JSON.stringify calls this
}`],
          ],
        },
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'node-apis',
    group: 'Node.js Runtime',
    title: 'Files, Environment & Command Line',
    summary: 'java.nio.file becomes node:fs/promises, System.getenv becomes process.env, and args becomes process.argv.',
    keywords: 'file read write nio files path fs promises readfile writefile mkdir readdir exists environment variable getenv process.env dotenv env-file args argv parseargs exit code stdin',
    intro: `Node's built-in modules cover what <code>java.nio.file</code>, <code>System</code> and the
      <code>main(String[] args)</code> signature give you. Import them with the <code>node:</code> prefix, and use the
      promise-based versions so file access doesn't block the event loop.`,
    sections: [
      {
        id: 'files',
        title: 'Files and paths',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`import java.nio.file.*;`, `import { readFile, writeFile, mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';`],
            [`String text = Files.readString(Path.of("data.txt"));`, `const text = await readFile('data.txt', 'utf8');`],
            [`Files.writeString(Path.of("out.txt"), text);`, `await writeFile('out.txt', text);`],
            [`Files.createDirectories(Path.of("out/reports"));`, `await mkdir('out/reports', { recursive: true });`],
            [`try (var s = Files.list(dir)) { … }`, `const names = await readdir(dir);`],
            [`Files.exists(p)`, `existsSync(p)                       // from 'node:fs'`],
            [`Path.of("out", "report.csv")`, `path.join('out', 'report.csv')`],
            [`Files.deleteIfExists(p)`, `await rm(p, { force: true })`],
          ],
        },
        callout: {
          type: 'warn',
          body: `Relative paths are resolved against the current working directory, not the source file. To find a file
            next to your code, build the path from <code>import.meta.dirname</code>:
            <code>path.join(import.meta.dirname, 'data.json')</code>.`,
        },
      },
      {
        id: 'env',
        title: 'Environment variables',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`String url = System.getenv("API_URL");          // null if unset`, `const url = process.env.API_URL;               // undefined if unset`],
            [`String level = System.getenv().getOrDefault("LOG_LEVEL", "info");`, `const level = process.env.LOG_LEVEL ?? 'info';`],
            [`int port = Integer.parseInt(System.getenv("PORT"));`, `const port = Number(process.env.PORT ?? 3000);`],
            [`# Spring: application.properties, or a .env plugin`, `node --env-file=.env dist/main.js     # loads .env into process.env`],
          ],
        },
        callout: {
          type: 'tip',
          body: `Read and validate every variable once, at start-up, in a <code>config.ts</code> module, for example with a zod
            schema over <code>process.env</code>. The rest of the code imports a typed <code>config</code> object. See also
            <a href="#/declaration-merging/env">Typing process.env</a>.`,
        },
      },
      {
        id: 'cli',
        title: 'Command-line arguments and exit codes',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`public static void main(String[] args) {
    String file = args[0];`, `const [file] = process.argv.slice(2);   // [0] is node, [1] is the script`],
            [`// picocli / Apache Commons CLI
@Option(names = "--verbose") boolean verbose;`, `import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  options: { verbose: { type: 'boolean', short: 'v' } },
  allowPositionals: true,
});`],
            [`System.exit(1);`, `process.exitCode = 1;     // exits with 1 once pending work finishes`],
            [`Scanner in = new Scanner(System.in);
String name = in.nextLine();`, `import { createInterface } from 'node:readline/promises';

const rl = createInterface({ input: process.stdin, output: process.stdout });
const name = await rl.question('Name? ');
rl.close();`],
          ],
        },
        callout: {
          type: 'tip',
          body: `Prefer <code>process.exitCode</code> to <code>process.exit()</code>: the latter stops immediately, possibly
            before logs are flushed or files are written.`,
        },
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'http',
    group: 'Node.js Runtime',
    title: 'HTTP Calls: HttpClient → fetch',
    summary: 'fetch is built in. It returns a Response for every status, so check res.ok yourself.',
    keywords: 'http client httpclient resttemplate webclient fetch get post json headers status response url searchparams timeout server express fastify',
    intro: `<code>fetch</code> is built into Node.js and every browser, and it covers what Java's
      <code>HttpClient</code>, <code>RestTemplate</code> and <code>WebClient</code> do. It's asynchronous, so every call is
      awaited.`,
    sections: [
      {
        id: 'get',
        title: 'A GET request',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`HttpClient http = HttpClient.newHttpClient();`, ''],
            [`HttpRequest req = HttpRequest.newBuilder(URI.create(BASE + "/users/42"))
    .header("Accept", "application/json")
    .build();
HttpResponse<String> res = http.send(req, BodyHandlers.ofString());`, `const res = await fetch(\`\${BASE}/users/42\`, {
  headers: { Accept: 'application/json' },
});`],
            [`if (res.statusCode() != 200) throw new ApiException(res.statusCode());`, `if (!res.ok) throw new Error(\`GET /users/42: \${res.status}\`);`],
            [`User user = mapper.readValue(res.body(), User.class);`, `const user = UserSchema.parse(await res.json());`],
          ],
        },
        callout: {
          type: 'warn',
          body: `<code>fetch</code> only rejects when the request couldn't be made at all, for example on a network error. A
            404 or 500 is a successful <code>Response</code> with <code>res.ok === false</code>, so check it every time.`,
        },
      },
      {
        id: 'post',
        title: 'Sending JSON',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`HttpRequest req = HttpRequest.newBuilder(URI.create(BASE + "/orders"))
    .header("Content-Type", "application/json")
    .header("Authorization", "Bearer " + token)
    .POST(BodyPublishers.ofString(mapper.writeValueAsString(order)))
    .build();`, `const res = await fetch(\`\${BASE}/orders\`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: \`Bearer \${token}\`,
  },
  body: JSON.stringify(order),
});`],
            [`res.headers().firstValue("Location")`, `res.headers.get('Location')       // string | null`],
          ],
        },
      },
      {
        id: 'urls',
        title: 'Building URLs and query strings',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`UriComponentsBuilder.fromUriString(BASE)
    .path("/search")
    .queryParam("q", query)
    .queryParam("page", 2)
    .build().toUri();`, `const url = new URL('/search', BASE);
url.searchParams.set('q', query);       // encodes for you
url.searchParams.set('page', '2');`],
            [`URLEncoder.encode(q, UTF_8)`, `encodeURIComponent(q)`],
          ],
        },
      },
      {
        id: 'client',
        title: 'A small typed client',
        body: `<p>Wrapping <code>fetch</code> once gives every call the base URL, the status check and validation, like a
          configured <code>RestTemplate</code> bean.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`<T> T get(String path, Class<T> type) {
    String body = restTemplate.getForObject(BASE + path, String.class);
    return mapper.readValue(body, type);
}`, `async function get<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const res = await fetch(new URL(path, BASE), { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(\`GET \${path}: \${res.status} \${res.statusText}\`);
  return schema.parse(await res.json());
}`],
            [`User user = get("/users/42", User.class);`, `const user = await get('/users/42', UserSchema);   // typed as User`],
          ],
        },
        callout: {
          type: 'tip',
          body: `For the server side, Express and Fastify are the usual counterparts of a small Spring Boot app, and NestJS of a
            large one. The <a href="#/tooling/map">tool map</a> lists them.`,
        },
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'runtimes',
    group: 'Node.js Runtime',
    title: 'Runtimes & Versions',
    summary: 'Node.js, Deno and Bun all run TypeScript. Pin the Node version the way you pin a JDK.',
    keywords: 'runtime node deno bun version lts nvm fnm volta sdkman jenv nvmrc engines type stripping erasablesyntaxonly typescript 7 tsgo',
    intro: `Where Java has several JDK builds of one platform, TypeScript has several <em>runtimes</em>. Node.js is the
      standard for servers and tooling. Deno and Bun are newer alternatives that run TypeScript directly and bundle their
      own test runners and package tools.`,
    sections: [
      {
        id: 'compare',
        title: 'Node.js, Deno and Bun',
        body: `<div class="table-wrap"><table class="cheat"><thead><tr><th></th><th>Node.js</th><th>Deno</th><th>Bun</th></tr></thead><tbody>
          <tr><td>Runs <code>.ts</code> files</td><td>Yes, by stripping types (no <code>enum</code> or decorators)</td><td>Yes</td><td>Yes</td></tr>
          <tr><td>Checks types</td><td>No: run <code>tsc</code></td><td><code>deno check</code></td><td>No: run <code>tsc</code></td></tr>
          <tr><td>Packages</td><td>npm</td><td>npm and JSR</td><td>npm (its own fast installer)</td></tr>
          <tr><td>Test runner</td><td><code>node --test</code>, or Vitest</td><td><code>deno test</code></td><td><code>bun test</code></td></tr>
          <tr><td>Best for</td><td>Anything; the safe default</td><td>Scripts, secure-by-default tools</td><td>Fast installs and start-up</td></tr>
          </tbody></table></div>`,
        callout: {
          type: 'tip',
          body: `If you run <code>.ts</code> files with Node.js directly, turn on <code>"erasableSyntaxOnly": true</code> in
            <code>tsconfig.json</code>. The compiler then rejects the syntax Node can't strip, such as <code>enum</code>
            and constructor parameter properties.`,
        },
      },
      {
        id: 'versions',
        title: 'Managing versions',
        compare: {
          sel: { file: 'terminal', lang: 'shell' },
          pw: { file: 'terminal', lang: 'shell' },
          segs: [
            [`sdk install java 21-tem          # SDKMAN`, `fnm install --lts                # or: nvm install --lts`],
            [`sdk use java 21-tem`, `fnm use 24`],
            [`# .sdkmanrc: java=21-tem`, `echo 24 > .nvmrc                 # fnm and nvm pick it up`],
            [`<maven.compiler.release>21</maven.compiler.release>`, `# package.json: "engines": { "node": ">=24" }`],
          ],
        },
        callout: {
          type: 'diff',
          body: `Like Java, Node.js marks some major versions as <strong>LTS</strong> (long-term support). Use an LTS version
            in production; <a href="https://nodejs.org/en/about/previous-releases" target="_blank" rel="noopener">nodejs.org</a>
            lists which ones are currently supported.`,
        },
      },
      {
        id: 'compiler',
        title: 'The compiler version',
        compare: {
          sel: {},
          pw: { file: 'terminal', lang: 'shell' },
          segs: [
            [`// javac comes with the JDK you install`, `npm install --save-dev typescript    # pinned per project
npx tsc --version`],
          ],
        },
        callout: {
          type: 'tip',
          body: `TypeScript 7 moved the compiler to a native implementation that's around ten times faster. The language is
            the same, so the examples in this guide work with either version.`,
        },
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'debugging',
    group: 'Node.js Runtime',
    title: 'Debugging',
    summary: 'Breakpoints in VS Code or Chrome DevTools, source maps for readable stack traces, and node --inspect.',
    keywords: 'debug debugger breakpoint vscode intellij launch.json inspect inspect-brk jdwp remote chrome devtools source map stack trace console',
    intro: `Debugging feels much like it does in IntelliJ: set a breakpoint, run under the debugger, step and inspect
      variables. The extra piece is <em>source maps</em>, which map the JavaScript that actually runs back to your
      TypeScript lines.`,
    sections: [
      {
        id: 'vscode',
        title: 'In VS Code',
        body: `<p>The quickest way: open a <strong>JavaScript Debug Terminal</strong> from the command palette and run your
          usual command in it, such as <code>npx tsx src/main.ts</code> or <code>npx vitest</code>. Breakpoints in
          <code>.ts</code> files are hit with no setup. For a reusable configuration, add a <code>launch.json</code>.</p>`,
        compare: {
          sel: { file: 'IntelliJ', lang: 'text' },
          pw: { file: '.vscode/launch.json', lang: 'json' },
          segs: [
            [`Run > Edit Configurations > Application
  Main class: com.shop.Main`, `{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug main",
      "type": "node",
      "request": "launch",
      "runtimeArgs": ["--import", "tsx"],
      "program": "\${workspaceFolder}/src/main.ts"
    }
  ]
}`],
          ],
        },
        callout: {
          type: 'tip',
          body: `IntelliJ IDEA Ultimate and WebStorm debug TypeScript too: right-click a <code>.ts</code> file or an npm script
            and choose Debug.`,
        },
      },
      {
        id: 'inspect',
        title: 'Remote debugging: JDWP → --inspect',
        compare: {
          sel: { file: 'terminal', lang: 'shell' },
          pw: { file: 'terminal', lang: 'shell' },
          segs: [
            [`java -agentlib:jdwp=transport=dt_socket,server=y,suspend=n,address=5005 -jar app.jar`, `node --inspect dist/main.js            # debugger on port 9229`],
            [`# suspend=y: wait for the debugger`, `node --inspect-brk dist/main.js        # pause on the first line`],
            [`# attach from IntelliJ: Remote JVM Debug`, `# attach from VS Code ("Attach to Node Process"), or open chrome://inspect`],
          ],
        },
        callout: {
          type: 'tip',
          body: `A <code>debugger;</code> statement in the code acts as a breakpoint whenever a debugger is attached, and does
            nothing otherwise.`,
        },
      },
      {
        id: 'source-maps',
        title: 'Readable stack traces',
        body: `<p>When you run compiled output, stack traces point at <code>dist/*.js</code>. Emit source maps and tell Node to use
          them, and the traces point back at your <code>.ts</code> files and lines, as Java's do.</p>`,
        compare: {
          sel: { file: 'tsconfig.json', lang: 'json' },
          pw: { file: 'terminal', lang: 'shell' },
          segs: [
            [`{
  "compilerOptions": {
    "sourceMap": true
  }
}`, `node --enable-source-maps dist/main.js`],
          ],
        },
      },
    ],
  },
];
