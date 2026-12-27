// Конструктор СИГНАЛЫ (КН-06): сеть пробы. Центр — внутри программы (net/center.ts), терминал и телефон — страницы рядом;
// у каждой своя память, свой «сокет» и своя камера, наружу не выходит ничего. Настоящая сеть игры и файл истории ни при чём.

import type {AppGame} from '../../src/util/signaly/signaly-app';
import {qrMatrix} from '../../src/util/signaly/signaly-app-qr';
import type {AppLogic} from '../../src/util/signaly/signaly-app-run';
import {accOf} from './model/phone-side';
import {TryStart} from './model/try-start';
import {Setup} from './model/satisfy';
import {WireNames, WireText, wireText} from './model/wire';
import {LocalCenter, Link} from './net/center';
import type {RunClock} from './run-clock';

/* eslint-disable @typescript-eslint/no-explicit-any */

export type Side = 'center' | 'phone' | 'terminal' | 'you';

export interface TryRow extends WireText {
	at: string;
	from: Side;
	id: number;
}

/** Адрес центра пробы: такой сети нет, «сокет» всё равно ведёт внутрь программы. */
export const tryUrl = 'ws://proba:8790';

interface Hub {
	/** Ускоренные часы страницы. */
	clock?: RunClock;
	/** Что видит камера телефона. */
	camera?: () => Promise<MediaStream>;
	onError?: (text: string) => void;
	socket: typeof WebSocket;
}

const hubs = () => ((window as any).kkTry = ((window as any).kkTry ?? {}) as Record<string, Hub>);

/**
 * Начало страницы пробы: своя память вместо общей (автокопия игры и настройки программы целы), «сокет» — в центр пробы,
 * камера — что покажет проба. key — чья это страница в hubs().
 */
export const headScript = (key: string, slot = '') => `<script>(function () {
	var hub = window.parent.kkTry[${JSON.stringify(key)}];
	if (hub.clock) {
		(function (clock) {
			var D = window.Date, sT = window.setTimeout.bind(window), sI = window.setInterval.bind(window), p0 = clock.now();
			window.Date = class extends D { constructor() { if (arguments.length) { super(...arguments); } else { super(clock.now()); } } static now() { return Math.round(clock.now()); } };
			window.performance.now = function () { return clock.now() - p0; };
			window.setTimeout = function (f, ms) { return sT.apply(null, [f, (ms || 0) / clock.speed].concat([].slice.call(arguments, 2))); };
			window.setInterval = function (f, ms) { return sI.apply(null, [f, Math.max(20, (ms || 0) / clock.speed)].concat([].slice.call(arguments, 2))); };
			window.addEventListener('error', function (e) { hub.onError && hub.onError(String(e.message)); });
		})(hub.clock);
	}
	window.WebSocket = hub.socket;
	${slot ? `window.SG_SLOT = ${JSON.stringify(slot)}; window.SG_NET_FIND = [${JSON.stringify(tryUrl)}];` : ''}
	['localStorage', 'sessionStorage'].forEach(function (name) {
		var data = {};
		var store = {
			getItem: function (k) { return k in data ? data[k] : null; },
			setItem: function (k, v) { data[k] = String(v); },
			removeItem: function (k) { delete data[k]; },
			clear: function () { data = {}; },
			key: function (i) { return Object.keys(data)[i] || null; }
		};
		Object.defineProperty(store, 'length', {get: function () { return Object.keys(data).length; }});
		Object.defineProperty(window, name, {configurable: true, value: store});
	});
	// Игра просит полный экран — в пробе он не нужен.
	Element.prototype.requestFullscreen = function () { return Promise.resolve(); };
	var md = navigator.mediaDevices;
	if (hub.camera && md) {
		var real = md.getUserMedia.bind(md);
		md.getUserMedia = function (o) { return o && o.video ? hub.camera() : real(o); };
	}
})();</script>`;

export interface TryBase {
	/** 0 — игра ещё не началась. */
	chapter: number;
	/** Задания глав до этой закрыты (глава начнётся в пробе — и той, что идёт сейчас). */
	done: number;
	setup: Setup;
	/** КН-07: проба задания, кода или события — что уже сделано и что открыто. */
	start?: TryStart;
	/** КН-11, «Прогнать главу»: что было к началу главы — ключи центра и файлы, приборы, прочитанное у каждого. */
	past?: {files: Record<string, {apps: string[]; read: string[]; unlocked: string[]}>; state: Record<string, unknown>};
}

/** Служебное у мастера пробы: номера сообщений. */
let count = 0;

/** Событие, которым проба запускает одно правило в обход его условия (КН-08). */
const ruleEvent = 'kk-rule';

/** Правила центра и ещё одно: то, что пробуют, — но сразу, без своего условия и срока. */
export function withTried(rules: AppGame[], game: AppGame, logic: AppLogic, id: string, acc = ''): AppGame[] {
	const source = (game.rules ?? []).find((r: AppGame) => String(r.id) === id);

	if (!source) {
		return rules;
	}

	const own = rules.filter(r => r.id === id || String(r.id).startsWith(`${id}@`));
	const found = own.find(r => r.id === `${id}@${acc}`) ?? own[0];
	const wait = source.on === 'chapter' || source.on === 'interend' ? (Number(source.minutes) || 0) * 60000 : 0;
	const emit = found
		? (found.emit ?? []).map((e: AppGame) => ({...e, delay: Math.max(0, (e.delay || 0) - wait)}))
		: // «На телефоне»: его ведёт сам телефон, у центра такого правила нет.
		  logic.centerRules({...game, rules: [{...source, chapters: [], event: ruleEvent, id: ruleEvent, on: 'event'}]}).find((r: AppGame) => r.id === ruleEvent)?.emit ?? [];

	return [...rules, {chapters: [], emit, event: ruleEvent, id: ruleEvent, on: 'event'}];
}

const isStart = (r: AppGame) => r.on === 'state' && r.key === 'chapter';

/** Правила начала глав и то, что за ними тянется, — только переменные и отсеки и только сразу. */
export const pastRules = (rules: AppGame[]): AppGame[] =>
	rules
		.filter(r => isStart(r) || (r.on === 'state' && /^var:/.test(String(r.key ?? ''))))
		.map(r => ({...r, emit: (r.emit ?? []).filter((e: AppGame) => e.t === 'set' && !e.delay && /^(var|room):/.test(String(e.key)))}))
		.filter(r => r.emit.length);

/** Файлы, открытые правилами начала глав: прежних — со всеми сроками, нынешней — сразу. */
export function openedFiles(rules: AppGame[], chapter: number) {
	const out: Record<string, string[]> = {};

	rules.filter(r => isStart(r) && r.n <= chapter).forEach(r =>
		(r.emit ?? [])
			.filter((e: AppGame) => e.t === 'msg' && e.kind === 'open' && (r.n < chapter || !e.delay))
			.forEach((e: AppGame) =>
				(e.to ?? []).forEach((to: string) => (out[to.replace(/^acc:/, '')] = [...(out[to.replace(/^acc:/, '')] ?? []), ...(e.body?.blocks ?? [])]))
			)
	);
	return out;
}

export class TryNet {
	readonly center: LocalCenter;
	private master: Link;
	private seen = new Set<string>();
	private last = '';
	private quiet = true;
	private offs: Array<() => void> = [];
	private rowId = 0;
	/**
	 * Когда глава началась: такое же время ставится телефону — он входит в уже идущую главу. Полторы минуты назад:
	 * раньше, чем через минуту, терминал показал бы экран «ГЛАВА N».
	 */
	readonly chapterAt: number;
	/** Файлы, которые прежние главы уже открыли: кому (персонаж или all) → id. */
	readonly files: Record<string, string[]>;
	/** С какого персонажа телефон на связи. */
	phoneOn = '';
	terminalOn = false;

	constructor(
		readonly game: AppGame,
		private logic: AppLogic,
		readonly base: TryBase,
		private names: WireNames,
		private onRow: (row: TryRow) => void,
		private onState: () => void,
		private clock?: RunClock,
		private onMessage?: (who: string, way: 'from' | 'to', m: AppGame) => void
	) {
		this.chapterAt = this.now() - 90000;
		this.center = new LocalCenter((who, way, m) => this.watch(who, way, m), clock);
		this.master = this.center.connect('you', () => undefined, () => undefined);
		this.tell({t: 'hello', role: 'master', dev: 'kk-master', acc: null, name: 'Проба', epoch: null, since: 0});

		// Сначала — что в игре уже произошло, потом настоящие правила: центр не сочтёт прошлое новостью.
		const {chapter, setup} = base;
		const rules: AppGame[] = logic.centerRules(game);

		// Начальные значения всех общих переменных: иначе терминал прислал бы их сотней строк.
		(Array.isArray(game.shared) ? game.shared : []).forEach((v: AppGame) => {
			if (!v.personal && v.value !== undefined && v.value !== null) {
				this.set(`var:${v.name}`, v.value);
			}
		});
		// Начала прошедших глав: что они сразу ставят переменным и отсекам (плитки, открытые отсеки). Тревоги и сообщения уже позади.
		this.rules(pastRules(rules));
		for (let n = 1; n <= chapter; n++) {
			this.set('chapter', {n, at: this.chapterAt + n});
		}
		this.rules([]);
		if (chapter > 0) {
			this.set('chapter', {n: chapter, at: this.chapterAt});
		}
		if (setup.trip) {
			this.trip(setup.trip);
		}
		(Array.isArray(game.shared) ? game.shared : []).forEach((v: AppGame) => {
			if (!v.personal && v.name in setup.vars) {
				this.set(`var:${v.name}`, setup.vars[v.name]);
			}
		});
		// Прежние главы пройдены: их задания закрыты и награды выданы, иначе телефон закрывал бы их прямо в пробе.
		(Array.isArray(game.tasks) ? game.tasks : [])
			.map((t: AppGame): AppGame => logic.taskNorm(t))
			.filter((t: AppGame) => logic.taskLast(t) < base.done)
			.forEach((t: AppGame) =>
				logic.taskKeysOf(game, t, {}).forEach((k: {acc: string; key: string}) => this.set(k.key, {acc: k.acc, at: this.chapterAt, by: 'phone', rw: true, st: 'done'}))
			);
		(setup.personal ?? []).forEach(p => this.set(`var:${p.name}@${accOf(game, p.acc) ?? p.acc}`, p.value));
		Object.entries(base.past?.state ?? {}).forEach(([key, value]) => this.set(key, value));
		base.start?.done.forEach(id => this.finishTask(id, true));
		Object.entries(base.start?.rooms ?? {}).forEach(([id, st]) => this.set(`room:${id}`, {at: this.chapterAt, ch: chapter, st}));
		this.files = openedFiles(rules, chapter);
		this.rules(base.start?.act?.kind === 'rule' ? withTried(rules, game, logic, base.start.act.id, base.start.acc) : rules);
		// То, что «уже пришло»: правила отвечают телефонам, как в игре; терминал получит это готовым.
		Object.keys(setup.got).forEach(key => {
			const [kind, name, who] = key.split('|');

			if (kind === 'event' && setup.got[key] > 0) {
				this.event(name, who);
			}
		});
		if (base.start?.task) {
			this.openTask(base.start.task.id, base.start.acc);
		}
		this.quiet = false;
	}

	private taskOf(id: string): AppGame | undefined {
		const task = (Array.isArray(this.game.tasks) ? this.game.tasks : []).find((t: AppGame) => String(t.id) === id);

		return task && this.logic.taskNorm(task);
	}

	/** Задание — на телефоне: открыто и, если его дают одному из нескольких, назначено ему. */
	openTask(id: string, acc?: string) {
		const task = this.taskOf(id);

		if (!task) {
			return;
		}
		this.set(`taskopen:${id}`, {at: this.now()});
		if (task.mode === 'one' && acc) {
			this.set(`taskasg:${id}`, {acc, at: this.now(), by: 'master'});
		}
	}

	/** Задание выполнено — как с пульта мастера. past — давно: награда уже выдана. */
	finishTask(id: string, past = false, who = '') {
		const task = this.taskOf(id);

		if (task) {
			this.logic.taskKeysOf(this.game, task, {}).forEach((k: {acc: string; key: string}) =>
				this.set(k.key, {acc: (task.mode !== 'each' && who) || k.acc, at: past ? this.chapterAt : this.now(), by: past ? 'phone' : 'master', ...(past ? {rw: true} : {}), st: 'done'})
			);
		}
	}

	private now() {
		return this.clock?.now() ?? Date.now();
	}

	/** Сообщение центру — от имени телефона, которого рядом нет («Прогнать главу»). */
	relay(m: AppGame) {
		const rest = {...m};

		delete rest.local;
		this.tell(rest.t === 'msg' ? {id: `kk-${++count}`, ...rest} : rest);
	}

	/** Ключ общего состояния, как его сейчас держит центр. */
	key(name: string): any {
		return this.center.state()[name];
	}

	private tell(m: object) {
		this.master.send(JSON.stringify(m));
	}

	set(key: string, value: unknown) {
		this.tell({t: 'set', key, value});
	}

	private rules(list: AppGame[]) {
		this.tell({t: 'rules', ver: `kk-${++count}`, list});
	}

	/** Экспедиция: стадия; пусто — никто никуда не собирается. */
	trip({id, st}: {id: string; st: string}) {
		this.set('trip', st ? {at: this.now(), id, st} : null);
	}

	/** Событие — будто с другого телефона. */
	event(name: string, num = '') {
		this.tell({t: 'msg', id: `kk-${++count}`, to: ['role:terminal'], kind: 'event', body: {name, ...(num ? {num} : {})}});
	}

	/** Правило, которое пробуют, — сработать сейчас. */
	fireRule() {
		this.tell({t: 'msg', id: `kk-${++count}`, to: ['role:master'], kind: 'event', body: {name: ruleEvent}});
	}

	/** Глава началась — как с пульта мастера. */
	startChapter(n: number) {
		this.set('chapter', {n, at: this.now(), force: true});
	}

	/** Страница пробы: её «сокет» и камера. Возвращает ключ для headScript. */
	page(who: 'phone' | 'terminal', camera?: Hub['camera'], onError?: Hub['onError']) {
		const key = `${who}-${++count}`;

		hubs()[key] = {camera, clock: this.clock, onError, socket: this.center.socket(who)};
		this.offs.push(() => delete hubs()[key]);
		return key;
	}

	stop() {
		this.center.stop();
		this.offs.forEach(off => off());
	}

	row(from: Side, text: WireText) {
		this.onRow({...text, at: new Date().toLocaleTimeString('ru'), from, id: ++this.rowId});
	}

	private watch(who: string, way: 'from' | 'to', m: Record<string, any>) {
		this.onMessage?.(who, way, m);
		if (way === 'from' && m.t === 'hello') {
			if (who === 'terminal') {
				this.terminalOn = true;
			} else if (who === 'phone') {
				this.phoneOn = String(m.acc ?? (m.role === 'master' ? 'master' : ''));
			} else {
				return;
			}
			this.onState();
			return;
		}

		let from: Side = who as Side;

		if (way === 'from') {
			if (m.t === 'msg') {
				this.seen.add(String(m.id));
			}
		} else if (m.t === 'msg') {
			// Пришло от правил центра: то, что прислали сами, в журнале уже есть.
			if (this.seen.has(String(m.id))) {
				return;
			}
			this.seen.add(String(m.id));
			from = 'center';
		} else if (m.t === 'state' && m.by === 'center' && who !== 'you') {
			from = 'center';
		} else {
			return;
		}
		if (this.quiet) {
			return;
		}

		const tried = m.t === 'msg' && m.body?.name === ruleEvent;
		const text = tried ? {text: `сработало правило «${this.base.start?.act?.title ?? ''}»`, whom: 'всем'} : wireText(m, this.names, from);

		if (!text) {
			return;
		}

		// Одно и то же состояние центр шлёт каждой стороне.
		const same = JSON.stringify([from, text, m.t === 'msg' ? m.id : m.value]);

		if (from === 'center' && same === this.last) {
			return;
		}
		this.last = same;
		this.row(from, text);
	}
}

/* ----- Телефон ----- */

const slotRe = /^(signaly-player|sg-vox)-kk/;

/** Чей это телефон сейчас открыт: его память не трогать. */
let active = '';

/** Память телефонов прошлых проб — убрать. */
export async function cleanPhones() {
	const all = (await indexedDB.databases?.()) ?? [];

	all.filter(d => slotRe.test(d.name ?? '') && !(active && d.name!.endsWith(`-${active}`))).forEach(d => indexedDB.deleteDatabase(d.name!));
}

/** Проба закрыта: страница телефона закрывает свою память не сразу. */
export function closePhone(slot: string) {
	if (active === slot) {
		active = '';
	}
	setTimeout(cleanPhones, 1000);
}

const openDb = (name: string) =>
	new Promise<IDBDatabase>((resolve, reject) => {
		const r = indexedDB.open(name, 1);

		r.onupgradeneeded = () => r.result.createObjectStore('kv');
		r.onsuccess = () => resolve(r.result);
		r.onerror = () => reject(r.error);
	});

/** Телефон, на котором игра уже стоит: пакет загружен, вход выполнен, глава идёт. who — id персонажа или master. */
export async function preparePhone(slot: string, pack: Uint8Array, who: string, net: TryNet) {
	const master = who === 'master';
	const {chapter} = net.base;
	const past = net.base.past?.files[who];
	const files = past?.unlocked ?? [...new Set([...(net.files.all ?? []), ...(net.files[who] ?? [])])];
	const act = net.base.start?.act;
	// Файл, который пробуют, уже открыт, но ещё не прочитан: вспышка и «Прочтено» — как в игре.
	const tried = act?.kind === 'file' ? act.id : '';
	// Предмет, который пробуют, уже дали: окно «Доступен прибор» не нужно.

	active = slot;

	const db = await openDb(`signaly-player-${slot}`);

	await new Promise<void>((resolve, reject) => {
		const t = db.transaction('kv', 'readwrite');

		t.objectStore('kv').put(new Blob([pack as BlobPart]), 'pack');
		t.objectStore('kv').put(
			{
				account: master ? null : who,
				// «Первый вход» (проверка камеры и звука) на этом телефоне уже был.
				byAccount: master ? {} : {[who]: {...(act?.kind === 'item' ? {apps: [act.id]} : past ? {apps: past.apps, storyRead: Object.fromEntries(past.read.map(id => [id, net.chapterAt])), tabOpen: Object.fromEntries(past.read.map(id => [id, net.chapterAt]))} : {}), first: true, seen: files.filter(x => x !== tried), unlocked: tried && !files.includes(tried) ? [...files, tried] : files}},
				chapter: Math.max(1, chapter),
				chapterAt: chapter > 0 ? net.chapterAt : 0,
				dev: `kk-${slot}`,
				masterDev: master,
				net: {epoch: null, seq: 0, url: tryUrl}
			},
			'state'
		);
		t.oncomplete = () => resolve();
		t.onerror = () => reject(t.error);
	});
	db.close();
}

/** Камера телефона пробы: QR-код с терминала или выбранный в списке. */
export class TryCamera {
	private canvas = document.createElement('canvas');
	private timer: ReturnType<typeof setInterval> | undefined;
	private streams: MediaStream[] = [];
	private drawn: string | undefined;
	/** Код, который показали камере, и до какого времени. */
	private shown = {code: '', until: 0};

	constructor(private onTerminal: () => string) {
		this.canvas.width = this.canvas.height = 320;
	}

	private get on() {
		return this.streams.some(s => s.getTracks().some(t => t.readyState === 'live'));
	}

	show(code: string) {
		this.shown = {code, until: Date.now() + 6000};
	}

	open = async () => {
		const stream = this.canvas.captureStream(10);

		this.streams = [...this.streams.filter(s => s.active), stream];
		this.drawn = undefined;
		this.timer = this.timer ?? setInterval(() => this.draw(), 120);
		this.draw();
		return stream;
	};

	close() {
		clearInterval(this.timer);
		this.timer = undefined;
		this.streams.forEach(s => s.getTracks().forEach(t => t.stop()));
		this.streams = [];
	}

	private draw() {
		if (!this.on) {
			clearInterval(this.timer);
			this.timer = undefined;
			return;
		}

		const code = this.shown.until > Date.now() ? this.shown.code : this.onTerminal();
		const g = this.canvas.getContext('2d')!;
		const size = this.canvas.width;

		// Без перерисовки у потока нет новых кадров — точка в углу меняется всегда.
		if (code !== this.drawn) {
			this.drawn = code;
			g.fillStyle = code ? '#fff' : '#101820';
			g.fillRect(0, 0, size, size);
			if (code) {
				const cells = qrMatrix(code);
				const cell = Math.floor(size / (cells.length + 8));
				const from = Math.floor((size - cell * cells.length) / 2);

				g.fillStyle = '#000';
				cells.forEach((row, y) => row.forEach((on, x) => on && g.fillRect(from + x * cell, from + y * cell, cell, cell)));
			} else {
				g.fillStyle = '#7f96a8';
				g.font = '16px sans-serif';
				g.textAlign = 'center';
				g.fillText('Камера смотрит на терминал:', size / 2, size / 2 - 12);
				g.fillText('QR-кода на нём сейчас нет', size / 2, size / 2 + 12);
			}
		}
		g.fillStyle = Date.now() % 240 < 120 ? '#888' : '#999';
		g.fillRect(0, 0, 3, 3);
	}
}
