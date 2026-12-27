// Конструктор СИГНАЛЫ: «Попробовать» — какие переменные и события поставить, чтобы условие стало верным
// (или неверным). Нужно, чтобы открыть экран сразу в том состоянии, где видна выбранная деталь.

import {CompareOp, CondNode, parseCond} from './cond';
import {blockOf, Part, partAt} from './parts';

export interface Setup {
	vars: Record<string, string | number | boolean | Record<string, boolean>>;
	/** Что «пришло с телефонов»: «event|имя|номер» → сколько раз. */
	got: Record<string, number>;
	/** Заходы на экраны. */
	visits: Record<string, number>;
	chapter?: number;
	/** Отметки: список → строки. */
	marks: Record<string, string[]>;
	/** Конструктор-03: есть ли новые в «Списках сообщений» (события ставит сама проба). */
	messages?: boolean;
	/** Конструктор-04: экспедиция приложения и её стадия. */
	trip?: {id: string; st: string};
	/** Конструктор-05: «случайно» — из скольких → который выпадет при первом показе. */
	chance?: Record<string, number>;
	/** КН-06: личные переменные «у каждого своя» — держит центр: имя, персонаж (номер или id), значение. */
	personal?: Array<{name: string; acc: string; value: number}>;
	/** КН-06: какой экран должен быть открыт («когда открыт экран …»). */
	screen?: string;
	/** Условия, которые сами поставить не смогли. */
	unknown: string[];
}

export const emptySetup = (): Setup => ({vars: {}, got: {}, visits: {}, marks: {}, unknown: []});

const kindNames: Record<string, string> = {entered: 'кто ввёл код', personal: 'сколько набрал персонаж за последние минуты', turn: 'показ по очереди'};

const number = (op: CompareOp, n: number, want: boolean): number => {
	const need = want ? op : ({eq: 'ne', ne: 'eq', gt: 'le', lt: 'ge', ge: 'lt', le: 'gt'} as const)[op];

	return need === 'ne' || need === 'gt' ? n + 1 : need === 'lt' ? n - 1 : n;
};

export function satisfy(node: CondNode, want: boolean, s: Setup): Setup {
	switch (node.kind) {
		case 'not':
			return satisfy(node.item, !want, s);
		case 'group': {
			// Все — когда «и» верно или «или» неверно; иначе хватает одного.
			const all = (node.join === 'and') === want;

			(all ? node.items : node.items.slice(0, 1)).forEach(item => satisfy(item, want, s));
			return s;
		}
		case 'var':
			s.vars[node.name] = typeof node.value === 'number' ? number(node.op, node.value, want) : (node.op === 'eq') === want ? node.value : typeof node.value === 'boolean' ? !node.value : '';
			return s;
		case 'digit':
			s.vars[node.name] = (node.op === 'eq') === want ? node.value : node.value + 1;
			return s;
		case 'chapter':
			s.chapter = Math.max(1, number(node.op, node.value, want));
			return s;
		case 'screen':
			// «Любой, кроме этого» — подойдёт и тот, что открыт.
			if ((node.op === 'eq') === want) {
				s.screen = node.screen;
			}
			return s;
		case 'simple': {
			const c = node.cond;
			const n = Number(c.value) || 0;
			const count = c.op === 'off' ? (want ? 0 : 1) : c.op === 'on' ? (want ? 1 : 0) : c.op === 'new' ? (want ? 1 : 0) : number(c.op as CompareOp, n, want);

			if (c.kind === 'phone') {
				s.got[`${c.phone}|${c.code}|${c.person ?? ''}`] = Math.max(0, count);
			} else if (c.kind === 'visits') {
				s.visits[c.screen ?? ''] = Math.max(0, count);
			} else if (c.kind === 'marks') {
				// Одна строка — её саму, «сколько отмечено» — столько же безымянных отметок.
				s.marks[c.list ?? ''] = c.item ? (count ? [c.item] : []) : Array.from({length: Math.max(0, count)}, (_, i) => `проба ${i + 1}`);
			} else if (c.kind === 'messages') {
				s.messages = (c.op === 'on') === want;
			} else if (c.kind === 'trip') {
				s.trip = {id: c.trip ?? '', st: want ? c.stage ?? '' : c.stage ? '' : 'wait'};
			} else if (c.kind === 'calm') {
				// Зависит от самого экрана (тег sg-solo) — ставить нечего.
			} else if (c.kind === 'chance') {
				const of = Math.max(1, c.of ?? 1);

				// Не выпал этот — выпал следующий по кругу.
				s.chance = {...s.chance, [of]: want ? n : (n % of) + 1};
			} else if (c.kind === 'music') {
				s.vars.sgMusic = want === (c.op === 'on') ? {playing: true} : {playing: false};
			} else if (c.kind === 'personal' && !c.minutes) {
				s.personal = [...(s.personal ?? []), {name: c.name, acc: c.person ?? '', value: Math.max(0, count)}];
			} else if (c.kind) {
				s.unknown.push(kindNames[c.kind] ?? c.kind);
			} else if (c.op === 'on' || c.op === 'off') {
				s.vars[c.name] = (c.op === 'on') === want;
			} else if (typeof c.value === 'number') {
				s.vars[c.name] = number(c.op as CompareOp, c.value, want);
			} else {
				s.vars[c.name] = (c.op === 'eq') === want ? c.value! : typeof c.value === 'boolean' ? !c.value : '';
			}
			return s;
		}
		default:
			s.unknown.push('условие, записанное кодом');
			return s;
	}
}

/**
 * Проба события: before — как было до него, after — что должно случиться. Глава, заходы, отметки и личные переменные стоят
 * заранее; переменные, экспедиция и то, что приходит с телефонов, меняются в самый миг — иначе событие случилось бы сразу.
 */
export function eventSetups(node: CondNode): {after: Setup; before: Setup} {
	const after = satisfy(node, true, emptySetup());
	const before: Setup = {...emptySetup(), chapter: after.chapter, marks: after.marks, personal: after.personal, unknown: after.unknown, visits: after.visits};

	(node.kind === 'group' && node.join === 'and' ? node.items : [node]).forEach(item => {
		const no = satisfy(item, false, emptySetup());

		Object.keys(no.vars).forEach(name => name in after.vars && (before.vars[name] = no.vars[name]));
		if (after.trip && no.trip) {
			before.trip = no.trip;
		}
	});
	return {after, before};
}

/** Что поставить, чтобы деталь по этому адресу была видна. */
export function setupFor(parts: Part[], path: string, text = ''): Setup {
	const s = emptySetup();
	const steps = path.split('.');

	for (let i = 1; i < steps.length; i += 2) {
		const slots = partAt(parts, steps.slice(0, i).join('.'))?.slots ?? [];
		const at = slots.findIndex(x => x.key === steps[i]);

		if (at < 0 || !/^(if\d+|else)$/.test(steps[i])) {
			continue;
		}
		// Прошлые ветки — неверны, своя — верна. Своя ставится последней: она важнее.
		slots.slice(0, at).forEach(x => x.expr !== undefined && satisfy(parseCond(x.expr), false, s));
		if (slots[at].expr !== undefined) {
			satisfy(parseCond(slots[at].expr!), true, s);
		}
	}

	// Сама деталь тоже ждёт событий: без них список пуст, а шкала стоит.
	const part = partAt(parts, path);

	if (part?.block === 'messages') {
		s.messages = s.messages ?? true;
	} else if ((part?.block === 'scale' || part?.block === 'inbox') && text) {
		(blockOf(text, part)?.options ?? []).forEach(o => {
			const event = String(o.values.after ?? '');

			if (event) {
				s.got[`event|${event}|`] = Math.max(1, s.got[`event|${event}|`] ?? 1);
			}
		});
	}
	return s;
}
