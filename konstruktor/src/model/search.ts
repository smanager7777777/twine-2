// Конструктор СИГНАЛЫ (КН-11): поиск и замена по всей игре — экраны, файлы, задания, коды, правила, объявления и всё остальное.
// Ищется то, что видят люди: слова, а не команды. Имена, на которые кто-то ссылается (экраны, события, папки музыки), показываются,
// но здесь не меняются: пропала бы связь. Всё вокруг найденного остаётся буква в букву.

import {appBlockTag} from '../../../src/util/signaly/signaly-app';
import {areas, changeWords, WordsContext} from './change-words';
import {chaptersTag} from './chapters';
import {fieldWords, generalWords} from './field-words';
import {normName} from './phone-side';
import {generalKey, homeOf, notesTag} from './pieces';
import {isEvent} from './story-file';
import type {Place, UseIndex} from './uses';

export interface SearchOptions {
	/** Большие и маленькие буквы — разные. */
	exact?: boolean;
	/** Только слово целиком. */
	whole?: boolean;
}

interface Passage {
	name: string;
	tags: string[];
	text: string;
}

/** Кусок текста игры: где стоит и как записан. */
interface Token {
	from: number;
	to: number;
	/** more — данные в первой строке файла: записаны внутри ещё одних кавычек. */
	how: 'json' | 'more' | 'phone' | 'quote' | 'wiki';
	label: string;
	/** Имя, на которое ссылаются: менять здесь нельзя — почему. */
	name?: string;
}

export interface Found {
	id: string;
	area: string;
	title: string;
	/** Какая это настройка: «Текст», «Награда». */
	label: string;
	before: string;
	hit: string;
	after: string;
	place?: Place;
	/** Менять здесь нельзя — почему. */
	locked?: string;
	/** Экран истории и место в его тексте; from < 0 — название файла телефона. */
	passage: string;
	from: number;
	to: number;
	how: Token['how'];
}

/* ----- Что видно человеку ----- */

const entity: Record<string, string> = {amp: '&', gt: '>', lt: '<', nbsp: '\u00a0', quot: '"'};

/** Слова без знаков разметки и для каждой буквы — её место в записи. */
export function visible(raw: string, how: Token['how']): {at: Array<[number, number]>; text: string} {
	const at: Array<[number, number]> = [];
	let text = '';
	const put = (s: string, from: number, to: number) => {
		text += s;
		for (let k = 0; k < s.length; k++) {
			at.push([from, to]);
		}
	};
	const json = how === 'json' || how === 'more';
	const slash = json || how === 'quote';
	const wiki = how === 'quote' || how === 'wiki';
	const phone = !wiki;

	for (let i = 0; i < raw.length; ) {
		const two = raw.slice(i, i + 2);

		if (slash && raw[i] === '\\' && i + 1 < raw.length) {
			const uni = json && raw[i + 1] === 'u' ? /^[0-9a-f]{4}/i.exec(raw.slice(i + 2))?.[0] : undefined;
			const len = uni ? 6 : 2;
			const special: Record<string, string> = {n: '\n', r: '', t: ' '};

			put(uni ? String.fromCharCode(parseInt(uni, 16)) : json && raw[i + 1] in special ? special[raw[i + 1]] : raw[i + 1], i, i + len);
			i += len;
			continue;
		}
		if (wiki && (two === "''" || two === '//' || two === '__' || two === '==')) {
			i += 2;
			continue;
		}
		if (phone && (two === '**' || two === '~~')) {
			i += 2;
			continue;
		}

		const e = wiki && raw[i] === '&' ? /^&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/i.exec(raw.slice(i, i + 12)) : null;

		if (e && (e[1] || e[2] || entity[e[3]])) {
			put(e[1] ? String.fromCodePoint(Number(e[1])) : e[2] ? String.fromCodePoint(parseInt(e[2], 16)) : entity[e[3]], i, i + e[0].length);
			i += e[0].length;
			continue;
		}
		put(raw[i], i, i + 1);
		i++;
	}
	return {at, text};
}

/* ----- Где в игре слова, а где имена и команды ----- */

/** Слово команды, за которым всегда имя или условие. */
const refWords = /^(after|audio|badaudio|blink|code|event|failevent|folder|goto\d?|id|img|is|kind|miss|off|on|passage|record|show|speech|src|tasks|timerevent|timergoto|track|type|urgent|var|video|vibrate|when\d?|winevent|who)$/;
/** …а за которым — слова для игрока, даже если такое имя где-то есть. */
const textWords = /^(a|alt|ask|b|back|bad|badpin|c|caption|denied|empty|exit|fail|go|head|hint|label|last|lock|none|ok|opts|t\d|text|timetext|tip|title|used|win|wrong|yes)$/;
/** Первое слово в кавычках — имя записи. */
const nameMacros = /^(sg-(after-video|announce|decision-again|folder|got|image|key|mark|mus|net|news|open|radio|radio-view|record|roomcode|say|sheet|sound|ticker-also|track|video)|goto|include|replace)$/;
/** Внутри только условия и величины. */
const condMacros = /^(=|-|case|else|elseif|for|if|print|run|sg-event|switch|set|unset|while)$/;
const isWords = (s: string) => /[а-яё]/i.test(s) || /[a-z]{2,}\s+[a-z]{2,}/i.test(s);
const nameWhy = 'имя: на него ссылаются другие места';

/** Команды, ссылки и рамки — в стороне; остальное — слова экрана. */
function wikiTokens(text: string, base: number, names: Set<string>, out: Token[]) {
	const plain = (from: number, to: number) => {
		if (to > from && /[^\s]/.test(text.slice(from, to))) {
			out.push({from: base + from, how: 'wiki', label: 'Текст', to: base + to});
		}
	};
	let start = 0;
	let i = 0;
	const cut = (end: number) => {
		plain(start, i);
		i = start = end;
	};

	while (i < text.length) {
		const two = text.slice(i, i + 2);

		if (two === '<<') {
			const name = /^<<(\/?[\w=-]+)/.exec(text.slice(i, i + 40))?.[1] ?? '';
			let j = i + 2;
			let word = '';
			let count = 0;
			const from = i + 2 + name.length;

			while (j < text.length && text.slice(j, j + 2) !== '>>') {
				const quote = text[j];

				if ((quote === '"' || quote === "'") && !/[\wа-яё]/i.test(text[j - 1] ?? '')) {
					let k = j + 1;

					while (k < text.length && text[k] !== quote) {
						k += text[k] === '\\' ? 2 : 1;
					}
					if (quote === "'" && text[j + 1] === '{' && text[k - 1] === '}') {
						moreTokens(text.slice(j + 1, k), base + j + 1, out);
						word = '';
					} else if (j > from - 1 && !name.startsWith('/')) {
						const value = visible(text.slice(j + 1, k), 'quote').text;
						const link = name === 'link' || name === 'button';
						const first = count === 0 && !word;
						const known = names.has(normName(value));
						// Подпись под QR-кодом: setup.signaly.qrShow("код", "подпись", …).
						const caption = name === 'run' && /\bqrShow\(\s*"(?:\\.|[^"\\])*"\s*,\s*$/.test(text.slice(i, j));
						const ref =
							!caption &&
							(condMacros.test(name) || /setup\.|\$\w|passage\(\)|^media\//.test(value) || (word && refWords.test(word)) || (first && nameMacros.test(name)) || (name === 'sg-mark' && !word) || (link && count > 0));

						if (isWords(value)) {
							const label = caption ? 'Подпись под QR-кодом' : (fieldWords[word] ?? 'Текст');

							// Условие целиком — не имя: в списке ему не место.
							if (!ref || (!condMacros.test(name) && !/setup\.|\$\w|passage\(\)/.test(value))) {
								out.push({from: base + j + 1, how: 'quote', label, to: base + k, ...(ref || (known && !caption && !textWords.test(word) && !link && !first) ? {name: nameWhy} : {})});
							}
						}
						count++;
						word = '';
					}
					j = k + 1;
					continue;
				}

				const w = /^[\w-]+/.exec(text.slice(j, j + 40))?.[0];

				if (w && !/[\w-]/.test(text[j - 1] ?? '')) {
					word = j >= from ? w : '';
				}
				j += w?.length || 1;
			}
			cut(Math.min(text.length, j + 2));
			// Данные телефона внутри команды: <<sg-phone>>{…}<</sg-phone>>, <<app-task>>{…}.
			const close = /^app-[\w-]+$/.test(name) ? text.indexOf(`<</${name}>>`, i) : name === 'sg-phone' ? i + text.slice(i).search(/\n|<<\//) : -1;
			const json = text[i] === '{' && close >= i ? close : -1;

			if (json >= 0) {
				jsonTokens(text.slice(i, json), base + i, out);
				i = start = json;
			}
			continue;
		}
		if (two === '[[') {
			const end = text.indexOf(']]', i);

			if (end > 0) {
				const inner = text.slice(i + 2, end);
				const bar = inner.lastIndexOf('|');
				const from = i + 2;

				if (bar >= 0) {
					out.push({from: base + from, how: 'wiki', label: 'Надпись', to: base + from + bar});
				} else {
					out.push({from: base + from, how: 'wiki', label: 'Надпись', name: 'это и надпись, и имя экрана: дайте ссылке свою надпись', to: base + end});
				}
				cut(end + 2);
				continue;
			}
		}
		if (text.startsWith('<!--', i) || two === '/*') {
			const end = text.indexOf(two === '/*' ? '*/' : '-->', i + 2);

			if (end > 0) {
				cut(end + (two === '/*' ? 2 : 3));
				continue;
			}
		}
		if (text[i] === '<' && /[a-z/]/i.test(text[i + 1] ?? '')) {
			const end = /^<\/?[a-z][^<>]*>/i.exec(text.slice(i, i + 600))?.[0].length;

			if (end) {
				cut(i + end);
				continue;
			}
		}
		i++;
	}
	plain(start, i);
}

const eventKeys = new Set(['after', 'doneEvent', 'evNo', 'evYes', 'event', 'miss', 'openEvent']);
/** Имена и номера: слова в них — не для игрока. */
const quietKeys = new Set(['code', 'file', 'id', 'kind', 'login', 'raw', 'type', 'var']);

/** Строки данных телефона: место каждой и чья она. */
function jsonTokens(text: string, base: number, out: Token[], how: 'json' | 'more' = 'json') {
	const stack: Array<{array: boolean; key: string; names: Token[]; type: string}> = [];
	let key = '';
	let expectKey = false;

	for (let i = 0; i < text.length; i++) {
		const c = text[i];

		if (c === '{' || c === '[') {
			stack.push({array: c === '[', key, names: [], type: ''});
			expectKey = c === '{';
		} else if (c === '}' || c === ']') {
			const own = stack.pop();

			// Действие «событие»: его имя ждут другие места.
			if (own?.type === 'event') {
				own.names.forEach(t => (t.name = nameWhy));
			}
			key = own?.key ?? '';
			expectKey = false;
		} else if (c === ',') {
			expectKey = !stack[stack.length - 1]?.array;
		} else if (c === '"') {
			let k = i + 1;

			while (k < text.length && text[k] !== '"') {
				k += text[k] === '\\' ? 2 : 1;
			}

			const raw = text.slice(i + 1, k);
			const owner = stack[stack.length - 1];

			if (expectKey) {
				key = raw;
				expectKey = false;
			} else {
				const value = visible(raw, how).text;

				if (key === 'type' && owner) {
					owner.type = value;
				}
				if (isWords(value) && !(quietKeys.has(key) && !/\s/.test(value)) && !/^media\/|\.\w{3,4}$/.test(value)) {
					const token: Token = {from: base + i + 1, how, label: fieldWords[key] ?? generalWords[key] ?? 'Текст', to: base + k, ...(eventKeys.has(key) ? {name: nameWhy} : {})};

					out.push(token);
					if (key === 'name') {
						owner?.names.push(token);
					}
				}
			}
			i = k;
		}
	}
}

/** Данные внутри ещё одних кавычек: где есть свои кавычки, косая черта записана дважды — такие слова правятся в своём окне. */
function moreTokens(text: string, base: number, out: Token[]) {
	const own: Token[] = [];

	jsonTokens(text, base, own, 'more');
	own.forEach(t => out.push(/\\/.test(text.slice(t.from - base, t.to - base)) ? {...t, name: 'внутри есть кавычки: поправьте в своём окне'} : t));
}

/** Файл телефона: данные в первой строке, потом текст, как его видит игрок. */
function fileTokens(text: string, out: Token[]) {
	let at = 0;

	text.split('\n').forEach((line, n) => {
		const command = /^\s*<<app-(block|img|audio|text)\b/.exec(line);

		if (command) {
			// more '{…}' — данные; title, подпись картинки и записи — слова.
			const more = /\bmore '((?:\\.|[^'\\])*)'/.exec(line);

			for (const m of line.slice(0, more?.index).matchAll(/(\w+)?\s+"((?:\\.|[^"\\])*)"/g)) {
				const value = m[2];
				const from = at + m.index! + m[0].length - value.length - 1;

				if (isWords(value) && m[1] !== 'folder' && !/^[\w./-]+\.\w{3,4}$/.test(value)) {
					out.push({from, how: 'quote', label: m[1] === 'title' ? 'Название' : command[1] === 'block' ? 'Название' : 'Подпись', to: from + value.length});
				}
			}
			if (more) {
				moreTokens(more[1], at + more.index + "more '".length, out);
			}
		} else if (n > 0 && line.trim()) {
			out.push({from: at, how: 'phone', label: 'Текст', to: at + line.length});
		}
		at += line.length + 1;
	});
}

/* ----- Поиск ----- */

const fold = (s: string) => s.toLowerCase().replace(/ё/g, 'е');

/** Все места слова: откуда и докуда в видимом тексте. */
function hits(text: string, query: string, o: SearchOptions): Array<[number, number]> {
	const out: Array<[number, number]> = [];
	const where = o.exact ? text : fold(text);
	const what = o.exact ? query : fold(query);
	// Одна строка поиска — и через перенос, и через неразрывный пробел.
	const flat = (s: string) => s.replace(/[\s\u00a0]/g, ' ');
	const [a, b] = [flat(where), flat(what)];
	const letter = /[\p{L}\p{N}]/u;

	if (a.length !== text.length || !b.trim()) {
		return out;
	}
	for (let i = a.indexOf(b); i >= 0; i = a.indexOf(b, i + b.length)) {
		if (!o.whole || (!(letter.test(a[i - 1] ?? '') && letter.test(b[0])) && !(letter.test(a[i + b.length] ?? '') && letter.test(b[b.length - 1])))) {
			out.push([i, i + b.length]);
		}
	}
	return out;
}

/** Имена, на которые ссылаются: экраны, события, папки и записи музыки, объявления. */
function namesOf(passages: Passage[], ix: UseIndex): Set<string> {
	const out = new Set<string>(ix.events.map(normName));

	passages.forEach(p => {
		if (!p.tags.includes(appBlockTag)) {
			out.add(normName(p.name));
		}
		for (const m of p.text.matchAll(/^<<sg-(?:announce|folder|track|radio-view)\s+"((?:\\.|[^"\\])*)"/gm)) {
			out.add(normName(m[1]));
		}
	});
	return out;
}

/** QR-код: его номер, а у кода без номера — место в списке. */
const codePlace = (text: string, rows: Array<{text: string}>, row: {text: string}): Place | undefined =>
	/^<<sg-entry\b/.test(text)
		? {id: /<<sg-phone>>\{"id":"([^"]*)"/.exec(text)?.[1] || `#${rows.filter(x => /^<<sg-entry\b/.test(x.text)).indexOf(row)}`, kind: 'code'}
		: /^<<sg-replies\b/.test(text)
		? {id: '#texts', kind: 'code'}
		: undefined;

export function searchGame(passages: Passage[], query: string, o: SearchOptions, ix: UseIndex, words: WordsContext): Found[] {
	const out: Found[] = [];
	const names = namesOf(passages, ix);

	if (!query.trim()) {
		return out;
	}

	const add = (p: Passage, tokens: Token[], where: (at: number) => Pick<Found, 'area' | 'place' | 'title'> & {label?: string}) =>
		tokens
			.sort((a, b) => a.from - b.from)
			.forEach(t => {
				const v = visible(p.text.slice(t.from, t.to), t.how);

				hits(v.text, query, o).forEach(([a, b]) => {
					const from = t.from + v.at[a][0];
					const to = t.from + v.at[b - 1][1];
					const raw = p.text.slice(from, to);
					const inside = t.how !== 'quote' && t.how !== 'wiki' ? /\*\*|~~/.test(raw) : /''|\/\/|__|==/.test(raw);

					out.push({
						...where(from),
						after: v.text.slice(b, b + 50),
						before: v.text.slice(Math.max(0, a - 50), a),
						from,
						hit: v.text.slice(a, b),
						how: t.how,
						id: `${p.name}\u0001${from}`,
						label: where(from).label ?? t.label,
						locked: t.name ?? (inside ? 'внутри меняется начертание (жирный, курсив): поправьте на месте' : /\$\w/.test(raw) ? 'внутри — значение игры' : undefined),
						passage: p.name,
						to
					});
				});
			});

	passages.forEach(p => {
		if (p.tags.includes(notesTag) || p.tags.includes(chaptersTag) || p.tags.includes('script') || p.tags.includes('stylesheet')) {
			return;
		}

		const home = homeOf({...p, raw: ''} as Parameters<typeof homeOf>[0]);
		const tokens: Token[] = [];

		if (p.tags.includes(appBlockTag)) {
			const place: Place = {id: home.key.slice(5), kind: 'file'};
			const title = p.name.split('/').pop()!;

			hits(p.name, query, o)
				.filter(([a]) => a >= p.name.length - title.length)
				.forEach(([a, b]) =>
					out.push({
						after: p.name.slice(b),
						area: 'Файлы телефонов',
						before: p.name.slice(p.name.length - title.length, a),
						from: a - p.name.length,
						hit: p.name.slice(a, b),
						how: 'phone',
						id: `${p.name}\u0001title${a}`,
						label: 'Название',
						passage: p.name,
						place,
						title,
						to: b - p.name.length
					})
				);
			fileTokens(p.text, tokens);
			add(p, tokens, () => ({area: 'Файлы телефонов', place, title}));
			return;
		}
		if (home.rows) {
			let at = 0;

			home.rows.forEach(r => {
				const from = p.text.indexOf(r.text, at);
				const own: Token[] = [];
				let named: Pick<Found, 'area' | 'place' | 'title'> | undefined;

				if (from < 0) {
					return;
				}
				at = from + r.text.length;
				// Величины: их значения сравнивают условия.
				if (home.key === '=init') {
					return;
				}
				wikiTokens(r.text, from, names, own);
				add(p, own, () => {
					if (!named) {
						const general = r.key === generalKey;
						const w = general ? undefined : changeWords({base: undefined, key: `${home.key}/${r.key}`, kind: 'changed', mine: r.text, state: 'mine', theirs: undefined} as unknown as Parameters<typeof changeWords>[0], words, undefined, r.text);

						named = general ? {area: 'Общие настройки телефонов', place: {index: 0, kind: 'app', tab: 'general'}, title: 'Общие настройки'} : {area: w!.area, place: home.key === '=sg-codes' ? codePlace(r.text, home.rows!, r) ?? w!.place : w!.place, title: w!.title};
					}
					return named;
				});
			});
			return;
		}

		const event = isEvent(p);

		hits(p.name, query, o).forEach(([a, b]) =>
			out.push({
				after: p.name.slice(b),
				area: event ? 'События' : 'Экраны',
				before: p.name.slice(0, a),
				from: a - p.name.length,
				hit: p.name.slice(a, b),
				how: 'wiki',
				id: `${p.name}\u0001name${a}`,
				label: event ? 'Имя события' : 'Имя экрана',
				locked: `имя ${event ? 'события' : 'экрана'}: кнопка «Переименовать» справа у него самого — она поменяет и ссылки`,
				passage: p.name,
				place: {at: 0, kind: 'screen', name: p.name},
				title: p.name,
				to: b - p.name.length
			})
		);
		wikiTokens(p.text, 0, names, tokens);
		add(p, tokens, at => ({area: event ? 'События' : 'Экраны', place: {at, kind: 'screen', name: p.name}, title: p.name}));
	});

	const order = new Map(areas.map((a, i) => [a, i]));

	return out.map((f, i) => ({f, i})).sort((a, b) => (order.get(a.f.area) ?? 99) - (order.get(b.f.area) ?? 99) || a.i - b.i).map(x => x.f);
}

/* ----- Замена ----- */

/** Знаки, из которых игра сделала бы команду. */
export const badReplacement = (s: string): string | undefined =>
	/<<|>>|\[\[|\]\]|\{\{|\}\}|\$[a-z_]/i.test(s) ? 'В замене не должно быть << >> [[ ]] {{ }} и знака $ перед буквой: игра примет их за команду.' : /''|\/\/|__|==|\*\*|~~/.test(s) ? 'Два одинаковых знака подряд (// __ == **) игра примет за начертание — напишите иначе.' : undefined;

/** «РЕАКТОР» → «КОТЁЛ», «Реактор» → «Котёл»: как было написано. */
export function likeWas(was: string, now: string, query: string): string {
	const letters = was.replace(/[^\p{L}]/gu, '');

	if (was === query || !now) {
		return now;
	}
	if (letters.length > 1 && letters === letters.toUpperCase() && letters !== letters.toLowerCase()) {
		return now.toUpperCase();
	}
	const first = (s: string) => s.charAt(0);

	if (first(was) !== first(was).toLowerCase() && first(query) === first(query).toLowerCase()) {
		return first(now).toUpperCase() + now.slice(1);
	}
	return now;
}

function encoded(text: string, how: Found['how'], old: string): string {
	switch (how) {
		case 'json':
		case 'more': {
			// Как пишет «Приложение»: знаки, которые SugarCube принял бы за команду, — кодом.
			const json = JSON.stringify(text).slice(1, -1).replace(/[<>[\]]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);

			return how === 'json' ? json : json.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
		}
		case 'quote':
			return text.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/'/g, /\\'/.test(old) ? "\\'" : "'");
		case 'wiki':
			return text.replace(/</g, '&lt;').replace(/\|/g, '&#124;');
		default:
			return text;
	}
}

/** Новые тексты и названия экранов: только отмеченное. */
export function replaceFound<P extends Passage>(passages: P[], picked: Found[], now: string, query: string, o: SearchOptions): Array<{name?: string; passage: P; text?: string}> {
	const by = new Map<string, Found[]>();

	picked.filter(f => !f.locked).forEach(f => by.set(f.passage, [...(by.get(f.passage) ?? []), f]));

	const taken = new Set(passages.map(p => p.name));

	return passages.flatMap(p => {
		const own = by.get(p.name);

		if (!own) {
			return [];
		}

		let {name, text} = p;

		own
			.slice()
			.sort((a, b) => b.from - a.from)
			.forEach(f => {
				const put = o.exact ? now : likeWas(f.hit, now, query);

				if (f.from < 0) {
					name = name.slice(0, name.length + f.from) + put.replace(/\//g, '-').replace(/[[\]|]/g, '') + (f.to ? name.slice(name.length + f.to) : '');
				} else {
					text = text.slice(0, f.from) + encoded(put, f.how, text.slice(f.from, f.to)) + text.slice(f.to);
				}
			});
		if (name !== p.name) {
			name = name.trim() && !name.endsWith('/') ? name : p.name;
			// Такое название уже есть — у нового номер.
			for (let n = 2, base = name; name !== p.name && taken.has(name); n++) {
				name = `${base} (${n})`;
			}
			taken.add(name);
		}
		return name === p.name && text === p.text ? [] : [{passage: p, ...(name === p.name ? {} : {name}), ...(text === p.text ? {} : {text})}];
	});
}

