// Конструктор СИГНАЛЫ (КН-06): «Попробовать» — что телефон знает о выбранной детали: чей он должен быть, какие события
// деталь ждёт с телефонов и чем их присылают (код, файл, задание…), кто отвечает на то, что шлёт терминал.

import {parseAction} from '../../../src/util/signaly/signaly-actions';
import type {AppGame} from '../../../src/util/signaly/signaly-app';
import {Setup} from './satisfy';

export type WayKind = 'code' | 'file' | 'game' | 'psy' | 'rule' | 'task' | 'trip';

/** Чем в игре присылают событие. */
export interface Way {
	kind: WayKind;
	/** id записи: кода, файла, правила… */
	id?: string;
	title: string;
	/** Код QR — у вида code. */
	code?: string;
	/** Каким прибором его сканируют ('' — обычным сканером). */
	app?: string;
	/** id персонажей, которым это доступно; пусто — любому. */
	who: string[];
}

export const normName = (s: unknown) => String(s ?? '').trim().toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ');

const list = (v: unknown): AppGame[] => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);
const ids = (v: unknown): string[] => (Array.isArray(v) ? v.map(String).filter(Boolean) : v ? [String(v)] : []);

type Test = (action: AppGame) => boolean;

/** Есть ли где-то внутри такое действие. */
function has(o: unknown, test: Test): boolean {
	if (Array.isArray(o)) {
		return o.some(x => has(x, test));
	}
	return !!o && typeof o === 'object' && ((typeof (o as AppGame).type === 'string' && test(o as AppGame)) || Object.values(o).some(x => has(x, test)));
}

/** Чем на телефоне вызывают такое действие. */
function waysTo(game: AppGame, test: Test): Way[] {
	const out: Way[] = [];
	const add = (kind: WayKind, from: unknown, title: (x: AppGame) => unknown, who: (x: AppGame) => unknown, more: (x: AppGame) => Partial<Way> = () => ({})) =>
		list(from)
			.filter(x => has(x, test))
			.forEach(x => out.push({id: String(x.id ?? ''), kind, title: String(title(x) || x.id || ''), who: ids(who(x)), ...more(x)}));

	add('code', game.codes, x => x.qrName || x.label || x.note || (/^\s*черновик агента/i.test(x.comment ?? '') ? '' : x.comment) || x.code, x => (ids(x.who).length ? x.who : list(x.variants).flatMap(v => ids(v.who))), x => ({app: String(x.app ?? ''), code: String(x.code ?? '')}));
	add('task', game.tasks, x => x.title, x => x.who);
	add('file', game.blocks, x => x.title, x => x.who);
	add('game', game.games, x => x.name || x.title, x => x.partners);
	add('psy', game.psy, x => x.title, x => x.by);
	add('trip', game.trips, x => x.name, x => x.who);
	return out;
}

/**
 * Кто и чем присылает событие. Шлёт правило — то, что его запускает (код меняет переменную, а правило по ней шлёт событие);
 * не нашлось — само правило, последним.
 */
export function sendersOf(game: AppGame, name: string): Way[] {
	const event = normName(name);
	const sends = (what: unknown): Test => a => a.type === 'event' && normName(a.name) === normName(what);
	const out = waysTo(game, sends(event));
	const same = (x: Way, y: Way) => x.kind === y.kind && x.title === y.title && x.code === y.code;

	list(game.rules)
		.filter(r => has(r.actions, sends(event)))
		.forEach(r => {
			const found = r.on === 'event' && normName(r.event) !== event ? waysTo(game, sends(r.event)) : r.on === 'var' && r.var ? waysTo(game, a => a.type === 'term' && a.name === r.var) : [];
			// «У каждого своё»: правило для одного персонажа — и вызвать его должен он.
			const mine = found.map(w => (!w.who.length && r.acc ? {...w, who: ids(r.acc)} : w));

			(mine.length ? mine : [{id: String(r.id ?? ''), kind: 'rule' as const, title: String(r.name || r.id || ''), who: []}]).forEach(w => out.some(x => same(x, w)) || out.push(w));
		});
	return out.sort((x, y) => Number(x.kind === 'rule') - Number(y.kind === 'rule'));
}

/** Чем выполняют или открывают задание: коды, мини-игры, файлы…; правило — тем, что его запускает. */
export function waysToTask(game: AppGame, id: string, op: 'done' | 'open'): Way[] {
	const test: Test = a => a.type === 'task' && String(a.task) === id && (a.op === 'open' ? 'open' : a.op === 'drop' ? 'drop' : 'done') === op;
	const task = list(game.tasks).find(t => String(t.id) === id);
	const name = op === 'done' ? task?.doneEvent : task?.open === 'event' ? task?.openEvent : '';
	const out = [
		...waysTo(game, test),
		...(name ? sendersOf(game, name) : []),
		...list(game.rules).filter(r => has(r.actions, test)).flatMap(r => {
			const found = r.on === 'event' && r.event ? sendersOf(game, r.event) : r.on === 'var' && r.var ? waysTo(game, a => a.type === 'term' && a.name === r.var) : [];

			return found.length ? found : [{id: String(r.id ?? ''), kind: 'rule' as const, title: String(r.name || r.id || ''), who: []}];
		})
	];

	return out.filter((w, i) => !(w.kind === 'task' && w.id === id) && out.findIndex(x => x.kind === w.kind && x.title === w.title && x.code === w.code) === i);
}

/** Кому на телефонах что-то даёт это событие: правила, задания. */
export function answersOf(game: AppGame, name: string): {who: string[]; any: boolean} {
	const event = normName(name);
	const rules = list(game.rules).filter(r => r.on === 'event' && normName(r.event) === event);
	const tasks = list(game.tasks).filter(t => normName(t.openEvent) === event || normName(t.doneEvent) === event);
	const who = [...rules.flatMap(r => list(r.actions).flatMap(a => [...ids(a.to), ...ids(a.accs)])), ...tasks.flatMap(t => ids(t.who))];

	return {any: rules.length + tasks.length > 0, who: [...new Set(who.map(x => x.replace(/^acc:/, '')))].filter(x => list(game.accounts).some(a => a.id === x))};
}

/** Номер, id или имя сотрудника → id персонажа. */
export function accOf(game: AppGame, who: string): string | undefined {
	const w = normName(who.replace(/^(acc:|num:|#)/, ''));

	return list(game.accounts).find(a => w && [a.id, a.num, a.name, a.profession].some(x => x !== undefined && normName(x) === w))?.id;
}

export interface PhoneSide {
	/** Чей телефон нужен детали (id персонажа). */
	acc?: string;
	/** События, которых деталь ждёт с телефонов. */
	waits: string[];
}

const macro = /<<(?:sg-net|sg-got|sg-personal-add|sg-personal-set)\s(?:[^"\\>]|"(?:\\.|[^"\\])*"|\\.|>(?!>))*>>/g;

/** text — запись детали (или всего экрана); setup — что ей поставили, чтобы она была видна. */
export function phoneSide(text: string, setup: Setup, game: AppGame): PhoneSide {
	const waits: string[] = [];
	const people: string[] = [];
	const told: string[] = [];
	const wait = (name: string) => name && !waits.some(x => normName(x) === normName(name)) && waits.push(name);

	for (const m of text.match(macro) ?? []) {
		const a = parseAction(m) as AppGame;

		if (a.type === 'net') {
			people.push(...String(a.to ?? '').split(','));
			if (a.op === 'event') {
				told.push(String(a.a ?? ''));
			}
		} else if (a.type === 'personal' || a.type === 'got') {
			people.push(String(a.who ?? ''));
		}
	}
	Object.keys(setup.got).forEach(key => {
		const [kind, name, who] = key.split('|');

		people.push(who ?? '');
		if (kind === 'event') {
			wait(name);
		}
	});
	for (const m of text.matchAll(/\bsetup\.phone(?:New)?\(\s*"event"\s*,\s*"((?:\\.|[^"\\])*)"(?:\s*,\s*"((?:\\.|[^"\\])*)")?/g)) {
		wait(m[1]);
		people.push(m[2] ?? '');
	}
	for (const m of text.matchAll(/<<sg-message\s+"(?:\\.|[^"\\])*"\s+to\s+"((?:\\.|[^"\\])*)"/g)) {
		people.push(m[1]);
	}
	for (const m of text.matchAll(/<<(?:sg-message|sg-scale-row|sg-inbox-row)\s(?:[^"\\>]|"(?:\\.|[^"\\])*")*?\b(?:on|after)\s+"((?:\\.|[^"\\])*)"/g)) {
		wait(m[1]);
	}

	const named = people.map(p => accOf(game, p)).find(Boolean);

	return {
		acc:
			named ??
			waits.flatMap(w => sendersOf(game, w).flatMap(x => x.who)).find(x => accOf(game, x)) ??
			told.flatMap(t => answersOf(game, t).who)[0],
		waits
	};
}

/** «Глава 2» → 2, «Финал» → последняя, «Пролог» → 0 (игра ещё не началась). */
export function chapterNumber(name: string | undefined, last: number): number {
	const n = /(\d+)/.exec(name ?? '');

	return n ? Math.min(last, Number(n[1])) : /финал|эпилог/i.test(name ?? '') ? last : /пролог|начал/i.test(name ?? '') ? 0 : 1;
}
