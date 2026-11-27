/* More errors & async: The Event Loop, Cancellation & Async Iteration, Logging.
 * Same format as described at the top of content/topics.js. */
window.TOPIC_GROUPS = window.TOPIC_GROUPS || {};
window.TOPIC_GROUPS.errorsAsyncMore = [

  /* ================================================================== */
  {
    id: 'event-loop',
    group: 'Errors & Async',
    title: 'The Event Loop',
    summary: 'One thread runs your code, one task at a time. Knowing the order explains how async code behaves.',
    keywords: 'event loop single thread microtask macrotask queue settimeout promise blocking cpu worker_threads race condition await interleaving',
    intro: `A Java server typically gives every request its own thread, and the threads run at the same time. Node.js runs
      all your JavaScript on <em>one</em> thread. While a request waits for the database, the thread runs other work; when
      the result arrives, the waiting code is queued to continue. That loop of "take the next task, run it to completion"
      is the <strong>event loop</strong>.`,
    sections: [
      {
        id: 'model',
        title: 'Threads vs. the event loop',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`// Tomcat: one thread per request, 200 threads in the pool
User user = repo.find(id);      // this thread blocks`, `// one thread for every request
const user = await repo.find(id);   // this function pauses, the thread moves on`],
            [`// two threads can run this method at the same moment`, `// no other JavaScript runs until this function reaches an await or returns`],
            [`Thread.sleep(1000);             // blocks one thread`, `await setTimeout(1000);         // from 'node:timers/promises': blocks nothing`],
          ],
        },
      },
      {
        id: 'order',
        title: 'What runs when',
        body: `<p>Synchronous code always finishes first. Then come the <em>microtasks</em> (continuations after
          <code>await</code>, and <code>.then</code> callbacks), and only then the next <em>task</em>, such as a timer
          or an I/O callback.</p>`,
        compare: {
          sel: { file: 'Java: threads', lang: 'java' },
          pw: { file: 'order.ts' },
          segs: [
            [`executor.submit(() -> System.out.println("A"));
System.out.println("B");
// A and B in either order`, `setTimeout(() => console.log('timer'), 0);
Promise.resolve().then(() => console.log('microtask'));
console.log('sync');

// sync
// microtask
// timer`],
          ],
        },
        callout: {
          type: 'diff',
          body: `Because only one piece of your code runs at a time, there are no data races on variables, and no
            <code>synchronized</code>. Logical races are still possible: between two <code>await</code>s, another request may
            change shared state, exactly as if a lock were released and re-acquired.`,
        },
      },
      {
        id: 'blocking',
        title: "Don't block the loop",
        body: `<p>Since every request shares the thread, a slow <em>synchronous</em> loop or a large <code>JSON.parse</code>
          stops <em>every</em> request, not just one. Move CPU-heavy work to a worker thread.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`ExecutorService cpu = Executors.newFixedThreadPool(4);
Future<Report> f = cpu.submit(() -> buildReport(data));`, `import { Worker } from 'node:worker_threads';

const worker = new Worker(new URL('./report-worker.js', import.meta.url), {
  workerData: data,
});
worker.once('message', (report: Report) => { … });`],
            [`Files.readAllBytes(path)        // fine on its own thread`, `readFileSync(path)              // blocks every request: use readFile from 'node:fs/promises'`],
          ],
        },
        callout: {
          type: 'tip',
          body: `I/O never needs a worker: the database driver, <code>fetch</code> and <code>fs/promises</code> are already
            asynchronous. Workers are for CPU work such as image resizing, compression or large calculations.`,
        },
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'cancellation',
    group: 'Errors & Async',
    title: 'Cancellation & Async Iteration',
    summary: 'Future.cancel becomes AbortController. Async generators and for await replace blocking iterators.',
    keywords: 'cancel cancellation abort abortcontroller abortsignal timeout interrupt future.cancel for await async generator async iterator stream pagination',
    intro: `A <code>Promise</code> can't be cancelled from the outside. Instead, the caller passes an <code>AbortSignal</code>
      to the work, and the work stops when the signal fires, much like checking <code>Thread.interrupted()</code>. The
      second half of this page covers <code>for await</code>, which loops over values that arrive asynchronously.`,
    sections: [
      {
        id: 'abort',
        title: 'Future.cancel → AbortController',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`Future<Response> f = executor.submit(() -> client.send(request, ofString()));
f.cancel(true);                  // interrupts the thread`, `const controller = new AbortController();
const res = fetch(url, { signal: controller.signal });
controller.abort();              // res rejects with an AbortError`],
            [`HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(5))`, `fetch(url, { signal: AbortSignal.timeout(5000) })`],
            [`f.get(5, TimeUnit.SECONDS)`, `const signal = AbortSignal.any([userCancel.signal, AbortSignal.timeout(5000)]);`],
          ],
        },
      },
      {
        id: 'own-code',
        title: 'Making your own code cancellable',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`void importAll(List<Row> rows) throws InterruptedException {
    for (Row row : rows) {
        if (Thread.interrupted()) throw new InterruptedException();
        save(row);
    }
}`, `async function importAll(rows: Row[], signal?: AbortSignal) {
  for (const row of rows) {
    signal?.throwIfAborted();
    await save(row, { signal });    // pass it on to anything that accepts one
  }
}`],
            [`try { importAll(rows); }
catch (InterruptedException e) { log.info("cancelled"); }`, `try {
  await importAll(rows, AbortSignal.timeout(60_000));
} catch (e) {
  if (e instanceof DOMException && e.name === 'TimeoutError') console.info('timed out');
  else throw e;
}`],
          ],
        },
        callout: {
          type: 'tip',
          body: `Take the signal as an optional last parameter (or an option called <code>signal</code>), and pass it down to
            every call that accepts one. <code>fetch</code>, <code>setTimeout</code> from <code>node:timers/promises</code>,
            and most database drivers do.`,
        },
      },
      {
        id: 'for-await',
        title: 'Async generators and for await',
        body: `<p>An <code>async function*</code> can <code>await</code> between values, so it's a natural way to hide paging
          over an API. The caller loops with <code>for await</code> and fetches pages only as it needs them.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`Iterator<Order> orders(HttpClient http) {
    // an Iterator whose hasNext() fetches the next page
    // when the current one runs out
}`, `async function* orders(): AsyncGenerator<Order> {
  let url: string | null = '/api/orders?page=1';
  while (url) {
    const res = await fetch(new URL(url, BASE));
    const page = (await res.json()) as { items: Order[]; next: string | null };
    yield* page.items;
    url = page.next;
  }
}`],
            [`orders(http).forEachRemaining(o -> process(o));`, `for await (const o of orders()) {
  await process(o);
  if (done) break;                  // stops fetching further pages
}`],
            [`Files.lines(path).forEach(this::handle);`, `import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';

for await (const line of createInterface({ input: createReadStream(path) })) {
  handle(line);
}`],
          ],
        },
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'logging',
    group: 'Errors & Async',
    title: 'Logging',
    summary: 'SLF4J and Logback become console for scripts and pino for services, with structured fields instead of {}.',
    keywords: 'log logging slf4j logback log4j logger console pino winston level mdc child structured json debug info warn error',
    intro: `For scripts and tests, <code>console</code> is enough. For a service, use a logging library: <strong>pino</strong>
      is the common choice. It writes one JSON object per line, which log tools such as Elasticsearch or CloudWatch
      parse directly, and it replaces SLF4J's <code>{}</code> placeholders with named fields.`,
    sections: [
      {
        id: 'console',
        title: 'console',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`System.out.println("done");`, `console.log('done');`],
            [`System.err.println("failed");`, `console.error('failed');         // goes to stderr`],
            [`log.debug("cart {}", cart);`, `console.debug('cart', cart);     // objects are printed in full`],
            [`e.printStackTrace();`, `console.error(e);                 // message and stack`],
            ['', `console.table(rows);              // rows as a table`, 'No equivalent'],
          ],
        },
      },
      {
        id: 'pino',
        title: 'SLF4J → pino',
        compare: {
          sel: { file: 'SLF4J' },
          pw: { file: 'pino' },
          segs: [
            [`private static final Logger log = LoggerFactory.getLogger(OrderService.class);`, `import { pino } from 'pino';

export const log = pino({ level: process.env.LOG_LEVEL ?? 'info' });`],
            [`log.info("Order {} paid by {}", orderId, userId);`, `log.info({ orderId, userId }, 'order paid');`],
            [`log.error("Payment failed for {}", orderId, e);`, `log.error({ err: e, orderId }, 'payment failed');`],
            [`if (log.isDebugEnabled()) log.debug("cart {}", expensiveDump());`, `if (log.isLevelEnabled('debug')) log.debug({ cart: expensiveDump() }, 'cart');`],
          ],
        },
        callout: {
          type: 'tip',
          body: `The fields go <em>first</em>, the message last. Keep the message a fixed string and put the changing values in
            fields, so you can search for every "order paid" line and filter them by <code>orderId</code>.`,
        },
      },
      {
        id: 'context',
        title: 'MDC → child loggers',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`MDC.put("requestId", requestId);
log.info("handling request");
MDC.clear();`, `const reqLog = log.child({ requestId });
reqLog.info('handling request');   // every line includes requestId`],
            [`private static final Logger log = LoggerFactory.getLogger(PaymentService.class);`, `const paymentLog = log.child({ module: 'payments' });`],
          ],
        },
        callout: {
          type: 'diff',
          body: `MDC stores context per thread. With one thread serving every request, that doesn't work, so pass a child logger
            along, or use <code>AsyncLocalStorage</code> from <code>node:async_hooks</code>, which follows a request across
            <code>await</code>s.`,
        },
      },
      {
        id: 'pretty',
        title: 'Readable output while developing',
        compare: {
          sel: { file: 'logback.xml', lang: 'xml' },
          pw: { file: 'terminal', lang: 'shell' },
          segs: [
            [`<pattern>%d %-5level %logger - %msg%n</pattern>`, `npm install --save-dev pino-pretty
npx tsx src/main.ts | npx pino-pretty`],
          ],
        },
      },
    ],
  },
];
