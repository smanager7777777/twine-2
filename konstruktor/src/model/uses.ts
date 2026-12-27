// Конструктор СИГНАЛЫ (КН-07): «Где используется» — у задания, QR-кода и события. Ищет во всей игре: в списках телефонов
// (правила, коды, файлы, мини-игры…) и на экранах терминала; у каждой строки — место, которое открывает щелчок.

import type {AppGame} from '../../../src/util/signaly/signaly-app';
import {findEvent} from '../../../src/util/signaly/signaly-events';
import {pathAt} from './edit';
import {roomWords} from './phone-phrases';
import {normName} from './phone-side';
import {isEvent, isScreen} from './story-file';

/** Записи телефонов, у которых в конструкторе своё окно (КН-08); item — предмет или инструмент. */
export type RecordKind = 'alarm' | 'box' | 'chapter' | 'dep' | 'file' | 'game' | 'glitch' | 'item' | 'notice' | 'person' | 'psy' | 'res' | 'room' | 'rule';
/** Записи общих списков терминала (КН-09): объявление, сообщение строки событий, папка или трек, вид радио. */
export type ServiceKind = 'announce' | 'music' | 'news' | 'radio';

export type Place =
	| {kind: 'screen'; name: string; at: number}
	| {kind: RecordKind | ServiceKind | 'code' | 'event' | 'task'; id: string}
	/** Вкладка окна «Приложение»: раздел и номер в списке. */
	| {kind: 'app'; tab: string; index: number}
	| {kind: 'window'; name: 'busy' | 'keys' | 'looks' | 'variables'};

export interface Use {
	/** Что это: «Экран», «Правило», «QR-код». */
	what: string;
	title: string;
	/** Как связано: «ждёт этого события». */
	how: string;
	/** Событие: присылает (true) или ждёт. */
	sends?: boolean;
	place: Place;
}

export type Target = {kind: 'code'; code: string; id: string} | {kind: 'event' | 'var'; name: string} | {kind: RecordKind | 'task'; id: string}
	/** Папка (track — трек в ней). */
	| {kind: 'music'; folder: string; track?: string}
	| {kind: 'announce' | 'radio'; name: string};

interface Hit {
	/** Название раздела пакета: rules, tasks, codes… */
	root: string;
	index: number;
	item: AppGame;
	/** Прямой хозяин строки: действие, задание, строка каскада. */
	owner: AppGame;
	/** Поле, в котором она стоит. */
	key: string;
	/** Поля по пути от записи списка: «okActions». */
	path: string[];
	value: string;
}

interface ScreenHit {
	name: string;
	event: boolean;
	text: string;
	at: number;
	/** Команда, внутри которой стоит строка: «sg-net», «sg-event», «setup.phone». */
	macro: string;
	/** Слово перед строкой: tasks, on, off, after, code, to. */
	word: string;
	/** Не экран, а общий список: объявления, строка событий, музыка — и какая это в нём запись. */
	service?: {item: string; kind: ServiceKind; title: string};
	value: string;
}

export interface UseIndex {
	game: AppGame;
	hits: Map<string, Hit[]>;
	screens: Map<string, ScreenHit[]>;
	/** Все тексты игры — код бывает и внутри текста. */
	texts: Hit[];
	/** Имена всех событий телефонов и терминала, как записаны. */
	events: string[];
	/** Экраны и события терминала: счётчики в них — «$имя», без кавычек. */
	passages: Array<{name: string; tags: string[]; text: string}>;
	/** И общие списки терминала: коды, горячие клавиши, главы. */
	everything: Array<{name: string; tags: string[]; text: string}>;
}

const push = <T>(map: Map<string, T[]>, key: string, value: T) => {
	const list = map.get(key);

	if (list) {
		list.push(value);
	} else {
		map.set(key, [value]);
	}
};

/** Поля, где стоит имя события (а не случайно такое же слово). */
const eventKeys = new Set(['after', 'doneEvent', 'evNo', 'evYes', 'event', 'miss', 'openEvent']);
const isEventHit = (h: Hit) => (h.key === 'name' ? h.owner.type === 'event' : eventKeys.has(h.key) && !(h.root === 'tasks' && h.key === 'after'));

const macroAt = (text: string, at: number): {macro: string; word: string} => {
	const from = Math.max(0, at - 6000);
	const before = text.slice(from, at);
	const call = /setup\.([\w.]+)\(\s*(?:"(?:\\.|[^"\\])*"\s*,\s*)*$/.exec(before);
	const open = before.lastIndexOf('<<');
	const name = /^<<\/?([\w-]+)/.exec(before.slice(open))?.[1] ?? '';

	return {macro: call ? `setup.${call[1]}` : name, word: /(\w+)\s+$/.exec(before)?.[1] ?? ''};
};

/** Общие списки терминала: в них события тоже ждут и присылают. */
const services: Record<string, {kind: ServiceKind; what: string; waits: string}> = {
	'sg-announce': {kind: 'announce', waits: 'звучит после него', what: 'Объявление'},
	'sg-music': {kind: 'music', waits: 'доступна после него', what: 'Музыка'},
	'sg-ticker': {kind: 'news', waits: 'строка идёт после него', what: 'Строка событий'}
};
const serviceOf = (p: {tags: string[]}) => services[p.tags.find(t => services[t]) ?? ''];

/** Деталь и её слово, которыми терминал сам присылает событие. */
const sending: Record<string, string> = {
	'sg-announce done': 'присылает его, когда договорено',
	'sg-announce timerevent': 'присылает его, когда кончился отсчёт',
	'sg-cascade failevent': 'присылает его, если не успели',
	'sg-cascade winevent': 'присылает его, когда всё починено',
	'sg-decision event': 'присылает его с номером итога',
	'sg-finale event': 'присылает его, когда экран открыли',
	'sg-ink event': 'присылает его, когда пройдено',
	'sg-letters event': 'присылает его, когда письма кончились',
	'sg-synth event': 'присылает его, когда готово'
};

/** Все строки в кавычках на экране; eventName — это точно имя события. */
function screenHits(p: {name: string; tags: string[]; text: string}): Array<{eventName: boolean; hit: ScreenHit}> {
	const out: Array<{eventName: boolean; hit: ScreenHit}> = [];

	for (const m of p.text.matchAll(/"((?:\\.|[^"\\])*)"/g)) {
		if (!m[1].trim() || m[1].length > 600) {
			continue;
		}

		const hit: ScreenHit = {at: m.index!, event: isEvent(p), name: p.name, text: p.text, ...macroAt(p.text, m.index!), value: m[1]};
		const service = serviceOf(p);

		if (service) {
			const items = [...p.text.slice(0, m.index).matchAll(/^<<sg-(announce|folder|news|track)\s+"((?:\\.|[^"\\])*)"/gm)];
			const last = items[items.length - 1];
			const title = (last?.[2] ?? '').replace(/\\(.)/g, '$1');
			const folder = last?.[1] === 'track' ? items.filter(x => x[1] === 'folder').pop()?.[2].replace(/\\(.)/g, '$1') : undefined;

			hit.service = {item: folder === undefined ? title : `${folder}/${title}`, kind: service.kind, title};
		}
		if (sending[`${hit.macro} ${hit.word}`] || /^sg-(announce|cascade-row) event$/.test(`${hit.macro} ${hit.word}`)) {
			// Решение присылает имя с номером итога: «итог-1».
			(hit.macro === 'sg-decision' ? [1, 2, 3].map(n => ({...hit, value: `${hit.value}-${n}`})) : [hit]).forEach(x => out.push({eventName: true, hit: x}));
			continue;
		}

		const before = p.text.slice(Math.max(0, m.index! - 24), m.index);

		out.push({eventName: (hit.macro === 'sg-net' && /<<sg-net\s+event\s+$/.test(before)) || (/^setup\.phone(New)?$/.test(hit.macro) && /\(\s*"event"\s*,\s*$/.test(before)), hit});
	}
	return out;
}

export function makeUses(game: AppGame, passages: Array<{name: string; tags: string[]; text: string}>): UseIndex {
	const out: UseIndex = {everything: passages.filter(p => isScreen(p) || p.tags.some(x => /^sg-(chapters|codes|keys)$/.test(x))), events: [], game, hits: new Map(), passages: passages.filter(isScreen), screens: new Map(), texts: []};
	const names = new Map<string, string>();
	const event = (name: string) => names.has(normName(name)) || names.set(normName(name), name.trim());
	const walk = (value: unknown, base: Omit<Hit, 'key' | 'owner' | 'path' | 'value'>, owner: AppGame, key: string, path: string[]) => {
		if (Array.isArray(value)) {
			value.forEach(x => walk(x, base, owner, key, path));
		} else if (value && typeof value === 'object') {
			Object.entries(value).forEach(([k, x]) => walk(x, base, value as AppGame, k, [...path, k]));
		} else if (typeof value === 'string' && value.trim()) {
			const hit: Hit = {...base, key, owner, path, value};

			if (value.length > 60 || /\s/.test(value.trim())) {
				out.texts.push(hit);
			}
			if (value.length <= 80) {
				push(out.hits, normName(value), hit);
				if (isEventHit(hit)) {
					event(value);
				}
			}
		}
	};

	Object.entries(game).forEach(([root, value]) => {
		if (Array.isArray(value)) {
			value.forEach((item, index) => item && typeof item === 'object' && walk(item, {index, item, root}, item, '', []));
		} else if (value && typeof value === 'object') {
			walk(value, {index: 0, item: value as AppGame, root}, value as AppGame, '', []);
		}
	});
	passages.filter(p => isScreen(p) || serviceOf(p)).forEach(p =>
		screenHits(p).forEach(({eventName, hit}) => {
			push(out.screens, normName(hit.value), hit);
			if (hit.value.includes(',')) {
				hit.value.split(',').forEach(x => x.trim() && push(out.screens, normName(x), hit));
			}
			if (eventName) {
				event(hit.value);
			}
		})
	);
	out.events = [...names.values()].sort((a, b) => a.localeCompare(b, 'ru'));
	return out;
}

/* ----- Как называется место ----- */

const clean = (s: unknown) => (/^\s*черновик агента/i.test(String(s ?? '')) ? '' : String(s ?? '').trim());

/** Раздел пакета → что это и где открывается. */
const roots: Record<string, {what: string; title?: (x: AppGame) => unknown; place: (h: Hit) => Place}> = {
	accounts: {place: h => ({id: String(h.item.id), kind: 'person'}), title: x => x.name, what: 'Персонаж'},
	alarms: {place: h => ({id: String(h.item.id), kind: 'alarm'}), what: 'Авария'},
	apps: {place: h => ({id: String(h.item.id), kind: 'item'}), what: 'Предмет'},
	bags: {place: h => (h.item.owner ? {id: String(h.item.owner), kind: 'person'} : {index: 0, kind: 'app', tab: 'scenes'}), what: 'Вещи персонажа'},
	blocks: {place: h => ({id: String(h.item.id), kind: 'file'}), what: 'Файл'},
	boxes: {place: h => ({id: String(h.item.id), kind: 'box'}), what: 'Лоток с веществом'},
	cabinet: {place: () => ({id: '#cabinet', kind: 'res'}), title: () => 'медицинский шкаф', what: 'Вещества'},
	cascade: {place: () => ({index: 0, kind: 'app', tab: 'scenes'}), title: () => 'каскад поломок', what: 'Приложение'},
	chapters: {place: h => ({id: String(h.index + 1), kind: 'chapter'}), what: 'Глава'},
	codes: {place: h => ({id: String(h.item.id), kind: 'code'}), title: x => clean(x.note) || clean(x.comment) || clean(x.label) || clean(x.qrName) || x.code, what: 'QR-код'},
	deps: {place: h => ({id: String(h.item.id), kind: 'dep'}), what: 'Зависимость'},
	duel: {place: () => ({index: 0, kind: 'app', tab: 'scenes'}), title: () => 'потасовка', what: 'Приложение'},
	games: {place: h => ({id: String(h.item.id), kind: 'game'}), title: x => clean(x.name) || clean(x.title), what: 'Мини-игра'},
	glitches: {place: h => ({id: String(h.item.id), kind: 'glitch'}), what: 'Сбой'},
	ideo: {place: () => ({id: '#ideo', kind: 'task'}), title: () => 'Особые задания', what: 'Задания'},
	notices: {place: h => ({id: String(h.item.id), kind: 'notice'}), what: 'Уведомление'},
	psy: {place: h => ({id: String(h.item.id), kind: 'psy'}), what: 'Психотест'},
	rooms: {place: h => ({id: String(h.item.id), kind: 'room'}), what: 'Отсек'},
	tools: {place: h => ({id: h.path[0] ?? 'look', kind: 'item'}), title: () => 'главный предмет', what: 'Предмет'},
	rules: {place: h => ({id: String(h.item.id), kind: 'rule'}), what: 'Правило'},
	tasks: {place: h => ({id: String(h.item.id), kind: 'task'}), what: 'Задание'},
	res: {place: h => ({id: String(h.item.id), kind: 'res'}), title: x => x.name, what: 'Вещество'},
	speeches: {place: h => ({index: h.index, kind: 'app', tab: 'scenes'}), title: x => x.name, what: 'Речь'},
	votes: {place: h => ({index: h.index, kind: 'app', tab: 'events/votes'}), what: 'Голосование'},
	termPlan: {place: () => ({kind: 'window', name: 'busy'}), title: x => [`глава ${x.ch || 1}`, clean(x.title)].filter(Boolean).join(', '), what: 'Карта занятости'},
	trips: {place: () => ({index: 0, kind: 'app', tab: 'scenes'}), title: x => x.name, what: 'Экспедиция'}
};

/** Место записи пакета: по разделу, самой записи и её номеру («Проверка»). */
export const placeOf = (root: string, item: AppGame, index: number): Place | undefined => roots[root]?.place({index, item, key: '', owner: item, path: [], root, value: ''});

const titleOf = (h: Hit) => {
	const root = roots[h.root];

	return clean(root?.title ? root.title(h.item) : h.item.title || h.item.name) || clean(h.item.comment) || String(h.item.id ?? '');
};

/** Когда выполняется список действий. */
const lists: Record<string, string> = {
	doneActions: 'когда пройдено',
	failActions: 'при провале',
	fixActions: 'когда починено',
	getActions: 'при получении задания',
	okActions: 'при победе',
	readActions: 'когда прочитано',
	startActions: 'в начале',
	trapActions: 'если это ловушка'
};
const when = (h: Hit) => {
	const step = h.path.find(p => lists[p]);

	return step ? ` — ${lists[step]}` : h.root === 'tasks' && h.path[0] === 'actions' ? ' — за выполнение' : '';
};

const fromGame = (h: Hit, how: string, sends?: boolean): Use => ({
	how: `${how}${when(h)}`,
	place: roots[h.root]?.place(h) ?? {index: 0, kind: 'app', tab: 'general'},
	sends,
	title: titleOf(h),
	what: roots[h.root]?.what ?? 'Приложение'
});

const fromScreen = (h: ScreenHit, how: string, sends?: boolean): Use =>
	h.service
		? {how, place: {id: h.service.item, kind: h.service.kind}, sends, title: h.service.title, what: Object.values(services).find(s => s.kind === h.service!.kind)!.what}
		: {how, place: {at: h.at, kind: 'screen', name: h.name}, sends, title: h.name, what: h.event ? 'Событие терминала' : 'Экран'};

/* ----- Задание ----- */

const taskOps: Record<string, string> = {done: 'выполняет его', drop: 'снимает его', open: 'открывает его'};

function taskUses(ix: UseIndex, id: string): Use[] {
	const key = normName(id);
	const game = (ix.hits.get(key) ?? []).flatMap(h => {
		if (h.owner.type === 'task' && h.key === 'task') {
			return [fromGame(h, taskOps[h.owner.op] ?? taskOps.done)];
		}
		if (h.root === 'tasks' && h.key === 'after') {
			return [fromGame(h, 'ждёт, пока оно не выполнено')];
		}
		return h.root === 'ideo' && h.key === 'task' ? [fromGame(h, 'за него — «Благодарность»')] : [];
	});
	const screens = (ix.screens.get(key) ?? []).filter(h => h.word === 'tasks').map(h => fromScreen(h, 'плитка системы ждёт его выполнения'));

	return unique([...game, ...screens]);
}

/* ----- Событие ----- */

function eventHow(h: Hit): {how: string; sends?: boolean} {
	if (h.owner.type === 'event') {
		return {how: 'присылает его', sends: true};
	}
	if (h.key === 'evYes' || h.key === 'evNo') {
		return {how: h.key === 'evYes' ? 'присылает, если согласились' : 'присылает, если отказались', sends: true};
	}
	if (h.root === 'tasks') {
		return h.key === 'openEvent' ? {how: 'открывается от него'} : {how: 'выполнено, когда оно пришло'};
	}
	if (h.root === 'cascade') {
		return h.key === 'miss' ? {how: 'присылает, если не успели', sends: true} : {how: 'поломка починена'};
	}
	if (h.root === 'termPlan') {
		return {how: h.key === 'after' ? 'сцена на терминале — после него' : 'терминал ждёт его в этой сцене'};
	}
	return {how: 'срабатывает от него'};
}

function screenEventHow(h: ScreenHit): {how: string; sends?: boolean} | undefined {
	const sent = sending[`${h.macro} ${h.word}`];

	if (sent) {
		return {how: sent, sends: true};
	}
	if (h.service) {
		return h.word === 'event' || /^setup\.phone/.test(h.macro) ? {how: Object.values(services).find(s => s.kind === h.service!.kind)!.waits} : undefined;
	}
	switch (h.macro) {
		case 'sg-net':
			return {how: 'присылает его', sends: true};
		case 'sg-after-video':
			return {how: 'присылает его после видео', sends: true};
		case 'sg-got':
			return {how: 'делает вид, что оно пришло', sends: true};
		case 'setup.phone':
		case 'setup.phoneNew':
			return {how: h.event ? 'случается от него' : 'ждёт его'};
		case 'sg-message':
			return h.word === 'to' ? undefined : {how: h.word === 'off' ? 'строка пропадает после него' : 'строка появляется после него'};
		case 'sg-cascade-row':
			return h.word === 'event' ? {how: 'поломка починена, когда оно пришло'} : undefined;
		case 'sg-inbox-row':
		case 'sg-scale-row':
			return {how: 'начинается после него'};
		case 'sg-silence':
			return {how: h.word === 'off' ? 'присылает в конце тишины' : 'присылает в начале тишины', sends: true};
		default:
			return /^(on|off|after|event)$/.test(h.word) ? {how: 'связано с ним'} : undefined;
	}
}

function eventUses(ix: UseIndex, name: string): Use[] {
	const key = normName(name);

	return unique([
		...(ix.hits.get(key) ?? []).filter(isEventHit).map(h => {
			const {how, sends} = eventHow(h);

			return fromGame(h, how, sends);
		}),
		...(ix.screens.get(key) ?? []).flatMap(h => {
			const found = screenEventHow(h);

			return found ? [fromScreen(h, found.how, found.sends)] : [];
		})
	]);
}

/* ----- Код ----- */

const codeWords: Record<string, string> = {
	'setup.entered': 'ждёт, пока его введут',
	'sg-cascade-row': 'QR-код поломки в каскаде',
	'sg-code': 'его вводят здесь',
	'sg-finale': 'им открывают это меню',
	'sg-hack': 'им помогают во взломе',
	'sg-heap': 'находка на этом экране'
};

function codeUses(ix: UseIndex, code: string, id: string): Use[] {
	const key = normName(code);
	const how = (h: Hit) =>
		h.root === 'codes'
			? 'тот же QR — другим прибором или в другой главе'
			: h.root === 'rooms'
			? 'QR-код этого отсека'
			: h.root === 'games'
			? 'его сканируют в этой игре'
			: h.root === 'cascade'
			? 'QR-код поломки'
			: h.root === 'accounts'
			? h.key === 'login'
				? 'код входа'
				: 'QR-код на бейдже'
			: h.root === 'cabinet'
			? 'QR-код на дверце'
			: 'тот же QR-код';
	const same = key
		? (ix.hits.get(key) ?? []).filter(h => !(h.root === 'codes' && (h.key !== 'code' || String(h.item.id) === id))).map(h => fromGame(h, how(h)))
		: [];
	const byId = (ix.hits.get(normName(id)) ?? []).filter(h => h.root !== 'codes').map(h => fromGame(h, 'этот лист её снимает'));
	// Короткий код в тексте — совпадение, а не ссылка.
	const inText = key.length >= 6 ? ix.texts.filter(h => String(h.item.id) !== id && normName(h.value).includes(key)).map(h => fromGame(h, 'написан в тексте')) : [];
	const screens = key ? (ix.screens.get(key) ?? []).map(h => fromScreen(h, codeWords[h.macro] ?? 'показывает этот QR-код')) : [];

	return unique([...same, ...byId, ...inText, ...screens]);
}

/* ----- Файл, персонаж, предмет, отсек, правило, мини-игра (КН-08) ----- */

const roomStates: Record<string, string> = {better: 'делает его улучшенным', locked: 'закрывает его', open: 'открывает его', truth: 'показывает в нём правду', unknown: 'делает его неизвестным'};

/** Как запись телефона связана с тем, что на неё ссылается; undefined — совпадение, а не ссылка. */
const recordHow: Record<Exclude<RecordKind, 'chapter' | 'person' | 'rule'>, (h: Hit) => string | undefined> = {
	box: h => (h.owner.type ? 'связано с ним' : undefined),
	dep: h => (h.owner.type === 'dep' ? 'меняет её' : undefined),
	psy: h => (h.owner.type ? 'связано с ним' : undefined),
	res: h => (h.root === 'deps' ? 'снимается им' : h.root === 'cabinet' ? 'лежит внутри' : h.root === 'boxes' ? 'сюда его отдают' : h.key === 'res' || h.owner.type ? 'связано с ним' : undefined),
	alarm: h => (h.owner.type === 'alarm' ? (h.owner.on === false ? 'снимает её' : 'включает её') : 'связано с ней'),
	glitch: h => (h.owner.type === 'fix' ? 'убирает его' : h.owner.type === 'glitch' ? 'включает его' : 'связано с ним'),
	notice: h => (h.owner.type === 'notify' ? 'присылает его' : h.owner.type === 'unticker' ? 'убирает его из бегущей строки' : h.key === 'ads' ? 'реклама в бегущей строке телефона' : h.key === 'revOf' ? 'новая редакция этого уведомления' : 'связано с ним'),
	file: h =>
		h.owner.type === 'open' || h.key === 'opens'
			? 'открывает его'
			: h.root === 'duel'
			? 'открывает его тем, кто был рядом'
			: h.key === 'deniedOpens'
			? 'открывает его тем, кому нельзя'
			: h.key === 'mOf'
			? 'вариант «М» этого файла'
			: h.key === 'revOf'
			? 'новая редакция этого файла'
			: 'связано с ним',
	game: h => (h.owner.type === 'game' ? 'запускает её' : h.key === 'game' || h.key === 'stealGame' ? 'в ней идёт эта игра' : 'связано с ней'),
	item: h =>
		h.owner.type === 'app'
			? 'даёт этот предмет'
			: h.root === 'codes' && h.key === 'app'
			? 'код для этого предмета'
			: h.key === 'examApp'
			? 'осмотреть этим прибором'
			: 'связано с ним',
	room: h => (h.owner.type === 'room' ? roomStates[h.owner.st || 'open'] ?? `состояние — ${roomWords[h.owner.st] ?? h.owner.st}` : h.key === 'room' ? 'QR-код внутри этого отсека' : 'связано с ним')
};
/** Где эти записи лежат. */
export const recordRoots: Record<RecordKind, string> = {alarm: 'alarms', box: 'boxes', chapter: 'chapters', dep: 'deps', file: 'blocks', game: 'games', glitch: 'glitches', item: 'apps', notice: 'notices', person: 'accounts', psy: 'psy', res: 'res', room: 'rooms', rule: 'rules'};
const screenRecord: Record<string, string> = {
	'sg-inbox-row': 'входящая запись на этом экране',
	'sg-record': 'открывает его на терминале',
	'sg-sheet': 'показывает этот лист'
};

function recordUses(ix: UseIndex, kind: Exclude<RecordKind, 'chapter' | 'person' | 'rule'>, id: string): Use[] {
	const key = normName(id);
	const base = kind === 'item' && ['look', 'spec', 'use'].includes(id);
	const game = (ix.hits.get(key) ?? []).flatMap(h => {
		if (h.key === 'id' || (h.root === recordRoots[kind] && String(h.item.id) === id)) {
			return [];
		}
		// «look», «use», «spec» — слова короткие: только там, где они прибор.
		if (base && !(h.root === 'codes' && h.key === 'app')) {
			return [];
		}

		const how = recordHow[kind](h);

		return how ? [fromGame(h, how)] : [];
	});

	return unique([...game, ...(base ? [] : (ix.screens.get(key) ?? []).map(h => fromScreen(h, screenRecord[h.macro] ?? 'показывает его состояние')))]);
}

const personKeys: Record<string, string> = {
	acc: 'по его счётчику',
	accs: 'действие — ему',
	by: 'от него',
	owner: 'это его',
	partners: 'участвует',
	taskBoss: 'назначает задания',
	to: 'действие — ему',
	trapWho: 'ловушка — для него',
	who: 'для него'
};

/** Что ещё есть у персонажа, кроме заданий, файлов, предметов и кодов: их окно показывает само. */
function personUses(ix: UseIndex, id: string): Use[] {
	return unique(
		(ix.hits.get(normName(id)) ?? [])
			.filter(h => h.key !== 'id' && !['accounts', 'apps', 'blocks', 'codes', 'tasks'].includes(h.root) && personKeys[h.key])
			.map(h => fromGame(h, personKeys[h.key]))
	);
}

/** Счётчик: кто его меняет (sends) и кто за ним следит. */
function varUses(ix: UseIndex, name: string): Use[] {
	const key = normName(name.replace(/^\$/, ''));
	const game = (ix.hits.get(key) ?? []).flatMap(h => {
		if (h.owner.type === 'term' && h.key === 'name') {
			return [fromGame(h, 'меняет его', true)];
		}
		return h.key === 'var' ? [fromGame(h, h.root === 'rules' ? 'срабатывает от него' : h.root === 'limits' ? 'его пределы' : 'смотрит на него')] : [];
	});
	const re = new RegExp(`\\$${name.replace(/^\$/, '').replace(/[^\w]/g, '')}\\b`);
	const screens = ix.passages.flatMap((p): Use[] => {
		const at = p.text.search(re);

		return at < 0 ? [] : [{how: isEvent(p) ? 'случается от него' : 'на экране', place: {at, kind: 'screen', name: p.name}, title: p.name, what: isEvent(p) ? 'Событие терминала' : 'Экран'}];
	});

	return unique([...game, ...screens]);
}

/** Одно место одним и тем же способом — одна строка. */
function unique(list: Use[]) {
	const seen = new Set<string>();

	return list.filter(u => {
		const key = JSON.stringify([u.what, u.title, u.how, {...u.place, at: 0}]);

		return !seen.has(key) && !!seen.add(key);
	});
}

/* ----- Музыка, радио, объявление (КН-09): где их включают ----- */

/** Все места текста: экран, горячая клавиша, действие кода. */
function textUses(ix: UseIndex, re: RegExp, how: (m: RegExpMatchArray) => string): Use[] {
	return unique(
		ix.everything.flatMap(p =>
			[...p.text.matchAll(re)].map((m): Use => {
				if (p.tags.includes('sg-keys')) {
					return {how: how(m), place: {kind: 'window', name: 'keys'}, title: /^<<sg-key\s+"?([^"\s>]+)/m.exec(p.text.slice(p.text.lastIndexOf('<<sg-key', m.index), m.index))?.[1] ?? '', what: 'Горячая клавиша'};
				}
				if (p.tags.includes('sg-codes')) {
					const entry = p.text.slice(p.text.lastIndexOf('<<sg-entry', m.index), m.index);

					return {how: how(m), place: {id: /<<sg-phone>>\{"id":"([^"]*)"/.exec(p.text.slice(m.index! - entry.length))?.[1] ?? '', kind: 'code'}, title: /label\s+"([^"]*)"/.exec(entry)?.[1] ?? '', what: 'Код'};
				}
				return {how: how(m), place: {at: m.index!, kind: 'screen', name: p.name}, title: p.name, what: isEvent(p) ? 'Событие терминала' : 'Экран'};
			})
		)
	);
}

const quote = (s: string) => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`;

function musicUses(ix: UseIndex, folder: string, track?: string): Use[] {
	const target = quote(track === undefined ? folder : `${folder}/${track}`);

	return textUses(ix, new RegExp(`<<sg-(mus|screen-music)[^>]*?play\\s+${track === undefined ? 'folder' : 'track'}\\s+${target}`, 'g'), m => (m[1] === 'mus' ? 'включает её' : 'включает её, когда открыт'));
}

export function usesOf(ix: UseIndex, target: Target): Use[] {
	switch (target.kind) {
		case 'announce':
			return textUses(ix, new RegExp(`<<sg-say\\s+${quote(target.name)}\\s*>>`, 'g'), () => 'запускает его');
		case 'music':
			return musicUses(ix, target.folder, target.track);
		case 'radio':
			return textUses(ix, new RegExp(`<<sg-radio\\s+${quote(target.name)}`, 'g'), () => 'стоит на нём');
		case 'code':
			return codeUses(ix, target.code, target.id);
		case 'event':
			return eventUses(ix, target.name);
		case 'person':
			return personUses(ix, target.id);
		case 'chapter':
		case 'rule':
			// На правило никто не ссылается: его связи — события и счётчики.
			return [];
		case 'task':
			return taskUses(ix, target.id);
		case 'var':
			return varUses(ix, target.name);
		default:
			return recordUses(ix, target.kind, target.id);
	}
}

/** Деталь экрана, в которой стоит найденное: её и выделить. */
export const partOf = (text: string, at: number) => (findEvent(text) && at < findEvent(text)!.to ? undefined : pathAt(text, at));

/** События, которых экран (или событие терминала) ждёт и которые присылает, — по его нынешнему тексту. */
export function eventsIn(ix: UseIndex, passage: {name: string; tags: string[]; text: string}): string[] {
	const known = new Set(ix.events.map(normName));
	const out = new Map<string, string>();

	screenHits(passage).forEach(({eventName, hit}) => {
		if ((eventName || known.has(normName(hit.value))) && screenEventHow(hit)) {
			out.set(normName(hit.value), hit.value);
		}
	});
	return [...out.values()];
}
