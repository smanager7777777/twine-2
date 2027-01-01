// «Twine СИГНАЛЫ 2», экспресс Т24 (06, 434, 888; Т74-24 а, Т74-30 а): «Карта занятости» и «Прогнать главу» — виртуальные игроки
// проходят главу по минутам. Что открыто, кому назначено, что по сроку — решает логика самого приложения (public/signaly-app/logic.js,
// тот же SG, что в телефоне); здесь — только маленький центр (правила, очередь, переменные) и поведение игрока: прочитать сюжетный
// файл → сделать задание → когда свободен, найти следующий код или дождаться события терминала. Без случайностей: один и тот же пакет —
// один и тот же прогон.
// Экспресс Т29 (просьба Н10): сделанное задание даёт всё, что даёт его настоящее выполнение, — виртуальный игрок сканирует тот код,
// выигрывает ту мини-игру или выполняет условие того правила, которым задание закрывается (закрыло правило — награда тоже приходит);
// события терминала — по списку автора (game.termPlan), а не по одному раз в 10 минут; общие сцены списка — занятое время.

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
	/** Во сколько раз задания в жизни дольше указанного (Т29; claude/27, раздел 0 — в 1,5–2 раза). */
	slow: number;
	/** КН-11: прогон на настоящих терминале и телефоне идёт по следам этого — что было к началу главы и кто что сделал. */
	onStart?: (chapter: number, start: RunStart) => void;
	onAct?: (act: RunAct) => void;
}

/** Состояние игры к началу главы. */
export interface RunStart {
	/** Минута «сейчас» прогона, мс: от неё считаются времена в st. */
	now: number;
	/** Ключи центра: переменные, задания, отсеки. */
	st: Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
	/** Какие события уже были и сколько раз. */
	heard: Record<string, number>;
	phones: Array<{apps: string[]; id: string; read: string[]; unlocked: string[]}>;
}

/** Чем закрыто задание: код, действия (победа в мини-игре, условие правила), событие, величина. */
export interface RunWay {
	actions?: AppGame[];
	code?: AppGame;
	event?: string;
	set?: {key: string; value: unknown};
}

/** Одно дело прогона, по порядку. at — минута главы. */
export type RunAct =
	| {at: number; kind: 'begin' | 'end'; acc: string; step: RunStep; code?: AppGame; way?: RunWay}
	/** Что телефон acc сказал центру ('' — сделает любой телефон в сети). */
	| {at: number; kind: 'send'; acc: string; msg: AppGame}
	/** Событие терминала по списку автора. */
	| {at: number; kind: 'plan'; row: PlanRow};

export const runDefaults = {taskMin: 8, slow: 1, readSpeed: 680, findEvery: 10, length: 240};

/**
 * Т29: строка списка «Терминал и общие сцены» (game.termPlan; телефоны не читают): в главе ch через min минут после after
 * (событие; пусто — начало главы) терминал шлёт event; takes — сколько минут заняты who (пусто — все) у терминала.
 */
export interface PlanRow {
	ch: number;
	after: string;
	min: number;
	event: string;
	title: string;
	takes: number;
	who: string[];
}

export const planRow = (x: AppGame): PlanRow => ({
	ch: Math.max(1, Math.round(Number(x?.ch) || 1)),
	after: String(x?.after ?? '').trim(),
	min: Math.max(0, Number(x?.min) || 0),
	event: String(x?.event ?? '').trim(),
	title: String(x?.title ?? ''),
	takes: Math.max(0, Number(x?.takes) || 0),
	who: (Array.isArray(x?.who) ? x.who : []).map(String)
});

/** Сверка-2: «Во сколько раз задания дольше» этой игры — хранится рядом со списком (game.termSlow; телефоны не читают); нет — 1. */
export const slowOf = (game: AppGame): number => (Number(game.termSlow) >= 1 ? Math.min(10, Number(game.termSlow)) : runDefaults.slow);

export const planOf = (game: AppGame): PlanRow[] => (Array.isArray(game.termPlan) ? game.termPlan : []).filter((x: unknown) => x && typeof x === 'object').map(planRow);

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

/** Перемена света: с какой минуты и что — словами. */
export interface RunLight {
	at: number;
	title: string;
	flash?: boolean;
}

/** Общее событие: авария, отсчёт, голосование, уведомление всем. */
export interface RunEvent {
	at: number;
	title: string;
	/** Т29: общая сцена списка — до какой минуты и кто занят (пусто — все). */
	to?: number;
	who?: string[];
}

export interface RunPerson {
	acc: string;
	/** Занятых минут всего. */
	busy: number;
	/** Т29: занятых минут вместе с общими сценами. */
	all: number;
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
	lost: Array<{id?: string; title: string; who: string[]}>;
	/** Файлы и задания, которые открыл только срок «не позже»; only — в пакете их ничто другое и не открывает (Т29: это план, а не сбой). */
	late: Array<{title: string; at: number; kind: 'file' | 'task'; only?: boolean}>;
	/** Задания, которые так и не открылись, не нашли исполнителя или не выполнены. */
	undone: Array<{id?: string; title: string; why: 'closed' | 'nobody' | 'time'}>;
	/** Задания, закрытые заглушкой. */
	stubs: string[];
	/** События, которых никто в пакете не посылает: в прогоне их «присылает терминал». */
	outer: string[];
	/** Т29: по какой минуте прогон прислал их сам (списка у главы нет). */
	outerAt: Record<string, number>;
	/** Т29: у главы есть список автора — прогон сам событий не придумывает, outer — каких в списке не хватает. */
	planned: boolean;
	/** Т29: строки списка, которые не случились: события «после чего» в прогоне не было. */
	planLeft: string[];
	/** Т29: необязательные задания, которые никто не открыл (пролог). */
	optional: string[];
	/** Коды главы, до которых никто не дошёл. */
	codesLeft: string[];
	/** Правила, которых прогон не проигрывает. */
	skipped: string[];
	/** С3-4: что центр в это время сообщает программе «Свет»: глава, что поверх неё; flash — короткое событие. Пусто — свет в пакете выключен. */
	light: RunLight[];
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
const codeTitle = (c: AppGame) => String(c.where || c.note || c.comment || c.code);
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

/**
 * Сверка-2: что шлют экраны терминала — всё в кавычках в командах обычных экранов (<<sg-net event "имя">>, winevent "имя" …). Событие
 * отсюда, которого нет в списке автора, — не забытое: кнопка мастера, проигрыш, запасной ход.
 */
export function screenEvents(passages: Array<{tags: string[]; text: string}>): Set<string> {
	const out = new Set<string>();

	passages
		.filter(p => !p.tags.some(t => /^(app-.*|sg-codes|script|stylesheet)$/.test(t)))
		.forEach(p => {
			// длина не ограничена: пропущенная длинная строка сбила бы пары кавычек до конца строки
			[/"([^"\n]*)"/g, /'([^'\n]*)'/g].forEach(re => [...p.text.matchAll(re)].forEach(m => out.add(m[1].trim())));
		});
	return out;
}

/**
 * Т29: чем закрывают каждое задание — тем же обходом, что «Проверка» (SG.packWays), но с самими действиями: коды (мини-игра кода считается
 * выигранной), списки действий мини-игр, сбоев и сцен, правила. «Открыть» и «снять» — не выполнение; правило «через N минут главы» —
 * запасной срок, а не выполнение; прочитанный файл и награда другого задания закроют его сами.
 */
function closersOf(game: AppGame) {
	type Ways = {codes: AppGame[]; lists: AppGame[][]; rules: AppGame[]};
	const games = new Map(list(game.games).map(g => [String(g.id), g]));
	/** Все действия внутри x, с призами запущенных мини-игр. */
	const inside = (x: unknown, seen: string[] = []): AppGame[] => {
		if (Array.isArray(x)) {
			return x.flatMap(y => inside(y, seen));
		}
		if (!x || typeof x !== 'object') {
			return [];
		}

		const a = x as AppGame;
		const id = String(a.game ?? '');
		const prize = id && !seen.includes(id) && games.has(id) ? inside(games.get(id)!.okActions, [...seen, id]) : [];

		return [...(a.type ? [a] : []), ...prize, ...Object.values(a).flatMap(y => inside(y, seen))];
	};
	const all = new Map<string, Ways>();
	const byCode = new Map<string, AppGame[]>();
	const rules = list(game.rules).filter(r => !['chapter', 'every', 'dayend', 'interend'].includes(String(r.on)));
	const codeActs = list(game.codes).map(c => ({c, acts: inside(c)}));
	const others = [
		...[...games.values()].map(g => list(g.okActions)),
		...Object.keys(game)
			.filter(k => !['codes', 'games', 'rules', 'blocks', 'tasks', 'accounts', 'chapters', 'termPlan'].includes(k))
			.flatMap(k => {
				const found: AppGame[][] = [];
				const walk = (x: unknown) => {
					if (Array.isArray(x)) {
						if (x.some(a => a?.type === 'task')) {
							found.push(x);
						}
						x.forEach(walk);
					} else if (x && typeof x === 'object') {
						Object.values(x).forEach(walk);
					}
				};

				walk(game[k]);
				return found;
			})
	].map(l => ({l, acts: inside(l)}));

	list(game.tasks).forEach(t => {
		const isDone = (a: AppGame) => a.type === 'task' && a.task === t.id && a.op !== 'open' && a.op !== 'drop';
		const mine = rules
			.map(r => ({r, done: inside(r.actions).filter(isDone)}))
			.filter(x => x.done.length)
			.map(x => ({...x.r, accs: x.done.map(a => list(a.accs).map(String))}) as AppGame);
		const events = new Set([t.doneEvent, ...mine.filter(r => r.on === 'event').map(r => r.event)].filter(Boolean).map(String));
		const closes = (acts: AppGame[]) => acts.some(isDone) || acts.some(a => a.type === 'event' && events.has(String(a.name)));
		const feeds = (acts: AppGame[]) => acts.some(a => a.type === 'term' && mine.some(r => r.on === 'var' && r.var === a.name));
		const codes = codeActs.filter(x => closes(x.acts)).map(x => x.c);

		all.set(String(t.id), {codes, lists: others.filter(x => closes(x.acts)).map(x => x.l), rules: mine});
		codeActs.filter(x => codes.includes(x.c) || feeds(x.acts)).forEach(({c}) => byCode.set(String(c.id), [...(byCode.get(String(c.id)) ?? []), t]));
	});
	return {
		of: (t: AppGame): Ways => all.get(String(t.id)) ?? {codes: [], lists: [], rules: []},
		tasksOf: (code: string): AppGame[] => byCode.get(String(code)) ?? []
	};
}

/** Задания, которые открывает какое-нибудь действие «Задание → открыть». */
function openTasksOf(x: unknown): string[] {
	if (!x || typeof x !== 'object') {
		return [];
	}

	const a = x as AppGame;

	return [...(a.type === 'task' && a.op === 'open' ? [String(a.task)] : []), ...Object.values(a).flatMap(openTasksOf)];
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
	const minutes = (t: AppGame) => Math.max(1, Math.round(taskMinutes(t, o.taskMin) * (o.slow > 0 ? o.slow : 1)));

	game.accounts = accounts;
	// Т29: ремонт планшетов не проигрывается — файл из планшета приходит к своему сроку «починится сам».
	blocks.forEach(b => {
		if (b.tablet) {
			b.openMin = Math.max(Number(b.openMin) || 0, Number(b.tablet.at) || 0);
			b.tablet = null;
		}
	});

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
	const plan = planOf(game);
	const planned = (n: number) => plan.some(r => r.ch === n);
	const planDone = new Set<PlanRow>();
	const heard = new Set<string>();
	const heardAll: Record<string, number> = {};
	const closers = closersOf(game);
	// Чем, кроме срока, открываются файлы и задания
	const fileWays = SG.packWays({...game, blocks: blocks.map(b => ({...b, openMin: 0}))}).block;
	const opened = new Set(openTasksOf(game));
	const onlyTime = (t: AppGame) => t.open === 'manual' && !opened.has(String(t.id));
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
	const stateOf = (p: Phone) => ({account: p.id, chapter: ch, unlocked: p.unlocked, received: [], vars, rooms: SG.roomMap(game, st, ch)});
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

	/** Что телефон говорит центру — для прогона вживую. */
	/* ----- свет: считает то же, что центр (SG.lightNow) ----- */
	const lightRule = typeof SG.lightRule === 'function' ? SG.lightRule(game) : null;
	const lightNames: string[][] = lightRule ? SG.lightKeys(game) : [];
	const lightName = (key: string) => lightNames.find(x => x[0] === key)?.[1] ?? key;

	function light() {
		if (!lightRule) {
			return;
		}

		// Аварию снимают фразой или с пульта — прогон этого не делает: через три минуты считаем снятой.
		const v = SG.lightNow(lightRule, st.alarm?.on && now - (Number(st.alarm.at) || now) > 3 * minute ? {...st, alarm: null} : st, now);
		const over = list(v.on).map(String).map(lightName);
		const said = v.scene ? `${lightName(v.scene)} (показан рукой)` : lightName(v.chapter) + (over.length ? ` + ${over.join(', ')}` : '');
		const last = run.light.filter(x => !x.flash).pop();

		if (last?.title !== said) {
			run.light.push({at: at(), title: said});
		}
	}

	const say = (acc: string, msg: AppGame) => o.onAct?.({acc, at: at(), kind: 'send', msg});
	const sayEvent = (acc: string, name: string) => say(acc, {body: {name}, kind: 'event', t: 'msg', to: ['all']});

	function fireEvent(name: string) {
		heard.add(name);
		heardAll[name] = (heardAll[name] ?? 0) + 1;
		plan.filter(r => r.ch === ch && r.after === name).forEach(planLater);
		rules.filter(r => r.on === 'event' && r.event === name && inChapter(r)).forEach(fire);
	}

	/** Т29: строка списка автора — в очередь; случается один раз. */
	function planLater(r: PlanRow) {
		if (!planDone.has(r)) {
			planDone.add(r);
			send({t: 'plan', row: r, delay: r.min * minute}, 'plan');
		}
	}

	function setKey(key: string, value: unknown) {
		if (key.startsWith('light:') && (value as AppGame | null)?.ev) {
			run?.light.push({at: at(), flash: true, title: lightName(key.slice(6))});
			return;
		}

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
		if (msg.t === 'plan') {
			const r = msg.row as PlanRow;

			// не успело до конца своей главы — уже не случится
			if (r.ch === ch) {
				o.onAct?.({at: at(), kind: 'plan', row: r});
				if (r.takes > 0) {
					run.events.push({at: at(), title: r.title || r.event, to: at() + r.takes, who: r.who});
				} else {
					event(r.title);
				}
				if (r.event) {
					fireEvent(r.event);
				}
			}
		} else if (msg.t === 'set') {
			const key = String(msg.key);
			const t = key.startsWith('task:') && (msg.value as AppGame)?.st === 'done' ? taskOfKey(key) : undefined;

			if (t) {
				// Т29: закрыло правило центра — награду выдаёт телефон исполнителя, как в игре
				complete(t, key, String(msg.value.acc || SG.taskRewarder(game, t, st, key)), String(msg.value.by || 'rule'));
			} else if (msg.add !== undefined) {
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
		} else if (kind === 'game' && depth < 40) {
			// Т29: мини-игру виртуальный игрок выигрывает
			depth++;
			act(p, list(list(game.games).find(g => g.id === body.id)?.okActions), cause);
			depth--;
		} else if (kind === 'task') {
			const t = tasks.find(x => x.id === body.id);

			if (t && ['now', 'offer'].includes(SG.taskStatus(game, t, p.id, st, ch))) {
				complete(t, SG.taskKey(t.id, t.mode === 'each' ? p.id : ''), p.id, '');
			}
		}
	}

	/** own — только своё, на этом телефоне (остальным участникам «вместе»: общее уже послал тот, кто закончил). */
	function act(p: Phone, actions: AppGame[], cause = '', own = false) {
		if (!actions.length) {
			return;
		}

		const x = SG.expandActions(game, actions, {self: p.id, now, vars, hit: null, chapter: ch, rooms: SG.roomMap(game, st, ch)});

		list(x.local).forEach(a => phone(p, String(a.kind), a.body ?? {}, cause));
		if (!own) {
			list(x.net).forEach(m => {
				say(p.id, m);
				send(m, cause);
			});
		}
	}

	const taskOfKey = (key: string) => tasks.find(x => x.id === key.replace(/^task:/, '').replace(/@.*$/, ''));
	const closed = (key: string) => st[key]?.st === 'done' || st[key]?.st === 'drop';
	const phoneOf = (acc: string) => phones.find(p => p.id === acc);

	/** Задание закрыто; награда — тому, кто выполнил, и «всем участникам». */
	function complete(t: AppGame, key: string, acc: string, by: string, how = 'done') {
		if (closed(key)) {
			return;
		}
		if (!by) {
			say(acc, {key, t: 'set', value: {acc, at: now, by: 'phone', rw: true, st: how}});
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
	}

	/**
	 * Т29: игрок закончил задание — случается всё, что даёт его выполнение в игре: код, который его закрывает (со всем, что открывает
	 * и посылает), мини-игра, условие правила. Нечем — задание просто закрыто.
	 */
	function finishTask(p: Phone, t: AppGame, key: string, ended: (way: RunWay) => void) {
		const mates = t.mode === 'team' ? list(SG.taskParts(game, t, st)).map(id => phoneOf(String(id))!).filter(x => x && x !== p) : [];
		const ways = closers.of(t);
		const can = (c: AppGame) => SG.allowed(list(c.who), p.id) && (Number(c.chapter) || 1) <= ch;
		// Сначала — код, который сейчас сработает, не ждёт ещё и другого задания и никем не взят
		const cost = (c: AppGame) => (tryCode(p, c) ? 0 : 4) + (waits(c, t) ? 2 : 0) + (used.has(c.id) ? 1 : 0);
		const code = ways.codes
			.filter(can)
			.map(c => ({c, n: cost(c)}))
			.sort((a, b) => a.n - b.n)[0]?.c;

		const r = code || ways.lists.length ? undefined : ways.rules.find(x => inChapter(x) && (!x.acc || x.acc === p.id) && x.accs.every((l: string[]) => !l.length || l.includes(p.id)));
		let own: {key: string; value: unknown} | undefined;

		if (r?.on === 'var' && !r.win && ['', '=', '>=', '<=', '>', '<'].includes(String(r.op ?? ''))) {
			const name = String(r.var).replace(/^\$/, '');
			const personal = list(game.shared).find(v => v.name === name)?.personal;
			const n = Number(r.value);

			own = {key: `var:${name}${personal ? `@${p.id}` : ''}`, value: r.op === '>' ? n + 1 : r.op === '<' ? n - 1 : isFinite(n) && r.value !== '' ? n : r.value};
		}
		ended(code ? {code} : ways.lists.length ? {actions: ways.lists[0]} : r?.on === 'event' ? {event: String(r.event)} : own ? {set: own} : r ? {actions: list(r.actions)} : {});
		heard.clear();
		if (code) {
			used.add(code.id);
			(tryCode(p, code) ?? (() => {
				phone(p, 'open', {blocks: list(code.opens)}, 'code');
				act(p, list(code.actions));
			}))();
			mates.forEach(m => {
				phone(m, 'open', {blocks: list(code.opens)}, 'code');
				act(m, list(code.actions), '', true);
			});
		} else if (ways.lists.length) {
			act(p, ways.lists[0]);
			mates.forEach(m => act(m, ways.lists[0], '', true));
		} else {
			if (r?.on === 'event') {
				sayEvent(p.id, String(r.event));
				fireEvent(String(r.event));
			} else if (own) {
				say(p.id, {t: 'set', ...own});
				setKey(own.key, own.value);
			} else if (r) {
				act(p, list(r.actions));
			}
		}
		complete(t, key, p.id, '');
		if (t.doneEvent && !heard.has(String(t.doneEvent))) {
			sayEvent(p.id, String(t.doneEvent));
			fireEvent(String(t.doneEvent));
		}
	}

	function applyKeys(keys: Record<string, AppGame>) {
		const all = Object.keys(keys);

		all.forEach(key => {
			const v = keys[key];
			const t = taskOfKey(key);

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
						const asg = {at: now, by: 'auto', acc: pick[0], ...(pick.length > 1 ? {accs: pick} : {})};

						say('', {key: `taskasg:${t.id}`, t: 'set', value: asg});
						setKey(`taskasg:${t.id}`, asg);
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

			return (k === 'now' || k === 'offer') && !(t.mode === 'team' && (p.spent[t.id] ?? 0) >= minutes(t));
		});

	/* ----- находки: коды главы и события терминала ----- */

	const taskKeys = (t: AppGame): string[] => (t.mode === 'each' ? list(SG.taskCands(game, t)).map(id => SG.taskKey(t.id, String(id))) : [SG.taskKey(t.id)]);
	/** Код закрывает ещё не сделанное задание (кроме except). */
	const waits = (c: AppGame, except?: AppGame) => closers.tasksOf(c.id).some(t => t !== except && SG.taskIn(t, ch) && !taskKeys(t).every(closed));
	/** События, которых пакет сам не посылает и которых нет в списке автора. */
	const outerEvents = () =>
		[
			...list(game.rules).filter(r => r.on === 'event' && r.event && inChapter(r)).map(r => String(r.event)),
			...tasks.filter(t => t.open === 'event' && t.openEvent && SG.taskIn(t, ch)).map(t => String(t.openEvent))
		].filter((name, i, all) => !own.has(name) && all.indexOf(name) === i && !plan.some(r => r.event === name));

	function findsOf(): Array<{id: string; code?: AppGame; event?: string}> {
		const codes = list(game.codes).filter(
			c =>
				!used.has(c.id) &&
				(Number(c.chapter) || 1) <= ch &&
				// Т29: код, которым закрывают задание, ждёт этого задания — случайной находкой он не бывает
				!waits(c) &&
				String(c.code ?? '') &&
				(list(c.opens).length || list(c.actions).length || list(c.buttons).length || list(c.variants).some(v => list(v.opens).length))
		);
		// Т29: у главы есть список автора — событий терминала прогон не придумывает
		const events = planned(ch) ? [] : outerEvents().filter(name => !used.has(`event:${name}`));

		// сначала то, от чего зависят задания и файлы этой главы
		return [...events.map(name => ({id: `event:${name}`, event: name})), ...codes.map(code => ({id: String(code.id), code}))];
	}

	function tryCode(p: Phone, code: AppGame): (() => void) | undefined {
		const state = stateOf(p);
		const tools = list(SG.appsFor(game, p.id, ch, p.apps)).map(a => a.id);

		// Т29: «Осмотреть», «Использовать», «Особое» есть у всех — это не приборы пакета
		if (code.app && !tools.includes(code.app) && !SG.baseTool(code.app)) {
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
			act(p, [...list(done.actions), ...steps.flatMap(s => [...(s.game ? [{type: 'game', game: s.game, to: 'self'}] : []), ...list(s.actions)])]);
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

				o.onAct?.({acc: p.id, at: at(), kind: 'end', step: done});
				p.read[b.id] = 1;
				act(p, list(b.readActions));
			} else if (done.kind === 'task') {
				const t = tasks.find(x => x.id === done.id)!;
				const parts = t.mode === 'team' ? list(SG.taskParts(game, t, st)).map(String) : [p.id];

				// «вместе» — когда своё сделали все участники
				if (parts.every(id => (phoneOf(id)?.spent[t.id] ?? 0) >= minutes(t))) {
					finishTask(p, t, done.key, way => o.onAct?.({acc: p.id, at: at(), kind: 'end', step: done, way}));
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

		const wait = files.reduce((n, b) => n + readMinutes(b, o.readSpeed), 0) + todo.reduce((n, t) => n + Math.max(1, minutes(t) - (p.spent[t.id] ?? 0)), 0);

		if (wait > p.queue.min) {
			p.queue = {at: at(), min: wait};
		}

		const begin = (kind: RunKind, x: AppGame, mins: number, key = '') => {
			const s: RunStep & {left: number; key: string} = {acc: p.id, from: at(), to: at() + mins, kind, id: String(x.id), title: title(x), left: mins, key};

			p.now = s;
			p.idleSince = -1;
			run.steps.push(s);
			o.onAct?.({acc: p.id, at: at(), kind: 'begin', step: s});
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
				say(p.id, {key: `taskans:${t.id}@${p.id}`, t: 'set', value: {ok: true, at: now}});
				setKey(`taskans:${t.id}@${p.id}`, {ok: true, at: now});
			}
			begin('task', t, Math.max(1, minutes(t) - (p.spent[t.id] ?? 0)), SG.taskKey(t.id, t.mode === 'each' ? p.id : ''));
			return;
		}
		if (p.idleSince < 0) {
			p.idleSince = now;
		}
		if (!st[`idle:${p.id}`] || st[`idle:${p.id}`].ch !== ch) {
			const clear = !list(SG.dayTasks(game, st, ch, p.id)).length && !list(SG.dayFiles(game, stateOf(p), p.read)).length;

			if (clear && now - p.idleSince >= (Number(SG.infCfg(game).idle) || 0) * minute) {
				say(p.id, {key: `idle:${p.id}`, t: 'set', value: {ch, at: now}});
				setKey(`idle:${p.id}`, {ch, at: now});
			}
		}
		if (o.findEvery > 0 && now >= p.findAt) {
			for (const f of findsOf()) {
				const go = f.event ? () => (sayEvent(p.id, f.event!), fireEvent(f.event!)) : tryCode(p, f.code!);

				if (go) {
					used.add(f.id);
					p.findAt = now + o.findEvery * minute;
					run.steps.push({acc: p.id, from: at(), to: at() + 1, kind: 'find', id: f.id, title: f.event ?? codeTitle(f.code!)});
					if (f.event) {
						run.outerAt[f.event] = at();
					} else {
						o.onAct?.({acc: p.id, at: at(), code: f.code, kind: 'end', step: run.steps[run.steps.length - 1]});
					}
					go();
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
			outerAt: {},
			planned: planned(ch),
			planLeft: [],
			optional: [],
			codesLeft: [],
			light: [],
			skipped: list(game.rules)
				.filter(r => (r.win || !['event', 'chapter', 'every', 'var', 'skew', 'dayend', 'interend', 'limit'].includes(String(r.on))) && inChapter(r))
				.map(title)
		};
		run.outer = outerEvents().filter(name => !used.has(`event:${name}`));
		o.onStart?.(ch, {
			heard: {...heardAll},
			now,
			phones: phones.map(p => ({apps: p.apps.slice(), id: p.id, read: Object.keys(p.read), unlocked: p.unlocked.slice()})),
			st: JSON.parse(JSON.stringify(st))
		});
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
		plan.filter(r => r.ch === ch && !r.after).forEach(planLater);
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
			light();
		}
		now = start + length * minute;
		finish(length);
		phones.forEach(p => setKey(`dayend:${p.id}`, {ch, at: now}));
		setKey(`daydone:${ch}`, true);
		light();
		out.push(run);
		now += minute;
	}
	return out;

	/* ----- итог главы ----- */

	function finish(length: number) {
		run.steps.forEach(s => {
			s.to = Math.min(s.to, length);
		});
		run.events.forEach(e => {
			if (e.to !== undefined) {
				e.to = Math.min(e.to, length);
			}
		});
		run.planLeft = plan.filter(r => r.ch === ch && !planDone.has(r)).map(r => `${r.after} → ${r.event || r.title}`);
		run.people = phones.map(p => {
			const mine = run.steps.filter(s => s.acc === p.id && s.kind !== 'find');
			const left = [...list(SG.dayFiles(game, stateOf(p), p.read)), ...list(SG.dayTasks(game, st, ch, p.id))].map(title);
			const end = mine.reduce((n, s) => Math.max(n, s.to), 0);
			const freeAt = left.length ? -1 : end;
			const marks = [...mine.map(s => [s.from, s.to]), ...eventsOf(run, p.id).map(e => [e.at, e.to ?? e.at])].sort((a, b) => a[0] - b[0]);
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
				all: busyMinutes(run, p.id).filter(Boolean).length,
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
					run.lost.push({id: String(b.id), title: title(b), who: who.length ? without : []});
				}
				if (lateFiles[b.id] !== undefined) {
					run.late.push({title: title(b), at: lateFiles[b.id], kind: 'file', ...(fileWays[b.id] ? {} : {only: true})});
				}
			});
		tasks
			.filter(t => SG.taskIn(t, ch))
			.forEach(t => {
				const open = st[`taskopen:${t.id}`];
				const keys = taskKeys(t);

				if (open?.late && open.at >= start && (t.open || list(t.after).length)) {
					run.late.push({title: title(t), at: Math.round((open.at - start) / minute), kind: 'task', ...(onlyTime(t) ? {only: true} : {})});
				}
				if (keys.some(k => !st[k])) {
					const could = phones.some(p => SG.taskIsOpen(game, t, st, p.id));

					if (!could && t.opt) {
						run.optional.push(title(t));
						return;
					}
					run.undone.push({id: String(t.id), title: title(t), why: !could ? 'closed' : t.mode === 'one' && !SG.taskAssignees(game, t, st).length ? 'nobody' : 'time'});
				}
			});
		run.late.sort((a, b) => a.at - b.at);
		run.codesLeft = findsOf().flatMap(f => (f.code && (Number(f.code.chapter) || 1) === ch ? [codeTitle(f.code)] : []));
	}
}

/** Общие события, которые видит персонаж: сцена «только этим» остальных не занимает. */
const eventsOf = (run: ChapterRun, acc: string) => run.events.filter(e => !e.who?.length || e.who.includes(acc));

/** Минуты главы: занят ли персонаж — своим делом или общей сценой. */
export function busyMinutes(run: ChapterRun, acc: string): boolean[] {
	const use: boolean[] = Array(run.length).fill(false);
	const mark = (from: number, to: number) => use.fill(true, Math.min(from, run.length), Math.min(to, run.length));

	run.steps.filter(s => s.acc === acc && s.kind !== 'find').forEach(s => mark(s.from, s.to));
	eventsOf(run, acc).forEach(e => e.to !== undefined && mark(e.at, e.to));
	return use;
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
		rows: run.people.map(p => {
			const mine = run.steps.filter(s => s.acc === p.acc);
			const use = busyMinutes(run, p.acc);

			return {
				acc: p.acc,
				cells: cols.map(from => ({
					busy: use.slice(from, from + mapStep).filter(Boolean).length,
					items: mine.filter(s => s.from >= from && s.from < from + mapStep).map(s => ({kind: s.kind, title: s.title}))
				}))
			};
		}),
		events: cols.map(from => run.events.filter(e => e.at >= from && e.at < from + mapStep).map(e => e.title))
	};
}

/** 95 → «1:35». */
export const clock = (min: number) => `${Math.floor(min / 60)}:${String(Math.round(min) % 60).padStart(2, '0')}`;
