// Конструктор СИГНАЛЫ (КН-06): журнал пробы — что прошло между терминалом и телефоном, словами.
// Сообщения и ключи — протокол центра (signaly-app, docs/06_NETWORK.md). Служебное (связь, заряд, копии) не показывается.

import type {AppGame} from '../../../src/util/signaly/signaly-app';
import {lightKeys} from '../../../src/util/signaly/signaly-app-light';
import {Dict} from './names';
import {answersOf, normName} from './phone-side';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface WireNames {
	acc: (who: unknown) => string;
	app: (id: unknown) => string;
	/** Код — названием: файл, который он открывает, или подпись на QR. */
	code: (code: unknown) => string;
	event: (name: unknown) => string;
	file: (id: unknown) => string;
	/** Ждёт ли кто-нибудь на телефонах этого события. */
	hears: (name: unknown) => boolean;
	/** Момент света — названием. */
	light: (key: unknown) => string;
	room: (id: unknown) => string;
	task: (id: unknown) => string;
	trip: (id: unknown) => string;
	variable: (name: unknown) => string;
}

const list = (v: unknown): AppGame[] => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);

/** Служебная заметка агента вместо подписи — не название. */
export const goodName = (s: unknown) => (/^\s*черновик агента/i.test(String(s ?? '')) ? '' : String(s ?? '').trim());

export function wireNames(game: AppGame, dict: Dict): WireNames {
	const by = (key: string, field: string) => (id: unknown) => {
		const found = list(game[key]).find(x => String(x.id) === String(id));

		return `«${found?.[field] || id}»`;
	};
	const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
	const lights = lightKeys(game);

	return {
		acc: who => {
			const w = String(who ?? '').replace(/^(acc:|num:|#)/, '');
			const a = list(game.accounts).find(x => String(x.id) === w || String(x.num) === w);

			return a ? String(a.name || w) : w;
		},
		app: by('apps', 'name'),
		code: code => {
			const c = list(game.codes).find(x => String(x.code) === String(code));
			const place = [...list(game.rooms), ...list(game.boxes)].find(x => String(x.code) === String(code));
			const badge = list(game.accounts).find(x => String(x.badge) === String(code) || String(x.login) === String(code));
			const opens = list(game.blocks).find(x => x.id === (Array.isArray(c?.opens) ? c!.opens[0] : undefined));

			return goodName(opens?.title) || goodName(c?.qrName) || goodName(c?.label) || goodName(place?.name) || (badge ? `бейдж: ${badge.name}` : '') || String(code ?? '');
		},
		event: name => {
			const text = goodName(dict.events[String(name)]);

			return text && text !== name ? `«${name}» (${cut(text, 70)})` : `«${name}»`;
		},
		file: by('blocks', 'title'),
		hears: name => answersOf(game, String(name)).any,
		light: key => `«${lights.find(x => x.id === String(key))?.name ?? key}»`,
		room: by('rooms', 'name'),
		task: by('tasks', 'title'),
		trip: by('trips', 'name'),
		variable: name => {
			const [n, who] = String(name).split('@');
			const label = dict.vars[n];

			return `«${label ? cut(label, 60) : n}»${who ? ` (${list(game.accounts).find(x => x.id === who)?.name ?? who})` : ''}`;
		}
	};
}

const value = (v: unknown) => (v === true ? 'да' : v === false ? 'нет' : v === null || v === undefined ? 'пусто' : typeof v === 'object' ? 'записано' : String(v));
const cut = (s: unknown, n = 60) => {
	const text = String(s ?? '').replace(/\s+/g, ' ').trim();

	return text.length > n ? `${text.slice(0, n - 1)}…` : text;
};
const roomSt: Record<string, string> = {better: 'открыт полностью', locked: 'закрыт', open: 'открыт', truth: 'правда', unknown: 'неизвестен'};
const fn: Record<string, string> = {broken: 'сломана', denied: 'недоступна', hidden: 'скрыта', on: 'работает'};

/** Кому: адреса протокола — словами. */
export function wireWhom(to: unknown, n: WireNames): string {
	const all = (Array.isArray(to) ? to : [to]).map(String);

	if (all.includes('all')) {
		return 'всем';
	}

	const words = all
		.filter(x => !/^acc:@/.test(x))
		.map(x => (x === 'role:terminal' ? 'терминалу' : x === 'role:master' ? 'мастеру' : x === 'role:phone' ? 'всем телефонам' : /^dev:/.test(x) ? 'устройству' : n.acc(x)));

	return [...new Set(words)].join(', ') || 'мастеру';
}

export interface WireText {
	text: string;
	whom: string;
}

function message(kind: string, b: any, whom: string, n: WireNames, from: string): WireText | undefined {
	switch (kind) {
		case 'event':
			// Терминал шлёт событие мастеру, а разбирают его правила центра: кому что — в пакете игры.
			return from === 'terminal'
				? {text: `событие ${n.event(b.name)}${n.hears(b.name) ? '' : ' — на телефонах его никто не ждёт'}`, whom: 'правилам телефонов'}
				: {text: `событие ${n.event(b.name)}`, whom};
		case 'notify':
			return {text: `уведомление «${cut(b.title, 40)}»${b.text ? `: ${cut(b.text)}` : ''}`, whom};
		case 'open':
			return {text: `открыть: ${(b.blocks ?? []).map(n.file).join(', ') || cut(b.title)}`, whom};
		case 'glitch':
			return {text: `сбой «${b.id || 'случайный'}»`, whom};
		case 'fix':
			return {text: b.id ? `снять сбой «${b.id}»` : 'снять все сбои', whom};
		case 'module':
			return {text: `функция «${b.id}» — ${fn[b.on] ?? b.on}`, whom};
		case 'app':
			return {text: `инструмент ${n.app(b.id)}`, whom};
		case 'item':
			return {text: 'предмет передан', whom};
		case 'chat':
			return {text: `сообщение: ${cut(b.text) || 'снимок'}`, whom};
		case 'code':
			return {text: b.phrase && !b.code ? `сказано «${cut(b.phrase, 40)}»` : `введён код «${cut(n.code(b.code), 60)}»`, whom};
		case 'term':
			return {
				text: Object.entries({...b.set, ...b.add})
					.map(([k, v]) => `${n.variable(k)} ${b.add && k in b.add ? `+${v}` : `= ${value(v)}`}`)
					.join(', '),
				whom
			};
		case 'color':
			return {text: 'смена цвета экрана', whom};
		case 'torch':
			return {text: `мигнуть вспышкой (${b.n ?? 1})`, whom};
		case 'beep':
			return {text: 'короткий сигнал', whom};
		case 'vote-close':
			return {text: 'голосование закончилось', whom};
		case 'extra':
			return {text: `сообщение вне игры: ${cut(b.text)}`, whom};
		case 'report':
			return {text: `доклад: ${cut(b.text)}`, whom};
		case 'signed':
			return {text: 'вторая подпись пришла', whom};
		default:
			return undefined;
	}
}

type KeyPhrase = (v: any, id: string, n: WireNames, add: unknown) => string | undefined;

/** Ключ состояния до «:» → фраза. Нет в списке — служебное. */
const keys: Record<string, KeyPhrase> = {
	alarm: v => (v?.on ? `авария «${cut(v.title || v.text, 40)}»` : 'убрать аварию'),
	bag: () => 'багаж: найдено',
	blk: (v, id, n) => (v ? `экран закрыт у: ${n.acc(id)}` : `экран снова открыт у: ${n.acc(id)}`),
	brk: (v, id, n) => `проникли: ${id === '@cabinet' ? 'медшкафчик' : n.room(id)}`,
	cascade: v => (v?.on ? `каскад поломок: цело ${v.ok ?? '?'} из ${v.total ?? '?'}` : 'каскад поломок закончен'),
	chapter: v => `глава ${v?.n}`,
	countdown: v => (v?.on ? `отсчёт${v.title ? ` «${cut(v.title, 40)}»` : ''}` : 'убрать отсчёт'),
	daydone: (v, id) => (v ? `глава ${id}: день закончен` : undefined),
	dayend: (v, id, n) => (v ? `${n.acc(id)}: «конец дня»` : undefined),
	duel: v => (v ? 'потасовка' : 'потасовка закончена'),
	final: v => (v ? `финал: ${v.st === 'wait' ? 'ждут решения' : 'после решения'}` : 'финал убран'),
	hkcut: (v, id, n) => `взлом прерван: ${n.acc(id)}`,
	inter: v => (v ? `интерлюдия ${v.n}` : 'интерлюдия закончена'),
	interdone: (v, id) => `интерлюдия ${id} закончена`,
	line: (v, id, n) => `${n.acc(id)}: дозвон на горячую линию`,
	light: (v, id, n) => (!v ? `свет: убрать ${n.light(id)}` : v.ev ? `свет: событие ${n.light(id)}` : `свет: включить ${n.light(id)}${v.until ? ' на время' : ''}`),
	lightscene: (v, id, n) => (v?.key ? `свет: показать ${n.light(v.key)}` : 'свет: по ходу игры'),
	lock: v => (v?.on ? 'приложения заблокированы' : 'приложения разблокированы'),
	psydone: v => (v ? 'психотест проведён' : undefined),
	reveal: (v, id, n) => {
		const [who, ...file] = id.split(':');

		return v ? `${who === 'term' ? 'на терминале открыта запись' : `${n.acc(who)}: раскрытие`} ${n.file(file.join(':'))}` : `убрана запись ${n.file(file.join(':'))}`;
	},
	room: (v, id, n) => `отсек ${n.room(id)} — ${roomSt[v?.st] ?? 'как в пакете'}`,
	scene: v => (v ? 'сцена' : undefined),
	shame: v => (v ? 'порицание' : undefined),
	sheet: v => (v ? 'красный лист опознан' : undefined),
	shot: v => (v ? 'выстрел' : undefined),
	speech: v => (v ? 'речь по кускам' : undefined),
	take: (v, id, n) => (v ? `${n.acc(id)}: принято вещество` : undefined),
	tablet: (v, id, n) => (v ? `планшет: ${n.acc(id.split(':')[0])}` : undefined),
	task: (v, id, n) => (v ? `задание ${n.task(id.split('@')[0])} — ${v.st === 'done' ? 'выполнено' : 'закрыто'}` : undefined),
	taskasg: (v, id, n) => (v?.acc ? `задание ${n.task(id)} — назначено: ${n.acc(v.acc)}` : undefined),
	taskopen: (v, id, n) => (v ? `задание ${n.task(id)} — открыто` : undefined),
	termbusy: v => (v ? 'терминал занят' : 'терминал свободен'),
	topline: v => (v ? `строка вверху: «${cut(v.text, 40)}»` : undefined),
	trip: (v, id, n) => (v?.id ? `экспедиция ${n.trip(v.id)} — ${v.st === 'wait' ? 'собираются' : v.st === 'on' ? 'идёт' : 'закончена'}` : 'экспедиции нет'),
	tripdone: (v, id, n) => (v ? `экспедиция ${n.trip(id)} пройдена` : undefined),
	var: (v, id, n, add) => (add === undefined ? `${n.variable(id)} = ${value(v)}` : `${n.variable(id)} ${Number(add) < 0 ? '−' : '+'}${Math.abs(Number(add))}`),
	vote: v => (v?.on ? `голосование «${cut(v.title, 40)}»` : 'голосование убрано')
};

/** Сообщение протокола → строка журнала; undefined — служебное. from — кто прислал: terminal, phone, center, you. */
export function wireText(m: Record<string, any>, n: WireNames, from: string): WireText | undefined {
	if (m.t === 'msg') {
		return message(String(m.kind), m.body ?? {}, wireWhom(m.to, n), n, from);
	}
	if (m.t === 'set' || m.t === 'state') {
		const [, name, id = ''] = /^([a-z]+)(?:[:@](.*))?$/i.exec(String(m.key)) ?? [];
		const text = name ? keys[name]?.(m.value, id, n, m.add) : undefined;

		// «alarm@a5» — только этому персонажу.
		return text ? {text, whom: name === 'alarm' && id ? n.acc(id) : 'всем'} : undefined;
	}
	return undefined;
}

/** Есть ли в истории терминала (не в данных телефонов) это событие. */
export const terminalHears = (texts: string[], event: string) => {
	const want = `"${normName(event)}"`;

	return texts.some(t => normName(t).includes(want));
};
