// Конструктор СИГНАЛЫ (КН-09): общие списки терминала — музыка, радио, объявления, строка событий. Каждый хранится одним
// экраном истории; здесь — чтение и запись, реклама «по очереди», ключи строк списка.

import {Announce, announceHeader, announcePassageName, announceTag, readAnnounceGap, readAnnounces, writeAnnounces} from '../../../src/util/signaly/signaly-announce';
import {MusicCatalog, musicHeader, musicPassageName, musicTag, readMusic, writeMusic} from '../../../src/util/signaly/signaly-music';
import {radioHeader, radioPassageName, radioTag, RadioView, readRadios, writeRadios} from '../../../src/util/signaly/signaly-radio';
import {News, readTicker, TickerData, tickerHeader, tickerPassageName, tickerTag, writeTicker} from '../../../src/util/signaly/signaly-ticker';
import {CondNode, parseCond, writeCond} from './cond';

export interface Service<T> {
	header: string;
	name: string;
	read: (text: string) => T;
	tag: string;
	write: (text: string, value: T) => string;
}

export interface Announces {
	gap: number;
	list: Announce[];
}

export const announceService: Service<Announces> = {
	header: announceHeader,
	name: announcePassageName,
	read: text => ({gap: readAnnounceGap(text), list: readAnnounces(text)}),
	tag: announceTag,
	write: (text, v) => writeAnnounces(text, v.list, v.gap)
};
export const musicService: Service<MusicCatalog> = {header: musicHeader, name: musicPassageName, read: readMusic, tag: musicTag, write: writeMusic};
export const radioService: Service<RadioView[]> = {header: radioHeader, name: radioPassageName, read: readRadios, tag: radioTag, write: writeRadios};
/** start — экран, с которого начинается игра: на нём строка, пока другой не выбран. */
export const tickerService = (start: string): Service<TickerData> => ({
	header: tickerHeader,
	name: tickerPassageName,
	read: text => readTicker(text, start),
	tag: tickerTag,
	write: writeTicker
});

const linesOf = (text: string) => text.split('\n').filter(x => x.trim());

/**
 * Записать список, не трогая остального: строка, смысл которой не поменялся, остаётся буква в букву — даже если слова в ней
 * стоят не в том порядке, в каком их пишет программа.
 */
export function writeService<T>(service: Service<T>, old: string, value: T): string {
	const next = service.write(old, value);

	if (!old.trim()) {
		return next;
	}

	const bare = (text: string) => (old.includes(service.header) ? text : text.replace(service.header, '').replace(/^\n+/, ''));
	const same = linesOf(bare(service.write(old, service.read(old))));
	const was = linesOf(old);

	if (same.length !== was.length) {
		return bare(next);
	}

	const known = new Map(same.map((line, i) => [line, was[i]]));
	const lines = bare(next)
		.split('\n')
		.map(line => known.get(line) ?? line);

	return linesOf(lines.join('\n')).join('\n') === was.join('\n') ? old : lines.join('\n').replace(/\s+$/, '') + /\s*$/.exec(old)![0];
}

/* ----- Ключ строки списка: имя, а у второго такого же — ещё и номер ----- */

export const rowKeys = (names: string[]): string[] => {
	const seen = new Map<string, number>();

	return names.map(name => {
		const n = (seen.get(name) ?? 0) + 1;

		seen.set(name, n);
		return n > 1 ? `${name}\u0001${n}` : name;
	});
};

/* ----- Реклама: «по очереди, 2-й из 8» ----- */

const turnRe = /setup\.turn\(\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?)\s*)?\)/;
export const turnMinutes = 6;

export interface Turn {
	/** Которая по очереди и из скольких — считает программа. */
	n: number;
	of: number;
	/** Смена раз в столько минут. */
	minutes: number;
}

/** «По очереди» — одно из условий, которые должны быть верны все сразу. */
const conjuncts = (node: CondNode): CondNode[] => (node.kind === 'group' && node.join === 'and' ? node.items : [node]);
const isTurn = (node: CondNode) => node.kind === 'simple' && node.cond.kind === 'turn';

export function turnOf(expr: string): Turn | undefined {
	const m = turnRe.exec(expr);

	return m && conjuncts(parseCond(expr)).some(isTurn) ? {minutes: Number(m[3]) || turnMinutes, n: Number(m[1]), of: Number(m[2])} : undefined;
}

/** Условие без «по очереди». */
export function withoutTurn(expr: string): string {
	const rest = turnOf(expr) ? conjuncts(parseCond(expr)).filter(x => !isTurn(x)) : undefined;

	return rest ? rest.map(x => writeCond(x, rest.length > 1 ? 'and' : undefined)).join(' and ') : expr;
}

const turnText = (t: Turn) => `setup.turn(${t.n}, ${t.of}${t.minutes === turnMinutes ? '' : `, ${t.minutes}`})`;

export function withTurn(rest: string, turn: Turn): string {
	const node = parseCond(rest);

	return rest.trim() ? `${node.kind === 'group' && node.join === 'or' ? `(${rest.trim()})` : rest.trim()} and ${turnText(turn)}` : turnText(turn);
}

/** Кто с кем чередуется: у кого остальное условие и частота смены одинаковы. */
export const turnGroup = (expr: string): string | undefined => {
	const t = turnOf(expr);

	return t && `${t.minutes}|${expr.replace(turnRe, '*').replace(/\s+/g, ' ').trim()}`;
};

/** Пересчитать «которая из скольких» у всей рекламы — по порядку списка. */
export function retune(news: News[]): News[] {
	const total = new Map<string, number>();
	const groups = news.map(n => turnGroup(n.expr));

	groups.forEach(g => g && total.set(g, (total.get(g) ?? 0) + 1));

	const at = new Map<string, number>();

	return news.map((n, i) => {
		const g = groups[i];

		if (!g) {
			return n;
		}

		const k = (at.get(g) ?? 0) + 1;
		const t = turnOf(n.expr)!;

		at.set(g, k);
		return t.n === k && t.of === total.get(g) ? n : {...n, expr: n.expr.replace(turnRe, turnText({...t, n: k, of: total.get(g)!}))};
	});
}

/* ----- Чего ждёт условие ----- */

/** События телефонов, которых условие ждёт: «ещё не пришло» — не считается. */
export function eventsOf(expr: string): string[] {
	const out = new Set<string>();
	const walk = (node: CondNode) => {
		if (node.kind === 'group') {
			node.items.forEach(walk);
		} else if (node.kind === 'simple' && node.cond.kind === 'phone' && node.cond.phone === 'event' && node.cond.op !== 'off' && node.cond.code) {
			out.add(node.cond.code);
		}
	};

	expr.trim() && walk(parseCond(expr));
	return [...out];
}

/** Глава, названная в условии прямо; нет — undefined. */
export const chapterIn = (expr: string): number | undefined => {
	const m = /setup\.ch\(\)\s+(?:is|eq|gte)\s+(\d+)/.exec(expr);

	return m ? Number(m[1]) : undefined;
};
