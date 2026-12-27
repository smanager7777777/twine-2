// Конструктор СИГНАЛЫ (КН-10): отличия двух файлов истории — словами: что, где, было — стало. Команд, служебных имён и JSON
// здесь не видно: экран — деталями и текстом, запись — настройками с теми же названиями, что на формах.

import type {Action} from '../../../src/util/signaly/signaly-actions';
import {readAnnounces} from '../../../src/util/signaly/signaly-announce';
import type {AppGame} from '../../../src/util/signaly/signaly-app';
import {readBlock} from '../../../src/util/signaly/signaly-app';
import {readAppearance} from '../../../src/util/signaly/signaly-appearance';
import {readCodes} from '../../../src/util/signaly/signaly-codes';
import {topLevelRules} from '../../../src/util/signaly/signaly-css';
import {readKeys} from '../../../src/util/signaly/signaly-keys';
import {readMusic} from '../../../src/util/signaly/signaly-music';
import {readRadios} from '../../../src/util/signaly/signaly-radio';
import {readTicker} from '../../../src/util/signaly/signaly-ticker';
import {readVariables} from '../../../src/util/signaly/signaly-variables';
import {parseCond} from './cond';
import {fieldWords, generalWords, silentFields, valueNames} from './field-words';
import {actionPhrase, condPhrase, Dict, partName, plainText} from './names';
import {blockOf, linkOf, Part, parseParts, rawOf} from './parts';
import type {PhoneNames} from './phone-phrases';
import {generalKey, splitWhole} from './pieces';
import {ruleView, styleItems} from './styles';
import type {Change} from './take';
import type {Place} from './uses';
import {goodName} from './wire';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface Line {
	label: string;
	was: string;
	now: string;
}

export interface ChangeWords {
	area: string;
	title: string;
	/** Коротко: «Текст, Награда». */
	what: string;
	lines: Line[];
	/** Экран терминала: его можно показать картинкой. */
	screen?: string;
	/** Где это править. */
	place?: Place;
}

export interface WordsContext {
	dict: Dict;
	/** Обе истории вместе: по ней называются персонажи, задания, файлы. */
	game: AppGame;
	names: PhoneNames;
	/** Стили и тексты экранов — чтобы назвать рамки. */
	css: string;
	texts: string[];
}

/** Разделы списка — по порядку. */
export const areas = [
	'Экраны', 'События', 'Порядок экранов', 'Файлы телефонов', 'Задания', 'QR-коды', 'Персонажи', 'Предметы', 'Отсеки', 'Правила', 'Уведомления', 'Аварии', 'Сбои',
	'Мини-игры', 'Музыка', 'Радио', 'Объявления', 'Строка событий', 'Зависимости и вещества', 'Сцены', 'Общие настройки телефонов', 'Переменные', 'Горячие клавиши', 'Оформление', 'Остальное'
];

const appAreas: Record<string, [string, Place['kind']?]> = {
	alarm: ['Аварии', 'alarm'],
	bag: ['Сцены'],
	box: ['Отсеки'],
	chapter: ['Общие настройки телефонов'],
	dep: ['Зависимости и вещества'],
	device: ['Предметы', 'item'],
	game: ['Мини-игры', 'game'],
	general: ['Общие настройки телефонов'],
	glitch: ['Сбои', 'glitch'],
	notice: ['Уведомления', 'notice'],
	psy: ['Сцены'],
	res: ['Зависимости и вещества'],
	room: ['Отсеки', 'room'],
	rule: ['Правила', 'rule'],
	speech: ['Сцены'],
	task: ['Задания', 'task'],
	trip: ['Сцены'],
	vote: ['Сцены']
};

/* ----- Значения — словами ----- */

const isObj = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
const nothing = (v: unknown) => v === undefined || v === null || v === '' || v === false || (Array.isArray(v) && !v.length) || (isObj(v) && !Object.keys(v).length);
const plain = (s: string) => plainText(s).replace(/\*\*|~~/g, '').replace(/^#+ /gm, '').replace(/[ \t]+/g, ' ').trim();
const condFields = ['expr', 'when', 'blink', 'urgent', 'show', 'when7', 'if'];
const service = /^[a-z]{1,4}-|^[a-z]+(?:[-_][a-z0-9]+)+$/i;

const idNames = new WeakMap<AppGame, Map<string, string>>();

/** Имя любой записи по её служебному номеру. */
function nameOf(game: AppGame, id: string): string | undefined {
	let map = idNames.get(game);

	if (!map) {
		map = new Map();
		Object.values(game).forEach(list => {
			(Array.isArray(list) ? list : []).forEach((x: any) => {
				const name = isObj(x) && x.id !== undefined ? goodName(x.name) || goodName(x.title) || goodName(x.qrName) || goodName(x.note) : '';

				if (name && !map!.has(String(x.id))) {
					map!.set(String(x.id), name);
				}
			});
		});
		idNames.set(game, map);
	}
	return map.get(id);
}

function wordsOf(key: string, v: string | number | boolean, c: WordsContext): string {
	if (typeof v === 'boolean') {
		return v ? 'да' : 'нет';
	}

	const s = String(v);

	if (valueNames[key]?.[s]) {
		return valueNames[key][s];
	}
	if (typeof v === 'number') {
		return s;
	}
	if (condFields.includes(key) && /\$|setup\.|passage\(\)/.test(s)) {
		return condPhrase(parseCond(s), c.dict);
	}

	if (/^media\/|^[\w-]+\/[\w./-]+\.\w{3,4}$/.test(s)) {
		return s.split('/').pop()!;
	}

	const named = nameOf(c.game, s) ?? (/^\$?\w+$/.test(s) ? c.dict.vars[s.replace('$', '')] : undefined);

	if (named) {
		return `«${named}»`;
	}
	if (/^[\w-]+(?:,\s*[\w-]+)+$/.test(s) && s.split(',').some(x => nameOf(c.game, x.trim()))) {
		return s.split(',').map(x => wordsOf('', x.trim(), c)).join(', ');
	}
	if (['event', 'openEvent', 'doneEvent'].includes(key)) {
		return c.names.event(s);
	}
	return plain(s);
}

type Pairs = Array<[string, string]>;

/** Настройка — парами «название — значение». phone — действия телефона, иначе терминала. */
function pairs(key: string, v: unknown, label: string, phone: boolean, c: WordsContext): Pairs {
	if (silentFields.includes(key) || nothing(v)) {
		return [];
	}
	if (Array.isArray(v)) {
		if (v.every(x => isObj(x) && typeof x.type === 'string') && /ctions$|^actions$|^opens$/.test(key)) {
			return v.map((x): [string, string] => {
				const p = phone ? c.names.action(x, true) : actionPhrase(x as Action, c.dict);

				return [label, p.whom ? `${p.what} → ${p.whom}` : p.what];
			});
		}
		if (v.every(x => !isObj(x) && !Array.isArray(x))) {
			return [[label, v.map(x => wordsOf(key, x, c)).join(', ')]];
		}
		return v.flatMap((x, i) => {
			const own = isObj(x) ? goodName(x.name) || goodName(x.title) || (typeof x.q === 'string' ? plain(x.q).slice(0, 40) : '') : '';

			return pairs(key, x, `${label}: ${own ? `«${own}»` : `${i + 1}-я строка`}`, phone, c);
		});
	}
	if (isObj(v)) {
		return Object.entries(v).flatMap(([k, x]) => pairs(k, x, nameField(k, x, label, c), phone, c));
	}
	return [[label, wordsOf(key, v as string | number | boolean, c)]];
}

/** Для проверки (pack/words.mjs): какие настройки ещё без названия. */
let unknownFields: Record<string, number> | undefined;
export const watchFields = (to: Record<string, number> | undefined) => void (unknownFields = to);

function nameField(k: string, v: unknown, parent: string, c: WordsContext): string {
	const own = fieldWords[k] ?? (/^\d+$/.test(k) ? `глава ${k}` : nameOf(c.game, k));
	if (!own && unknownFields) {
		unknownFields[k] = (unknownFields[k] ?? 0) + 1;
	}

	const rest = own ?? (typeof v === 'number' ? 'число' : typeof v === 'boolean' ? 'включено' : typeof v === 'string' && !service.test(v) ? 'надпись' : 'настройка');

	return parent ? `${parent}: ${rest.toLowerCase()}` : rest;
}

const recordPairs = (x: Record<string, any> | undefined, phone: boolean, c: WordsContext): Pairs =>
	x ? Object.entries(x).flatMap(([k, v]) => pairs(k, v, nameField(k, v, '', c), phone, c)) : [];

/* ----- Экран — деталями ----- */

function outline(text: string, c: WordsContext): Pairs {
	const out: Pairs = [];
	const add = (label: string, value: string) => value.trim() && out.push([label, value.trim()]);
	const go = (parts: Part[], where: string) => {
		parts.forEach(part => {
			const at = where ? `${where}: ${partName(part).toLowerCase()}` : partName(part);

			switch (part.type) {
				case 'gap':
					return;
				case 'text':
					plain(rawOf(text, part))
						.split('\n')
						.forEach(line => add(where ? `${where}: текст` : 'Текст', line));
					return;
				case 'link': {
					const l = linkOf(text, part);

					add(at, [`«${l?.label ?? 'без надписи'}»`, ...(l?.actions ?? []).map(a => actionPhrase(a, c.dict).what), l?.passage ? `перейти на экран «${l.passage}»` : ''].filter(Boolean).join('; '));
					return;
				}
				case 'block': {
					const b = blockOf(text, part);

					recordPairs(b?.values as any, false, c).forEach(([k, v]) => add(`${at}: ${k.toLowerCase()}`, v));
					// Строки блока: плитки, находки, ответы, имена.
					(b?.options ?? []).forEach((o, i) => {
						const own = String(o.values.label ?? o.values.name ?? '') || `${i + 1}-я строка`;

						recordPairs(o.values as any, false, c).forEach(([k, v]) => add(`${at}: «${own}»: ${k.toLowerCase()}`, v));
					});
					if (b?.content && !part.slots?.length) {
						add(`${at}: текст`, plain(b.content));
					}
					break;
				}
				case 'do':
					(part.actions ?? []).forEach(a => add(at, actionPhrase(a, c.dict).what));
					break;
				case 'value':
				case 'event':
				case 'code':
				case 'effect':
				case 'note':
				case 'box':
				case 'variants':
					if (!part.slots?.length) {
						add(at, part.type === 'event' ? eventWords(rawOf(text, part), c) : part.type === 'value' ? valueWords(rawOf(text, part), c) : plain(rawOf(text, part)) || 'есть');
					}
			}
			part.slots?.forEach(s => {
				if (part.type === 'variants') {
					const when = s.expr === undefined ? 'иначе' : `если ${condPhrase(parseCond(s.expr), c.dict)}`;

					add('Показывать по условию', when);
				}
				go(s.parts, part.type === 'box' && !where ? '' : where);
			});
		});
	};

	go(parseParts(text), '');
	return out;
}

const eventWords = (raw: string, c: WordsContext) => {
	const expr = /<<sg-event\s+((?:repeat\s+|stay\s+|delay\s+\S+\s+|priority\s+\S+\s+)*)([^]*?)>>\s*$/.exec(raw);

	return expr ? `${condPhrase(parseCond(expr[2]), c.dict)}${/repeat/.test(expr[1]) ? ', каждый раз' : ''}${/delay/.test(expr[1]) ? `, через ${/delay\s+(\S+)/.exec(expr[1])![1]} с` : ''}` : '';
};
const valueWords = (raw: string, c: WordsContext) => {
	const name = /\$(\w+)/.exec(raw)?.[1];

	return name ? `«${c.dict.vars[name] ?? name}»` : 'есть';
};

/* ----- Было — стало ----- */

/** Пары двух видов — строками отличий: у длинного текста остаются только строки, которые поменялись. */
function linesOf(was: Pairs, now: Pairs): Line[] {
	const labels = [...new Set([...now, ...was].map(([l]) => l))];
	const texts = (list: Pairs, label: string) => list.filter(([l]) => l === label).flatMap(([, v]) => v.split('\n').map(x => x.trim()).filter(Boolean));

	return labels.flatMap(label => {
		const a = texts(was, label);
		const b = texts(now, label);
		const left = b.slice();
		const only = a.filter(x => {
			const i = left.indexOf(x);

			if (i >= 0) {
				left.splice(i, 1);
			}
			return i < 0;
		});

		if (!only.length && !left.length) {
			return a.join('\n') === b.join('\n') ? [] : [{label: `${label}: порядок`, now: b.join('\n'), was: a.join('\n')}];
		}
		return [{label, now: left.join('\n'), was: only.join('\n')}];
	});
}

/* ----- Записи списков ----- */

const appJson = (text: string | undefined): Record<string, any> | undefined => {
	const m = /^<<(app-[\w-]+)>>(.*)<<\/\1>>/s.exec(text ?? '');

	try {
		return m ? JSON.parse(m[2]) : undefined;
	} catch {
		return undefined;
	}
};

function codeRecord(text: string | undefined): Record<string, any> | undefined {
	if (text === undefined) {
		return undefined;
	}

	const table = readCodes(text);
	const x: any = table.people[0] ?? table.codes[0];

	if (!x) {
		return {texts: table.texts};
	}

	let phone: unknown = x.phone;

	try {
		phone = JSON.parse(x.phone || '{}');
	} catch {
		// Часть телефона не читается — останется текстом.
	}
	return {...x, phone};
}

/** Запись терминального списка — объектом. */
function listRecord(kind: string, text: string | undefined): Record<string, any> | undefined {
	if (text === undefined) {
		return undefined;
	}

	const music = kind === 'sg-track' || kind === 'sg-folder' || kind === 'sg-music' ? readMusic(kind === 'sg-track' ? `<<sg-folder "·" section ambient>>\n${text}` : text) : undefined;
	const found: any =
		kind === 'sg-announce'
			? readAnnounces(text)[0]
			: kind === 'sg-news'
			? readTicker(text, '').news[0]
			: kind === 'sg-key'
			? readKeys(text)[0]
			: kind === 'sg-radio-view'
			? readRadios(text)[0]
			: kind === 'sg-track'
			? music!.folders.flatMap((f: any) => f.tracks)[0]
			: kind === 'sg-folder'
			? {...music!.folders[0], tracks: undefined}
			: kind === 'sg-music'
			? music!.settings
			: kind === 'sg-ticker' || kind === 'sg-cycle'
			? {...readTicker(text, ''), news: undefined}
			: undefined;

	return found ?? {text: plain(text) || text.replace(/<<\/?[\w-]+|>>/g, ' ').replace(/\s+/g, ' ').trim()};
}

const listAreas: Record<string, [string, Place['kind']?]> = {
	'sg-announce': ['Объявления', 'announce'],
	'sg-keys': ['Горячие клавиши'],
	'sg-music': ['Музыка', 'music'],
	'sg-radio': ['Радио', 'radio'],
	'sg-sstv': ['Радио'],
	'sg-ticker': ['Строка событий', 'news']
};
const listTitles: Record<string, string> = {
	'sg-cycle': 'Счётчик циклов: вид',
	'sg-cycle-at': 'Счётчик циклов: отметка',
	'sg-folder': 'Папка',
	'sg-music': 'Общие настройки музыки',
	'sg-personal': 'Личная величина',
	'sg-phones': 'Строка для телефонов',
	'sg-shared': 'Общие с телефонами величины',
	'sg-sstv': 'Картинка радио с декодером',
	'sg-ticker': 'Вид строки',
	'sg-ticker-also': 'Ещё на экране'
};

/* ----- Всё вместе ----- */

/** Отличие словами. theirs — против чего сравнивать: файл агента или сложенное. */
export function changeWords(change: Change, c: WordsContext, theirs: string | undefined = change.theirs, mine: string | undefined = change.mine): ChangeWords {
	const {key} = change;
	const one = mine ?? theirs ?? '';
	const finish = (area: string, title: string, was: Pairs, now: Pairs, more: Partial<ChangeWords> = {}): ChangeWords => {
		const lines = linesOf(was, now);

		if (!lines.length) {
			lines.push(mine !== undefined && theirs !== undefined ? {label: 'Вид', now: 'поправлен в мелочах', was: 'прежний'} : {label: 'Вид', now: theirs === undefined ? '' : 'есть', was: mine === undefined ? '' : 'есть'});
		}
		// Величина без названия — своим именем, без знака команды.
		const clean = (t: string) => t.replace(/(?:код: )?<<[^]*?>>/g, 'вставка кода').replace(/\$([a-z_]\w*)/gi, '«$1»');

		lines.forEach(l => {
			l.was = clean(l.was);
			l.now = clean(l.now);
		});
		return {area, lines, title, what: mine === undefined ? 'новое' : theirs === undefined ? 'удалено' : [...new Set(lines.map(l => l.label.split(':')[0]))].slice(0, 4).join(', '), ...more};
	};

	if (key.startsWith('screen|')) {
		const [m, g] = [mine, theirs].map(t => (t === undefined ? undefined : splitWhole(t)));
		const event = (g ?? m)!.tags.includes('sg-event');
		const name = key.slice(7);
		const tags = (x: typeof m): Pairs => (x ? tagWords(x.tags, c).map((w): [string, string] => ['Экран', w]) : []);

		return finish(event ? 'События' : 'Экраны', name, [...tags(m), ...(m ? outline(m.text, c) : [])], [...tags(g), ...(g ? outline(g.text, c) : [])], {place: {at: 0, kind: 'screen', name}, screen: event ? undefined : name});
	}
	if (key.startsWith('file|')) {
		const [m, g] = [mine, theirs].map(t => {
			const x = t === undefined ? undefined : splitWhole(t);
			const b = x && readBlock(x.name, x.text, n => n);

			return b && x && {fields: recordPairs({...b, items: undefined}, true, c), text: fileText(b), title: String(b.title)};
		});

		return finish('Файлы телефонов', (g ?? m)?.title || 'Без названия', [...(m?.fields ?? []), ...(m?.text ?? [])], [...(g?.fields ?? []), ...(g?.text ?? [])], {place: {id: key.slice(5), kind: 'file'}});
	}
	if (key === '=chapters') {
		const list = (t?: string): Pairs => {
			let chapter = '';

			return (t ?? '').split('\n').flatMap((l, i): Pairs => {
				if (l.startsWith('# ')) {
					chapter = l.slice(2);
					return [['Главы', chapter]];
				}
				return l.startsWith('/*') || !l ? [] : [[chapter, l]];
			});
		};

		return finish('Порядок экранов', 'Главы и порядок экранов', list(mine), list(theirs));
	}
	if (key === '=StoryTitle') {
		return finish('Остальное', 'Название игры', [['Название', mine ?? '']], [['Название', theirs ?? '']]);
	}
	if (key === '=script') {
		return finish('Остальное', 'Код истории', mine ? [['Код', 'есть свой']] : [], theirs ? [['Код', 'есть свой']] : []);
	}

	const [home, rest] = [key.slice(1, key.indexOf('/')), key.slice(key.indexOf('/') + 1)];
	const kind = rest.split('|')[0];
	const id = rest.slice(kind.length + 1);

	if (home === 'app-settings') {
		const type = kind.replace('app-', '');
		const [area, place] = appAreas[type] ?? ['Общие настройки телефонов'];

		if (kind === generalKey) {
			const v = (t?: string): Pairs => (t === undefined ? [] : pairs(id, JSON.parse(t), generalWords[id] ?? 'Настройка', true, c));

			return finish(area, generalWords[id] ?? 'Настройка', v(mine), v(theirs));
		}

		const [m, g] = [appJson(mine), appJson(theirs)];
		const x = g ?? m ?? {};
		const title = goodName(x.name) || goodName(x.title) || 'Без названия';

		return finish(area, type === 'chapter' ? `Глава «${title}»` : title, recordPairs(m, true, c), recordPairs(g, true, c), place ? {place: {id: String(x.id ?? id), kind: place} as Place} : {});
	}
	if (home === 'sg-codes') {
		const [m, g] = [codeRecord(mine), codeRecord(theirs)];
		const x = g ?? m ?? {};

		if (kind === 'sg-person') {
			return finish('Персонажи', x.phone?.name || `№ ${id}`, codePairs(m, c), codePairs(g, c), {place: {id: String(x.phone?.id ?? id), kind: 'person'}});
		}
		if (kind === 'sg-replies') {
			return finish('QR-коды', 'Ответы на неверный код', recordPairs(m, false, c), recordPairs(g, false, c));
		}
		return finish('QR-коды', goodName(x.phone?.qrName) || goodName(x.phone?.note) || goodName(x.label) || `Код ${x.code ?? ''}`, codePairs(m, c), codePairs(g, c));
	}
	if (home === 'style') {
		if (kind === 'look') {
			const look = (t?: string) => recordPairs(t ? (readAppearance(t) as any) : undefined, false, c);

			return finish('Оформление', 'Общий вид терминала', look(mine), look(theirs));
		}

		const styles = (t?: string): Pairs => {
			const rule = t && topLevelRules(t)[0];

			return rule ? ruleView(t!, rule).fields.map((f): [string, string] => [f.label, String((f as any).value ?? '')]) : [];
		};
		const rule = topLevelRules(one)[0];
		const title = rule && styleItems(one, c.texts).find(i => i.title)?.title;

		return finish('Оформление', title || 'Вид части экрана', styles(mine), styles(theirs));
	}
	if (home === 'init') {
		const v = (t?: string): Pairs => {
			const x = t === undefined ? undefined : readVariables(t).variables[0];

			return x ? [['Сначала', String(x.value)], ['Название', x.label]] : t === undefined ? [] : [['Список', plain(t) || t.replace(/<<[\w-]+|>>|[$"']/g, ' ').replace(/\s+/g, ' ').trim()]];
		};

		return finish('Переменные', kind === 'var' || kind === 'sg-personal' ? c.dict.vars[id.replace('$', '')] || id.replace('$', '') : listTitles[kind] ?? 'Заметка', v(mine), v(theirs));
	}

	const [area, place] = listAreas[home] ?? ['Остальное'];
	const title = id.replace(/#\d+$/, '');

	return finish(area, `${listTitles[kind] ? `${listTitles[kind]}${title ? ` «${title.split('/').pop()}»` : ''}` : title || 'Заметка'}`, recordPairs(listRecord(kind, mine), false, c), recordPairs(listRecord(kind, theirs), false, c), place && !listTitles[kind] ? {place: {id: title, kind: place} as Place} : {});
}

const codePairs = (x: Record<string, any> | undefined, c: WordsContext): Pairs =>
	x ? [...recordPairs({...x, phone: undefined}, false, c), ...recordPairs(isObj(x.phone) ? x.phone : {}, true, c)] : [];

const fileText = (b: AppGame): Pairs =>
	(Array.isArray(b.items) ? b.items : []).flatMap((it: AppGame): Pairs => [
		...(it.text ? [['Текст', plain(String(it.text))] as [string, string]] : []),
		...(it.file ? [['Картинки и звуки', String(it.file).split('/').pop()!] as [string, string]] : [])
	]);

function tagWords(tags: string[], c: WordsContext): string[] {
	const words: Record<string, string> = {'sg-solo': 'нельзя перебивать', 'sg-stay': 'не уходит на главный сам', 't-black': 'чёрный', 't-blue': 'синий', 't-red': 'красный'};

	return tags.filter(t => t !== 'sg-event' && t !== 'nobr').map(t => words[t] ?? 'свой вид');
}
