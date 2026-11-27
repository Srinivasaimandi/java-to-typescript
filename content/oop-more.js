/* More object-oriented: Getters & Setters, Annotations → Decorators, Composition & Mixins,
 * Design Patterns & Dependency Injection. Same format as described at the top of content/topics.js. */
window.TOPIC_GROUPS = window.TOPIC_GROUPS || {};
window.TOPIC_GROUPS.oopMore = [

  /* ================================================================== */
  {
    id: 'accessors',
    group: 'Object-Oriented',
    title: 'Getters & Setters',
    summary: 'JavaBean getters and setters become plain fields, plus get/set accessors where you need logic.',
    keywords: 'getter setter accessor get set javabean property computed validation readonly lombok encapsulation',
    intro: `Java hides every field behind <code>getX()</code> and <code>setX()</code> in case you need logic later. In
      TypeScript you can add that logic later without changing callers: a <code>get</code> or <code>set</code> accessor is
      read and written exactly like a field. So start with plain public fields and add accessors only when needed.`,
    sections: [
      {
        id: 'fields',
        title: 'Fields first',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`public class Customer {
    private String name;
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
}`, `class Customer {
  name = '';
}`],
            [`customer.setName("Asha");
customer.getName();`, `customer.name = 'Asha';
customer.name;`],
          ],
        },
      },
      {
        id: 'accessors',
        title: 'get and set',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`public String getFullName() {
    return first + " " + last;
}`, `get fullName(): string {
  return \`\${this.first} \${this.last}\`;
}`],
            [`public void setAge(int age) {
    if (age < 0) throw new IllegalArgumentException("age");
    this.age = age;
}
public int getAge() { return age; }`, `#age = 0;
get age(): number { return this.#age; }
set age(value: number) {
  if (value < 0) throw new RangeError('age');
  this.#age = value;
}`],
            [`p.setAge(31);`, `p.age = 31;                 // runs the setter`],
            [`// no setter: read-only from outside`, `// only a getter: assigning is a compile error`],
          ],
        },
        callout: {
          type: 'warn',
          body: `A getter runs every time it's read, so keep it cheap. Don't hide slow work such as a database call behind
            one: callers will assume it's a field. Make that an <code>async</code> method instead.`,
        },
      },
      {
        id: 'interfaces',
        title: 'Accessors in interfaces and types',
        body: `<p>A type can't tell whether a property is a field or a getter, and it doesn't need to. Mark it
          <code>readonly</code> when callers mustn't assign it.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`interface Named { String getName(); }`, `interface Named { readonly name: string }`],
            [`class Customer implements Named { … }`, `class Customer implements Named {
  get name() { return this.#name; }   // a getter satisfies readonly name
  #name = '';
}`],
          ],
        },
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'decorators',
    group: 'Object-Oriented',
    title: 'Annotations → Decorators',
    summary: 'Annotations are metadata read by reflection. Decorators are functions that run and can wrap what they decorate.',
    keywords: 'annotation decorator @ metadata reflection aop aspect spring nestjs angular experimentaldecorators deprecated suppresswarnings override',
    intro: `TypeScript's <code>@decorator</code> syntax looks like a Java annotation, but it works differently. An annotation is
      passive data that a framework finds later through reflection. A decorator is a <em>function</em> that runs when the
      class is defined and can replace the method or class it decorates, much like a Spring AOP aspect.`,
    sections: [
      {
        id: 'built-in',
        title: 'Built-in annotations',
        body: `<p>The annotations the Java compiler understands have keyword or comment equivalents, not decorators.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`@Override
public String toString() { … }`, `override toString(): string { … }    // with noImplicitOverride`],
            [`@Deprecated(since = "2.0")
void oldSave() { … }`, `/** @deprecated since 2.0: use save() */
oldSave() { … }                      // editors strike it through`],
            [`@SuppressWarnings("unchecked")`, `// @ts-expect-error: reason
// eslint-disable-next-line no-console`],
            [`@FunctionalInterface
interface Rule { boolean test(Order o); }`, `type Rule = (o: Order) => boolean;`],
          ],
        },
      },
      {
        id: 'writing',
        title: 'Writing a decorator',
        body: `<p>A method decorator receives the original method and returns its replacement. This one logs how long every
          call takes, which in Java would need an aspect or a proxy.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.METHOD)
@interface Timed {}

// plus an aspect, proxy or framework
// that finds @Timed methods and wraps them`, `function timed<This, Args extends unknown[], R>(
  method: (this: This, ...args: Args) => R,
  context: ClassMethodDecoratorContext<This>,
) {
  return function (this: This, ...args: Args): R {
    const start = performance.now();
    try {
      return method.call(this, ...args);
    } finally {
      console.log(\`\${String(context.name)}: \${performance.now() - start}ms\`);
    }
  };
}`],
            [`class ReportService {
    @Timed
    Report build() { … }
}`, `class ReportService {
  @timed
  build(): Report { … }
}`],
          ],
        },
      },
      {
        id: 'frameworks',
        title: 'Decorators in frameworks',
        body: `<p>Spring-style frameworks for TypeScript, such as NestJS and Angular, use decorators heavily.</p>`,
        compare: {
          sel: { file: 'Spring' },
          pw: { file: 'NestJS' },
          segs: [
            [`@RestController
@RequestMapping("/users")
class UserController {
    UserController(UserService users) { … }

    @GetMapping("/{id}")
    User get(@PathVariable String id) { … }
}`, `@Controller('users')
class UserController {
  constructor(private readonly users: UserService) {}

  @Get(':id')
  get(@Param('id') id: string): Promise<User> { … }
}`],
          ],
        },
        callout: [
          {
            type: 'warn',
            body: `There are two kinds of decorator. The standard ones above need no compiler flag. NestJS and Angular still
              use the older <em>experimental</em> kind, which needs <code>"experimentalDecorators": true</code> (and often
              <code>"emitDecoratorMetadata"</code>) in <code>tsconfig.json</code>. The two aren't compatible: follow your
              framework's setup.`,
          },
          {
            type: 'diff',
            body: `Node's built-in TypeScript support only strips types, and decorators are real code, so it can't run them.
              Use <code>tsc</code> or <code>tsx</code> for code with decorators.`,
          },
        ],
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'composition',
    group: 'Object-Oriented',
    title: 'Composition & Mixins',
    summary: 'Prefer composing functions and objects. Mixins cover the rare case of shared class behaviour.',
    keywords: 'composition inheritance mixin multiple inheritance default method delegation trait object spread functions',
    intro: `Java code often shares behaviour through base classes and default methods. TypeScript allows only one base class
      too, but because functions and objects are so cheap to create, sharing behaviour usually means composing small
      pieces rather than building hierarchies.`,
    sections: [
      {
        id: 'functions',
        title: 'Shared helpers become functions',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`abstract class BaseService {
    protected String slug(String s) {
        return s.toLowerCase().replace(' ', '-');
    }
}
class PostService extends BaseService { … }`, `// slug.ts
export const slug = (s: string) => s.toLowerCase().replaceAll(' ', '-');

// post-service.ts
import { slug } from './slug.js';
class PostService { … }`],
          ],
        },
        callout: {
          type: 'tip',
          body: `Many Java base classes exist only to share a few helper methods. In TypeScript, put them in a module and import
            them: no class, no inheritance.`,
        },
      },
      {
        id: 'delegation',
        title: 'Delegation',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`class AuditedRepository implements Repository {
    private final Repository inner;
    AuditedRepository(Repository inner) { this.inner = inner; }

    public User find(String id) { return inner.find(id); }
    public void save(User u) {
        audit.log("save", u.id());
        inner.save(u);
    }
}`, `function audited(inner: Repository): Repository {
  return {
    ...inner,                       // keep every other method
    save(u) {
      audit.log('save', u.id);
      return inner.save(u);
    },
  };
}`],
          ],
        },
        callout: {
          type: 'warn',
          body: `Spreading copies own properties only. It works for objects built from literals, as here, but not for class
            instances, whose methods live on the prototype. For those, write each method out.`,
        },
      },
      {
        id: 'mixins',
        title: 'Class mixins',
        body: `<p>When several classes really do need the same fields and methods, a <em>mixin</em> is a function that takes a
          class and returns a subclass of it. It's the closest thing to sharing state through Java default methods, which
          can't hold state at all.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`interface Timestamped {
    // default methods can't have fields,
    // so every class still declares its own
    Instant createdAt();
}`, `type Constructor<T = {}> = new (...args: any[]) => T;

function Timestamped<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    createdAt = new Date();
    touch() { this.createdAt = new Date(); }
  };
}`],
            [`class Note implements Timestamped { … }`, `class Note { constructor(public text: string) {} }
const TimestampedNote = Timestamped(Note);

const n = new TimestampedNote('hi');
n.touch();
n.text;`],
          ],
        },
      },
    ],
  },

  /* ================================================================== */
  {
    id: 'patterns',
    group: 'Object-Oriented',
    title: 'Design Patterns & Dependency Injection',
    summary: 'Strategy, factory, observer and Spring-style DI, translated into idiomatic TypeScript.',
    keywords: 'design pattern strategy factory observer listener event emitter singleton builder dependency injection spring autowired bean composition root',
    intro: `Many classic patterns exist to work around Java's lack of first-class functions. With functions as values, several
      shrink to a line or two. Others, such as dependency injection, stay the same idea with less machinery.`,
    sections: [
      {
        id: 'strategy',
        title: 'Strategy → a function, or a map of functions',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`interface DiscountStrategy { double apply(double total); }
class NoDiscount implements DiscountStrategy { … }
class BlackFriday implements DiscountStrategy { … }`, `type Discount = (total: number) => number;

const discounts = {
  none: t => t,
  blackFriday: t => t * 0.7,
} satisfies Record<string, Discount>;`],
            [`checkout(cart, new BlackFriday());`, `checkout(cart, discounts.blackFriday);`],
          ],
        },
      },
      {
        id: 'factory',
        title: 'Factory → a function',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`class NotifierFactory {
    static Notifier create(String channel) {
        return switch (channel) {
            case "email" -> new EmailNotifier();
            case "sms" -> new SmsNotifier();
            default -> throw new IllegalArgumentException(channel);
        };
    }
}`, `type Channel = 'email' | 'sms';

function createNotifier(channel: Channel): Notifier {
  switch (channel) {
    case 'email': return new EmailNotifier();
    case 'sms': return new SmsNotifier();
  }
}`],
          ],
        },
        callout: {
          type: 'tip',
          body: `With a union of literals for <code>channel</code>, a typo is a compile error and the <code>default</code>
            branch isn't needed. Singletons are covered under <a href="#/classes/static">Static members and singletons</a>,
            and builders under <a href="#/functions/options">options objects</a>.`,
        },
      },
      {
        id: 'observer',
        title: 'Observer → callbacks and EventEmitter',
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`interface OrderListener { void onPaid(Order o); }
List<OrderListener> listeners = new ArrayList<>();
listeners.add(o -> mailer.sendReceipt(o));
listeners.forEach(l -> l.onPaid(order));`, `const listeners: ((o: Order) => void)[] = [];
listeners.push(o => mailer.sendReceipt(o));
listeners.forEach(l => l(order));`],
            ['', `import { EventEmitter } from 'node:events';

const orders = new EventEmitter<{ paid: [Order] }>();
orders.on('paid', o => mailer.sendReceipt(o));
orders.emit('paid', order);`, 'Write your own, or use a library'],
          ],
        },
      },
      {
        id: 'di',
        title: 'Dependency injection',
        body: `<p>Constructor injection works exactly as in Java. What changes is <em>who</em> wires the objects. Spring scans
          for beans; in most TypeScript applications you create them yourself in one place at start-up, the
          <em>composition root</em>. NestJS offers Spring-style containers if you want one.</p>`,
        compare: {
          sel: {},
          pw: {},
          segs: [
            [`@Service
class OrderService {
    private final OrderRepository repo;
    private final Mailer mailer;

    OrderService(OrderRepository repo, Mailer mailer) {
        this.repo = repo;
        this.mailer = mailer;
    }
}`, `class OrderService {
  constructor(
    private readonly repo: OrderRepository,
    private readonly mailer: Mailer,
  ) {}
}`],
            [`// Spring creates and wires the beans`, `// main.ts: the composition root
const repo = new PgOrderRepository(pool);
const mailer = new SmtpMailer(config.smtp);
const orders = new OrderService(repo, mailer);`],
            [`@MockBean OrderRepository repo;`, `const orders = new OrderService(fakeRepo, fakeMailer);   // in a test`],
          ],
        },
        callout: {
          type: 'diff',
          body: `Because types are erased, a container can't look up "the bean of type <code>OrderRepository</code>" at runtime
            the way Spring does. Containers such as NestJS's rely on decorator metadata or explicit tokens to do it.`,
        },
      },
    ],
  },
];
