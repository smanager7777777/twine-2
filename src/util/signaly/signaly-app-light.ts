// «Twine СИГНАЛЫ 2», экспресс С3-4 («Поля для Twine» — app/05, П-181): свет на игре. Центр игры сообщает программе «Свет», что
// происходит, ключами моментов; чем светить, решает «Свет». Своя реализация формата (normLight, lightKeys, problems приложения).

import type {AppGame} from './signaly-app';
import {uid} from './signaly-app-model';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const arr = (x: unknown): any[] => (Array.isArray(x) ? x : []);
const isObj = (x: unknown): x is AppGame => !!x && typeof x === 'object';

/** Что центр узнаёт сам: поле, ключ по умолчанию. Первые три — вместо главы, остальные — поверх неё. */
export const lightSources: Array<[string, string]> = [
	['pro', 'prologue'],
	['inter', 'interlude'],
	['fin', 'finale'],
	['eve', 'evening'],
	['alarm', 'alarm'],
	['trip', 'expedition'],
	['casc', 'alarm']
];
export const lightNames: Record<string, string> = {
	alarm: 'Тревога',
	evening: 'Вечер',
	expedition: 'Экспедиция',
	failure: 'Сбой не устранён',
	finale: 'Финал',
	interlude: 'Интерлюдия',
	prologue: 'Пролог'
};
/** Что делает действие: событие, включить, убрать, показать именно это, вернуть ходу игры. */
export const lightOps = ['flash', 'on', 'off', 'scene', 'auto'];

/** Годный ключ момента или ''. */
export function lightKey(v: unknown): string {
	const s = String(v ?? '').trim();

	return /^[\wа-яё.:-]{1,40}$/i.test(s) ? s : '';
}

const conds = (l: unknown): AppGame[] =>
	arr(l)
		.filter(isObj)
		.map(w => ({...w, var: String(w.var || ''), op: w.op || '=', value: w.value ?? ''}));

export function normLight(raw: unknown): AppGame {
	const x: AppGame = isObj(raw) && !Array.isArray(raw) ? raw : {};
	const t: AppGame = isObj(x.total) ? x.total : {};

	return {
		...x,
		on: x.on !== false,
		...Object.fromEntries(lightSources.map(([k, d]) => [k, typeof x[k] === 'string' ? x[k].trim() : d])),
		moments: arr(x.moments)
			.filter(isObj)
			.map(m => ({...m, id: m.id || uid('lm'), key: String(m.key || '').trim(), name: String(m.name || ''), when: conds(m.when), chapters: arr(m.chapters)})),
		systems: arr(x.systems)
			.filter(isObj)
			.map((s, i) => ({
				...s,
				id: s.id || uid('ls'),
				key: String(s.key || `sys${i + 1}`).trim(),
				name: String(s.name || ''),
				v: String(s.v || ''),
				row: String(s.row || ''),
				tasks: arr(s.tasks),
				urgent: conds(s.urgent)
			})),
		total: {...t, by: ['tasks', 'systems', 'var', ''].includes(t.by) ? t.by : 'tasks', key: String(t.key || 'total').trim(), v: String(t.v || ''), max: Number(t.max) > 0 ? Number(t.max) : 100}
	};
}

/** Моменты, которые может назвать центр этой игры: для списков выбора. */
export function lightKeys(game: AppGame): Array<{id: string; name: string}> {
	const L = normLight(game.light);
	const out: Array<{id: string; name: string}> = [];
	const put = (key: unknown, name?: unknown) => {
		const id = lightKey(key);

		if (id && !out.some(x => x.id === id)) {
			out.push({id, name: String(name || lightNames[id] || id)});
		}
	};

	put(L.pro);
	arr(game.chapters).forEach((c, i) => put(c?.light || `ch${i + 1}`, c?.name || `Глава ${i + 1}`));
	put(L.inter);
	put(L.fin);
	L.moments.forEach((m: AppGame) => put(m.key, m.name));
	put(L.alarm);
	arr(game.alarms).forEach(a => a?.light && a.light !== '-' && put(a.light));
	put(L.trip);
	put(L.eve);
	put(L.casc);
	return out;
}

/** С3-5 (П-183): вопросы ассистенту с телефона — поле пакета assist; отвечает вслух программа «Свет». */
export function normAssist(raw: unknown): AppGame {
	const x: AppGame = isObj(raw) && !Array.isArray(raw) ? raw : {};
	const clamp = (v: unknown, from: number, to: number, none: number) => Math.max(from, Math.min(to, Math.round(Number(v)) || none));

	return {
		...x,
		on: x.on === true,
		name: String(x.name || 'АССИСТЕНТ'),
		hint: String(x.hint || ''),
		from: Math.max(0, Math.floor(Number(x.from)) || 0),
		max: clamp(x.max, 20, 400, 200),
		pause: x.pause === undefined || x.pause === null || x.pause === '' ? 30 : Math.max(0, Math.min(3600, Math.round(Number(x.pause)) || 0)),
		hush: arr(x.hush)
			.map(lightKey)
			.filter((k, i, l) => k && l.indexOf(k) === i),
		text: x.text !== false,
		turn: x.turn !== false,
		duck: x.duck === undefined || x.duck === null || x.duck === '' ? 30 : Math.max(0, Math.min(100, Math.round(Number(x.duck)) || 0))
	};
}

/* ----- «Проверка» — как problems приложения ----- */

type Say = (text: string, where: string) => void;

export function lightProblems(game: AppGame, err: Say, warn: Say) {
	const s = 'settings';
	const L = normLight(game.light);
	const shared = (name: string) => arr(game.shared).find(v => v?.name === name);
	const labels: Record<string, string> = {
		pro: 'Пролог (глава ещё не началась)',
		inter: 'Интерлюдия',
		fin: 'Финал',
		eve: 'Пауза после конца дня',
		alarm: 'Аварийный режим у всех',
		trip: 'Экспедиция',
		casc: 'Каскад поломок'
	};
	const vars = (nm: string, list: AppGame[]) =>
		list.forEach(w => {
			const v = shared(w.var);

			if (!v) {
				err(`${nm}: в условии нет такой общей переменной («${w.var || 'не выбрана'}»).`, s);
			} else if (v.personal) {
				err(`${nm}: переменная «${w.var}» — у каждого своя, а свет один на всех.`, s);
			}
		});

	const A = normAssist(game.assist);

	if (A.on) {
		const keys = lightKeys(game).map(x => x.id);
		const n = arr(game.chapters).length;

		if (!A.name.trim()) {
			err('Ассистент: нет имени.', s);
		}
		if (A.from > n) {
			warn(`Ассистент: открывается с главы ${A.from}, а глав ${n}.`, s);
		}
		A.hush.forEach((k: string) => !keys.includes(k) && err(`Ассистент, «Молчит, пока на ленте…»: нет такого момента света («${k}»).`, s));
		if (A.hush.length && !L.on) {
			warn('Ассистент: свет выключен — сцен, на которых он молчит, центр не увидит.', s);
		}
	}
	if (L.on) {
		const seen = new Set<string>();

		lightSources.forEach(([k]) => L[k] && !lightKey(L[k]) && err(`Свет, «${labels[k]}»: в ключе «${L[k]}» лишние знаки.`, s));
		L.moments.forEach((m: AppGame) => {
			const nm = `Свет, момент «${m.name || m.key || '?'}»`;

			if (!lightKey(m.key)) {
				err(nm + (m.key ? ': в ключе лишние знаки.' : ': нет ключа.'), s);
			}
			vars(nm, m.when);
		});
		L.systems.forEach((x: AppGame) => {
			const nm = `Свет, система «${x.name || x.key}»`;
			const v = x.v && shared(x.v);

			if (!lightKey(x.key)) {
				err(`${nm}: в ключе лишние знаки.`, s);
			}
			if (seen.has(x.key)) {
				err(`${nm}: такой ключ уже есть у другой системы.`, s);
			}
			seen.add(x.key);
			if (x.v && !v) {
				err(`${nm}: общая переменная «${x.v}» удалена.`, s);
			} else if (v && v.personal) {
				err(`${nm}: переменная «${x.v}» — у каждого своя.`, s);
			}
			if (!x.v && !x.row) {
				warn(`${nm}: не выбраны ни переменная, ни строка каскада — на ленте её не будет.`, s);
			}
			if (x.row && !arr(game.cascade?.rows).some(r => r?.name === x.row)) {
				err(`${nm}: в каскаде нет строки «${x.row}».`, s);
			}
			x.tasks.forEach((id: string) => !arr(game.tasks).some(t => t?.id === id) && err(`${nm}: в связанных — удалённое задание.`, s));
			vars(nm, x.urgent);
		});
		if (L.total.by === 'var') {
			vars('Свет, общий прогресс', [{var: L.total.v}]);
		}
		if (L.total.by && seen.has(L.total.key)) {
			err('Свет, общий прогресс: такой ключ уже есть у системы.', s);
		}
	}

	const known = lightKeys(game).map(k => k.id);
	const walk = (x: unknown) => {
		if (Array.isArray(x)) {
			x.forEach(walk);
		} else if (isObj(x)) {
			if (x.type === 'light' && x.op !== 'auto') {
				if (!x.key) {
					err('Действие «Свет (лента)»: не выбран момент.', s);
				} else if (!known.includes(x.key)) {
					warn(`Действие «Свет (лента)»: момента «${x.key}» нет на вкладке «Свет» — убедитесь, что он есть в программе «Свет».`, s);
				}
				if (!L.on) {
					warn('Действие «Свет (лента)» ничего не сделает: в «Сеть и события» → «Свет» центр выключен.', s);
				}
			}
			Object.values(x).forEach(walk);
		}
	};

	[game.codes, game.rules, game.tasks, game.games, game.trips, game.bags].forEach(walk);
}

/** Команды терминала «Телефонам: свет» — момента с таким ключом в пакете нет. */
export function lightScreens(game: AppGame, screens: Array<{name: string; text: string}>): Array<{text: string; passage: string}> {
	const known = lightKeys(game).map(k => k.id);

	return screens.flatMap(p =>
		[...p.text.matchAll(/<<sg-net\s+light\s+(?:"((?:[^"\\]|\\.)*)"|([^\s">]+))/g)]
			.map(m => m[1] ?? m[2] ?? '')
			.filter(k => k !== 'auto' && !known.includes(k))
			.map(k => ({passage: p.name, text: k ? `«Свет»: момента «${k}» нет на вкладке «Свет» окна «Приложение».` : '«Свет»: не выбран момент.'}))
	);
}
