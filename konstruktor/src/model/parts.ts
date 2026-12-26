// Конструктор СИГНАЛЫ: экран — список деталей.
//
// Главное — текст экрана: детали — это его куски (from…to), вместе они дают текст дословно.
// Правка детали заменяет только её кусок, поэтому нетронутое остаётся буква в букву, а файл
// по-прежнему открывается в «Twine СИГНАЛЫ 2». После правки текст разбирается заново.
//
// Чего разбор не понял — деталь 'code' («Вставка кода»): она видна в программе и в счётчике
// «осталось кодом»; список таких мест — tools/razbor.mjs.

import {findEffects} from '../../../src/util/signaly/signaly-effects';
import {findValues} from '../../../src/util/signaly/signaly-logic';
import {Action, findLinks, LinkItem, parseAction, splitBody} from '../../../src/util/signaly/signaly-actions';
import {parseMarkup} from '../../../src/util/signaly/signaly-link-form';
import {blockMacros, BlockType, findBlocks, findClose, scanArgs, ScreenBlock} from '../../../src/util/signaly/signaly-screen-blocks';
import {findEvent, findEventDo} from '../../../src/util/signaly/signaly-events';
import {condCode, parseCond} from './cond';

export type PartType =
	| 'text' // текст
	| 'gap' // пустые строки между деталями
	| 'box' // рамка, зона, строка: <div class="…">, <span class="…">
	| 'variants' // «показывать по условию»: <<if>> … <<elseif>> … <<else>>
	| 'link' // ссылка или кнопка с действиями
	| 'block' // блок движка <<sg-…>>
	| 'value' // значение переменной
	| 'effect' // эффект текста: печать, появление, мигание…
	| 'do' // действия при показе экрана: событие, звук, переменная, переход
	| 'event' // голова события: когда
	| 'note' // заметка автора (на экране не видна)
	| 'code'; // вставка кода

export interface Slot {
	/** Что за зона: '' — содержимое, 'if0'… — ветка условия, 'case0'… — ответ поля кода, 'win'… — итог взлома. */
	key: string;
	from: number;
	to: number;
	parts: Part[];
	/** Условие ветки; undefined — «иначе» или не ветка. */
	expr?: string;
	/** Где стоит условие в тексте. */
	exprFrom?: number;
	exprTo?: number;
	/** Здесь живут действия, а не то, что видно на экране. */
	actions?: boolean;
}

export interface Part {
	type: PartType;
	from: number;
	to: number;
	slots?: Slot[];
	/** do: 'event' — действия события. box: тег, классы, id; голова записана понятно (без кода в атрибутах). */
	tag?: string;
	cls?: string;
	id?: string;
	/** box: отступ сверху и размер текста, em; around — отступ со всех сторон; quote — кавычки головы (в окне действия — одинарные). */
	pad?: number;
	around?: number;
	quote?: string;
	size?: number;
	/** block: что за блок. */
	block?: BlockType;
	/** do: действия. */
	actions?: Action[];
	/** code: чем начинается — для списка «осталось кодом». */
	why?: string;
}

/** Теги, из которых собираются рамки и строки. */
const boxTags = ['div', 'span', 'p', 'b', 'i', 'u', 'small', 'big', 'center', 'strong', 'em'];

/** Команды-действия: сами по себе на экране не видны. */
const doMacros = [
	'set', 'run', 'goto', 'audio', 'playlist', 'timed', 'sg-net', 'sg-sound', 'sg-mus', 'sg-open', 'sg-back', 'sg-timer-stop',
	'sg-screen-music', 'sg-personal-add', 'sg-personal-set', 'sg-progress', 'replace', 'unset', 'sg-record', 'sg-got', 'sg-mark', 'sg-after-video',
	'sg-sheet', 'sg-decision-again', 'sg-say'
];

const blockByMacro = new Map(Object.entries(blockMacros).map(([type, macro]) => [macro, type as BlockType]));

/** Блоки, содержимое которых — такие же детали. */
const openBlocks: BlockType[] = ['place', 'alarm'];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Конец HTML-элемента с учётом вложенных таких же. */
function closeTag(text: string, tag: string, from: number, to: number) {
	const re = new RegExp(`<(/?)${tag}(?=[\\s>/])[^>]*>`, 'gi');
	let depth = 1;
	let m: RegExpExecArray | null;

	re.lastIndex = from;
	while ((m = re.exec(text)) && m.index < to) {
		if (m[1]) {
			if (--depth === 0) {
				return {at: m.index, end: m.index + m[0].length};
			}
		} else if (!m[0].endsWith('/>')) {
			depth++;
		}
	}
	return undefined;
}

/** Атрибуты головы: class, id и понятный style (отступ сверху, размер текста) — рамка, остальное — код. */
function boxHead(head: string) {
	const m = /^<([a-z]+)((?:\s+(?:class|id|style)=(?:"[^"<>$]*"|'[^'"<>$]*'))*)\s*>$/i.exec(head);

	if (!m) {
		return undefined;
	}

	const quote = m[2].includes('"') ? '"' : m[2].includes("'") ? "'" : '"';

	// Кавычки вперемешку записались бы иначе, чем были.
	if (quote === '"' && m[2].includes("'")) {
		return undefined;
	}

	const attr = (name: string) => new RegExp(`\\s${name}=${quote}([^${quote}]*)${quote}`, 'i').exec(m[2])?.[1];

	const style: {pad?: number; around?: number; size?: number} = {};

	for (const rule of (attr('style') ?? '').split(';').map(r => r.trim()).filter(Boolean)) {
		const r = /^(padding-top|padding|font-size)\s*:\s*(\d*\.?\d+)(em)?$/.exec(rule);

		if (!r || (!r[3] && Number(r[2]) !== 0)) {
			return undefined;
		}
		style[r[1] === 'padding-top' ? 'pad' : r[1] === 'padding' ? 'around' : 'size'] = Number(r[2]);
	}
	return {cls: attr('class') ?? '', id: attr('id'), ...(quote === "'" ? {quote} : {}), ...style};
}

/** Голова рамки из её свойств. */
export function writeBoxHead(p: Pick<Part, 'tag' | 'cls' | 'id' | 'pad' | 'around' | 'quote' | 'size'>) {
	const q = p.quote ?? '"';
	const style = [p.around !== undefined ? `padding:${p.around ? `${p.around}em` : 0}` : '', p.pad !== undefined ? `padding-top:${p.pad ? `${p.pad}em` : 0}` : '', p.size ? `font-size:${p.size}em` : ''].filter(Boolean).join(';');

	return `<${p.tag}${p.cls ? ` class=${q}${p.cls}${q}` : ''}${p.id ? ` id=${q}${p.id}${q}` : ''}${style ? ` style=${q}${style}${q}` : ''}>`;
}

/** Ветки <<if>>: головы на своём уровне. */
function branches(text: string, at: number, headEnd: number, closeAt: number) {
	const heads = [{from: at, to: headEnd, expr: true, exprFrom: at + 4}];
	const re = /<<(\/?)if(?=[\s>])|<<(elseif|else)(?=[\s>])/g;
	let depth = 0;
	let m: RegExpExecArray | null;

	re.lastIndex = headEnd;
	while ((m = re.exec(text)) && m.index < closeAt) {
		if (m[2] === undefined) {
			depth += m[1] ? -1 : 1;
		} else if (depth === 0) {
			const scan = scanArgs(text, m.index + m[0].length);

			if (!scan) {
				return undefined;
			}
			heads.push({from: m.index, to: scan.end, expr: m[2] === 'elseif', exprFrom: m.index + m[0].length});
		}
	}
	return heads;
}

/** Строки внутри блока (<<sg-case>>, <<sg-hack-win>>…): где их содержимое. */
function innerSlots(text: string, from: number, to: number, re: RegExp) {
	const heads: Array<{name: string; at: number; end: number}> = [];
	let m: RegExpExecArray | null;

	re.lastIndex = from;
	while ((m = re.exec(text)) && m.index < to) {
		const scan = scanArgs(text, m.index + m[0].length);

		if (!scan || scan.end > to) {
			return undefined;
		}
		heads.push({name: m[1], at: m.index, end: scan.end});
		re.lastIndex = scan.end;
	}
	return heads.map((h, i) => {
		let a = h.end;
		let b = i + 1 < heads.length ? heads[i + 1].at : to;

		if (text[a] === '\n' && a < b) {
			a++;
		}
		while (b > a && /\s/.test(text[b - 1])) {
			b--;
		}
		return {name: h.name, from: a, to: b};
	});
}

function parseMacro(text: string, at: number, to: number): Part | undefined {
	const m = /^<<([A-Za-z][\w-]*|=|-)/.exec(text.slice(at, at + 60));

	if (!m) {
		return undefined;
	}

	const name = m[1];
	const scan = scanArgs(text, at + m[0].length);

	if (!scan || scan.end > to) {
		return undefined;
	}

	const pair = findClose(text, esc(name), scan.end);
	const close = pair && pair.end <= to ? pair : undefined;
	const code = (end: number): Part => ({type: 'code', from: at, to: end, why: name});

	if (name === 'if') {
		const heads = close && branches(text, at, scan.end, close.at);

		if (!close || !heads) {
			return code(close?.end ?? scan.end);
		}
		return {
			type: 'variants',
			from: at,
			to: close.end,
			slots: heads.map((h, i) => {
				const end = i + 1 < heads.length ? heads[i + 1].from : close.at;

				return {
					key: h.expr ? `if${i}` : 'else',
					from: h.to,
					to: end,
					parts: parseParts(text, h.to, end),
					...(h.expr ? {expr: text.slice(h.exprFrom, h.to - 2).trim(), exprFrom: h.exprFrom, exprTo: h.to - 2} : {})
				};
			})
		};
	}
	if (name === 'link' || name === 'button') {
		return close ? {type: 'link', from: at, to: close.end} : code(scan.end);
	}
	if (name === 'sg-event') {
		return {type: 'event', from: at, to: scan.end};
	}
	if (name === 'sg-event-do' && close) {
		return {
			type: 'do',
			from: at,
			to: close.end,
			tag: 'event',
			actions: splitBody(text.slice(scan.end, close.at)).map(parseAction)
		};
	}

	// «Кто ввёл код» и «введённый код» — в ответах поля кода и таблицы кодов.
	if (name === '=' && /^<<=\s*_(?:who|code)\s*>>$/.test(text.slice(at, scan.end))) {
		return {type: 'value', from: at, to: scan.end};
	}

	const block = blockByMacro.get(name);

	if (block) {
		const container = close !== undefined;
		const part: Part = {type: 'block', block, from: at, to: close?.end ?? scan.end};

		if (container) {
			if (openBlocks.includes(block)) {
				part.slots = [{key: '', from: scan.end, to: close!.at, parts: parseParts(text, scan.end, close!.at)}];
			} else if (block === 'code' || block === 'hack' || block === 'list') {
				const re = block === 'code' ? /<<sg-(case|wrong)(?=[\s>])/g : block === 'hack' ? /<<sg-hack-(win|fail|miss)(?=[\s>])/g : /<<sg-(state|row)(?=[\s>])/g;
				const inner = innerSlots(text, scan.end, close!.at, re);

				if (!inner) {
					return code(close!.end);
				}
				part.slots = inner
					.filter(s => s.name !== 'row')
					.map((s, i) => ({key: `${s.name}${i}`, from: s.from, to: s.to, parts: parseParts(text, s.from, s.to).map(p => (p.type === 'do' ? {...p, tag: 'event'} : p)), actions: block !== 'code'}));
			}
		}
		return part;
	}
	if (name === 'timed' || name === 'type') {
		const end = close?.end ?? scan.end;
		const found = findEffects(text.slice(at, end));

		if (found.length && found[0].from === 0 && found[0].to === end - at) {
			return {type: 'effect', from: at, to: end};
		}
	}
	if (doMacros.includes(name)) {
		const end = close?.end ?? scan.end;

		return {type: 'do', from: at, to: end, actions: [parseAction(text.slice(at, end))]};
	}
	return code(close?.end ?? scan.end);
}

function parseTag(text: string, at: number, to: number): Part | undefined {
	const m = /^<([a-z][a-z0-9]*)(?=[\s>/])[^>]*>/i.exec(text.slice(at, Math.min(to, at + 600)));

	if (!m) {
		return undefined;
	}

	const tag = m[1].toLowerCase();

	if (tag === 'br') {
		return undefined; // часть текста
	}

	const headTo = at + m[0].length;

	if (tag === 'hr' || tag === 'img' || m[0].endsWith('/>')) {
		return {type: 'code', from: at, to: headTo, why: `<${tag}>`};
	}

	const close = closeTag(text, tag, headTo, to);

	if (!close) {
		return {type: 'code', from: at, to: headTo, why: `<${tag}>`};
	}

	// Значение и эффекты — целиком, пока их понимает общий модуль.
	const raw = text.slice(at, close.end);
	const value = findValues(raw)[0];

	if (value && value.from === 0 && value.to === raw.length) {
		return {type: 'value', from: at, to: close.end};
	}

	const effect = findEffects(raw)[0];

	if (effect && effect.from === 0 && effect.to === raw.length) {
		return {type: 'effect', from: at, to: close.end};
	}

	const head = boxHead(m[0]);

	if (!head || !boxTags.includes(tag)) {
		return {type: 'code', from: at, to: close.end, why: `<${tag}>`};
	}
	return {
		type: 'box',
		from: at,
		to: close.end,
		tag,
		cls: head.cls,
		id: head.id,
		...(head.quote ? {quote: head.quote} : {}),
		...(head.pad !== undefined ? {pad: head.pad} : {}),
		...(head.around !== undefined ? {around: head.around} : {}),
		...(head.size !== undefined ? {size: head.size} : {}),
		slots: [{key: '', from: headTo, to: close.at, parts: parseParts(text, headTo, close.at)}]
	};
}

/** Детали куска текста. */
export function parseParts(text: string, from = 0, to = text.length): Part[] {
	const parts: Part[] = [];
	let start = from;
	let i = from;

	// Обычный текст: пустые строки по краям — отдельными «отступами», чтобы детали
	// переставлялись, а отступы оставались на местах.
	const flush = (end: number) => {
		if (end <= start) {
			return;
		}

		const chunk = text.slice(start, end);
		const lead = /^\s*\n\s*/.exec(chunk)?.[0].length ?? 0;

		if (lead === chunk.length) {
			parts.push({type: 'gap', from: start, to: end});
		} else {
			const tail = /\s*\n\s*$/.exec(chunk.slice(lead))?.[0].length ?? 0;

			if (lead) {
				parts.push({type: 'gap', from: start, to: start + lead});
			}
			parts.push({type: 'text', from: start + lead, to: end - tail});
			if (tail) {
				parts.push({type: 'gap', from: end - tail, to: end});
			}
		}
		start = end;
	};
	const add = (part: Part) => {
		flush(part.from);
		parts.push(part);
		start = i = part.to;
	};

	while (i < to) {
		const ch = text[i];
		const next = text[i + 1];

		if (ch === '<' && next === '<') {
			const part = parseMacro(text, i, to);

			if (part) {
				add(part);
				continue;
			}
		} else if (ch === '<' && text.startsWith('<!--', i)) {
			const end = text.indexOf('-->', i + 4);

			if (end !== -1 && end + 3 <= to) {
				add({type: 'note', from: i, to: end + 3});
				continue;
			}
		} else if (ch === '/' && next === '*') {
			const end = text.indexOf('*/', i + 2);

			if (end !== -1 && end + 2 <= to) {
				add({type: 'note', from: i, to: end + 2});
				continue;
			}
		} else if (ch === '<' && next && /[a-z]/i.test(next)) {
			const part = parseTag(text, i, to);

			if (part) {
				add(part);
				continue;
			}
		} else if (ch === '[' && next === '[') {
			const link = parseMarkup(text, i);

			if (link && link.end <= to) {
				add({type: 'link', from: i, to: link.end});
				continue;
			}
		}
		i++;
	}
	flush(to);
	return joinDo(parts);
}

/** Действия подряд (без текста между ними) — одна деталь «При показе экрана». */
function joinDo(parts: Part[]) {
	const out: Part[] = [];

	for (const part of parts) {
		const last = out[out.length - 1];

		if (part.type === 'do' && last?.type === 'do' && last.to === part.from) {
			last.to = part.to;
			last.actions = [...last.actions!, ...part.actions!];
		} else {
			out.push(part);
		}
	}
	return out;
}

export const rawOf = (text: string, part: {from: number; to: number}) => text.slice(part.from, part.to);

/** Описание ссылки (общий модуль Twine). */
export function linkOf(text: string, part: Part): LinkItem | undefined {
	return findLinks(rawOf(text, part)).find(l => l.from === 0);
}

/** Описание блока движка. */
export function blockOf(text: string, part: Part): ScreenBlock | undefined {
	return findBlocks(rawOf(text, part))[0];
}

/* ----- Адрес детали: «2», «2.if0.1» ----- */

export function partAt(parts: Part[], path: string): Part | undefined {
	const steps = path.split('.');
	let list = parts;
	let part: Part | undefined;

	for (let i = 0; i < steps.length; i += 2) {
		part = list[Number(steps[i])];
		if (!part) {
			return undefined;
		}
		if (i + 1 < steps.length) {
			const slot = part.slots?.find(s => (s.key || '_') === steps[i + 1]);

			if (!slot) {
				return undefined;
			}
			list = slot.parts;
		}
	}
	return part;
}

/** Зона, в которой лежит деталь: '' — сам экран. */
export function slotPath(path: string) {
	return path.split('.').slice(0, -1).join('.');
}

export function partsIn(parts: Part[], slot: string): Part[] | undefined {
	if (!slot) {
		return parts;
	}

	const steps = slot.split('.');
	const owner = partAt(parts, steps.slice(0, -1).join('.'));

	return owner?.slots?.find(s => (s.key || '_') === steps[steps.length - 1])?.parts;
}

/** Обход всех деталей с адресами. */
export function walk(parts: Part[], visit: (part: Part, path: string, slot?: Slot) => void, base = '', slot?: Slot) {
	parts.forEach((part, i) => {
		const path = base ? `${base}.${i}` : String(i);

		visit(part, path, slot);
		part.slots?.forEach(s => walk(s.parts, visit, `${path}.${s.key || '_'}`, s));
	});
}

/* ----- Что осталось кодом ----- */

export interface CodeBit {
	/** Вид: команда, условие, действие. */
	kind: string;
	code: string;
	path: string;
}

function actionBits(actions: Action[], path: string): CodeBit[] {
	return actions.flatMap((a): CodeBit[] => {
		if (a.type === 'code') {
			const macro = /^<<([A-Za-z][\w-]*|=)/.exec(a.code)?.[1];

			return [{kind: `действие ${macro ? `<<${macro}>>` : 'текст'}`, code: a.code, path}];
		}
		if (a.type === 'if') {
			return [
				...condCode(parseCond(a.expr)).map(code => ({kind: 'условие', code, path})),
				...actionBits(a.then, path),
				...actionBits(a.else ?? [], path)
			];
		}
		return a.type === 'delay' ? actionBits(a.actions, path) : [];
	});
}

/** Разметка внутри полей детали: тексты эффекта, окна, ответа поля кода. Её правят те же поля «текст и детали». */
function innerTexts(text: string, part: Part): string[] {
	const raw = rawOf(text, part);

	if (part.type === 'effect') {
		const effect = findEffects(raw)[0];

		return effect ? effect.sections?.map(s => s.content) ?? [effect.replacement ?? raw.slice(effect.contentFrom, effect.contentTo)] : [];
	}
	if (part.type === 'block' && !part.slots) {
		const block = blockOf(text, part);

		return block?.type === 'dialog' && block.content ? [block.content] : [];
	}
	return [];
}

const dialogTexts = (actions: Action[]): string[] =>
	actions.flatMap(a => (a.type === 'dialog' || a.type === 'replace' ? [a.text] : a.type === 'if' ? dialogTexts([...a.then, ...(a.else ?? [])]) : a.type === 'delay' ? dialogTexts(a.actions) : []));

/** Всё, что в этом экране можно изменить только кодом. */
export function codeBits(text: string, parts = parseParts(text)): CodeBit[] {
	const bits: CodeBit[] = [];

	walk(parts, (part, path) => {
		[...innerTexts(text, part), ...dialogTexts(part.actions ?? (part.type === 'link' ? linkOf(text, part)?.actions ?? [] : []))].forEach(inner =>
			bits.push(...codeBits(inner).map(b => ({...b, path})))
		);
		if (part.type === 'code') {
			bits.push({kind: `вставка ${part.why?.startsWith('<') ? part.why : `<<${part.why}>>`}`, code: rawOf(text, part), path});
		} else if (part.type === 'do') {
			bits.push(...actionBits(part.actions ?? [], path));
		} else if (part.type === 'link') {
			const link = linkOf(text, part);

			if (!link) {
				bits.push({kind: 'ссылка', code: rawOf(text, part), path});
				return;
			}
			if (link.headCode !== undefined) {
				bits.push({kind: 'надпись ссылки', code: link.headCode, path});
			}
			bits.push(...actionBits(link.actions, path));
		} else if (part.type === 'variants') {
			part.slots!.forEach(s => {
				if (s.expr !== undefined) {
					bits.push(...condCode(parseCond(s.expr)).map(code => ({kind: 'условие', code, path})));
				}
			});
		} else if (part.type === 'event') {
			const head = findEvent(rawOf(text, part));

			if (head) {
				bits.push(...condCode(parseCond(head.expr)).map(code => ({kind: 'условие события', code, path})));
			}
		} else if (part.type === 'block') {
			const block = blockOf(text, part);
			const extra = block?.extra ?? [];

			// Условия в полях блока: «срочно, когда», «раздел открыт, когда».
			[block?.values ?? {}, ...(block?.options ?? []).map(o => o.values)].forEach(values =>
				Object.entries(values).forEach(([key, value]) => {
					if (/^(?:when\d*|urgent|blink)$/.test(key) && typeof value === 'string' && value) {
						bits.push(...condCode(parseCond(value)).map(code => ({kind: 'условие в поле блока', code, path})));
					}
				})
			);

			if (extra.length) {
				bits.push({kind: `слова блока <<${blockMacros[part.block!]}>>`, code: extra.join(' '), path});
			}
		}
	});
	return bits;
}

export {findEventDo};
