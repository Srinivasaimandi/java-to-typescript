/* More core language: Strings & Regex, Dates & Time, Objects & Spread, Closures & Scope, Iterators & Generators.
 * Same format as described at the top of content/topics.js. */
window.TOPIC_GROUPS = window.TOPIC_GROUPS || {};
window.TOPIC_GROUPS.coreMore = [

  /* ================================================================== */
  {
    id: 'strings-regex',
    group: 'Core Language',
    title: 'Strings & Regular Expressions',
    summary: 'StringBuilder becomes join and template literals. Pattern and Matcher become RegExp literals.',
    keywords: 'string stringbuilder regex regexp pattern matcher match matchall replace replaceall split named group flags padstart locale compare',
    intro: `Strings are immutable in both languages, and most <code>String</code> methods have a namesake. The bigger change is
      regular expressions: instead of compiling a <code>Pattern</code> and asking it for a <code>Matcher</code>, you write a
      <code>RegExp</code> literal between slashes and call string methods with it.`,
    sections: [
      {
        id: 'building',
        title: 'StringBuilder → arrays and template literals',
        body: `<p>Concatenating in a loop is fine for small strings. For anything bigger, collect the pieces in an array and
          <code>join</code> them, which is what <code>StringBuilder</code> usually ends up doing.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`StringBuilder sb = new StringBuilder();
for (Item item : items) {
    sb.append(item.name()).append(": ").append(item.qty()).append("; ");
}
String report = sb.toString();`, `const report = items
  .map(item => \`\${item.name}: \${item.qty}\`)
  .join('; ');`],
            [`String.format("%-10s|%5d", name, qty)`, `\`\${name.padEnd(10)}|\${String(qty).padStart(5)}\``],
            [`String.format("%.2f", price)`, `price.toFixed(2)`],
            [`NumberFormat.getCurrencyInstance(Locale.GERMANY).format(price)`, `new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(price)`],
          ],
        },
      },
      {
        id: 'more-methods',
        title: 'Splitting, comparing and code points',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`"a,b,,c".split(",")          // [a, b, , c]`, `'a,b,,c'.split(',')          // ['a', 'b', '', 'c']`],
            [`s.strip()`, `s.trim()`],
            [`s.compareTo(other)`, `s.localeCompare(other)`],
            [`s.equalsIgnoreCase(other)`, `s.localeCompare(other, undefined, { sensitivity: 'accent' }) === 0`],
            [`s.codePointCount(0, s.length())`, `[...s].length               // counts characters, not UTF-16 units`],
            [`String.valueOf(42)
Integer.parseInt("42")`, `String(42)
Number.parseInt('42', 10)       // NaN, not an exception, when it fails`],
          ],
        },
        callout: {
          type: 'warn',
          body: `<code>s.length</code> counts UTF-16 code units, exactly like Java's <code>length()</code>, so an emoji counts
            as 2. Spreading the string into an array (<code>[...s]</code>) splits it by code point instead.`,
        },
      },
      {
        id: 'regex',
        title: 'Pattern and Matcher → RegExp',
        body: `<p>A regex literal is written between slashes, and flags go after the closing slash. Because it isn't inside a
          string, backslashes are written once, where a Java string literal needs them doubled.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`Pattern ORDER = Pattern.compile("ORD-([0-9]{4})", Pattern.CASE_INSENSITIVE);`, `const ORDER = /ORD-([0-9]{4})/i;`],
            [`ORDER.matcher(s).find()`, `ORDER.test(s)`],
            [`s.matches("[0-9]+")          // whole string`, `/^[0-9]+$/.test(s)            // anchor it yourself`],
            [`Matcher m = ORDER.matcher(s);
if (m.find()) {
    String id = m.group(1);
}`, `const m = s.match(ORDER);
if (m) {
    const id = m[1];            // string | undefined
}`],
            [`s.replaceAll("[0-9]", "#")`, `s.replaceAll(/[0-9]/g, '#')`],
            [`s.split("[,;]")`, `s.split(/[,;]/)`],
          ],
        },
        callout: {
          type: 'warn',
          body: `<code>replace</code> with a string, or with a regex without the <code>g</code> flag, replaces only the
            <em>first</em> match. Use <code>replaceAll</code>, which requires the <code>g</code> flag when given a regex.`,
        },
      },
      {
        id: 'groups',
        title: 'Named groups and finding every match',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`Pattern DATE = Pattern.compile("(?<year>[0-9]{4})-(?<month>[0-9]{2})");
Matcher m = DATE.matcher(s);
if (m.find()) {
    String year = m.group("year");
}`, `const DATE = /(?<year>[0-9]{4})-(?<month>[0-9]{2})/;
const year = s.match(DATE)?.groups?.year;     // string | undefined`],
            [`Matcher m = Pattern.compile("#([a-z]+)").matcher(text);
List<String> tags = new ArrayList<>();
while (m.find()) tags.add(m.group(1));`, `const tags = [...text.matchAll(/#([a-z]+)/g)]
  .map(m => m[1]);`],
            [`Pattern.quote(userInput)`, `RegExp.escape(userInput)       // newest runtimes`],
            [`Pattern.compile(prefix + "[0-9]+")`, `new RegExp(\`\${RegExp.escape(prefix)}[0-9]+\`)`],
          ],
        },
        callout: {
          type: 'tip',
          body: `A regex with the <code>g</code> flag remembers where its last match ended (<code>lastIndex</code>), so calling
            <code>test</code> twice on the same string can give different answers. Keep <code>g</code> for
            <code>matchAll</code> and <code>replaceAll</code>.`,
        },
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'dates',
    group: 'Core Language',
    title: 'Dates & Time',
    summary: 'java.time maps onto Temporal. The old Date object is still everywhere, with a few traps.',
    keywords: 'date time java.time localdate instant zoneddatetime duration temporal date-fns luxon timezone iso format parse',
    intro: `JavaScript's original <code>Date</code> is a thin wrapper around a timestamp, modelled on Java 1.0's
      <code>java.util.Date</code>, with the same flaws. Its replacement, <code>Temporal</code>, is modelled on
      <code>java.time</code>, so it will feel familiar. It ships in current Node.js and browsers; for older runtimes, use
      <code>Date</code> with a library such as date-fns.`,
    sections: [
      {
        id: 'temporal',
        title: 'java.time → Temporal',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`Instant now = Instant.now();`, `const now = Temporal.Now.instant();`],
            [`LocalDate today = LocalDate.now();`, `const today = Temporal.Now.plainDateISO();`],
            [`LocalDate d = LocalDate.of(2026, 3, 15);`, `const d = Temporal.PlainDate.from({ year: 2026, month: 3, day: 15 });`],
            [`LocalDate due = d.plusDays(30);`, `const due = d.add({ days: 30 });`],
            [`ZonedDateTime t = ZonedDateTime.now(ZoneId.of("Asia/Kolkata"));`, `const t = Temporal.Now.zonedDateTimeISO('Asia/Kolkata');`],
            [`Duration.ofMinutes(90)`, `Temporal.Duration.from({ minutes: 90 })`],
            [`ChronoUnit.DAYS.between(a, b)`, `a.until(b, { largestUnit: 'day' }).days`],
            [`a.isBefore(b)`, `Temporal.PlainDate.compare(a, b) < 0`],
            [`LocalDate.parse("2026-03-15")`, `Temporal.PlainDate.from('2026-03-15')`],
          ],
        },
        callout: {
          type: 'tip',
          body: `<code>Temporal</code> is new to the language: add <code>"esnext"</code> to <code>"lib"</code> in
            <code>tsconfig.json</code> (or a newer <code>target</code>) so TypeScript knows its types. Like
            <code>java.time</code>, every Temporal object is immutable.`,
        },
      },
      {
        id: 'date',
        title: 'The Date object',
        body: `<p>Most libraries and JSON APIs still hand you a <code>Date</code> or an ISO string, so you need to know it.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`new java.util.Date()`, `new Date()`],
            [`System.currentTimeMillis()`, `Date.now()`],
            [`Instant.parse("2026-03-15T10:00:00Z")`, `new Date('2026-03-15T10:00:00Z')`],
            [`instant.toString()            // 2026-03-15T10:00:00Z`, `date.toISOString()           // '2026-03-15T10:00:00.000Z'`],
            [`LocalDate.of(2026, 3, 15)`, `new Date(2026, 2, 15)        // months count from 0!`],
          ],
        },
        callout: {
          type: 'warn',
          body: `<code>Date</code> is mutable (<code>setDate</code> changes it in place), its months run from 0 to 11, and
            <code>new Date('2026-03-15')</code> means midnight UTC while <code>new Date('2026-03-15T00:00')</code> means
            midnight local time. Store and send dates as ISO strings, and convert at the edges.`,
        },
      },
      {
        id: 'formatting',
        title: 'Formatting',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.UK).format(d)`, `d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })`],
            [`DateTimeFormatter.ISO_LOCAL_DATE.format(d)`, `d.toString()                    // '2026-03-15'`],
            ['', `import { format } from 'date-fns';
format(new Date(), 'dd MMM yyyy');`, 'Patterns are built in'],
          ],
        },
        callout: {
          type: 'diff',
          body: `There is no pattern-based formatter built in. <code>toLocaleString</code> and <code>Intl.DateTimeFormat</code>
            take options rather than a pattern, and produce text in the user's locale. For fixed patterns such as log files,
            use date-fns.`,
        },
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'objects',
    group: 'Core Language',
    title: 'Objects, Destructuring & Spread',
    summary: 'Plain objects replace many small classes. Spread copies and merges them; destructuring unpacks them.',
    keywords: 'object literal destructuring spread rest copy clone deep shallow structuredclone object.keys entries fromentries merge varargs',
    intro: `In TypeScript you create objects directly, without a class: <code>{ name: 'Asha', age: 31 }</code>. Three pieces of
      syntax do much of the work around them: <em>destructuring</em> pulls values out, <em>spread</em>
      (<code>...</code>) copies them into a new object or array, and <em>rest</em> collects whatever is left.`,
    sections: [
      {
        id: 'destructuring',
        title: 'Destructuring',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`String name = user.getName();
int age = user.getAge();`, `const { name, age } = user;`],
            [`String city = user.getAddress().getCity();`, `const { address: { city } } = user;`],
            [`String label = user.getNickname() != null ? user.getNickname() : "none";`, `const { nickname: label = 'none' } = user;   // rename, with a default`],
            [`String first = parts.get(0);
String second = parts.get(1);`, `const [first, second] = parts;`],
            [`for (Map.Entry<String, Integer> e : totals.entrySet()) {
    String key = e.getKey();
    int value = e.getValue();
}`, `for (const [key, value] of totals) { … }`],
          ],
        },
      },
      {
        id: 'spread',
        title: 'Spread and rest',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`List<String> all = new ArrayList<>(a);
all.addAll(b);`, `const all = [...a, ...b];`],
            [`Map<String, String> merged = new HashMap<>(defaults);
merged.putAll(overrides);`, `const merged = { ...defaults, ...overrides };   // later keys win`],
            [`int max(int... values) { … }
max(1, 2, 3);`, `function max(...values: number[]) { … }
max(1, 2, 3);
max(...scores);                 // pass an array as arguments`],
            ['', `const { password, ...safeUser } = user;    // everything except password`, 'No equivalent'],
          ],
        },
      },
      {
        id: 'copying',
        title: 'Shallow and deep copies',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`Order copy = order.clone();          // shallow, if it implements Cloneable`, `const copy = { ...order };            // shallow`],
            [`// deep copy: copy constructors, or serialize and deserialize`, `const deep = structuredClone(order);  // deep: nested objects copied too`],
            [`Collections.unmodifiableMap(settings)`, `Object.freeze(settings)               // shallow: nested objects stay mutable`],
          ],
        },
        callout: {
          type: 'warn',
          body: `<code>structuredClone</code> copies data, not behaviour: class instances come back as plain objects, and
            functions can't be cloned at all. It's meant for data objects, which is what you'd want to copy anyway.`,
        },
      },
      {
        id: 'object-methods',
        title: 'Looping over an object',
        body: `<p>An object used as a dictionary has no <code>entrySet()</code>. The static methods on <code>Object</code> turn
          it into arrays you can loop over or stream through.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`map.keySet()`, `Object.keys(obj)          // string[]`],
            [`map.values()`, `Object.values(obj)`],
            [`map.entrySet()`, `Object.entries(obj)       // [key, value][]`],
            [`map.entrySet().stream()
    .filter(e -> e.getValue() > 0)
    .collect(toMap(Map.Entry::getKey, Map.Entry::getValue));`, `Object.fromEntries(
  Object.entries(obj).filter(([, v]) => v > 0),
);`],
            [`map.containsKey("a")`, `Object.hasOwn(obj, 'a')`],
          ],
        },
        callout: {
          type: 'diff',
          body: `<code>Object.keys</code> is typed as returning <code>string[]</code>, not <code>(keyof T)[]</code>, because
            structural typing allows an object to carry more properties than its type lists.`,
        },
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'closures',
    group: 'Core Language',
    title: 'Closures & Scope',
    summary: 'Lambdas capture only effectively final variables. TypeScript closures capture the variable itself.',
    keywords: 'closure scope lambda effectively final capture let var block hoisting iife counter private state',
    intro: `A Java lambda can only use local variables that are <em>effectively final</em>, so it captures a value. A
      TypeScript function captures the <em>variable</em>: it sees later changes, and it can change the variable itself.
      That makes closures an everyday tool for keeping private state.`,
    sections: [
      {
        id: 'capture',
        title: 'Capturing variables',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`int count = 0;
Runnable inc = () -> count++;   // compile error: not effectively final`, `let count = 0;
const inc = () => count++;      // fine: changes the outer variable
inc(); inc();
console.log(count);             // 2`],
            [`AtomicInteger count = new AtomicInteger();   // the usual workaround
Runnable inc = count::incrementAndGet;`, ''],
          ],
        },
      },
      {
        id: 'private-state',
        title: 'Closures as private state',
        body: `<p>A function that returns functions can keep state no one else can reach, which is often all a small class was
          for.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`class IdGenerator {
    private int next = 1;
    String nextId(String prefix) {
        return prefix + "-" + next++;
    }
}
IdGenerator ids = new IdGenerator();`, `function idGenerator() {
  let next = 1;
  return (prefix: string) => \`\${prefix}-\${next++}\`;
}
const nextId = idGenerator();`],
            [`ids.nextId("ORD");   // ORD-1`, `nextId('ORD');       // 'ORD-1'`],
          ],
        },
      },
      {
        id: 'block-scope',
        title: 'Block scope, and why not var',
        body: `<p><code>let</code> and <code>const</code> are block-scoped, like Java locals. The old <code>var</code> is
          scoped to the whole function, which causes the classic bug below: every callback shares one <code>i</code>.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`for (int i = 0; i < 3; i++) {
    int n = i;
    tasks.add(() -> System.out.println(n));
}
// prints 0, 1, 2`, `for (let i = 0; i < 3; i++) {
  tasks.push(() => console.log(i));
}
// prints 0, 1, 2: each iteration gets its own i`],
            ['', `for (var i = 0; i < 3; i++) {
  tasks.push(() => console.log(i));
}
// prints 3, 3, 3: one i shared by all`, 'Not possible'],
          ],
        },
        callout: {
          type: 'tip',
          body: `Never use <code>var</code>. Stick to <code>const</code>, and use <code>let</code> only for variables you
            reassign. ESLint's <code>no-var</code> and <code>prefer-const</code> rules enforce this.`,
        },
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'iterators',
    group: 'Core Language',
    title: 'Iterators & Generators',
    summary: 'Iterable becomes Symbol.iterator, and generator functions make lazy sequences easy.',
    keywords: 'iterator iterable generator yield function* lazy infinite sequence symbol.iterator stream.iterate spliterator',
    intro: `Anything <code>for...of</code> can loop over is <em>iterable</em>, like Java's <code>Iterable</code>. You rarely
      write the iterator by hand: a <em>generator function</em>, marked with <code>function*</code>, produces values one at
      a time with <code>yield</code> and pauses in between.`,
    sections: [
      {
        id: 'iterable',
        title: 'Making a class iterable',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`class Range implements Iterable<Integer> {
    private final int from, to;
    Range(int from, int to) { this.from = from; this.to = to; }

    public Iterator<Integer> iterator() {
        return new Iterator<>() {
            int next = from;
            public boolean hasNext() { return next < to; }
            public Integer next() { return next++; }
        };
    }
}`, `class Range implements Iterable<number> {
  constructor(private readonly from: number, private readonly to: number) {}

  *[Symbol.iterator]() {
    for (let n = this.from; n < this.to; n++) yield n;
  }
}`],
            [`for (int n : new Range(0, 3)) { … }`, `for (const n of new Range(0, 3)) { … }`],
            ['', `const values = [...new Range(0, 3)];       // [0, 1, 2]`, 'Collect with a loop or a stream'],
          ],
        },
      },
      {
        id: 'generators',
        title: 'Lazy and infinite sequences',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`Stream<Integer> ids = Stream.iterate(1, n -> n + 1);`, `function* ids() {
  for (let n = 1; ; n++) yield n;
}`],
            [`List<Integer> firstEvens = ids
    .filter(n -> n % 2 == 0)
    .limit(3)
    .toList();`, `const firstEvens = ids()
  .filter(n => n % 2 === 0)
  .take(3)
  .toArray();                    // [2, 4, 6]`],
          ],
        },
        callout: {
          type: 'diff',
          body: `Array methods such as <code>filter</code> and <code>map</code> are eager: each builds a whole new array. The
            <em>iterator helpers</em> used above (<code>filter</code>, <code>map</code>, <code>take</code>,
            <code>toArray</code> on an iterator) are lazy, like a Java stream, so they work on infinite sequences.`,
        },
      },
      {
        id: 'pagination',
        title: 'A practical use: pagination',
        body: `<p>Generators are a neat way to hide paging. The <code>async</code> version yields values you consume with
          <code>for await</code>, covered in <a href="#/cancellation">Cancellation & Async Iteration</a>.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`// usually an Iterator that fetches the next page in hasNext()`, `function* pages<T>(all: T[], size: number) {
  for (let i = 0; i < all.length; i += size) {
    yield all.slice(i, i + size);
  }
}`],
            [`for (List<Order> page : paginate(orders, 50)) {
    send(page);
}`, `for (const page of pages(orders, 50)) {
  send(page);
}`],
          ],
        },
      },
    ],
  },
];
