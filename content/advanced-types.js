/* Advanced Types: Type Guards & Assertions, Type Operators, Function Overloads, Branded Types, Declaration Merging.
 * Same format as described at the top of content/topics.js. */
window.TOPIC_GROUPS = window.TOPIC_GROUPS || {};
window.TOPIC_GROUPS.advancedTypes = [

  /* ================================================================== */
  {
    id: 'type-guards',
    group: 'Advanced Types',
    title: 'Type Guards, Casts & Assertions',
    summary: 'Casts check nothing at runtime. Type guards and assertion functions narrow types safely.',
    keywords: 'type guard predicate is asserts assertion cast as satisfies instanceof classcastexception filter requirenonnull',
    intro: `A Java cast is checked when it runs: a wrong one throws <code>ClassCastException</code>. A TypeScript cast
      (<code>as</code>) is a promise to the compiler that is never checked. To narrow a type <em>safely</em>, write a
      function that performs the check and tells the compiler about it: a <em>type guard</em> or an
      <em>assertion function</em>.`,
    sections: [
      {
        id: 'casts',
        title: 'Casts: as and satisfies',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`User u = (User) obj;          // ClassCastException if it isn't`, `const u = obj as User;        // no check at all`],
            [`Object o = "text";
Integer n = (Integer) o;      // fails at runtime`, `const o: unknown = 'text';
const n = o as number;        // compiles, and n holds a string`],
            ['', `const config = {
  port: 8080,
  host: 'localhost',
} satisfies Record<string, string | number>;

config.port.toFixed();        // still a number, not string | number`, 'No equivalent'],
          ],
        },
        callout: {
          type: 'tip',
          body: `<code>satisfies</code> checks that a value fits a type <em>without</em> changing its type, so you keep the
            exact type the compiler inferred. Reach for it before <code>as</code>, and for <code>as</code> only when you
            know something the compiler can't.`,
        },
      },
      {
        id: 'predicates',
        title: 'Type guards: x is T',
        body: `<p>A function that returns <code>x is T</code> is a <em>type guard</em>: when it returns true, the compiler
          narrows its argument to <code>T</code>. It's the TypeScript version of an <code>instanceof</code> check for types
          that only exist at compile time.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`record Admin(String name, List<String> scopes) implements Person {}`, `type Admin = { name: string; scopes: string[] };`],
            [`if (person instanceof Admin admin) {
    grant(admin.scopes());
}`, `function isAdmin(p: Person): p is Admin {
  return 'scopes' in p;
}

if (isAdmin(person)) {
  grant(person.scopes);       // narrowed to Admin
}`],
            [`List<Admin> admins = people.stream()
    .filter(p -> p instanceof Admin)
    .map(p -> (Admin) p)
    .toList();`, `const admins = people.filter(isAdmin);   // Admin[]`],
            [`list.stream().filter(Objects::nonNull).toList()`, `list.filter(x => x !== undefined)        // undefined removed from the type`],
          ],
        },
        callout: {
          type: 'warn',
          body: `The compiler trusts a type guard completely. If <code>isAdmin</code> checks the wrong thing, the narrowing is
            wrong too, so keep guards small and test them.`,
        },
      },
      {
        id: 'assertions',
        title: 'Assertion functions: asserts x is T',
        body: `<p>An assertion function throws instead of returning <code>false</code>. Once it returns, the compiler knows the
          condition holds for the rest of the block.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`User u = Objects.requireNonNull(find(id), "user");`, `function assertDefined<T>(value: T, name: string): asserts value is NonNullable<T> {
  if (value === undefined || value === null) throw new Error(\`\${name} is missing\`);
}

const u = find(id);           // User | undefined
assertDefined(u, 'user');
u.name;                       // User from here on`],
            [`Preconditions.checkArgument(qty > 0, "qty must be positive");`, `function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

assert(qty > 0, 'qty must be positive');`],
          ],
        },
        callout: {
          type: 'diff',
          body: `Java's <code>assert</code> keyword is switched off unless you run with <code>-ea</code>. TypeScript has no
            such keyword: an assertion function is a normal function and always runs. Node also ships one,
            <code>import assert from 'node:assert'</code>, already typed as <code>asserts value</code>.`,
        },
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'type-operators',
    group: 'Advanced Types',
    title: 'Type Operators & Mapped Types',
    summary: 'keyof, typeof, indexed access, mapped and conditional types: computing new types from existing ones.',
    keywords: 'keyof typeof indexed access mapped type conditional type infer template literal type reflection field names as const',
    intro: `Java's type system describes classes; to work with their field names you need reflection at runtime. In
      TypeScript, types can be computed from other types at compile time. The utility types such as <code>Pick</code> and
      <code>Partial</code> are written with the operators on this page, and you can write your own.`,
    sections: [
      {
        id: 'keyof',
        title: 'keyof and indexed access',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`record User(String id, String name, int age) {}`, `type User = { id: string; name: string; age: number };`],
            [`// field names exist only through reflection
Arrays.stream(User.class.getRecordComponents())
    .map(RecordComponent::getName)`, `type UserField = keyof User;       // 'id' | 'name' | 'age'`],
            [`// type of a field: reflection again`, `type Age = User['age'];           // number`],
            [`Comparator.comparing(User::name)`, `function sortBy<T, K extends keyof T>(items: T[], key: K): T[] {
  return [...items].sort((a, b) => (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0));
}

sortBy(users, 'name');            // checked: 'nmae' doesn't compile`],
          ],
        },
      },
      {
        id: 'typeof',
        title: 'Types from values: typeof',
        body: `<p>In a type position, <code>typeof value</code> gives the type of a variable. That lets one constant be the
          single source of truth, instead of a class and a matching instance.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`class Defaults {
    static final int TIMEOUT = 30;
    static final String REGION = "eu-west-1";
}`, `const DEFAULTS = { timeout: 30, region: 'eu-west-1' } as const;

type Defaults = typeof DEFAULTS;
// { readonly timeout: 30; readonly region: 'eu-west-1' }`],
            ['', `function createUser(name: string) { return { id: crypto.randomUUID(), name }; }
type CreatedUser = ReturnType<typeof createUser>;   // { id: string; name: string }`, 'Write the class by hand'],
          ],
        },
      },
      {
        id: 'mapped',
        title: 'Mapped types',
        body: `<p>A mapped type loops over the keys of another type, like a stream over its fields, and builds a new type.
          In Java you'd write the second class by hand and keep it in sync.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`// one validator per field, kept in sync by hand
class UserValidators {
    Predicate<String> id;
    Predicate<String> name;
    Predicate<Integer> age;
}`, `type Validators<T> = {
  [K in keyof T]: (value: T[K]) => boolean;
};

const userRules: Validators<User> = {
  id: v => v.length > 0,
  name: v => v.trim() !== '',
  age: v => v >= 0,          // v is a number
};`],
            ['', `type Getters<T> = {
  [K in keyof T as \`get\${Capitalize<string & K>}\`]: () => T[K];
};
type UserGetters = Getters<User>;   // { getId(): string; getName(): string; getAge(): number }`, 'Lombok @Getter generates these'],
          ],
        },
      },
      {
        id: 'conditional',
        title: 'Conditional types and infer',
        body: `<p>A conditional type picks one type or another, like a ternary at the type level. With <code>infer</code> it
          can pull a type out of another one, which is how <code>ReturnType</code> and <code>Awaited</code> work.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            ['', `type ElementOf<T> = T extends readonly (infer E)[] ? E : never;
type N = ElementOf<number[]>;           // number`, 'No equivalent'],
            ['', `type Unwrap<T> = T extends Promise<infer V> ? V : T;
type U = Unwrap<Promise<User>>;         // User`],
            ['', `type EventName = \`order.\${'created' | 'paid' | 'shipped'}\`;
// 'order.created' | 'order.paid' | 'order.shipped'`],
          ],
        },
        callout: {
          type: 'tip',
          body: `These are powerful but hard to read. In application code, use the built-in utility types and keep custom type
            operators for library-style helpers that many files share.`,
        },
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'overloads',
    group: 'Advanced Types',
    title: 'Function Overloads',
    summary: 'Java overloads have one body each. TypeScript overloads are extra signatures over a single body.',
    keywords: 'overload overloading signature implementation union optional parameter return type depends generic',
    intro: `Java picks one of several method bodies by their parameter types. JavaScript has no types at runtime, so a
      function can only have one body. TypeScript lets you declare several <em>signatures</em> for it, and the body sorts
      out which one was called. Most of the time, an optional parameter or a union is simpler.`,
    sections: [
      {
        id: 'signatures',
        title: 'Overload signatures',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`User find(String id) { … }
List<User> find(List<String> ids) { … }`, `function find(id: string): User;
function find(ids: string[]): User[];
function find(idOrIds: string | string[]): User | User[] {
  return Array.isArray(idOrIds) ? idOrIds.map(loadOne) : loadOne(idOrIds);
}`],
            [`User u = find("42");
List<User> us = find(List.of("1", "2"));`, `const u = find('42');            // User
const us = find(['1', '2']);     // User[]`],
          ],
        },
        callout: {
          type: 'diff',
          body: `Only the signatures above the body are visible to callers. The body's own signature must accept every one of
            them, and the compiler checks the body against that wider signature, not against each overload.`,
        },
      },
      {
        id: 'alternatives',
        title: "Usually you don't need them",
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`String greet(String name) { return greet(name, "Hello"); }
String greet(String name, String greeting) { … }`, `function greet(name: string, greeting = 'Hello') { … }`],
            [`void log(String msg) { … }
void log(Exception e) { … }`, `function log(entry: string | Error) {
  const text = typeof entry === 'string' ? entry : entry.message;
  …
}`],
            [`<T> T first(List<T> list) { … }`, `function first<T>(list: T[]): T | undefined { return list[0]; }`],
          ],
        },
        callout: {
          type: 'tip',
          body: `Write overloads only when the <em>return type</em> depends on which arguments are passed, as in
            <code>find</code> above. If every call returns the same type, an optional parameter or a union says the same thing
            in one signature.`,
        },
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'branded-types',
    group: 'Advanced Types',
    title: 'Nominal Types: Branded IDs',
    summary: 'Structural typing lets a UserId pass as an OrderId. A brand makes them distinct again.',
    keywords: 'nominal structural brand branded opaque newtype id value object tiny type unique symbol units',
    intro: `In Java, <code>record UserId(String value)</code> and <code>record OrderId(String value)</code> are different
      types, even though both wrap a string. TypeScript compares types by shape, so two aliases of <code>string</code> are
      interchangeable. When mixing them up would be a bug, add a <em>brand</em>: a property that exists only in the type.`,
    sections: [
      {
        id: 'problem',
        title: 'The problem',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`record UserId(String value) {}
record OrderId(String value) {}`, `type UserId = string;
type OrderId = string;`],
            [`void cancel(OrderId id) { … }
cancel(userId);               // compile error`, `function cancel(id: OrderId) { … }
cancel(userId);               // compiles: both are just string`],
          ],
        },
      },
      {
        id: 'brands',
        title: 'Brands',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`record UserId(String value) {
    UserId {
        if (!value.startsWith("u_")) throw new IllegalArgumentException();
    }
}`, `declare const brand: unique symbol;
type Brand<T, B extends string> = T & { readonly [brand]: B };

type UserId = Brand<string, 'UserId'>;
type OrderId = Brand<string, 'OrderId'>;

function userId(value: string): UserId {
  if (!value.startsWith('u_')) throw new Error(\`Not a user id: \${value}\`);
  return value as UserId;     // the only place a cast is needed
}`],
            [`cancel(userId);               // compile error`, `cancel(userId('u_42'));       // compile error: UserId is not an OrderId`],
            [`id.value().length()`, `id.length                     // still a string at runtime`],
          ],
        },
        callout: {
          type: 'tip',
          body: `The brand costs nothing at runtime: the value is a plain string, so it serialises to JSON and works with
            every string method. Brands also work for units, for example <code>Brand&lt;number, 'Cents'&gt;</code>.`,
        },
      },
      {
        id: 'classes',
        title: 'Classes with private fields are nominal',
        body: `<p>A class with a <code>private</code> or <code>#private</code> member is only compatible with itself and its
          subclasses, much like a Java class. Use one when the value has behaviour as well as identity.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`final class Money {
    private final long cents;
    Money(long cents) { this.cents = cents; }
}`, `class Money {
  #cents: number;
  constructor(cents: number) { this.#cents = cents; }
}`],
            [`Money m = new Object();        // compile error`, `const m: Money = { };          // compile error: missing #cents`],
          ],
        },
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'declaration-merging',
    group: 'Advanced Types',
    title: 'Declaration Merging & Augmentation',
    summary: 'Interfaces with the same name merge, so you can add typed fields to library and global types.',
    keywords: 'declaration merging module augmentation declare module declare global interface process.env window matchers vitest playwright d.ts',
    intro: `Two <code>interface</code> declarations with the same name merge into one. That sounds odd coming from Java, but
      it solves a real problem: adding properties to a type you don't own, such as a library's request object, Node's
      <code>process.env</code>, or a test framework's matchers. Java has no equivalent: you'd subclass or wrap the type.`,
    sections: [
      {
        id: 'merging',
        title: 'Interfaces merge',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`interface Settings { String theme(); }
interface Settings { int fontSize(); }   // compile error: duplicate`, `interface Settings { theme: string }
interface Settings { fontSize: number }  // merges

const s: Settings = { theme: 'dark', fontSize: 14 };`],
          ],
        },
        callout: {
          type: 'diff',
          body: `Only <code>interface</code> declarations merge. A <code>type</code> alias declared twice is an error, which is
            one reason to prefer <code>type</code> for your own code and to know about <code>interface</code> for extending
            others'.`,
        },
      },
      {
        id: 'env',
        title: 'Typing process.env',
        body: `<p>Every <code>process.env</code> value is typed <code>string | undefined</code>. Adding your variables to Node's
          <code>ProcessEnv</code> interface documents them and gives autocompletion. It doesn't check that they're set: do
          that once at start-up.</p>`,
        compare: {
          sel: {},
          pw: { file: 'src/env.d.ts' },
          segs: [
            [`String url = System.getenv("API_URL");`, `declare global {
  namespace NodeJS {
    interface ProcessEnv {
      API_URL?: string;
      LOG_LEVEL?: 'debug' | 'info' | 'warn';
    }
  }
}
export {};`],
          ],
        },
      },
      {
        id: 'modules',
        title: 'Augmenting a library',
        body: `<p>To add to a type exported by a package, re-open its module with <code>declare module</code>. A common case is
          giving custom test matchers their types.</p>`,
        compare: {
          sel: { file: 'AssertJ' },
          pw: { file: 'vitest.d.ts' },
          segs: [
            [`// a custom assertion is a new class
class OrderAssert extends AbstractAssert<OrderAssert, Order> {
    OrderAssert isPaid() { … }
}`, `import 'vitest';

declare module 'vitest' {
  interface Matchers<T = any> {
    toBePaid(): T;
  }
}`],
            [`assertThat(order).isPaid();`, `expect(order).toBePaid();     // typed, after expect.extend({ toBePaid })`],
          ],
        },
        callout: {
          type: 'tip',
          body: `Playwright doesn't need this: <code>expect.extend</code> and <code>test.extend</code> return typed versions
            directly. See <a href="https://srinivasaimandi.github.io/selenium-to-playwright/#/custom-assertions">Custom Assertions</a> and
            <a href="https://srinivasaimandi.github.io/selenium-to-playwright/#/fixtures">Fixtures</a> in the Playwright guide.`,
        },
      },
    ],
  },
];
