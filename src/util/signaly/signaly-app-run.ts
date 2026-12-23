// «Twine СИГНАЛЫ 2», экспресс Т24 (06, 434, 888; Т74-24 а, Т74-30 а): «Карта занятости» и «Прогнать главу» — виртуальные игроки
// проходят главу по минутам. Что открыто, кому назначено, что по сроку — решает логика самого приложения (public/signaly-app/logic.js,
// тот же SG, что в телефоне); здесь — только маленький центр (правила, очередь, переменные) и поведение игрока: прочитать сюжетный
// файл → сделать задание → когда свободен, найти следующий код или дождаться события терминала. Без случайностей: один и тот же пакет —
// один и тот же прогон.

import type {AppGame} from './signaly-app';

/** Логика приложения (SG из signaly-app). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AppLogic = Record<string, any>;

export interface RunOptions {
	/** Главу прогнать до этой включительно (прежние — тоже: от них зависит, что открыто). */
	chapter: number;
	/** Минут на задание, у которого своё «занимает минут» не задано. */
	taskMin: number;
	/** Знаков в минуту при чтении. */
	readSpeed: number;
	/** Раз во сколько минут свободный игрок находит следующий код (0 — не находит). */
	findEvery: number;
	/** Сколько минут длится глава, у которой предела нет. */
	length: number;
}

export const runDefaults = {taskMin: 8, readSpeed: 680, findEvery: 10, length: 240};

export type RunKind = 'file' | 'task' | 'find';

/** Занятие персонажа: минуты от начала главы. */
export interface RunStep {
	acc: string;
	from: number;
	to: number;
	kind: RunKind;
	id: string;
	title: string;
}

/** Общее событие: авария, отсчёт, голосование, уведомление всем. */
export interface RunEvent {
	at: number;
	title: string;
}

export interface RunPerson {
	acc: string;
	/** Занятых минут всего. */
	busy: number;
	files: number;
	tasks: number;
	/** Минута, с которой у персонажа больше нет дел главы; −1 — к концу главы дела остались. */
	freeAt: number;
	/** Окна от 30 минут без файла, задания и общего события (до freeAt). */
	empty: Array<[number, number]>;
	/** Самая длинная очередь: сколько минут чтения и заданий накопилось и когда. */
	queue: {at: number; min: number};
	/** Дела, оставшиеся к концу главы. */
	left: string[];
}

export interface ChapterRun {
	chapter: number;
	name: string;
	length: number;
	steps: RunStep[];
	events: RunEvent[];
	people: RunPerson[];
	/** Файлы главы, не дошедшие до тех, кому назначены: название и персонажи. */
	lost: Array<{title: string; who: string[]}>;
	/** Файлы и задания, которые открыл только срок «не позже». */
	late: Array<{title: string; at: number; kind: 'file' | 'task'}>;
	/** Задания, которые так и не открылись, не нашли исполнителя или не выполнены. */
	undone: Array<{title: string; why: 'closed' | 'nobody' | 'time'}>;
	/** Задания, закрытые заглушкой. */
	stubs: string[];
	/** События, которых никто в пакете не посылает: в прогоне их «присылает терминал». */
	outer: string[];
	/** Коды главы, до которых никто не дошёл. */
	codesLeft: string[];
	/** Правила, которых прогон не проигрывает. */
	skipped: string[];
}

interface Phone {
	id: string;
	unlocked: string[];
	apps: string[];
	read: Record<string, 1>;
	seen: Record<string, 1>;
	got: Record<string, 1>;
	/** Чем занят. */
	now: (RunStep & {left: number; key: string}) | null;
	/** Сколько минут уже вложил в задание. */
	spent: Record<string, number>;
	findAt: number;
	idleSince: number;
	freeAt: number;
	queue: {at: number; min: number};
}

const minute = 60000;
const list = (x: unknown): AppGame[] => (Array.isArray(x) ? x : []);

/** События, которые посылает сам пакет (действия «событие», ответы на запрос, «выполнено по событию» — игрок его и вызывает). */
export function ownEvents(game: AppGame): Set<string> {
	const out = new Set<string>();
	const walk = (x: unknown) => {
		if (Array.isArray(x)) {
			x.forEach(walk);
		} else if (x && typeof x === 'object') {
			const o = x as AppGame;

			if (o.type === 'event' && o.name) {
				out.add(String(o.name));
			}
			Object.keys(o).forEach(k => {
				if (/^ev[A-Z]/.test(k) && typeof o[k] === 'string' && o[k]) {
					out.add(o[k]);
				}
				walk(o[k]);
			});
		}
	};

	['codes', 'tasks', 'rules', 'blocks', 'apps', 'games', 'rooms', 'deps', 'glitches', 'notices'].forEach(k => walk(game[k]));
	list(game.tasks).forEach(t => t.doneEvent && out.add(String(t.doneEvent)));
	return out;
}

const plainText = (x: unknown) =>
	String(x ?? '')
		.replace(/\[\[[^\]]*\]\]|<[^>]*>|\{\{[^}]*\}\}/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

/** Минут на чтение файла: по тексту, но не меньше «прочитано через» файла. */
export function readMinutes(b: AppGame, readSpeed: number): number {
	return Math.max(1, Math.round(Math.max(plainText(b.text).length / Math.max(1, readSpeed), (Number(b.readSec) || 0) / 60)));
}

/** Минут на задание: своё «занимает минут» или общее. */
export const taskMinutes = (t: AppGame, taskMin: number) => Math.max(1, Math.round(Number(t.takes) > 0 ? Number(t.takes) : taskMin));

/** Прогон глав 1…chapter; отдаёт все, нужная — последняя. */
export function runChapters(SG: AppLogic, source: AppGame, options: Partial<RunOptions> & {chapter: number}): ChapterRun[] {
	const o: RunOptions = {...runDefaults, ...options};
	const game: AppGame = SG.normalize(JSON.parse(JSON.stringify(source)));
	const tasks = list(game.tasks);
	const blocks = list(game.blocks);
	// Тестер не играет: без него и прогон — как в игре (все — тестеры: пробный пакет, играют все).
	const players = list(game.accounts).filter(a => !a.tester);
	const accounts = players.length ? players : list(game.accounts);
	const chapters = list(game.chapters);

	game.accounts = accounts;

	const st: Record<string, any> = {}; // eslint-disable-line @typescript-eslint/no-explicit-any
	const vars: Record<string, unknown> = {};
	const rules = list(SG.centerRules(game));
	const ruleWas: Record<string, boolean> = {};
	const phones: Phone[] = accounts.map(a => ({
		id: String(a.id),
		unlocked: [],
		apps: [],
		read: {},
		seen: {},
		got: {},
		now: null,
		spent: {},
		findAt: 0,
		idleSince: -1,
		freeAt: -1,
		queue: {at: 0, min: 0}
	}));
	const own = ownEvents(game);
	const used = new Set<string>();
	const out: ChapterRun[] = [];
	let queue: Array<{at: number; msg: AppGame; cause: string}> = [];
	let now = 0;
	let start = 0;
	let ch = 1;
	let run: ChapterRun = undefined as unknown as ChapterRun;
	let lateFiles: Record<string, number> = {};
	let depth = 0;
	const at = () => Math.round((now - start) / minute);
	const title = (x: AppGame) => String(x.title || x.name || x.id);
	const stateOf = (p: Phone) => ({account: p.id, chapter: ch, unlocked: p.unlocked, received: [], vars});
	const event = (text: unknown) => {
		const name = plainText(text);

		if (name && !run.events.some(e => e.at === at() && e.title === name)) {
			run.events.push({at: at(), title: name});
		}
	};
	const fill = (value: unknown) =>
		value === undefined ? undefined : JSON.parse(JSON.stringify(value).replace(/"\{\{now(?:\+(\d+))?\}\}"/g, (_, ms) => String(now + (Number(ms) || 0))));

	/* ----- центр ----- */

	function inChapter(r: AppGame) {
		return !list(r.chapters).length || list(r.chapters).map(Number).includes(ch);
	}

	function fire(r: AppGame) {
		list(r.emit).forEach(msg => send(msg, String(r.id)));
	}

	function test(r: AppGame, value: unknown) {
		const a = Number(value);
		const b = Number(r.test.value);
		const numeric = value !== '' && value !== null && typeof value !== 'boolean' && isFinite(a) && isFinite(b);

		switch (r.test.op) {
			case '>=':
				return numeric && a >= b;
			case '<=':
				return numeric && a <= b;
			case '>':
				return numeric && a > b;
			case '<':
				return numeric && a < b;
			case '!=':
				return numeric ? a !== b : value !== r.test.value;
			default:
				return numeric ? a === b : value === r.test.value;
		}
	}

	function fireEvent(name: string) {
		rules.filter(r => r.on === 'event' && r.event === name && inChapter(r)).forEach(fire);
	}

	function setKey(key: string, value: unknown) {
		const before = st[key];

		st[key] = value;
		if (key.startsWith('var:')) {
			vars[key.slice(4)] = value;
		}
		rules
			.filter(r => r.on === 'state' && r.key === key)
			.forEach(r => {
				if (r.test) {
					const was = ruleWas[r.id] ?? test(r, before === undefined ? r.init : before);
					const is = test(r, value);

					ruleWas[r.id] = is;
					if (is && !was && inChapter(r)) {
						fire(r);
					}
				} else if ((value as AppGame | null)?.n === r.n) {
					fire(r);
				}
			});
		if (key === 'alarm' || key === 'vote' || key === 'countdown') {
			const v = value as AppGame | null;

			if (v?.on) {
				event(v.title || (key === 'alarm' ? 'Авария' : key === 'vote' ? 'Голосование' : 'Отсчёт'));
			}
		}
		if (key === 'duelreq' || (key === 'speech' && value)) {
			event(key === 'speech' ? title(list(game.speeches).find(s => s.id === (value as AppGame).id) ?? {id: 'Речь'}) : 'Потасовка');
		}
	}

	/** Сообщение центру: сразу или в очередь. cause — какое правило его послало. */
	function send(msg: AppGame, cause: string) {
		if (Number(msg.delay) > 0) {
			queue.push({at: now + Number(msg.delay), msg: {...msg, delay: 0}, cause});
			return;
		}
		if (depth > 40) {
			return; // круг из правил — его ищет «Проверка»
		}
		depth++;
		if (msg.t === 'set') {
			const key = String(msg.key);

			if (msg.add !== undefined) {
				const [name, acc = ''] = key.replace(/^var:/, '').split('@');
				const sum = (Number(vars[key.slice(4)] ?? msg.base) || 0) + (Number(msg.add) || 0);

				setKey(key, SG.clampVar(game, name, sum, acc).value);
			} else if (key !== 'chapter') {
				setKey(key, fill(msg.value));
			} else {
				event('Правило переводит главу');
			}
		} else if (msg.t === 'msg') {
			const to = list(msg.to).map(String);

			if (msg.kind === 'event') {
				fireEvent(String(msg.body?.name ?? ''));
			} else {
				const all = to.includes('all');

				if (all && msg.kind === 'notify') {
					event(msg.body?.title || msg.body?.text);
				}
				phones.filter(p => all || to.includes(`acc:${p.id}`)).forEach(p => phone(p, String(msg.kind), msg.body ?? {}, cause));
			}
		}
		depth--;
	}

	/* ----- телефон ----- */

	function phone(p: Phone, kind: string, body: AppGame, cause: string) {
		if (kind === 'open') {
			list(body.blocks)
				.map(String)
				.filter(id => !p.unlocked.includes(id))
				.forEach(id => {
					p.unlocked.push(id);
					if (cause === `bkm-${id}` && !p.read[id]) {
						lateFiles[id] = lateFiles[id] ?? at();
					}
				});
		} else if (kind === 'app' && body.id) {
			p.apps.push(String(body.id));
		} else if (kind === 'task') {
			const t = tasks.find(x => x.id === body.id);

			if (t && ['now', 'offer'].includes(SG.taskStatus(game, t, p.id, st, ch))) {
				complete(t, SG.taskKey(t.id, t.mode === 'each' ? p.id : ''), p.id, '');
			}
		}
	}

	function act(p: Phone, actions: AppGame[], cause = '') {
		if (!actions.length) {
			return;
		}

		const x = SG.expandActions(game, actions, {self: p.id, now, vars, hit: null, chapter: ch, rooms: {}});

		list(x.local).forEach(a => phone(p, String(a.kind), a.body ?? {}, cause));
		list(x.net).forEach(m => send(m, cause));
	}

	const phoneOf = (acc: string) => phones.find(p => p.id === acc);

	/** Задание закрыто; награда — тому, кто выполнил, и «всем участникам». */
	function complete(t: AppGame, key: string, acc: string, by: string, how = 'done') {
		if (st[key]?.st === 'done' || st[key]?.st === 'drop') {
			return;
		}
		setKey(key, {st: how, acc, at: now, by});
		if (by === 'stub') {
			run.stubs.push(title(t));
		}
		phones.forEach(p => {
			if (p.now?.key === key) {
				p.now.to = at();
				p.now = null;
			}
		});
		if (how !== 'done') {
			return;
		}

		const doer = phoneOf(acc);

		if (doer) {
			act(doer, SG.taskReward(t, false, 0));
			list(SG.taskParts(game, t, st))
				.map(String)
				.filter(id => id !== acc)
				.forEach(id => phoneOf(id) && act(phoneOf(id)!, SG.taskReward(t, true, 0)));

			const share = SG.taskShare(game, t, st, key, vars, () => 0);
			const parts: Record<string, number[]> = share?.acts ?? share ?? {};

			Object.keys(parts).forEach(id => {
				const who = phoneOf(id);

				if (who && Array.isArray(parts[id])) {
					act(who, parts[id].map(i => list(t.actions)[i]).filter(Boolean));
				}
			});
		}
		if (t.doneEvent) {
			fireEvent(String(t.doneEvent));
		}
	}

	function applyKeys(keys: Record<string, AppGame>) {
		const all = Object.keys(keys);

		all.forEach(key => {
			const v = keys[key];
			const t = tasks.find(x => x.id === key.replace(/^task:/, '').replace(/@.*$/, ''));

			if (t) {
				complete(t, key, String(v.acc || ''), String(v.by || ''), String(v.st));
			}
		});
		return all.length > 0;
	}

	/** То, что приложение делает само: заглушки, снятое, назначение исполнителей, снимок перекоса. */
	function system() {
		for (let i = 0; i < 5; i++) {
			let more = applyKeys(SG.taskStubKeys(game, st));

			more = applyKeys(SG.taskDropKeys(game, st)) || more;
			tasks.forEach(t => {
				if (!SG.taskIn(t, ch) || st[SG.taskKey(t.id)]) {
					return;
				}
				if (t.low && !st[`taskskew:${t.id}`] && SG.taskIsOpen(game, t, st, '')) {
					const inf = SG.taskInfluence(game, st, ch);

					setKey(`taskskew:${t.id}`, {on: !!inf.skew, low: inf.skew ? inf.bottom.slice() : [], at: now});
				}
				if (t.mode === 'one' && !SG.taskAssignees(game, t, st).length && SG.taskIsOpen(game, t, st, '')) {
					const pick = list(SG.taskChoice(game, t, st, ch, false, null)).slice(0, t.picks);

					if (pick.length) {
						setKey(`taskasg:${t.id}`, {at: now, by: 'auto', acc: pick[0], ...(pick.length > 1 ? {accs: pick} : {})});
						more = true;
					}
				}
			});
			if (!more) {
				break;
			}
		}

		const skew = SG.taskSkewKeys(game, st, ch);

		Object.keys(skew).forEach(k => st[k] !== skew[k] && setKey(k, skew[k]));
	}

	const readable = (b: AppGame) => !!b.story || !!plainText(b.text);
	const freshFiles = (p: Phone) =>
		list(SG.visibleBlocks(game, stateOf(p))).filter(b => !p.read[b.id] && readable(b) && (b.story || !b.start) && String(b.chapter) !== '0');
	const openTasks = (p: Phone) =>
		tasks.filter(t => {
			const k = SG.taskStatus(game, t, p.id, st, ch);

			return (k === 'now' || k === 'offer') && !(t.mode === 'team' && (p.spent[t.id] ?? 0) >= taskMinutes(t, o.taskMin));
		});

	/* ----- находки: коды главы и события терминала ----- */

	function findsOf(): Array<{id: string; code?: AppGame; event?: string}> {
		const codes = list(game.codes).filter(
			c =>
				!used.has(c.id) &&
				(Number(c.chapter) || 1) <= ch &&
				String(c.code ?? '') &&
				(list(c.opens).length || list(c.actions).length || list(c.buttons).length || list(c.variants).some(v => list(v.opens).length))
		);
		const events = [
			...list(game.rules).filter(r => r.on === 'event' && r.event && inChapter(r)).map(r => String(r.event)),
			...tasks.filter(t => t.open === 'event' && t.openEvent && SG.taskIn(t, ch)).map(t => String(t.openEvent))
		].filter((name, i, all) => !own.has(name) && all.indexOf(name) === i && !used.has(`event:${name}`));

		// сначала то, от чего зависят задания и файлы этой главы
		return [...events.map(name => ({id: `event:${name}`, event: name})), ...codes.map(code => ({id: String(code.id), code}))];
	}

	function tryCode(p: Phone, code: AppGame): (() => void) | undefined {
		const state = stateOf(p);
		const tools = list(SG.appsFor(game, p.id, ch, p.apps)).map(a => a.id);

		if (code.app && !tools.includes(code.app)) {
			return undefined;
		}

		const r = SG.resolveCode(game, state, code.code, code.app);

		if (r.kind !== 'code' || r.code.id !== code.id || !r.ok) {
			return undefined;
		}
		return () => {
			const done = SG.codeOutcome(game, state, r, 1, null);
			const steps = list(list(code.buttons)[0]?.steps).filter(s => SG.allowed(list(s.who), p.id) && (Number(s.chapter) || 1) <= ch);

			phone(p, 'open', {blocks: [...list(done.blocks).map(b => b.id), ...steps.flatMap(s => list(s.opens))]}, 'code');
			act(p, [...list(done.actions), ...steps.flatMap(s => list(s.actions))]);
		};
	}

	/* ----- минута игрока ----- */

	function step(p: Phone) {
		if (p.now) {
			p.now.left--;
			p.spent[p.now.id] = (p.spent[p.now.id] ?? 0) + 1;
			if (p.now.left > 0) {
				return;
			}

			const done = p.now;

			done.to = at();
			p.now = null;
			if (done.kind === 'file') {
				const b = blocks.find(x => x.id === done.id)!;

				p.read[b.id] = 1;
				act(p, list(b.readActions));
			} else if (done.kind === 'task') {
				const t = tasks.find(x => x.id === done.id)!;
				const parts = t.mode === 'team' ? list(SG.taskParts(game, t, st)).map(String) : [p.id];

				// «вместе» — когда своё сделали все участники
				if (parts.every(id => (phoneOf(id)?.spent[t.id] ?? 0) >= taskMinutes(t, o.taskMin))) {
					complete(t, done.key, p.id, '');
				}
			}
			system();
		}

		const files = freshFiles(p);
		const todo = openTasks(p);

		files.forEach(b => {
			p.seen[b.id] = 1;
		});
		todo.forEach(t => {
			if (!p.got[t.id]) {
				p.got[t.id] = 1;
				act(p, list(t.getActions));
			}
		});

		const wait = files.reduce((n, b) => n + readMinutes(b, o.readSpeed), 0) + todo.reduce((n, t) => n + Math.max(1, taskMinutes(t, o.taskMin) - (p.spent[t.id] ?? 0)), 0);

		if (wait > p.queue.min) {
			p.queue = {at: at(), min: wait};
		}

		const begin = (kind: RunKind, x: AppGame, mins: number, key = '') => {
			const s: RunStep & {left: number; key: string} = {acc: p.id, from: at(), to: at() + mins, kind, id: String(x.id), title: title(x), left: mins, key};

			p.now = s;
			p.idleSince = -1;
			run.steps.push(s);
		};

		if (files.length) {
			// сначала сюжетные, в порядке пакета
			const b = files.find(x => x.story) ?? files[0];

			begin('file', b, readMinutes(b, o.readSpeed));
			return;
		}
		if (todo.length) {
			const t = todo[0];

			if (SG.taskStatus(game, t, p.id, st, ch) === 'offer') {
				setKey(`taskans:${t.id}@${p.id}`, {ok: true, at: now});
			}
			begin('task', t, Math.max(1, taskMinutes(t, o.taskMin) - (p.spent[t.id] ?? 0)), SG.taskKey(t.id, t.mode === 'each' ? p.id : ''));
			return;
		}
		if (p.idleSince < 0) {
			p.idleSince = now;
		}
		if (!st[`idle:${p.id}`] || st[`idle:${p.id}`].ch !== ch) {
			const clear = !list(SG.dayTasks(game, st, ch, p.id)).length && !list(SG.dayFiles(game, stateOf(p), p.read)).length;

			if (clear && now - p.idleSince >= (Number(SG.infCfg(game).idle) || 0) * minute) {
				setKey(`idle:${p.id}`, {ch, at: now});
			}
		}
		if (o.findEvery > 0 && now >= p.findAt) {
			for (const f of findsOf()) {
				const go = f.event ? () => fireEvent(f.event!) : tryCode(p, f.code!);

				if (go) {
					used.add(f.id);
					p.findAt = now + o.findEvery * minute;
					run.steps.push({acc: p.id, from: at(), to: at() + 1, kind: 'find', id: f.id, title: f.event ?? String(f.code!.where || f.code!.comment || f.code!.code)});
					go();
					// событие терминала может открыть задание: его «открыть по событию» — ключом
					tasks
						.filter(t => f.event && t.open === 'event' && t.openEvent === f.event && !st[`taskopen:${t.id}`])
						.forEach(t => setKey(`taskopen:${t.id}`, {at: now}));
					system();
					break;
				}
			}
		}
	}

	/* ----- главы ----- */

	const last = Math.max(1, Math.min(o.chapter, chapters.length || 1));

	rules.filter(r => r.on === 'init').forEach(r => setKey(String(r.key), r.value));
	for (ch = 1; ch <= last; ch++) {
		const flow = SG.chapterFlow(game, ch);
		const length = Number(flow.limit) > 0 ? Number(flow.limit) : o.length;

		start = now;
		lateFiles = {};
		run = {
			chapter: ch,
			name: String(chapters[ch - 1]?.name || ''),
			length,
			steps: [],
			events: [],
			people: [],
			lost: [],
			late: [],
			undone: [],
			stubs: [],
			outer: [],
			codesLeft: [],
			skipped: list(game.rules)
				.filter(r => (r.win || !['event', 'chapter', 'every', 'var', 'skew', 'dayend', 'interend', 'limit'].includes(String(r.on))) && inChapter(r))
				.map(title)
		};
		run.outer = findsOf().flatMap(f => (f.event ? [f.event] : []));
		phones.forEach(p => {
			p.now = null;
			p.findAt = start + o.findEvery * minute;
			p.idleSince = -1;
			p.queue = {at: 0, min: 0};
		});
		setKey('chapter', {n: ch, at: now});
		if (ch > 1) {
			applyKeys(SG.taskEndKeys(game, st, ch));
		}
		for (let m = 0; m < length; m++) {
			now = start + m * minute;

			const due = queue.filter(q => q.at <= now);

			queue = queue.filter(q => q.at > now);
			due.forEach(q => send(q.msg, q.cause));
			if (m > 0) {
				rules.filter(r => r.on === 'every' && inChapter(r) && m % Math.max(1, Math.round(Number(r.every) / minute)) === 0).forEach(fire);
			}
			system();
			phones.forEach(step);
		}
		now = start + length * minute;
		finish(length);
		phones.forEach(p => setKey(`dayend:${p.id}`, {ch, at: now}));
		setKey(`daydone:${ch}`, true);
		out.push(run);
		now += minute;
	}
	return out;

	/* ----- итог главы ----- */

	function finish(length: number) {
		run.steps.forEach(s => {
			s.to = Math.min(s.to, length);
		});
		run.people = phones.map(p => {
			const mine = run.steps.filter(s => s.acc === p.id && s.kind !== 'find');
			const left = [...list(SG.dayFiles(game, stateOf(p), p.read)), ...list(SG.dayTasks(game, st, ch, p.id))].map(title);
			const end = mine.reduce((n, s) => Math.max(n, s.to), 0);
			const freeAt = left.length ? -1 : end;
			const marks = [...mine.map(s => [s.from, s.to]), ...run.events.map(e => [e.at, e.at])].sort((a, b) => a[0] - b[0]);
			const empty: Array<[number, number]> = [];
			let from = 0;

			[...marks.filter(x => x[0] < (left.length ? length : end)), ...(left.length ? [[length, length]] : [])].forEach(([a, b]) => {
				if (a - from >= 30) {
					empty.push([from, a]);
				}
				from = Math.max(from, b);
			});
			return {
				acc: p.id,
				busy: mine.reduce((n, s) => n + s.to - s.from, 0),
				files: mine.filter(s => s.kind === 'file').length,
				tasks: new Set(mine.filter(s => s.kind === 'task').map(s => s.id)).size,
				freeAt,
				empty,
				queue: p.queue,
				left
			};
		});
		blocks
			.filter(b => b.story && String(b.chapter) !== '0' && (Number(b.chapter) || 1) === ch && !b.garble)
			.forEach(b => {
				const pair = SG.mPair(game, b);
				const who = list(list(b.who).length ? b.who : pair?.who).map(String);
				const has = (p: Phone) => list(SG.visibleBlocks(game, stateOf(p))).some(x => x.id === b.id);
				const without = phones.filter(p => (!who.length || who.includes(p.id)) && !has(p)).map(p => p.id);

				// «Кому» пусто — находка: достаточно, что она попала хоть к кому-то
				if (who.length ? without.length : without.length === phones.length) {
					run.lost.push({title: title(b), who: who.length ? without : []});
				}
				if (lateFiles[b.id] !== undefined) {
					run.late.push({title: title(b), at: lateFiles[b.id], kind: 'file'});
				}
			});
		tasks
			.filter(t => SG.taskIn(t, ch))
			.forEach(t => {
				const opened = st[`taskopen:${t.id}`];
				const keys: string[] = t.mode === 'each' ? list(SG.taskCands(game, t)).map(id => SG.taskKey(t.id, String(id))) : [SG.taskKey(t.id)];

				if (opened?.late && opened.at >= start && (t.open || list(t.after).length)) {
					run.late.push({title: title(t), at: Math.round((opened.at - start) / minute), kind: 'task'});
				}
				if (keys.some(k => !st[k])) {
					const open = phones.some(p => SG.taskIsOpen(game, t, st, p.id));

					run.undone.push({title: title(t), why: !open ? 'closed' : t.mode === 'one' && !SG.taskAssignees(game, t, st).length ? 'nobody' : 'time'});
				}
			});
		run.late.sort((a, b) => a.at - b.at);
		run.codesLeft = findsOf().flatMap(f => (f.code && (Number(f.code.chapter) || 1) === ch ? [String(f.code.where || f.code.comment || f.code.code)] : []));
	}
}

/** Клетка карты: что началось и сколько минут занято. */
export interface MapCell {
	busy: number;
	items: Array<{kind: RunKind; title: string}>;
}

export const mapStep = 15;

/** Карта занятости: персонаж × 15 минут; последняя строка — общие события. */
export function busyMap(run: ChapterRun): {times: string[]; rows: Array<{acc: string; cells: MapCell[]}>; events: string[][]} {
	const n = Math.ceil(run.length / mapStep);
	const cols = Array.from({length: n}, (_, i) => i * mapStep);

	return {
		times: cols.map(clock),
		rows: run.people.map(p => ({
			acc: p.acc,
			cells: cols.map(from => {
				const mine = run.steps.filter(s => s.acc === p.acc);

				return {
					busy: mine.filter(s => s.kind !== 'find').reduce((sum, s) => sum + Math.max(0, Math.min(s.to, from + mapStep) - Math.max(s.from, from)), 0),
					items: mine.filter(s => s.from >= from && s.from < from + mapStep).map(s => ({kind: s.kind, title: s.title}))
				};
			})
		})),
		events: cols.map(from => run.events.filter(e => e.at >= from && e.at < from + mapStep).map(e => e.title))
	};
}

/** 95 → «1:35». */
export const clock = (min: number) => `${Math.floor(min / 60)}:${String(Math.round(min) % 60).padStart(2, '0')}`;
