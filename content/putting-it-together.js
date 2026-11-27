/* Putting It Together: Porting a Java Class, TypeScript for Playwright Tests, Practice Exercises.
 * Same format as described at the top of content/topics.js. Exercise sections use solution: true. */
window.TOPIC_GROUPS = window.TOPIC_GROUPS || {};
(function () {
// A plain-text table: rows of [first, second, third], with custom headings.
const textTable = (heads, rows) =>
  '<div class="table-wrap"><table class="cheat"><thead><tr>' + heads.map(h => `<th>${h}</th>`).join('') + '</tr></thead><tbody>' +
  rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('') +
  '</tbody></table></div>';

window.TOPIC_GROUPS.together = [

  /* ================================================================== */
  {
    id: 'porting',
    group: 'Putting It Together',
    title: 'Porting a Java Class, Step by Step',
    summary: 'A worked example: an enum, a record, an exception, a service and its test, moved to TypeScript.',
    keywords: 'port porting migrate migration convert rewrite walkthrough example step by step inventory service',
    intro: `This page ports one small but realistic piece of Java, an in-memory inventory, to idiomatic TypeScript. Each
      step uses ideas from earlier topics, linked as they come up. Port in the same order in your own code: data types
      first, then errors, then behaviour, then tests.`,
    sections: [
      {
        id: 'types',
        title: '1. Data: enum and record',
        body: `<p>The enum becomes a union of string literals (<a href="#/enums">Enums</a>) and the record becomes a read-only
          type (<a href="#/records">Records</a>). <code>BigDecimal</code> has no built-in equivalent, so prices are stored as
          whole cents, which keeps the arithmetic exact (<a href="#/variables/numbers">Numbers</a>).</p>`,
        compare: {
          sel: { file: 'Item.java' },
          pw: { file: 'item.ts' },
          segs: [
            [`public enum Category { BOOKS, GAMES, TOYS }`, `export type Category = 'books' | 'games' | 'toys';`],
            [`public record Item(
    String sku,
    String name,
    Category category,
    int stock,
    BigDecimal price
) {}`, `export type Item = Readonly<{
  sku: string;
  name: string;
  category: Category;
  stock: number;
  priceCents: number;
}>;`],
          ],
        },
      },
      {
        id: 'errors',
        title: '2. Errors',
        body: `<p>The unchecked exception becomes an <code>Error</code> subclass with its own <code>name</code>
          (<a href="#/exceptions/custom">Custom errors</a>). Keeping <code>sku</code> as a field lets callers use it without
          parsing the message.</p>`,
        compare: {
          sel: { file: 'OutOfStockException.java' },
          pw: { file: 'errors.ts' },
          segs: [
            [`public class OutOfStockException extends RuntimeException {
    private final String sku;

    public OutOfStockException(String sku) {
        super("Out of stock: " + sku);
        this.sku = sku;
    }
    public String getSku() { return sku; }
}`, `export class OutOfStockError extends Error {
  override name = 'OutOfStockError';

  constructor(readonly sku: string) {
    super(\`Out of stock: \${sku}\`);
  }
}`],
          ],
        },
      },
      {
        id: 'service',
        title: '3. Behaviour',
        body: `<p><code>Optional</code> becomes <code>| undefined</code> (<a href="#/null-safety">Null Safety</a>), the
          record copy becomes a spread (<a href="#/records/copying">Copies</a>), and the collector becomes a loop over a
          <code>Map</code> (<a href="#/streams/collecting">Collectors</a>).</p>`,
        compare: {
          sel: { file: 'Inventory.java' },
          pw: { file: 'inventory.ts' },
          segs: [
            [`public class Inventory {
    private final Map<String, Item> items = new HashMap<>();`, `import type { Category, Item } from './item.js';
import { OutOfStockError } from './errors.js';

export class Inventory {
  readonly #items = new Map<string, Item>();`],
            [`    public void add(Item item) {
        items.put(item.sku(), item);
    }`, `  add(item: Item): void {
    this.#items.set(item.sku, item);
  }`],
            [`    public Optional<Item> find(String sku) {
        return Optional.ofNullable(items.get(sku));
    }`, `  find(sku: string): Item | undefined {
    return this.#items.get(sku);
  }`],
            [`    public Item reserve(String sku, int qty) {
        Item item = find(sku)
            .orElseThrow(() -> new NoSuchElementException(sku));
        if (item.stock() < qty) throw new OutOfStockException(sku);

        Item updated = new Item(item.sku(), item.name(),
            item.category(), item.stock() - qty, item.price());
        items.put(sku, updated);
        return updated;
    }`, `  reserve(sku: string, qty: number): Item {
    const item = this.find(sku);
    if (!item) throw new Error(\`Unknown SKU: \${sku}\`);
    if (item.stock < qty) throw new OutOfStockError(sku);

    const updated = { ...item, stock: item.stock - qty };
    this.#items.set(sku, updated);
    return updated;
  }`],
            [`    public Map<Category, Integer> stockByCategory() {
        return items.values().stream().collect(
            groupingBy(Item::category, summingInt(Item::stock)));
    }
}`, `  stockByCategory(): Map<Category, number> {
    const totals = new Map<Category, number>();
    for (const { category, stock } of this.#items.values()) {
      totals.set(category, (totals.get(category) ?? 0) + stock);
    }
    return totals;
  }
}`],
          ],
        },
      },
      {
        id: 'test',
        title: '4. The test',
        compare: {
          sel: { file: 'InventoryTest.java' },
          pw: { file: 'inventory.test.ts' },
          segs: [
            [`class InventoryTest {
    Inventory inv;
    Item book = new Item("B-1", "Dune", Category.BOOKS, 3, new BigDecimal("9.99"));

    @BeforeEach
    void setUp() {
        inv = new Inventory();
        inv.add(book);
    }`, `import { beforeEach, describe, expect, it } from 'vitest';
import { Inventory } from './inventory.js';
import { OutOfStockError } from './errors.js';
import type { Item } from './item.js';

describe('Inventory', () => {
  let inv: Inventory;
  const book: Item = { sku: 'B-1', name: 'Dune', category: 'books', stock: 3, priceCents: 999 };

  beforeEach(() => {
    inv = new Inventory();
    inv.add(book);
  });`],
            [`    @Test
    void reserveLowersStock() {
        assertEquals(1, inv.reserve("B-1", 2).stock());
    }`, `  it('lowers the stock when reserving', () => {
    expect(inv.reserve('B-1', 2).stock).toBe(1);
  });`],
            [`    @Test
    void refusesWhenOutOfStock() {
        var e = assertThrows(OutOfStockException.class,
            () -> inv.reserve("B-1", 5));
        assertEquals("B-1", e.getSku());
    }
}`, `  it('refuses when out of stock', () => {
    expect(() => inv.reserve('B-1', 5)).toThrow(OutOfStockError);
  });
});`],
          ],
        },
      },
      {
        id: 'checklist',
        title: 'A porting checklist',
        body: `<p>Most of a port is mechanical. Search the Java code for each of these and apply the usual replacement.</p>` +
          textTable(['When you see', 'Replace it with', 'Guide'], [
            ['<code>enum</code>', 'a union of string literals, or an <code>as const</code> object', '<a href="#/enums">Enums</a>'],
            ['<code>record</code>, Lombok <code>@Value</code>', 'a <code>Readonly&lt;{…}&gt;</code> type and object literals', '<a href="#/records">Records</a>'],
            ['<code>Optional&lt;T&gt;</code>, nullable returns', '<code>T | undefined</code>, <code>?.</code>, <code>??</code>', '<a href="#/null-safety">Null Safety</a>'],
            ['<code>.stream()…collect()</code>', 'array methods, or a loop', '<a href="#/streams">Streams</a>'],
            ['getters and setters', 'public fields, <code>readonly</code>, <code>get</code> accessors', '<a href="#/accessors">Getters & Setters</a>'],
            ['builders', 'an options object with defaults', '<a href="#/functions/options">Options objects</a>'],
            ['sealed interfaces, <code>instanceof</code> chains', 'a discriminated union with an exhaustive <code>switch</code>', '<a href="#/unions-narrowing">Unions</a>'],
            ['checked exceptions', 'an <code>Error</code> subclass, or a result type', '<a href="#/exceptions">Exceptions</a>'],
            ['<code>CompletableFuture</code>, blocking I/O', '<code>async</code>/<code>await</code>', '<a href="#/async">Async</a>'],
            ['Jackson classes', 'a zod schema and <code>z.infer</code>', '<a href="#/json">JSON</a>'],
            ['<code>BigDecimal</code> for money', 'integer cents, or a decimal library', '<a href="#/variables/numbers">Numbers</a>'],
            ['static utility classes', 'exported functions in a module', '<a href="#/composition/functions">Composition</a>'],
          ]),
        callout: {
          type: 'tip',
          body: `Port one module at a time, with its tests, and run <code>tsc --noEmit</code> after every step. A line-by-line
            translation compiles, but looks like Java: once it works, make a second pass for the idioms above.`,
        },
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'playwright',
    group: 'Putting It Together',
    title: 'TypeScript for Playwright Tests',
    summary: 'The TypeScript you meet in Playwright: await on every action, typed page objects, fixtures and test data.',
    keywords: 'playwright test e2e page object locator fixture test.extend expect await selenium automation sdet qa',
    intro: `Playwright has a Java API too, so if you already know it, this page maps Playwright for Java onto Playwright for
      TypeScript, which is where most of its features and documentation appear first. For moving from Selenium, see the
      <a href="https://srinivasaimandi.github.io/selenium-to-playwright/">Selenium → Playwright guide</a>.`,
    sections: [
      {
        id: 'first-test',
        title: 'A test: await every action',
        compare: {
          sel: { file: 'Playwright for Java' },
          pw: { file: 'login.spec.ts' },
          segs: [
            [`import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;`, `import { test, expect } from '@playwright/test';`],
            [`@UsePlaywright
class LoginTest {
    @Test
    void signsIn(Page page) {`, `test('signs in', async ({ page }) => {`],
            [`        page.navigate("https://shop.example/login");`, `  await page.goto('https://shop.example/login');`],
            [`        page.getByLabel("Email").fill("asha@example.com");
        page.getByRole(AriaRole.BUTTON,
            new Page.GetByRoleOptions().setName("Sign in")).click();`, `  await page.getByLabel('Email').fill('asha@example.com');
  await page.getByRole('button', { name: 'Sign in' }).click();`],
            [`        assertThat(page.getByText("Welcome")).isVisible();
    }
}`, `  await expect(page.getByText('Welcome')).toBeVisible();
});`],
          ],
        },
        callout: {
          type: 'warn',
          body: `Every action and every web-first assertion returns a <code>Promise</code>. A missing <code>await</code> lets
            the test run on before the click happens, or pass without checking anything. Turn on the ESLint rule
            <code>@typescript-eslint/no-floating-promises</code> (<a href="#/async/promise">more</a>).`,
        },
      },
      {
        id: 'page-objects',
        title: 'Page objects',
        body: `<p>Constructor parameter properties (<a href="#/classes/parameter-properties">Shorter constructors</a>) and
          <code>readonly</code> locator fields keep page objects short.</p>`,
        compare: {
          sel: { file: 'LoginPage.java' },
          pw: { file: 'login-page.ts' },
          segs: [
            [`public class LoginPage {
    private final Page page;
    private final Locator email;
    private final Locator submit;

    public LoginPage(Page page) {
        this.page = page;
        this.email = page.getByLabel("Email");
        this.submit = page.getByRole(AriaRole.BUTTON,
            new Page.GetByRoleOptions().setName("Sign in"));
    }`, `import type { Locator, Page } from '@playwright/test';

export class LoginPage {
  readonly email: Locator;
  readonly submit: Locator;

  constructor(private readonly page: Page) {
    this.email = page.getByLabel('Email');
    this.submit = page.getByRole('button', { name: 'Sign in' });
  }`],
            [`    public void signIn(String user) {
        page.navigate("/login");
        email.fill(user);
        submit.click();
    }
}`, `  async signIn(user: string): Promise<void> {
    await this.page.goto('/login');
    await this.email.fill(user);
    await this.submit.click();
  }
}`],
          ],
        },
      },
      {
        id: 'fixtures',
        title: 'Typed fixtures',
        body: `<p>Instead of creating page objects in <code>@BeforeEach</code>, declare them as fixtures. The type argument to
          <code>test.extend</code> tells the compiler what each test receives.</p>`,
        compare: {
          sel: {},
          pw: { file: 'fixtures.ts' },
          segs: [
            [`LoginPage login;

@BeforeEach
void setUp(Page page) {
    login = new LoginPage(page);
}`, `import { test as base } from '@playwright/test';
import { LoginPage } from './login-page.js';

export const test = base.extend<{ loginPage: LoginPage }>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
});
export { expect } from '@playwright/test';`],
            [`@Test
void showsDashboard() {
    login.signIn("asha@example.com");
}`, `test('shows the dashboard', async ({ loginPage, page }) => {
  await loginPage.signIn('asha@example.com');
  await expect(page).toHaveURL(/dashboard/);
});`],
          ],
        },
        callout: {
          type: 'tip',
          body: `More in the Playwright guide: <a href="https://srinivasaimandi.github.io/selenium-to-playwright/#/fixtures">Fixtures</a>,
            <a href="https://srinivasaimandi.github.io/selenium-to-playwright/#/page-objects">Page Object Model</a> and
            <a href="https://srinivasaimandi.github.io/selenium-to-playwright/#/data-driven">Data-driven Tests</a>.`,
        },
      },
      {
        id: 'test-data',
        title: 'Typed test data',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`record Account(String email, String role) {}

static Stream<Account> accounts() {
    return Stream.of(
        new Account("admin@example.com", "admin"),
        new Account("viewer@example.com", "viewer"));
}

@ParameterizedTest
@MethodSource("accounts")
void canSignIn(Account a) { … }`, `type Account = { email: string; role: 'admin' | 'viewer' };

const accounts = [
  { email: 'admin@example.com', role: 'admin' },
  { email: 'viewer@example.com', role: 'viewer' },
] satisfies Account[];

for (const a of accounts) {
  test(\`\${a.role} can sign in\`, async ({ loginPage }) => {
    await loginPage.signIn(a.email);
  });
}`],
          ],
        },
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'exercises',
    group: 'Putting It Together',
    title: 'Practice Exercises',
    summary: 'Seven small Java snippets to translate yourself, each with an idiomatic TypeScript solution.',
    keywords: 'exercise practice drill kata challenge convert translate quiz solution',
    intro: `Each exercise shows a short piece of Java. Write the TypeScript version yourself, in a scratch file run with
      <code>npx tsx</code>, then open the solution to compare. The hints point at the topic that covers the idea.`,
    sections: [
      {
        id: 'ex-streams',
        title: '1. Filter, sort and map',
        solution: true,
        body: `<p>Return the names of active adult users, sorted alphabetically. Hint: <a href="#/streams">Streams → Array
          Methods</a>.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`List<String> activeAdults(List<User> users) {
    return users.stream()
        .filter(User::active)
        .filter(u -> u.age() >= 18)
        .map(User::name)
        .sorted()
        .toList();
}`, `function activeAdults(users: User[]): string[] {
  return users
    .filter(u => u.active && u.age >= 18)
    .map(u => u.name)
    .sort((a, b) => a.localeCompare(b));
}`],
          ],
        },
      },
      {
        id: 'ex-optional',
        title: '2. Optional chains',
        solution: true,
        body: `<p>Return the city of a user's primary address, or <code>"unknown"</code>. Hint:
          <a href="#/null-safety">Null Safety</a>.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`String city(User user) {
    return Optional.ofNullable(user)
        .map(User::primaryAddress)
        .map(Address::city)
        .orElse("unknown");
}`, `function city(user: User | undefined): string {
  return user?.primaryAddress?.city ?? 'unknown';
}`],
          ],
        },
      },
      {
        id: 'ex-enum',
        title: '3. An enum with a switch',
        solution: true,
        body: `<p>Translate the enum and make sure adding a new status breaks the build until it's handled. Hint:
          <a href="#/unions-narrowing/exhaustive">Exhaustive checks</a>.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`enum Status { PENDING, PAID, SHIPPED }

String label(Status s) {
    return switch (s) {
        case PENDING -> "Awaiting payment";
        case PAID -> "Paid";
        case SHIPPED -> "On its way";
    };
}`, `type Status = 'pending' | 'paid' | 'shipped';

function label(s: Status): string {
  switch (s) {
    case 'pending': return 'Awaiting payment';
    case 'paid': return 'Paid';
    case 'shipped': return 'On its way';
  }
}`],
          ],
        },
      },
      {
        id: 'ex-builder',
        title: '4. A builder',
        solution: true,
        body: `<p>Replace the builder with something simpler that keeps the defaults. Hint:
          <a href="#/functions/options">Builders → options objects</a>.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`HttpConfig config = HttpConfig.builder()
    .baseUrl("https://api.example")
    .timeoutSeconds(10)        // default 30
    .retries(2)                // default 0
    .build();`, `type HttpConfig = { baseUrl: string; timeoutSeconds: number; retries: number };

function httpConfig(
  options: Pick<HttpConfig, 'baseUrl'> & Partial<HttpConfig>,
): HttpConfig {
  return { timeoutSeconds: 30, retries: 0, ...options };
}

const config = httpConfig({ baseUrl: 'https://api.example', timeoutSeconds: 10, retries: 2 });`],
          ],
        },
      },
      {
        id: 'ex-grouping',
        title: '5. Counting words',
        solution: true,
        body: `<p>Count how often each word appears, ignoring case. Hint:
          <a href="#/streams/collecting">Collectors → Map</a>.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`Map<String, Long> wordCounts(String text) {
    return Arrays.stream(text.toLowerCase().split(" "))
        .filter(w -> !w.isBlank())
        .collect(groupingBy(w -> w, counting()));
}`, `function wordCounts(text: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const w of text.toLowerCase().split(' ')) {
    if (w.trim() === '') continue;
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return counts;
}`],
          ],
        },
      },
      {
        id: 'ex-async',
        title: '6. Parallel calls',
        solution: true,
        body: `<p>Load a user and their orders at the same time, then combine them. Hint:
          <a href="#/async/parallel">Running in parallel</a>.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`CompletableFuture<Profile> profile(String id) {
    var user = userRepo.load(id);
    var orders = orderRepo.forUser(id);
    return user.thenCombine(orders, Profile::new);
}`, `async function profile(id: string): Promise<Profile> {
  const [user, orders] = await Promise.all([
    userRepo.load(id),
    orderRepo.forUser(id),
  ]);
  return { user, orders };
}`],
          ],
        },
      },
      {
        id: 'ex-json',
        title: '7. A validated DTO',
        solution: true,
        body: `<p>Parse a sign-up request body, rejecting bad data. Hint: <a href="#/json/zod">Validating with zod</a>.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`record SignUp(
    @NotBlank String name,
    @Email String email,
    @Min(13) int age
) {}

SignUp body = mapper.readValue(json, SignUp.class);
validator.validate(body);`, `import { z } from 'zod';

const SignUp = z.object({
  name: z.string().trim().min(1),
  email: z.email(),
  age: z.number().int().min(13),
});
type SignUp = z.infer<typeof SignUp>;

const body: SignUp = SignUp.parse(JSON.parse(json));`],
          ],
        },
        callout: {
          type: 'tip',
          body: `Finished all seven? Port something real next: a utility class or a small service from your own code, using
            <a href="#/porting/checklist">the porting checklist</a>.`,
        },
      },
    ],
  },
];
})();
