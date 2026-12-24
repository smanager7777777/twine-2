// «Twine СИГНАЛЫ 2», экспресс Т25 («Поля для Twine» — app/05, П-163…П-166): планшеты, каскад поломок и «круг», предмет на бейдж
// другого, запреты и ознакомительный пакет. Своя реализация формата (normTablets, normTablet, normCascade, normFlowers, problems
// приложения); события телефонов — подсказки названий для форм (docs/06 приложения, «Сверка-1»).

import type {AppGame} from './signaly-app';
import {uid} from './signaly-app-model';

const obj = (x: unknown): AppGame => (x && typeof x === 'object' ? (x as AppGame) : {});
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const arr = (x: unknown): any[] => (Array.isArray(x) ? x : []);
const names = (x: unknown): string[] => arr(x).filter(f => typeof f === 'string' && f);
const norm = (x: unknown) => String(x ?? '').replace(/\s+/g, '').toUpperCase();
const lines = (x: unknown) => String(x ?? '').split('\n').map(s => s.trim()).filter(Boolean);

/** Число в пределах; пусто или не число — d (numOr приложения). */
export function numOr(v: unknown, d: number, lo: number, hi: number) {
	const n = v === '' || v === null || v === undefined ? NaN : Number(v);

	return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
}

/* ----- планшеты (П68) ----- */

export const tabletWays = ['solder', 'act', 'talk'];

export function normTablets(raw: unknown): AppGame {
	const t = obj(raw);

	return {
		...t,
		coolMin: numOr(t.coolMin, 10, 0, 1440),
		autoMin: numOr(t.autoMin, 10, 0, 1440),
		talkN: Math.round(numOr(t.talkN, 3, 1, 50)),
		talkSec: numOr(t.talkSec, 120, 5, 3600),
		talkGap: numOr(t.talkGap, 10, 0, 600),
		againSec: numOr(t.againSec, 60, 0, 3600),
		phrases: String(t.phrases || ''),
		sounds: names(t.sounds),
		fixers: arr(t.fixers)
			.filter(f => f && typeof f === 'object')
			.map(f => ({...f, acc: String(f.acc || ''), way: tabletWays.includes(f.way) ? f.way : 'act', n: Math.round(numOr(f.n, 0, 0, 99))}))
	};
}

/** Файл в планшете; не в планшете — null. */
export function normTablet(raw: unknown): AppGame | null {
	const t = obj(raw);

	if (!raw || typeof raw !== 'object' || t.on === false) {
		return null;
	}
	return {
		...t,
		on: true,
		fix: arr(t.fix),
		steps: arr(t.steps)
			.filter(x => x && typeof x === 'object')
			.map(x => ({file: String(x.file || ''), task: x.file ? '' : String(x.task || ''), min: Math.max(0, Number(x.min) || 0)})),
		at: Math.max(0, Number(t.at) || 0),
		fixActions: arr(t.fixActions)
	};
}

/* ----- каскад поломок (П69) ----- */

export function normCascade(raw: unknown): AppGame {
	const c = obj(raw);

	return {
		...c,
		who: arr(c.who),
		rows: arr(c.rows)
			.filter(r => r && typeof r === 'object')
			.map(r => ({...r, id: r.id || uid('cs'), ...Object.fromEntries(['name', 'code', 'event', 'comment', 'where'].map(k => [k, String(r[k] ?? '')]))})),
		game: String(c.game || ''),
		miss: String(c.miss ?? 'cascade-miss'),
		last: String(c.last || ''),
		screams: names(c.screams),
		from: Math.round(numOr(c.from, 5, 0, 50)),
		minVol: numOr(c.minVol, 20, 1, 100),
		delay: numOr(c.delay, 2, 0, 30),
		cut: numOr(c.cut, 0, 0, 10)
	};
}

/** Событие ремонта системы: своё или её название. */
export const cascadeEvent = (r: AppGame) => String(r.event || r.name || '').trim();

/** Строки блока «Каскад поломок» истории: [название, событие, QR]. */
export function cascadeRowsOf(text: string): Array<{name: string; event: string; code: string}> {
	const out: Array<{name: string; event: string; code: string}> = [];
	const word = (s: string, key: string) => {
		const m = new RegExp(`\\s${key}\\s+(?:"((?:[^"\\\\]|\\\\.)*)"|([^\\s>]+))`).exec(s);

		return (m ? m[1] ?? m[2] : '').replace(/\\(.)/g, '$1');
	};

	for (const m of text.matchAll(/<<sg-cascade-row\s+(?:"((?:[^"\\]|\\.)*)"|([^\s>]+))((?:"(?:[^"\\]|\\.)*"|[^>"])*)>>/g)) {
		out.push({name: (m[1] ?? m[2] ?? '').replace(/\\(.)/g, '$1'), event: word(m[3], 'event'), code: word(m[3], 'code')});
	}
	return out;
}

/* ----- предмет на бейдж другого (П70), запреты (П71) ----- */

export function normFlowers(raw: unknown): AppGame {
	const f = obj(raw);

	return {
		...f,
		app: String(f.app || ''),
		min: numOr(f.min, 3, 0.5, 60),
		music: String(f.music || ''),
		color: /^#[0-9a-f]{6}$/i.test(String(f.color || '')) ? f.color : '#ff7ab8'
	};
}

export function normProtect(raw: unknown): AppGame {
	const p = obj(raw);

	return {...p, copy: p.copy !== false, shots: p.shots !== false};
}

/* ----- «Проверка» — как problems приложения ----- */

type Say = (text: string, where: string) => void;

export function lateProblems(game: AppGame, err: Say, warn: Say, blockPassage: (id: string) => string = () => 'settings') {
	const s = 'settings';
	const has = (list: unknown, id: unknown) => arr(list).some(x => String(x.id) === String(id));
	const f = normFlowers(game.flowers);
	const c = normCascade(game.cascade);
	const t = normTablets(game.tablets);
	const blocks = arr(game.blocks);
	const tablets = blocks.map(b => ({b, t: normTablet(b.tablet)})).filter((x): x is {b: AppGame; t: AppGame} => !!x.t);
	const own: Record<string, number> = {};

	if (f.app && !has(game.apps, f.app)) {
		err('«Предмет на бейдж другого»: предмет удалён.', s);
	}
	if (c.rows.length) {
		const seen = new Set<string>();

		if (!c.who.length) {
			warn('Каскад поломок: не выбрано, кто чинит, — чинить сможет любой, крики — у того, кто починил.', s);
		}
		c.who.forEach((id: string) => !has(game.accounts, id) && err('Каскад поломок: в «кто чинит» — удалённый персонаж.', s));
		if (c.game && arr(game.games).find(x => x.id === c.game)?.kind !== 'circle') {
			err('Каскад поломок: выбранная мини-игра удалена или это не «круг».', s);
		}
		c.rows.forEach((r: AppGame, i: number) => {
			const nm = `Каскад поломок, система «${r.name || i + 1}»`;
			const ev = cascadeEvent(r).toUpperCase();
			const cd = norm(r.code);

			if (!cd) {
				err(`${nm}: нет QR.`, s);
			} else if (seen.has(`c${cd}`)) {
				err(`${nm}: такой QR уже есть у другой системы.`, s);
			}
			if (!ev) {
				err(`${nm}: нет ни названия, ни события ремонта.`, s);
			} else if (seen.has(`e${ev}`)) {
				err(`${nm}: такое событие уже есть у другой системы.`, s);
			}
			seen.add(`c${cd}`).add(`e${ev}`);
		});
		if (!String(c.miss).trim()) {
			warn('Каскад поломок: нет события «внеочередная поломка» — промах на нулевом этапе ничего не сломает.', s);
		}
		if (!c.screams.length) {
			warn('Каскад поломок: нет записей крика — будет встроенный сигнал.', s);
		}
		if (!c.last) {
			warn('Каскад поломок: нет записи последнего крика — будет встроенный сигнал.', s);
		}
	}
	if (tablets.length) {
		if (!t.fixers.length) {
			warn('Планшеты: не выбрано, кто их чинит, — починятся только сами («Сцены» → «Планшеты»).', s);
		}
		t.fixers.forEach((x: AppGame) => {
			if (!has(game.accounts, x.acc)) {
				err('Планшеты: в списке «кто чинит» не выбран персонаж.', s);
			}
			if (x.way === 'talk' && lines(t.phrases).length < t.talkN) {
				err(`Планшеты: для «допроса» нужно не меньше ${t.talkN} фраз, а есть ${lines(t.phrases).length}.`, s);
			}
		});
	}
	tablets.forEach(({b, t: tab}) => {
		const nm = `Файл в планшете «${b.title || '?'}»`;
		const where = blockPassage(String(b.id));
		const who = arr(b.who);

		if (!who.length) {
			warn(`${nm}: не выбран владелец — планшет найдёт каждый.`, where);
		}
		who.forEach(id => {
			own[id] = (own[id] ?? 0) + 1;
			if (t.fixers.length && !t.fixers.some((x: AppGame) => x.acc && x.acc !== id && (!tab.fix.length || tab.fix.includes(x.acc)) && has(game.accounts, x.acc))) {
				warn(`${nm}: починить некому (свой чинить нельзя) — починится только сам.`, where);
			}
		});
		tab.steps.forEach((x: AppGame) => {
			if (x.file ? !has(blocks, x.file) : !has(game.tasks, x.task)) {
				err(`${nm}: среди «что раскрывает» — удалённый файл или задание.`, where);
			}
		});
		if (!tab.at && tab.steps.some((x: AppGame) => x.task && !x.min)) {
			warn(`${nm}: ждёт задание, а время «и так» не задано — если задание не выполнят, файл откроется только в следующей главе.`, where);
		}
		if (!tab.at && !tab.steps.length) {
			const at = blocks.indexOf(b);
			const same = (x: AppGame) => (Math.max(1, parseInt(x.chapter, 10) || 1)) === (Math.max(1, parseInt(b.chapter, 10) || 1)) && (!arr(x.who).length || arr(x.who).includes(who[0]));

			if (!blocks.slice(0, at).some(x => x.story && !x.mOf && !normTablet(x.tablet) && !x.opt && x.chapter !== 0 && same(x))) {
				warn(`${nm}: перед ним нет файлов и время не задано — откроется целиком сразу после ремонта.`, where);
			}
		}
		if (b.garble) {
			warn(`${nm}: отмечено и «искажён до главы» — до неё не откроется, хоть и починен.`, where);
		}
		if (!arr(b.items).some(x => x.type === 'text' && x.text)) {
			warn(`${nm}: нет текста — в планшете будет пусто.`, where);
		}
	});
	Object.keys(own).forEach(id => {
		if (own[id] > 1) {
			warn(`Планшеты: у «${arr(game.accounts).find(a => String(a.id) === id)?.name || id}» их ${own[id]} — задумано не больше одного.`, s);
		}
	});
}

/** Сверка каскада: строки блока терминала и вкладки «Сцены» → «Каскад поломок» — событие и QR должны совпадать. */
export function cascadeMismatch(game: AppGame, rows: Array<{name: string; event: string; code: string}>): string[] {
	const phone = normCascade(game.cascade).rows as AppGame[];
	const key = (x: unknown) => String(x ?? '').trim().toLowerCase();

	if (!phone.length || !rows.length) {
		return [];
	}
	return [
		...rows.filter(r => !phone.some(p => key(cascadeEvent(p)) === key(r.event || r.name))).map(r => `система «${r.name}» терминала: на телефонах нет системы с таким событием ремонта — починить её нельзя`),
		...phone.filter(p => !rows.some(r => key(r.event || r.name) === key(cascadeEvent(p)))).map(p => `система «${p.name || p.code}» телефонов: на терминале нет строки с таким событием ремонта`),
		...rows.flatMap(r => {
			const p = phone.find(x => key(cascadeEvent(x)) === key(r.event || r.name));

			return p && r.code && norm(r.code).replace(/^SG:/, '') !== norm(p.code).replace(/^SG:/, '') ? [`система «${r.name}»: QR на терминале и на телефонах разный`] : [];
		})
	];
}

/** Файлы — «Проверка» смотрит, есть ли они. */
export function lateFiles(game: AppGame): Array<{file: string; what: string}> {
	const c = normCascade(game.cascade);

	return [
		...[normFlowers(game.flowers).music].filter(Boolean).map(file => ({file, what: '«Предмет на бейдж другого»'})),
		...[...c.screams, c.last].filter(Boolean).map(file => ({file, what: 'Каскад поломок'})),
		...normTablets(game.tablets).sounds.map((file: string) => ({file, what: 'Планшеты, «реакция»'}))
	];
}

/* ----- названия событий телефонов — подсказки в формах ----- */

/** События, которые телефоны шлют сами. */
export const phoneEventNames = [
	'cabinet-break',
	'line-ok',
	'slogan',
	'duel-start',
	'duel-win',
	'duel-got',
	'shot',
	'scene-info',
	'scene-gone',
	'scene-dead',
	'scene-back',
	'scene-end',
	'shame',
	'trip-start',
	'trip-done',
	'rest-start',
	'psy-done',
	'tablet-fixed',
	'tablet-open',
	'speech-piece'
];

export interface EventHint {
	name: string;
	/** Ключ пояснения (signaly.phone.eventHints.…) или ''. */
	key: string;
	/** Готовое пояснение: название отсека, системы, кода… */
	text: string;
}

/** Все известные названия событий пакета: стандартные, отсеков, каскада, заданий и свои — из действий «Событие» и «Запрос». */
export function eventHints(game: AppGame): EventHint[] {
	const out = new Map<string, EventHint>();
	const add = (name: unknown, key: string, text = '') => {
		const n = String(name ?? '').trim();

		if (n && !out.has(n.toLowerCase())) {
			out.set(n.toLowerCase(), {name: n, key, text});
		}
	};
	const c = normCascade(game.cascade);
	const walk = (x: unknown, owner: string) => {
		if (Array.isArray(x)) {
			x.forEach(y => walk(y, owner));
			return;
		}
		if (!x || typeof x !== 'object') {
			return;
		}

		const a = x as AppGame;

		if (a.type === 'event') {
			add(a.name, 'own', owner);
		}
		if (a.type === 'ask') {
			add(a.evYes, 'yes', String(a.title || owner));
			add(a.evNo, 'no', String(a.title || owner));
		}
		Object.values(a).forEach(y => walk(y, owner));
	};

	phoneEventNames.forEach(n => add(n, n));
	arr(game.rooms).forEach(r => add(`cabin:${r.id}`, 'cabin', String(r.name || r.id)));
	c.rows.forEach((r: AppGame) => add(cascadeEvent(r), 'repair', String(r.name || '')));
	if (c.rows.length) {
		add(c.miss, 'cascadeMiss');
	}
	arr(game.tasks).forEach(t => {
		add(t.openEvent, 'taskOpen', String(t.title || ''));
		add(t.doneEvent, 'taskDone', String(t.title || ''));
	});
	['codes', 'rules', 'blocks', 'apps', 'games', 'tasks', 'chapters', 'alarms', 'bags', 'trips', 'psy', 'notices', 'rooms'].forEach(k =>
		arr(game[k]).forEach(x => walk(x, String(x.comment || x.label || x.title || x.name || x.code || '')))
	);
	return [...out.values()];
}
