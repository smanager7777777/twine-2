// Конструктор СИГНАЛЫ (КН-06): библиотека Java для центра сети, переведённого с Java (center-java.ts, tools/center.mjs).
// Имена — «Класс_метод»; Map → Map, List → массив, Set → Set, числа → number. Разбор JSON — встроенный в браузер.
/* eslint-disable @typescript-eslint/no-explicit-any */

class View {
	constructor(
		readonly map: Map<any, any>,
		readonly kind: 'e' | 'k' | 'v'
	) {}

	pick(key: any) {
		return this.kind === 'k' ? key : this.kind === 'v' ? this.map.get(key) : new Entry(this.map, key);
	}

	*[Symbol.iterator]() {
		for (const key of this.map.keys()) {
			yield this.pick(key);
		}
	}
}

class Entry {
	constructor(
		readonly map: Map<any, any>,
		readonly key: any
	) {}
}

class Sub {
	constructor(
		readonly list: any[],
		readonly from: number,
		readonly to: number
	) {}
}

class Iter {
	private at = 0;
	private last: any;

	constructor(
		private keys: any[],
		private pick: (key: any) => any,
		private drop: (key: any, at: number) => void
	) {}

	hasNext() {
		return this.at < this.keys.length;
	}
	next() {
		if (!this.hasNext()) {
			throw new Error('NoSuchElementException');
		}
		this.last = this.keys[this.at++];
		return this.pick(this.last);
	}
	remove() {
		this.drop(this.last, this.at);
	}
}

const need = (v: any) => {
	if (v === null || v === undefined) {
		throw new Error('NullPointerException');
	}
	return v;
};
const nil = (v: any) => (v === undefined ? null : v);
const at = (list: any[], i: number) => {
	if (i < 0 || i >= list.length) {
		throw new Error(`IndexOutOfBoundsException: ${i}`);
	}
	return i;
};
const dstr = (v: any) => (typeof v === 'number' && Number.isInteger(v) && Math.abs(v) < 1e7 ? `${v}.0` : v === null ? 'null' : String(v));
const str = (v: any): string => (v instanceof Map || Array.isArray(v) ? SgJson.str$(v) : String(nil(v)));
const equals = (a: any, b: any): boolean => {
	need(a);
	if (a === b) {
		return true;
	}
	if (Array.isArray(a) && Array.isArray(b)) {
		return a.length === b.length && a.every((x, i) => (x === null ? b[i] === null : equals(x, b[i])));
	}
	if (a instanceof Map && b instanceof Map) {
		return a.size === b.size && [...a].every(([k, x]) => b.has(k) && (x === null ? b.get(k) === null : equals(x, b.get(k))));
	}
	return false;
};
const text = (v: any) => (typeof v === 'number' ? String.fromCharCode(v) : v);
/** «Поток» центра спит один раз за вызов: второй сон прерывается, и цикл из Java делает ровно один шаг (tick в center.ts). */
let slept = false;

/** Часы центра: в пробе — настоящие, в «Прогнать главу» — ускоренные (run-clock.ts). */
export const javaTime = {now: () => Date.now()};

export const J = {
	Arrays_asList: (...v: any[]) => v,
	Boolean_FALSE: () => false,
	Boolean_TRUE: () => true,
	Coll_add: (s: Set<any>, v: any) => !s.has(v) && !!s.add(v),
	Coll_contains: (s: any, v: any) => (s instanceof Set ? s.has(v) : [...s].some(x => x !== null && equals(x, v))),
	Coll_iterator: (s: any) => (s instanceof View ? new Iter([...s.map.keys()], k => s.pick(k), k => s.map.delete(k)) : new Iter([...s], v => v, v => s.delete(v))),
	Coll_removeIf: (s: any, f: (v: any) => boolean) => {
		let any = false;

		for (const key of s instanceof View ? [...s.map.keys()] : [...s]) {
			if (f(s instanceof View ? s.pick(key) : key)) {
				(s instanceof View ? s.map : s).delete(key);
				any = true;
			}
		}
		return any;
	},
	Double_doubleValue: need,
	Double_longValue: (v: any) => Math.trunc(need(v)),
	Double_parseDouble: (s: string) => {
		const v = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(need(s).trim()) ? Number(s) : NaN;

		if (Number.isNaN(v)) {
			throw new Error(`NumberFormatException: ${s}`);
		}
		return v;
	},
	Double_toString: dstr,
	Entry_getKey: (e: Entry) => e.key,
	Entry_getValue: (e: Entry) => nil(e.map.get(e.key)),
	Entry_setValue: (e: Entry, v: any) => void e.map.set(e.key, v),
	Integer_toString: (v: number, radix = 10) => v.toString(radix),
	Iterator_hasNext: (i: Iter) => i.hasNext(),
	Iterator_next: (i: Iter) => i.next(),
	Iterator_remove: (i: Iter) => i.remove(),
	List_add: (l: any[], v: any) => !!l.push(v),
	List_clear: (l: any) => void (l instanceof Sub ? l.list.splice(l.from, l.to - l.from) : need(l).splice(0)),
	List_contains: (l: any[], v: any) => l.some(x => x === v || (x !== null && equals(x, v))),
	List_get: (l: any[], i: number) => nil(l[at(l, i)]),
	List_isEmpty: (l: any[]) => need(l).length === 0,
	List_remove: (l: any[], v: any) => {
		const i = l.findIndex(x => x === v || (x !== null && equals(x, v)));

		if (i >= 0) {
			l.splice(i, 1);
		}
		return i >= 0;
	},
	List_removeAt: (l: any[], i: number) => l.splice(at(l, i), 1)[0],
	List_removeIf: (l: any[], f: (v: any) => boolean) => {
		const keep = l.filter(x => !f(x));
		const any = keep.length < l.length;

		l.splice(0, l.length, ...keep);
		return any;
	},
	List_set: (l: any[], i: number, v: any) => {
		const was = l[at(l, i)];

		l[i] = v;
		return was;
	},
	List_size: (l: any[]) => need(l).length,
	List_sort: (l: any[], f: (a: any, b: any) => number) => void l.sort(f),
	List_subList: (l: any[], from: number, to: number) => new Sub(l, from, to),
	Long_compare: (a: number, b: number) => (a < b ? -1 : a > b ? 1 : 0),
	Long_valueOf: (v: number) => v,
	Long_parseLong: (s: string) => {
		if (!/^[-+]?\d{1,18}$/.test(need(s))) {
			throw new Error(`NumberFormatException: ${s}`);
		}
		return Number(s);
	},
	Long_toString: (v: number, radix = 10) => v.toString(radix),
	Map_clear: (m: Map<any, any>) => m.clear(),
	Map_containsKey: (m: Map<any, any>, k: any) => m.has(k),
	Map_entrySet: (m: Map<any, any>) => new View(need(m), 'e'),
	Map_forEach: (m: Map<any, any>, f: (k: any, v: any) => void) => m.forEach((v, k) => f(k, v)),
	Map_get: (m: Map<any, any>, k: any) => nil(need(m).get(k)),
	Map_isEmpty: (m: Map<any, any>) => m.size === 0,
	Map_keySet: (m: Map<any, any>) => new View(need(m), 'k'),
	Map_merge: (m: Map<any, any>, k: any, v: any, f: (a: any, b: any) => any) => {
		const was = nil(m.get(k));
		const now = was === null ? v : f(was, v);

		m.set(k, now);
		return now;
	},
	Map_put: (m: Map<any, any>, k: any, v: any) => {
		const was = nil(need(m).get(k));

		m.set(k, nil(v));
		return was;
	},
	Map_putAll: (m: Map<any, any>, from: Map<any, any>) => need(from).forEach((v: any, k: any) => m.set(k, v)),
	Map_remove: (m: Map<any, any>, k: any) => {
		const was = nil(need(m).get(k));

		m.delete(k);
		return was;
	},
	Map_size: (m: Map<any, any>) => m.size,
	Map_values: (m: Map<any, any>) => new View(need(m), 'v'),
	Matcher_appendReplacement: (m: any, b: any, by: string) => {
		b.text += m.text.slice(m.done, m.hit.index) + by.replace(/\\(.)|\$(\d)/g, (all, plain, group) => plain ?? m.hit[group] ?? '');
		m.done = m.hit.index + m.hit[0].length;
	},
	Matcher_appendTail: (m: any, b: any) => void (b.text += m.text.slice(m.done)),
	Matcher_find: (m: any) => {
		m.re.lastIndex = m.at;
		m.hit = m.re.exec(m.text);
		m.at = m.hit ? m.re.lastIndex + (m.hit[0] ? 0 : 1) : m.text.length;
		return !!m.hit;
	},
	Matcher_group: (m: any, n = 0) => nil(m.hit[n]),
	Matcher_matches: (m: any) => {
		m.hit = new RegExp(`^(?:${m.re.source})$`).exec(m.text);
		return !!m.hit;
	},
	Matcher_quoteReplacement: (s: string) => s.replace(/[\\$]/g, '\\$&'),
	Matcher_reset: (m: any) => void Object.assign(m, {at: 0, done: 0, hit: null}),
	Math_abs: Math.abs,
	Math_max: Math.max,
	Math_min: Math.min,
	/** Как в Java: половина — к чётному. */
	Math_rint: (v: number) => (Math.abs(v % 1) === 0.5 ? 2 * Math.round(v / 2) : Math.round(v)),
	Number_doubleValue: need,
	Number_longValue: (v: any) => Math.trunc(need(v)),
	Pattern_compile: (s: string) => new RegExp(s, 'g'),
	Pattern_matcher: (re: RegExp, s: string) => ({at: 0, done: 0, hit: null, re: new RegExp(re.source, 'g'), text: need(s)}),
	RuntimeException_printStackTrace: (e: Error) => console.error('Центр пробы:', e),
	SecureRandom_nextInt: (r: unknown, n: number) => Math.floor(Math.random() * n),
	StringBuffer_toString: (b: any) => b.text,
	String_contains: (s: string, v: string) => need(s).includes(v),
	String_indexOf: (s: string, v: any, from = 0) => need(s).indexOf(text(v), from),
	String_isEmpty: (s: string) => need(s).length === 0,
	String_length: (s: string) => need(s).length,
	String_replace: (s: string, a: any, b: any) => need(s).split(text(a)).join(text(b)),
	String_startsWith: (s: string, v: string) => need(s).startsWith(v),
	String_substring: (s: string, from: number, to?: number) => need(s).slice(from, to),
	String_toLowerCase: (s: string) => need(s).toLowerCase(),
	String_trim: (s: string) => need(s).replace(/^[\0- ]+|[\0- ]+$/g, ''), // eslint-disable-line no-control-regex
	System_currentTimeMillis: () => Math.round(javaTime.now()),
	Thread_setDaemon: () => undefined,
	Thread_sleep: () => {
		slept = !slept;
		if (!slept) {
			throw new Error('InterruptedException');
		}
	},
	Thread_start: (t: any) => void setTimeout(t.run, 0),
	chr: (c: number) => String.fromCharCode(c),
	dstr,
	each: (v: any): Iterable<any> => need(v),
	equals,
	error: (...a: any[]) => new Error(a.map(str).join(' ')),
	isDouble: (v: any) => typeof v === 'number' && !Number.isInteger(v),
	isList: (v: any) => Array.isArray(v),
	isMap: (v: any) => v instanceof Map,
	isNumber: (v: any) => typeof v === 'number',
	isString: (v: any) => typeof v === 'string',
	newArrayList: (from?: any) => (from ? [...from] : []) as any[],
	newHashMap: (from?: any) => new Map<any, any>(from),
	newHashSet: (from?: any) => new Set<any>(from),
	newLinkedHashMap: (from?: any) => new Map<any, any>(from),
	newObject: () => ({}),
	newStringBuffer: () => ({text: ''}),
	newThread: (run: () => void) => ({run}),
	str
};

/** То же, что SgJson.java: объект → Map, массив → список. */
export class SgJson {
	static parse$(json: string): any {
		const into = (v: any): any =>
			Array.isArray(v) ? v.map(into) : v && typeof v === 'object' ? new Map(Object.entries(v).map(([k, x]) => [k, into(x)])) : v;

		return into(JSON.parse(json));
	}
	static obj$(json: string): Map<string, any> {
		const v = SgJson.parse$(json);

		if (!(v instanceof Map)) {
			throw new Error('JSON: ждали объект');
		}
		return v;
	}
	static plain$(v: any): any {
		return v instanceof Map ? Object.fromEntries([...v].map(([k, x]) => [k, SgJson.plain$(x)])) : Array.isArray(v) ? v.map(SgJson.plain$) : nil(v);
	}
	static str$(v: any): string {
		return JSON.stringify(SgJson.plain$(v));
	}
	static map$(...kv: any[]) {
		const out = new Map<string, any>();

		for (let k = 0; k + 1 < kv.length; k += 2) {
			out.set(kv[k], nil(kv[k + 1]));
		}
		return out;
	}
	static s$(m: Map<string, any> | null, k: string) {
		const v = m ? nil(m.get(k)) : null;

		return v === null ? null : str(v);
	}
	static l$(m: Map<string, any> | null, k: string, none: number) {
		const v = m ? m.get(k) : null;

		return typeof v === 'number' ? Math.trunc(v) : typeof v === 'string' && /^[-+]?\d{1,18}$/.test(v) ? Number(v) : none;
	}
	static b$(m: Map<string, any> | null, k: string) {
		const v = m ? nil(m.get(k)) : null;

		return typeof v === 'boolean' ? v : v !== null && v !== '' && v !== 0;
	}
	static m$(v: any): Map<string, any> | null {
		return v instanceof Map ? v : null;
	}
	static a$(v: any): any[] {
		return Array.isArray(v) ? v : [];
	}
	static copy$(v: any): any {
		return v instanceof Map ? new Map([...v].map(([k, x]) => [k, SgJson.copy$(x)])) : Array.isArray(v) ? v.map(SgJson.copy$) : v;
	}
}

/** Соединение: вместо сокета — функция. Доставка — следующей микрозадачей и по порядку, как из сети. */
export class Conn {
	tag: any = null;
	private open = true;

	constructor(
		readonly remote: string,
		private out: (json: string) => void,
		private closed: () => void
	) {}

	send$(json: string) {
		if (this.open) {
			queueMicrotask(() => this.out(json));
		}
	}
	close$() {
		if (this.open) {
			this.open = false;
			queueMicrotask(() => this.closed());
		}
	}
	isOpen$() {
		return this.open;
	}
	waiting$() {
		return 0;
	}
}

/** С3-4: дверь /light для программы «Свет» в пробе не нужна — сети у неё нет. Остаётся только то, что видно терминалу и телефонам:
 *  «свет на время» кончается сам, короткое событие в состоянии не остаётся. Какой свет когда — «Прогнать главу» (SG.lightNow). */
export class SgLight {
	tell = false;
	key = '';
	off = false;
	/** С3-5: ассистента в пробе нет — на вопрос телефон отвечает «молчит». */
	ask = {
		tell: false,
		admin$() {},
		ask$(x: any, _me: any, o: any) {
			const answer = SgJson.map$('t', 'asst', 'list', []);

			if (SgJson.s$(o, 'text') != null) {
				answer.set('err', 'off');
			}
			x.send$(SgJson.str$(answer));
		},
		clear$() {},
		view$: () => SgJson.map$('t', 'asks', 'list', [], 'on', false, 'quiet', false, 'live', 0)
	};

	constructor(private c: any) {}
	static mine$() {
		return false;
	}
	static clean$(s: any) {
		return String(nil(s) ?? '');
	}
	open$() {}
	close$() {}
	text$() {}
	drop$() {}
	sync$() {}
	event$() {}
	admin$() {}
	view$() {
		return SgJson.map$('t', 'light', 'key', false, 'on', false, 'list', [], 'now', null, 'bad', null);
	}
	tick$() {
		for (const [key, v] of [...this.c.state]) {
			const until = key.startsWith('light:') ? SgJson.l$(SgJson.m$(v), 'until', 0) : 0;

			if (until > 0 && until <= J.System_currentTimeMillis()) {
				this.c.set$(null, key, null);
			}
		}
	}
}

export const SgWs = {MAX_FRAME: 8 * 1024 * 1024, RND: {}};
