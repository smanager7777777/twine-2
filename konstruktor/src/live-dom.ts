// Конструктор СИГНАЛЫ: правка текста прямо на экране и в полях справа — разметка истории ↔ то, что видно.
// Автор видит слова, жирный, курсив и мелкий текст; знаки разметки ('' // __ ==) и команды не показываются никогда:
// всё, что не текст, — плашка (chip) с названием детали.

import {Part, parseParts, rawOf} from './model/parts';

const wrap: Record<string, string> = {B: "''", STRONG: "''", I: '//', EM: '//', U: '__', S: '==', STRIKE: '==', DEL: '=='};
const tags: Record<string, string> = {"''": 'b', '//': 'i', __: 'u', '==': 's'};

/** Мелкий текст в поле: в истории — <span class="t-small">. */
export const smallClass = 'kk-small';
const smallOpen = '<span class="t-small">';

const code = (s: string) => `&#${s.charCodeAt(0)};`;

/**
 * Набранное автором — просто текст: знаки, которые SugarCube принял бы за команду или разметку, записываются
 * безопасно (<<, [[, '', $имя, «*» в начале строки).
 */
export function safeText(s: string, lineStart = true) {
	const safe = s
		.replace(/<(?=[<a-z/!])/gi, '&lt;')
		.replace(/\b(file|https?|mailto|ftp|javascript|irc|news|data):(?=\S)/gi, (_, x) => `${x}${code(':')}`)
		.replace(/''|\/\/|__|==|@@|~~|\^\^|\[\[|\{\{\{|"""/g, m => m.slice(0, -1) + code(m.slice(-1)))
		.replace(/\$(?=[A-Za-z_$])/g, code)
		.replace(/\\(?=\n)/g, code)
		.replace(/\n([*#!>|])/g, (_, c) => `\n${code(c)}`)
		.replace(/\n----/g, `\n${code('-')}---`);

	return lineStart ? safe.replace(/^[*#!>|]/, code).replace(/^----/, `${code('-')}---`) : safe;
}

/** Нарисованный текст → разметка SugarCube. undefined — есть то, что руками на экране не правят. */
export function domToMarkup(root: Node, before = ''): string | undefined {
	let out = '';

	for (const node of Array.from(root.childNodes)) {
		const start = /(?:^|\n)$/.test(before + out);

		if (node.nodeType === Node.TEXT_NODE) {
			out += safeText(node.textContent ?? '', start);
		} else if (node.nodeType === Node.ELEMENT_NODE) {
			const el = node as HTMLElement;

			if (el.dataset.raw !== undefined) {
				out += el.dataset.raw;
				continue;
			}
			if (el.tagName === 'BR') {
				out += '\n';
				continue;
			}

			const inner = domToMarkup(el, before + out);

			if (inner === undefined) {
				return undefined;
			}
			if (el.classList.contains(smallClass)) {
				out += inner ? `${smallOpen}${inner}</span>` : '';
			} else if (wrap[el.tagName]) {
				out += inner ? wrap[el.tagName] + inner + wrap[el.tagName] : '';
			} else if ((el.tagName === 'DIV' || el.tagName === 'P') && !el.className) {
				// Браузер делит абзацы на <div>.
				out += (out && !out.endsWith('\n') ? '\n' : '') + inner;
			} else if (el.tagName === 'SPAN' && !el.className) {
				out += inner;
			} else {
				return undefined;
			}
		}
	}
	return out;
}

/* ----- Поле «текст и детали» ----- */

export interface Chip {
	/** Адрес детали в тексте поля: «0», «3»… */
	path: string;
	raw: string;
	part: Part;
}

const mark = 0xe000;

/** Мелкий текст, внутри которого только слова, — часть строки, а не отдельная рамка. */
const isSmall = (part: Part) => part.type === 'box' && part.tag === 'span' && part.cls === 't-small' && !part.id && !part.pad && !part.size && part.slots![0].parts.every(p => p.type === 'text' || p.type === 'gap');

/** Адреса плашек текста по порядку. */
export const chipPaths = (value: string) =>
	parseParts(value).flatMap((part, i) => (part.type === 'text' || part.type === 'gap' || isSmall(part) ? [] : [String(i)]));

/** Рамка только из слов, значений и мелкого текста — правится одним полем. */
export const isPlainText = (parts: Part[]) => parts.every(p => p.type === 'text' || p.type === 'gap' || p.type === 'value' || isSmall(p));

/**
 * Разметка → то, что видно в поле. undefined — записать обратно буква в букву не получится (списки, таблицы
 * SugarCube): такое поле остаётся обычным.
 */
export function markupToDom(doc: Document, value: string, label: (chip: Chip) => string): DocumentFragment | undefined {
	const chips: Chip[] = [];
	const flat = parseParts(value)
		.map((part, i) => {
			const raw = rawOf(value, part);

			if (part.type === 'text' || part.type === 'gap') {
				return raw;
			}
			if (isSmall(part) && raw.startsWith(smallOpen)) {
				return `\ue100${raw.slice(smallOpen.length, -'</span>'.length)}\ue101`;
			}
			chips.push({part, path: String(i), raw});
			return String.fromCharCode(mark + chips.length - 1);
		})
		.join('');
	const out = doc.createDocumentFragment();
	let ok = chips.length < 256;

	const fill = (s: string, parent: Node) => {
		let text = '';
		const flush = () => {
			if (text) {
				parent.appendChild(doc.createTextNode(text));
				text = '';
			}
		};

		for (let i = 0; i < s.length; ) {
			const two = s.slice(i, i + 2);
			const ch = s.charCodeAt(i);

			if (ch >= mark && ch < mark + chips.length) {
				const chip = chips[ch - mark];
				const el = doc.createElement('span');

				flush();
				el.className = 'kk-chip';
				el.contentEditable = 'false';
				el.dataset.raw = chip.raw;
				el.dataset.path = chip.path;
				el.textContent = label(chip);
				parent.appendChild(el);
				i++;
			} else if (ch === 0xe100 || tags[two]) {
				const end = ch === 0xe100 ? s.indexOf('\ue101', i + 1) : s.indexOf(two, i + 2);

				if (end === -1) {
					ok = false;
					return;
				}

				const el = doc.createElement(ch === 0xe100 ? 'span' : tags[two]);

				if (ch === 0xe100) {
					el.className = smallClass;
				}
				flush();
				fill(s.slice(i + (ch === 0xe100 ? 1 : 2), end), el);
				parent.appendChild(el);
				i = end + (ch === 0xe100 ? 1 : 2);
			} else {
				const entity = /^&(?:lt|#(\d+));/.exec(s.slice(i, i + 9));

				text += entity ? (entity[1] ? String.fromCharCode(Number(entity[1])) : '<') : s[i];
				i += entity ? entity[0].length : 1;
			}
		}
		flush();
	};

	fill(flat, out);
	return ok && domToMarkup(out) === value ? out : undefined;
}

/** Адрес детали под точкой или элементом. */
export const kkOf = (el: Element | null | undefined) => el?.closest?.('[data-kk]')?.getAttribute('data-kk') ?? undefined;

/** Прямоугольник детали в точках экрана 1920×1080 (метка сама места не занимает). */
export function rectOf(doc: Document, path: string) {
	const box = {bottom: -Infinity, left: Infinity, right: -Infinity, top: Infinity};

	doc.querySelectorAll(`[data-kk="${path}"]`).forEach(el => {
		const own = el.getBoundingClientRect();
		const range = doc.createRange();

		range.selectNodeContents(el);
		[own, range.getBoundingClientRect(), ...Array.from(el.children).map(c => c.getBoundingClientRect())].forEach(r => {
			if (r.width > 0 && r.height > 0) {
				box.bottom = Math.max(box.bottom, r.bottom);
				box.left = Math.min(box.left, r.left);
				box.right = Math.max(box.right, r.right);
				box.top = Math.min(box.top, r.top);
			}
		});
	});
	return box.right > box.left ? {height: box.bottom - box.top, width: box.right - box.left, x: box.left, y: box.top} : undefined;
}
