// Конструктор СИГНАЛЫ (КН-10): «Взять новое из файла агента». Два файла истории сравниваются по кускам (pieces.ts) с тем, что
// было общим: поменял только агент — новое, только автор — остаётся, оба — спорное (рядом два варианта и, где получается,
// сложенный). Тем же кодом сборка зеркала принимает файл автора: там «моё» — тоже её файл.

import {deflateSync, inflateSync, strFromU8, strToU8} from 'fflate';
import {jsonText} from '../../../src/util/signaly/signaly-app';
import {readCodes, writeEntry, writePerson} from '../../../src/util/signaly/signaly-codes';
import {Chapter, chaptersTag, readChapters, writeChapters} from './chapters';
import {generalKey, generalOf, generalText, Home, homeRaw, notesName, notesTag, openPieces, piecesOf, Row, rowsText, savePieces, splitWhole, wholeText} from './pieces';
import type {PrintInfo} from './prints';
import {isScreen, readTwee, TweePassage, writePassage} from './story-file';

/* ----- Служебное: номер выпуска, прежние тексты, что напечатано ----- */

/** Прежние тексты куска: [с какого выпуска, текст]; null — куска не было, «#…» — только отпечаток, «=» — нынешний. */
export type Past = Record<string, Array<[number, string | null]>>;

export interface Notes {
	/** Выпуск агента, который в этом файле учтён. */
	release: number;
	/** Когда сделан: «27.12.2026, Конструктор-10». */
	about: string;
	past: Past;
	/** Напечатанные QR-коды: код → день. */
	printed: Record<string, string>;
	/** QR-коды: отметка, где повесить, не печатать. */
	prints: Record<string, PrintInfo>;
	/** Строки «Проверки», про которые автор сказал «так и задумано» (noteKey). */
	fine: string[];
}

const base64 = (data: Uint8Array) => {
	let out = '';

	for (let i = 0; i < data.length; i += 0x8000) {
		out += String.fromCharCode(...data.subarray(i, i + 0x8000));
	}
	return btoa(out);
};

export function readNotes(text: string | undefined): Notes {
	const empty: Notes = {about: '', fine: [], past: {}, printed: {}, prints: {}, release: 0};

	try {
		const v = JSON.parse(/^\{.*\}$/m.exec(text ?? '')?.[0] ?? '{}');
		const past = v.past ? JSON.parse(strFromU8(inflateSync(Uint8Array.from(atob(v.past), c => c.charCodeAt(0))))) : {};

		return {about: String(v.about ?? ''), fine: Array.isArray(v.fine) ? v.fine.map(String) : [], past, printed: v.printed ?? {}, prints: v.prints ?? {}, release: Number(v.release) || 0};
	} catch {
		return empty;
	}
}

const notesHead = 'Служебный экран программы «Конструктор СИГНАЛЫ»: номер выпуска и напечатанные QR-коды. В игру не попадает.';

export function writeNotes(n: Notes): string {
	const past = Object.keys(n.past).length ? {past: base64(deflateSync(strToU8(JSON.stringify(n.past)), {level: 9}))} : {};

	return `${notesHead}\n${jsonText({about: n.about, printed: n.printed, prints: n.prints, release: n.release, ...(n.fine.length ? {fine: n.fine} : {}), ...past})}`;
}

export const notesOf = (passages: Array<{name: string; tags: string[]; text: string}>) => readNotes(passages.find(p => p.name === notesName && p.tags.includes(notesTag))?.text);

/** Отпечаток текста: коротко, чтобы узнать прежний вид, не храня его. */
export function stamp(text: string): string {
	let a = 0xdeadbeef;
	let b = 0x41c6ce57;

	for (let i = 0; i < text.length; i++) {
		const c = text.charCodeAt(i);

		a = Math.imul(a ^ c, 2654435761);
		b = Math.imul(b ^ c, 1597334677);
	}
	a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
	b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
	return `#${(4294967296 * (2097151 & b) + (a >>> 0)).toString(36)}`;
}

/** Текст куска в выпуске n: undefined — неизвестен. */
function textAt(past: Past, now: Map<string, string>, key: string, n: number): string | null {
	const own = past[key];

	if (!own) {
		return now.get(key) ?? null;
	}

	const at = own.filter(([from]) => from <= n).pop() ?? own[0];

	return at[1] === '=' ? now.get(key) ?? null : at[1];
}

const isText = (was: string | null, text: string | undefined) => (was === null ? text === undefined : text !== undefined && (was === text || (was.startsWith('#') && was === stamp(text))));

/** Все выпуски, о которых помнит файл. */
const releases = (n: Notes) => [...new Set([n.release, ...Object.values(n.past).flatMap(list => list.map(([from]) => from))])].sort((a, b) => a - b);

/** Из какого выпуска вырос файл без номера: тот, с которым больше всего одинаковых кусков. */
function guessRelease(mine: Map<string, string>, theirs: Map<string, string>, notes: Notes) {
	const keys = Object.keys(notes.past);
	let best = {n: notes.release, same: -1};

	releases(notes).forEach(n => {
		const same = keys.filter(k => isText(textAt(notes.past, theirs, k, n), mine.get(k))).length;

		// Поровну — более старый: лишнее покажется спорным, а не пропадёт молча.
		if (same > best.same) {
			best = {n, same};
		}
	});
	return best.n;
}

/* ----- Сложить две правки одного ----- */

const obj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const eq = (a: unknown, b: unknown): boolean =>
	a === b ||
	(Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((x, i) => eq(x, b[i])) : obj(a) && obj(b) ? Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => k in b && eq(a[k], b[k])) : false);
const byId = (l: unknown): l is Array<Record<string, unknown>> => Array.isArray(l) && l.length > 0 && l.every(x => obj(x) && x.id !== undefined) && new Set(l.map(x => x.id)).size === l.length;

/** Три вида значения: было, у автора, у агента. Спор — автору. */
export function mergeValue(b: unknown, m: unknown, g: unknown, clash: () => void): unknown {
	if (eq(m, g) || eq(g, b)) {
		return m;
	}
	if (eq(m, b)) {
		return g;
	}
	if (obj(m) && obj(g)) {
		const was = obj(b) ? b : {};
		const out: Record<string, unknown> = {};

		new Set([...Object.keys(m), ...Object.keys(g)]).forEach(k => {
			const v = mergeValue(was[k], m[k], g[k], clash);

			if (v !== undefined) {
				out[k] = v;
			}
		});
		return out;
	}
	if (byId(m) && byId(g) && (b === undefined || (Array.isArray(b) && !b.length) || byId(b))) {
		const old = new Map((Array.isArray(b) ? b : []).map(x => [x.id, x]));
		const theirs = new Map(g.map(x => [x.id, x]));
		const own = new Set(m.map(x => x.id));
		const out = m.flatMap(x => {
			if (theirs.has(x.id)) {
				return [mergeValue(old.get(x.id), x, theirs.get(x.id), clash)];
			}
			if (!old.has(x.id)) {
				return [x];
			}
			if (eq(x, old.get(x.id))) {
				return [];
			}
			clash();
			return [x];
		}) as Array<Record<string, unknown>>;

		g.forEach((x, i) => {
			if (own.has(x.id)) {
				return;
			}
			if (old.has(x.id)) {
				return eq(x, old.get(x.id)) ? undefined : clash();
			}

			const near = g.slice(0, i).reverse().find(y => out.some(z => z.id === y.id));

			out.splice(near ? out.findIndex(z => z.id === near.id) + 1 : 0, 0, x);
		});
		return out;
	}
	clash();
	return m;
}

/** Какая строка a стоит на каком месте в b (наибольшая общая последовательность). */
function matches(a: string[], b: string[]): number[] {
	const n = a.length;
	const m = b.length;
	const len = Array.from({length: n + 1}, () => new Uint16Array(m + 1));

	for (let i = n - 1; i >= 0; i--) {
		for (let j = m - 1; j >= 0; j--) {
			len[i][j] = a[i] === b[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
		}
	}

	const out = new Array<number>(n).fill(-1);
	let i = 0;
	let j = 0;

	while (i < n && j < m) {
		if (a[i] === b[j]) {
			out[i++] = j++;
		} else if (len[i + 1][j] >= len[i][j + 1]) {
			i++;
		} else {
			j++;
		}
	}
	return out;
}

/** Текст по строкам: правки в разных местах складываются; в одном — undefined. */
export function mergeLines(base: string, mine: string, theirs: string): string | undefined {
	const b = base.split('\n');
	const m = mine.split('\n');
	const g = theirs.split('\n');

	if (Math.max(b.length, m.length, g.length) > 4000) {
		return undefined;
	}

	const inM = matches(b, m);
	const inG = matches(b, g);
	const out: string[] = [];
	const same = (x: string[], y: string[]) => x.length === y.length && x.every((l, k) => l === y[k]);
	let i = 0;
	let j = 0;
	let k = 0;

	for (;;) {
		let t = i;

		while (t < b.length && !(inM[t] >= 0 && inG[t] >= 0)) {
			t++;
		}

		const was = b.slice(i, t);
		const own = m.slice(j, t < b.length ? inM[t] : m.length);
		const new_ = g.slice(k, t < b.length ? inG[t] : g.length);

		if (same(own, new_) || same(new_, was)) {
			out.push(...own);
		} else if (same(own, was)) {
			out.push(...new_);
		} else {
			return undefined;
		}
		if (t === b.length) {
			return out.join('\n');
		}
		out.push(b[t]);
		i = t + 1;
		j = inM[t] + 1;
		k = inG[t] + 1;
	}
}

const jsonOf = (text: string): Record<string, unknown> | undefined => {
	try {
		const v = JSON.parse(text);

		return obj(v) ? v : undefined;
	} catch {
		return undefined;
	}
};

/** Общие строки кодов: части телефона внутри — тоже полями. */
function codeFields(text: string) {
	const table = readCodes(text);
	const person = table.people[0];
	const code = table.codes[0];
	const x = (person ?? code) as unknown as Record<string, unknown> | undefined;

	return x && {code: !person, x: {...x, phone: jsonOf(String(x.phone ?? '')) ?? x.phone, raw: undefined} as Record<string, unknown>};
}

/** Сложенная запись; clean — правки не пересеклись. */
function mergePiece(key: string, b: string, m: string, g: string): {clean: boolean; text: string} | undefined {
	let clashes = 0;
	const clash = () => void clashes++;

	if (key.includes(`/${generalKey}|`)) {
		return {text: jsonText(mergeValue(JSON.parse(b), JSON.parse(m), JSON.parse(g), clash)), clean: !clashes};
	}
	if (key.startsWith('=app-settings/app-')) {
		const inside = (t: string) => /^<<(app-[\w-]+)>>(.*)<<\/\1>>/s.exec(t);
		const [B, M, G] = [b, m, g].map(inside);
		const [jb, jm, jg] = [B, M, G].map(x => x && jsonOf(x[2]));

		return jm && jg ? {text: `<<${M![1]}>>${jsonText(mergeValue(jb ?? {}, jm, jg, clash))}<</${M![1]}>>`, clean: !clashes} : undefined;
	}
	if (key.startsWith('=sg-codes/sg-entry') || key.startsWith('=sg-codes/sg-person')) {
		const [B, M, G] = [b, m, g].map(codeFields);

		if (!M || !G) {
			return undefined;
		}

		const v = mergeValue(B?.x ?? {}, M.x, G.x, clash) as Record<string, unknown>;
		const made = {...v, phone: obj(v.phone) ? jsonText(v.phone) : v.phone, raw: undefined};

		return {text: M.code ? writeEntry(made as never) : writePerson(made as never), clean: !clashes};
	}
	if (/^(screen|file)\|/.test(key)) {
		const [B, M, G] = [b, m, g].map(splitWhole);
		const text = mergeLines(B.text, M.text, G.text);
		const pick = (x: string, y: string, z: string) => (y === x ? z : y);

		return text === undefined
			? undefined
			: {clean: true, text: wholeText({name: pick(B.name, M.name, G.name), tags: pick(B.tags.join(' '), M.tags.join(' '), G.tags.join(' ')).split(' ').filter(Boolean), text}, key)};
	}
	return undefined;
}

/* ----- Сравнение ----- */

export interface Change {
	key: string;
	/** new — менял только агент; both — меняли оба. */
	state: 'both' | 'new';
	/** Что произойдёт с моим, если взять. */
	kind: 'added' | 'changed' | 'removed';
	mine?: string;
	theirs?: string;
	/** Что было общим; нет — неизвестно. */
	was?: string;
	/** Обе правки вместе; clean — в разных местах. */
	merged?: {clean: boolean; text: string};
}

export interface Compared {
	changes: Change[];
	/** Сколько моего остаётся: в файле агента этого нет. */
	own: string[];
	/** Выпуск в моём файле и в файле агента. */
	from: number;
	to: number;
	/** «27.12.2026, Конструктор-10». */
	about: string;
	/** Файл агента старше того, что уже учтено. */
	older: boolean;
	/** Другая игра: общего почти нет. */
	foreign: boolean;
}

const rank = (key: string) => (/^=app-settings\/line\||^=\S+\/line\|\/\*/.test(key) ? 1 : 0);

/** Порядок экранов: чего нет ни у кого — не считается. */
const chapterText = (homes: Home[], names?: Set<string>) =>
	writeChapters(
		readChapters(homes.find(h => h.key === '=chapters')?.p.text ?? '').map(c => ({...c, items: names ? c.items.filter(n => names.has(n)) : c.items}))
	);

export function compareStories(mineText: string, theirsText: string): Compared {
	const mineHomes = openPieces(mineText);
	const theirHomes = openPieces(theirsText);
	const mine = piecesOf(mineHomes);
	const theirs = piecesOf(theirHomes);
	const notes = notesOf(theirHomes.map(h => h.p));
	const known = notesOf(mineHomes.map(h => h.p)).release;
	const from = known || guessRelease(mine, theirs, notes);
	const changes: Change[] = [];
	const own: string[] = [];
	const keys = [...new Set([...theirs.keys(), ...mine.keys()])];

	const look = (key: string, m: string | undefined, g: string | undefined, was: string | null) => {
		if (m === g || rank(key)) {
			return;
		}
		if (isText(was, g)) {
			own.push(key);
			return;
		}

		const kind = m === undefined ? 'added' : g === undefined ? 'removed' : 'changed';

		if (isText(was, m)) {
			changes.push({key, kind, mine: m, state: 'new', theirs: g, was: m});
			return;
		}

		const base = was === null ? '' : was.startsWith('#') ? undefined : was;

		changes.push({key, kind, merged: m !== undefined && g !== undefined && base ? mergePiece(key, base, m, g) : undefined, mine: m, state: 'both', theirs: g, was: base});
	};

	keys.forEach(key => look(key, mine.get(key), theirs.get(key), textAt(notes.past, theirs, key, from)));

	// Порядок экранов — после экранов: новый экран встаёт в свою главу сам.
	const names = new Set([...mine.keys()].filter(k => k.startsWith('screen|') && theirs.has(k)).map(k => k.slice(7)));
	const m = chapterText(mineHomes, names);
	const g = chapterText(theirHomes, names);
	const old = textAt(notes.past, new Map([['=chapters', chapterText(theirHomes)]]), '=chapters', from);
	// Старый порядок помнится отпечатком: мой с ним совпал — я его не меняла.
	const was = old?.startsWith('#') ? (old === stamp(chapterText(mineHomes)) ? m : null) : old && writeChapters(readChapters(old).map(c => ({...c, items: c.items.filter(n => names.has(n))})));

	if (theirHomes.some(h => h.key === '=chapters') && mineHomes.some(h => h.key === '=chapters')) {
		look('=chapters', m, g, was);
	}
	return {
		about: notes.about,
		changes,
		foreign: keys.length > 40 && keys.filter(k => mine.has(k) && theirs.has(k)).length < keys.length / 5,
		from,
		older: known > notes.release,
		own,
		to: notes.release
	};
}

/* ----- Взять ----- */

/** Что взять: из файла агента или сложенное. Чего нет в списке — остаётся моим. */
export type Picks = Record<string, 'merged' | 'theirs'>;

/** Место нового куска — за тем же соседом, что в файле агента. */
function spotOf<T>(all: T[], keyOf: (x: T) => string, there: T[], at: number): number {
	for (let i = at - 1; i >= 0; i--) {
		const k = all.findIndex(x => keyOf(x) === keyOf(there[i]));

		if (k >= 0) {
			return k + 1;
		}
	}
	return at === 0 ? 0 : all.length;
}

function takeChapters(own: Chapter[], theirs: Chapter[], fresh: string[]): Chapter[] {
	const out = own.map(c => ({...c, items: c.items.slice()}));

	fresh.forEach(name => {
		const from = theirs.find(c => c.items.includes(name));

		if (!from || out.some(c => c.items.includes(name))) {
			return;
		}

		let to = out.find(c => c.name === from.name);

		if (!to) {
			to = {items: [], name: from.name};
			out.splice(spotOf(out, c => c.name, theirs, theirs.indexOf(from)), 0, to);
		}
		to.items.splice(spotOf(to.items, x => x, from.items, from.items.indexOf(name)), 0, name);
	});
	return out;
}

/** Мой файл с тем, что взято. Нетронутое — буква в букву; номер выпуска — уже новый. past — оставить прежние тексты (зеркалу). */
export function takeChanges(mineText: string, theirsText: string, compared: Compared, picks: Picks, past = false): string {
	const homes = openPieces(mineText);
	const there = openPieces(theirsText);
	const taken = compared.changes.filter(c => picks[c.key]);
	const textOf = (c: Change) => (picks[c.key] === 'merged' ? c.merged!.text : c.theirs);
	const at = (key: string) => homes.findIndex(h => h.key === key);
	const fresh: string[] = [];

	taken.forEach(c => {
		const text = textOf(c);

		if (c.key === '=chapters') {
			return;
		}
		if (/^(screen|file)\|/.test(c.key)) {
			const i = at(c.key);

			if (text === undefined) {
				homes.splice(i, 1);
				return;
			}

			const from = there.find(h => h.key === c.key)!;
			const whole = splitWhole(text);
			const p: TweePassage = {...(i < 0 ? from.p : homes[i].p), name: whole.name || (i < 0 ? from.p.name : homes[i].p.name), tags: whole.tags, text: whole.text};

			p.raw = c.kind === 'added' && whole.text === from.p.text && i < 0 ? from.p.raw : writePassage(p);
			if (i < 0) {
				homes.splice(spotOf(homes, h => h.key, there, there.indexOf(from)), 0, {key: c.key, p});
				if (c.key.startsWith('screen|')) {
					fresh.push(p.name);
				}
			} else {
				homes[i] = {key: c.key, p};
			}
			return;
		}
		if (c.key === '=StoryTitle' || c.key === '=script') {
			// Название — целиком; своего кода у истории нет (КН-04), движок ставит программа.
			if (c.key === '=StoryTitle' && text !== undefined) {
				homes[at(c.key)].p.text = text;
			}
			return;
		}

		const cut = c.key.indexOf('/');
		const home = c.key.slice(0, cut);
		const key = c.key.slice(cut + 1);
		const source = there.find(h => h.key === home);
		let i = at(home);

		if (i < 0) {
			// Такого списка в моей истории ещё нет: он приходит пустым.
			homes.splice(spotOf(homes, h => h.key, there, there.indexOf(source!)), 0, {...source!, p: {...source!.p, raw: ''}, rows: source!.rows!.filter(r => /^line\|/.test(r.key))});
			i = at(home);
		}

		const rows = homes[i].rows!;

		if (key.startsWith(`${generalKey}|`)) {
			const k = key.slice(generalKey.length + 1);
			const row = rows.find(r => r.key === generalKey);
			const value = generalOf(row?.text ?? '');

			if (text === undefined) {
				delete value[k];
			} else {
				value[k] = JSON.parse(text);
			}
			if (row) {
				row.text = generalText(value);
			} else {
				rows.push({gap: '\n', key: generalKey, text: generalText(value)});
			}
			return;
		}

		const r = rows.findIndex(x => x.key === key);

		if (text === undefined) {
			rows.splice(r, 1);
		} else if (r >= 0) {
			rows[r].text = text;
		} else {
			const from = source!.rows!;
			const spot = spotOf(rows, x => x.key, from, from.findIndex(x => x.key === key));

			if (spot > 0 && !rows[spot - 1].gap.includes('\n')) {
				rows[spot - 1].gap += '\n';
			}
			rows.splice(spot, 0, {gap: '\n', key, text} as Row);
		}
	});

	// Номер пакета телефонов — больший из двух: по нему видно, у кого пакет старый.
	const general = (list: Home[]) => list.find(h => h.key === '=app-settings')?.rows?.find(r => r.key === generalKey);
	const [ours, other] = [general(homes), general(there)];
	const version = (r?: Row) => Number(generalOf(r?.text ?? '').version) || 0;

	if (ours && version(other) > version(ours)) {
		ours.text = generalText({...generalOf(ours.text), version: version(other)});
	}

	// Порядок экранов: взятый — от агента, но мои экраны, которых у него нет, остаются на местах.
	const chapters = at('=chapters');
	const theirChapters = there.find(h => h.key === '=chapters');

	if (theirChapters) {
		const screens = new Set(homes.filter(h => h.key.startsWith('screen|')).map(h => h.p.name));
		const theirs = readChapters(theirChapters.p.text);
		const own = chapters < 0 ? [] : readChapters(homes[chapters].p.text);
		const alive = (list: Chapter[]) => list.map(c => ({...c, items: c.items.filter(n => screens.has(n))}));
		const rest = own.flatMap(c => c.items).filter(n => !theirs.some(c => c.items.includes(n)));
		const next = picks['=chapters'] === 'theirs' ? takeChapters(alive(theirs), own, rest) : takeChapters(own, theirs, fresh).map(c => ({...c, items: c.items.filter(n => screens.has(n) || !taken.some(x => x.key === `screen|${n}`))}));
		const text = writeChapters(next);

		if (chapters < 0) {
			homes.push({key: '=chapters', p: {...theirChapters.p, raw: '', tags: [chaptersTag], text}});
		} else if (fresh.length || picks['=chapters'] || taken.some(c => c.kind === 'removed' && c.key.startsWith('screen|'))) {
			homes[chapters].p.text = text;
		}
	}

	// Номер выпуска: дальше общим считается этот файл агента.
	const notes = notesOf(homes.map(h => h.p));
	const next = notesOf(there.map(h => h.p));

	return withNotes(savePieces(homes), {...notes, about: next.about, past: past ? next.past : {}, prints: {...next.prints, ...notes.prints}, release: Math.max(next.release, notes.release)});
}

/** Файл истории со служебным экраном. */
export function withNotes(source: string, notes: Notes): string {
	const homes = openPieces(source);
	const own = homes.find(h => h.key === '=notes');
	const text = writeNotes(notes);

	if (own) {
		own.p.text = text;
		return savePieces(homes);
	}

	const p = {height: 100, left: 0, name: notesName, raw: '', tags: [notesTag], text, top: 500, width: 100};
	const spot = homes.findIndex(h => h.key === '=chapters');

	homes.splice(spot < 0 ? homes.length : spot + 1, 0, {key: '=notes', p});
	return savePieces(homes);
}

/* ----- Выпуск (зеркало) ----- */

/** Дописать в новый выпуск, что в нём поменялось против прежнего файла. Не поменялось — тот же файл. */
export function makeRelease(oldText: string, newText: string, about: string, older: Array<Map<string, string>> = []): string {
	const oldHomes = openPieces(oldText);
	const newHomes = openPieces(newText);
	const all = (homes: Home[]) => new Map([...piecesOf(homes), ['=chapters', chapterText(homes)] as [string, string]]);
	const was = all(oldHomes);
	const now = all(newHomes);
	const notes = notesOf(oldHomes.map(h => h.p));
	const n = notes.release || older.length + 1;
	const past: Past = {...notes.past};
	let changed = 0;

	// Совсем старые выпуски — отпечатками: узнать, что автор кусок не трогала, хватит.
	if (!notes.release) {
		const versions = [...older, was];

		new Set(versions.flatMap(v => [...v.keys()])).forEach(key => {
			const list = versions.map(v => v.get(key)).map(t => (t === undefined ? null : stamp(t)));

			if (new Set(list).size > 1) {
				past[key] = list.flatMap((t, i): Array<[number, string | null]> => (i && t === list[i - 1] ? [] : [[i + 1, t]]));
				past[key][past[key].length - 1][1] = '=';
			}
		});
	}
	new Set([...was.keys(), ...now.keys()]).forEach(key => {
		const a = was.get(key);
		const b = now.get(key);

		if (a === b || rank(key)) {
			return;
		}
		changed++;

		const list = past[key] ? past[key].slice(0, -1) : [];
		const from = past[key] ? past[key][past[key].length - 1][0] : 1;

		past[key] = [...list, [from, a ?? null], [n + 1, '=']];
	});
	if (!changed && notes.release) {
		return newText;
	}
	return withNotes(newText, {...notesOf(newHomes.map(h => h.p)), about, past, release: changed ? n + 1 : n});
}

export const allPieces = (text: string) => {
	const homes = openPieces(text);

	return new Map([...piecesOf(homes), ['=chapters', chapterText(homes)] as [string, string]]);
};

/** Тексты экранов и метки — для проверок. */
export const screensIn = (text: string) => readTwee(text).passages.filter(isScreen);
export {homeRaw, rowsText};
