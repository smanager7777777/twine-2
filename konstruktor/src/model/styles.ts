// Конструктор СИГНАЛЫ (КН-09): стили истории — словами и полями. Общее оформление и виды кнопок лежат в своих блоках
// (signaly-appearance.ts, signaly-kinds.ts), а всё остальное — «рамка с текстом», «красный экран», «код крупно» — здесь:
// каждое правило таблицы стилей разбирается на настройки, правка меняет одно значение, остальное остаётся буква в букву.

import {appearanceMarkers} from '../../../src/util/signaly/signaly-appearance';
import {findBlock} from '../../../src/util/signaly/signaly-blocks';
import {CssDeclaration, CssRule, declarations, normalizeHex, topLevelRules} from '../../../src/util/signaly/signaly-css';
import {kindsMarkers} from '../../../src/util/signaly/signaly-kinds';
import {boxNames} from './names';

export interface StylePart {
	/** Селектор и номер среди таких же: ключ правила. */
	key: string;
	rule: CssRule;
	/** «При наведении», «Картинка внутри»; '' — само. */
	title: string;
}

export type StyleGroup = 'boxes' | 'game' | 'old' | 'screens';

export interface StyleItem {
	id: string;
	title: string;
	group: StyleGroup;
	parts: StylePart[];
	/** Класс рамки: по нему видно, на каких экранах она стоит. */
	cls?: string;
	/** Метка экрана: «Красный экран». */
	tag?: string;
	/** Создан в конструкторе: можно переименовать и удалить. */
	own?: boolean;
}

/* ----- Как это называется ----- */

const tagNames: Record<string, string> = {'n9-void': 'Пустой экран: без рамки и строки', 't-black': 'Чёрный экран', 't-blue': 'Синий экран', 't-red': 'Красный экран'};
const clsNames: Record<string, string> = {
	'n9-sub': 'Текст вместо видео — шире',
	'n8-cap': 'Капсулы: одна капсула',
	'n8-caps': 'Капсулы: ряд',
	'n9a-epi': 'Эпилог',
	'n9a-last': 'Последний экран',
	'n9a-lead': 'Вступление к финалу',
	'n9a-menu': 'Меню финала',
	'n9a-statue': 'Подпись по центру',
	't-cols': 'Два столбца рядом',
	't-ink': 'Крупно, по центру'
};
const oldNames: Record<string, string> = {
	'#attemptsLeft': 'Взлом: осталось попыток',
	'#blackscreen': 'Чёрный экран поверх всего',
	'#blockscreen': 'Экран блокировки',
	'#likenessDisplay': 'Взлом: совпадение',
	'#terminalDisplay': 'Взлом: столбцы слов',
	'#timer-display': 'Таймер',
	'.password-input': 'Поле пароля',
	'.word': 'Взлом: слово',
	'input, textarea': 'Поля ввода'
};
/** Начало селектора → запись. Порядок важен: сначала длинные. */
const gameNames: Array<[RegExp, string, string]> = [
	[/^#passages a(:hover)?$/, 'links', 'Кнопки-ссылки на всех экранах'],
	[/^#passages \.sg-bridge/, 'tiles', 'Плитки на главном экране'],
	[/^\.sg-hack\b/, 'hack', 'Взлом: подбор слова'],
	[/^#ui-dialog/, 'dialog', 'Окно-сообщение: размеры'],
	[/^#ui-bar/, 'bar', 'Меню сбоку (игрокам не видно)'],
	[/^#story$/, 'place', 'Место окна на экране']
];

const partWords: Array<[RegExp, string]> = [
	[/^#passages a:hover$/, 'Кнопка-ссылка при наведении'],
	[/^#passages a$/, 'Кнопки-ссылки'],
	[/^#passages$/, 'Окно терминала'],
	[/^#sg-ticker$/, 'Строка событий'],
	[/^\.sg-synth-qr svg$/, 'QR-код синтезатора'],
	[/^\.sg-synth button$/, 'Кнопки синтезатора'],
	[/^\.sg-cascade \.sg-system-ok$/, 'Починенная система в каскаде'],
	[/^\.sg-bridge button\.sg-bridge-tile$/, 'Одна плитка'],
	[/^\.sg-bridge \.sg-bridge-tiles$/, 'Ряды плиток'],
	[/^\.sg-hack-bottom$/, 'Низ экрана'],
	[/^\.sg-finale(, |$)/, 'Меню находок и решение'],
	[/^\.sg-finale-row$/, 'Строка меню находок'],
	[/^\.sg-finale-text$/, 'Текст находки'],
	[/^\.sg-decision-option$/, 'Вариант решения'],
	[/^-titlebar$/, 'Заголовок'],
	[/^-body$/, 'Текст'],
	[/^\.open$/, 'Открытое окно'],
	[/^:hover$/, 'При наведении'],
	[/^:last-child i::after$/, 'Фигура в последней'],
	[/^i$/, 'Стекло'],
	[/^i::after$/, 'Фигура внутри'],
	[/^::before$/, 'Первая тень'],
	[/^::after$/, 'Вторая тень'],
	[/^img:not/, 'Картинка без своей ширины'],
	[/^img$/, 'Картинка внутри'],
	[/^a$/, 'Кнопки внутри'],
	[/^b$/, 'Выделенное'],
	[/^br$/, 'Переносы строк'],
	[/^> div$/, 'Один столбец'],
	[/^:not\(:has\(img\)\)$/, 'Пока картинки нет']
];

const partTitle = (rest: string) => {
	const s = rest.trim();

	return s ? partWords.find(([re]) => re.test(s))?.[1] ?? 'Особый случай' : '';
};

/** Название, которое дал автор: комментарий прямо перед правилом. */
const ownRe = /\/\* вид «([^»\n]*)» \*\/\s*$/;
export const ownPrefix = 'vid-';
const ownName = (css: string, rule: CssRule) => ownRe.exec(css.slice(Math.max(0, rule.from - 200), rule.from));

const clsUsed = (cls: string, texts: string[]) => {
	const re = new RegExp(`class="(?:[^"]*\\s)?${cls.replace(/[-.]/g, '\\$&')}(?=[\\s"])`);

	return texts.some(t => t.includes(cls) && re.test(t));
};

/** Правила вне блоков программы. */
function looseRules(css: string): CssRule[] {
	const blocks = [appearanceMarkers, kindsMarkers].map(m => findBlock(css, m)).filter(Boolean) as Array<{from: number; to: number}>;

	return topLevelRules(css).filter(r => !r.at && !blocks.some(b => r.from >= b.from && r.to <= b.to));
}

/** Все стили истории записями: рамка со своими частями, вид экрана, места игры. */
export function styleItems(css: string, texts: string[]): StyleItem[] {
	const out = new Map<string, StyleItem>();
	const seen = new Map<string, number>();
	const put = (id: string, title: string, group: StyleGroup, part: StylePart, more: Partial<StyleItem> = {}) => {
		const item = out.get(id);

		if (item) {
			item.parts.push(part);
		} else {
			out.set(id, {group, id, parts: [part], title, ...more});
		}
	};

	looseRules(css).forEach(rule => {
		const s = rule.selector;
		const n = (seen.get(s) ?? 0) + 1;

		seen.set(s, n);

		const part = (title: string): StylePart => ({key: n > 1 ? `${s}\u0001${n}` : s, rule, title});
		let m = /^html\[data-tags~="([\w-]+)"\](?:,.*)?\s*(.*)$/.exec(s);

		if (m) {
			put(`tag:${m[1]}`, tagNames[m[1]] ?? `Вид экрана «${m[1]}»`, 'screens', part(s.includes(',') ? 'Всё вокруг окна' : partTitle(m[2])), {tag: m[1]});
			return;
		}

		const game = gameNames.find(([re]) => re.test(s));

		if (game) {
			put(game[1], game[2], game[1] === 'bar' || game[1] === 'place' ? 'old' : 'game', part(partTitle(s.replace(/^#ui-dialog|^#ui-bar.*$|^#story$/, '').replace(/^#passages (?=\.)|^\.sg-hack\s+/, ''))));
			return;
		}
		m = /^(?:html\.sg-top-on\s+)?\.([\w-]+)(.*)$/.exec(s);
		if (m) {
			const cls = m[1];
			const own = cls.startsWith(ownPrefix) ? ownName(css, rule)?.[1] : undefined;
			const used = cls.startsWith('sg-') || own !== undefined || clsUsed(cls, texts);
			const title = own ?? clsNames[cls] ?? boxNames[cls] ?? oldNames[`.${cls}`] ?? `Вид «${cls}»`;

			put(`.${cls}`, title, used ? 'boxes' : 'old', part(/^html\.sg-top-on/.test(s) ? 'Пока сверху отсчёт или голосование' : partTitle(m[2].replace(/^\s*,.*$/, ''))), {cls, own: own !== undefined});
			return;
		}
		put(s, oldNames[s] ?? s.replace(/^#/, '').replace(/^kr2.*$/, 'Экран из четырёх зон').replace(/^passages\.kr2.*$/, 'Экран из четырёх зон').split(/[ ,:]/)[0], 'old', part(''));
	});

	// Экран из четырёх зон (первая версия шаблона) — одной записью.
	const zones = [...out.values()].filter(x => x.group === 'old' && x.id.includes('kr2'));

	if (zones.length) {
		zones.forEach(x => out.delete(x.id));
		out.set('kr2', {group: 'old', id: 'kr2', parts: zones.flatMap(x => x.parts.map(p => ({...p, title: 'Зона экрана'}))), title: 'Экран из четырёх зон'});
	}
	return [...out.values()];
}

/* ----- Настройки одного правила ----- */

interface Base {
	/** Одинаковая у полей одного свойства: по ней поле узнают после правки. */
	id: string;
	label: string;
	at: number;
}
export type StyleField = Base &
	(
		| {kind: 'color'; value: string; /** Своего цвета нет: чем он тогда. */ none?: string; write: (v: string) => string}
		| {kind: 'range'; max: number; min: number; step: number; unit: string; value: number; write: (v: number) => string}
		| {kind: 'choice'; options: Array<[string, string]>; value: string; write: (v: string) => string}
		| {kind: 'check'; value: boolean; write: (v: boolean) => string}
	);

const units: Record<string, string> = {'': '×', '%': '%', em: 'буквы', ms: 'мс', px: 'точек', s: 'с', vh: '% высоты экрана', vw: '% ширины экрана'};
const numRe = /^(-?\d*\.?\d+)(px|em|%|vh|vw|s|ms)?$/;
const round = (n: number) => String(Math.round(n * 1000) / 1000);
/** Пределы ползунка: с запасом вокруг нынешнего значения. */
const limits = (unit: string, value: number, wide: boolean): {max: number; min: number; step: number} => {
	const [max, step] = unit === 'px' ? [wide ? 1900 : 200, 1] : unit === 'em' ? (wide ? [80, 0.5] : [12, 0.05]) : unit === 's' ? [20, 0.1] : [100, 1];

	return {max: Math.max(max, Math.ceil(value * 1.5)), min: Math.min(0, value), step};
};
const important = (value: string) => (/\s*!important$/.test(value) ? {bare: value.replace(/\s*!important$/, ''), tail: ' !important'} : {bare: value, tail: ''});
const colorOf = (token: string): string | undefined => (token === 'currentColor' || token === 'transparent' ? '' : normalizeHex(token));

const sides = ['сверху', 'справа', 'снизу', 'слева'];
const sideWords: Record<number, string[]> = {1: ['со всех сторон'], 2: ['сверху и снизу', 'по бокам'], 3: ['сверху', 'по бокам', 'снизу'], 4: sides};
const spacing: Record<string, string> = {'column-gap': 'Между столбцами', gap: 'Промежуток внутри', margin: 'Отступ снаружи', 'margin-bottom': 'Отступ снаружи снизу', 'margin-top': 'Отступ снаружи сверху', padding: 'Поля внутри', 'padding-top': 'Поле внутри сверху'};
const sizes: Record<string, string> = {height: 'Высота', 'max-height': 'Высота — не больше', 'max-width': 'Ширина — не больше', 'min-height': 'Высота — не меньше', width: 'Ширина'};
const lines: Array<[string, string]> = [
	['solid', 'сплошная'],
	['dotted', 'точками'],
	['dashed', 'штрихами'],
	['double', 'двойная']
];
const borderWords: Record<string, string> = {border: 'Рамка', 'border-bottom': 'Черта снизу', 'border-right': 'Черта справа'};
export const fontWords = (font: string) => font.split(',')[0].replace(/["']/g, '').trim();

/** Настройки, которые есть у одного свойства; undefined — это устройство (как стоят части), словами его не правят. */
function fieldsOf(d: CssDeclaration, at: number, fonts: string[]): StyleField[] | undefined {
	const {property: p} = d;
	const {bare, tail} = important(d.value);
	const base = (label: string, n = 0): Base => ({at, id: `${p}${n || ''}`, label});
	const tokens = bare.split(/\s+/);
	const number = (label: string, i: number, wide: boolean, n = i): StyleField | undefined => {
		const m = numRe.exec(tokens[i]);

		if (!m) {
			return undefined;
		}

		// «0» пишут без единицы: сдвинули — в долях буквы.
		const unit = m[2] ?? (Number(m[1]) === 0 ? 'em' : '');

		return {...base(label, n), ...limits(unit, Number(m[1]), wide), kind: 'range', unit: units[unit], value: Number(m[1]), write: v => tokens.map((t, k) => (k === i ? `${round(v)}${v === 0 && !m[2] ? '' : unit}` : t)).join(' ') + tail};
	};
	const all = (list: Array<StyleField | undefined>) => (list.some(Boolean) ? (list.filter(Boolean) as StyleField[]) : undefined);

	switch (p) {
		case 'color': {
			const value = colorOf(bare);

			return value === undefined ? undefined : [{...base('Цвет текста'), kind: 'color', value, write: v => v + tail}];
		}
		case 'background':
		case 'background-color': {
			const g = /^linear-gradient\((#\w+),\s*(#\w+)\)$/.exec(bare);

			if (g && normalizeHex(g[1]) && normalizeHex(g[2])) {
				return [
					{...base('Фон сверху'), kind: 'color', value: normalizeHex(g[1])!, write: v => `linear-gradient(${v}, ${g[2]})${tail}`},
					{...base('Фон снизу', 1), kind: 'color', value: normalizeHex(g[2])!, write: v => `linear-gradient(${g[1]}, ${v})${tail}`}
				];
			}

			const value = colorOf(bare);

			return value === undefined ? undefined : [{...base('Фон'), kind: 'color', none: bare === 'currentColor' ? 'как текст' : 'прозрачный', value, write: v => (v || (bare === 'currentColor' ? bare : 'transparent')) + tail}];
		}
		case 'border-color': {
			const value = colorOf(bare);

			return value === undefined ? undefined : [{...base('Цвет рамки'), kind: 'color', none: 'не видна', value, write: v => (v || 'transparent') + tail}];
		}
		case 'border':
		case 'border-bottom':
		case 'border-right': {
			const m = /^(\d+(?:\.\d+)?)px (\w+)(?: (\S+))?$/.exec(bare);
			const color = m ? colorOf(m[3] ?? 'currentColor') : undefined;
			const word = borderWords[p];

			if (bare === 'none') {
				return [{...base(`${word}: толщина`), kind: 'range', max: 20, min: 0, step: 1, unit: units.px, value: 0, write: v => (v ? `${round(v)}px solid currentColor` : 'none') + tail}];
			}
			if (!m || color === undefined || !lines.some(x => x[0] === m[2])) {
				return undefined;
			}

			const write = (w: string, s: string, c: string) => `${w}px ${s}${c ? ` ${c}` : ''}${tail}`;

			return [
				{...base(`${word}: толщина`), kind: 'range', max: 20, min: 0, step: 1, unit: units.px, value: Number(m[1]), write: v => write(round(v), m[2], m[3] ?? '')},
				{...base(`${word}: линия`, 1), kind: 'choice', options: lines, value: m[2], write: v => write(m[1], v, m[3] ?? '')},
				{...base(`${word}: цвет`, 2), kind: 'color', none: 'как текст', value: color, write: v => write(m[1], m[2], v || (m[3] === undefined ? '' : 'currentColor'))}
			];
		}
		case 'border-radius': {
			const corners = ['слева сверху', 'справа сверху', 'справа снизу', 'слева снизу'];

			return all(tokens.map((_, i) => number(tokens.length === 1 ? 'Скругление углов' : `Скругление ${tokens.length === 4 ? corners[i] : i + 1}`, i, false)));
		}
		case 'box-shadow': {
			const m = /^0 0 (\d+)px (#\w+|currentColor)(, 0 0 (\d+)px \2)?$/.exec(bare);

			if (bare === 'none') {
				return [{...base('Свечение'), kind: 'range', max: 60, min: 0, step: 1, unit: units.px, value: 0, write: v => (v ? `0 0 ${round(v)}px currentColor` : 'none') + tail}];
			}
			if (!m) {
				return undefined;
			}

			const write = (n: number, c: string) => (n ? `0 0 ${round(n)}px ${c}${m[3] ? `, 0 0 ${round(n * 2)}px ${c}` : ''}` : 'none') + tail;

			return [
				{...base('Свечение'), kind: 'range', max: 60, min: 0, step: 1, unit: units.px, value: Number(m[1]), write: v => write(v, m[2])},
				{...base('Цвет свечения', 1), kind: 'color', none: 'как текст', value: colorOf(m[2])!, write: v => write(Number(m[1]), v || 'currentColor')}
			];
		}
		case 'font-size':
			return all([number('Размер букв', 0, false)])?.map(f => (f.kind === 'range' && f.unit === units.em ? {...f, unit: '× обычного'} : f));
		case 'letter-spacing':
			return all([number('Между буквами', 0, false)]);
		case 'line-height':
			return numRe.test(bare) ? [{...base('Между строками'), kind: 'range', max: 4, min: 0.8, step: 0.05, unit: units[''], value: Number(bare), write: v => round(v) + tail}] : undefined;
		case 'font-family': {
			const own = fontWords(bare);
			const options = [...new Set([own, ...fonts])];

			return [{...base('Шрифт'), kind: 'choice', options: options.map(f => [f, f]), value: own, write: v => (v === own ? bare : `"${v}", monospace`) + tail}];
		}
		case 'font-weight':
			return [{...base('Жирно'), kind: 'check', value: /bold|[6-9]00/.test(bare), write: v => (v ? 'bold' : 'normal') + tail}];
		case 'white-space':
			return /^(nowrap|normal)$/.test(bare) ? [{...base('Не переносить на другую строку'), kind: 'check', value: bare === 'nowrap', write: v => (v ? 'nowrap' : 'normal') + tail}] : undefined;
		case 'visibility':
			return [{...base('Спрятано'), kind: 'check', value: bare === 'hidden', write: v => (v ? 'hidden' : 'visible') + tail}];
		case 'text-align':
			return [
				{
					...base('Текст'),
					kind: 'choice',
					options: [
						['left', 'слева'],
						['center', 'по центру'],
						['right', 'справа'],
						['justify', 'по ширине']
					],
					value: bare,
					write: v => v + tail
				}
			];
		case 'float':
			return [
				{
					...base('Где стоит'),
					kind: 'choice',
					options: [
						['left', 'слева, текст справа'],
						['right', 'справа, текст слева'],
						['none', 'на своей строке']
					],
					value: bare,
					write: v => v + tail
				}
			];
		case 'columns':
			return [{...base('Столбцов'), kind: 'range', max: 6, min: 1, step: 1, unit: '', value: Number(bare) || 1, write: v => round(v) + tail}];
		case 'opacity':
			return [{...base('Видно'), kind: 'range', max: 100, min: 0, step: 5, unit: '%', value: Math.round(Number(bare) * 100), write: v => round(v / 100) + tail}];
		case 'animation': {
			const i = tokens.findIndex(x => /^\d*\.?\d+s$/.test(x));

			return i > 0 ? all([number(/in$/i.test(tokens[0]) ? 'Проявляется за' : 'Мигание: раз в', i, false, 0)]) : undefined;
		}
		default:
			if (spacing[p]) {
				return all(tokens.map((_, i) => number(tokens.length === 1 ? spacing[p] : `${spacing[p]} — ${p === 'gap' ? ['между строками', 'в строке'][i] : sideWords[tokens.length]?.[i] ?? i + 1}`, i, false)));
			}
			return sizes[p] ? all([number(sizes[p], 0, true)]) : undefined;
	}
}

export interface RuleView {
	fields: StyleField[];
	/** Сколько свойств — устройство: как части стоят относительно друг друга. */
	inner: number;
	/** Какие свойства уже есть. */
	has: Set<string>;
}

export function ruleView(css: string, rule: CssRule, fonts: string[] = []): RuleView {
	const list = declarations(css, rule);
	const fields: StyleField[] = [];
	let inner = 0;

	list.forEach((d, at) => {
		// Служебное значение для соседних правил и старая запись той же анимации.
		if (/^--|^-webkit-/.test(d.property)) {
			return;
		}

		const found = fieldsOf(d, at, fonts);

		if (found) {
			fields.push(...found);
		} else {
			inner++;
		}
	});
	return {fields, has: new Set(list.map(d => d.property)), inner};
}

/* ----- Правки ----- */

export const ruleOf = (css: string, key: string): CssRule | undefined => {
	const [selector, n] = key.split('\u0001');

	return looseRules(css).filter(r => r.selector === selector)[(Number(n) || 1) - 1];
};

/** Поменять значение одного свойства; всё остальное — буква в букву. Фон красного экрана помнят и соседние правила — вместе. */
export function setStyle(css: string, key: string, at: number, value: string): string {
	const rule = ruleOf(css, key);
	const d = rule && declarations(css, rule)[at];

	if (!d) {
		return css;
	}

	const text = css.slice(d.from, d.to);
	const m = /^([^:]*:\s*)([^]*?)(\s*(?:\/\*[^]*\*\/\s*)?;?\s*)$/.exec(text);

	if (!m) {
		return css;
	}

	const next = css.slice(0, d.from) + m[1] + value + m[3] + css.slice(d.to);
	const twin = d.property === 'background' ? declarations(next, ruleOf(next, key)!).findIndex(x => x.property === '--t-bg' && x.value === d.value) : -1;

	return twin < 0 ? next : setStyle(next, key, twin, value);
}

/** Чего можно добавить: свойство, его начальное значение и как оно называется. */
export const addable: Array<[string, string, string]> = [
	['color', '#00cc00', 'Цвет текста'],
	['background-color', '#002200', 'Фон'],
	['border', '1px solid', 'Рамка'],
	['border-radius', '6px', 'Скругление углов'],
	['box-shadow', '0 0 10px currentColor', 'Свечение'],
	['font-size', '1.2em', 'Размер букв'],
	['font-family', '"Courier New", monospace', 'Шрифт'],
	['font-weight', 'bold', 'Жирно'],
	['letter-spacing', '0.1em', 'Между буквами'],
	['line-height', '1.5', 'Между строками'],
	['text-align', 'center', 'Где стоит текст'],
	['opacity', '0.7', 'Прозрачность'],
	['padding', '0.8em 1em', 'Поля внутри'],
	['margin', '0.8em 0', 'Отступы снаружи'],
	['max-width', '40em', 'Ширина — не больше']
];
const alike: Record<string, string> = {background: 'background-color', 'background-color': 'background', 'border-color': 'border'};
export const canAdd = (has: Set<string>) => addable.filter(([p]) => !has.has(p) && !has.has(alike[p]));

export function addStyle(css: string, key: string, property: string, value: string): string {
	const rule = ruleOf(css, key);

	if (!rule) {
		return css;
	}

	const body = css.slice(rule.bodyFrom, rule.bodyTo);
	const inner = body.replace(/\s+$/, '');
	const wide = /\n/.test(body);
	const pad = wide ? `\n${/\n([ \t]+)\S/.exec(body)?.[1] ?? '\t'}` : ' ';

	return `${css.slice(0, rule.bodyFrom)}${inner}${!inner.trim() || /[;/]$/.test(inner) ? '' : ';'}${pad}${property}: ${value};${body.slice(inner.length) || ' '}${css.slice(rule.bodyTo)}`;
}

export function dropStyle(css: string, key: string, at: number): string {
	const rule = ruleOf(css, key);
	const d = rule && declarations(css, rule)[at];

	return d ? css.slice(0, d.from) + css.slice(d.to) : css;
}

/* ----- Свои виды рамок ----- */

const cleanName = (name: string) => name.replace(/[»«*/\n]/g, ' ').replace(/\s+/g, ' ').trim();

/** Новый вид рамки: класс и название — в комментарии перед ним. */
export function addBox(css: string, name: string): {cls: string; css: string} {
	let n = 1;

	while (css.includes(`.${ownPrefix}${n} `)) {
		n++;
	}

	const cls = `${ownPrefix}${n}`;

	return {cls, css: `${css.replace(/\s+$/, '')}\n/* вид «${cleanName(name)}» */\n.${cls} { border: 1px solid; margin: 0.8em 0; padding: 0.8em 1em; }\n`};
}

export function renameBox(css: string, cls: string, name: string): string {
	const rule = ruleOf(css, `.${cls}`);
	const m = rule && ownName(css, rule);

	return rule && m ? `${css.slice(0, rule.from - m[0].length)}/* вид «${cleanName(name)}» */\n${css.slice(rule.from)}` : css;
}

export function removeBox(css: string, cls: string): string {
	const rule = ruleOf(css, `.${cls}`);
	const m = rule && ownName(css, rule);

	return rule && m ? `${css.slice(0, rule.from - m[0].length)}${css.slice(rule.to).replace(/^\n/, '')}` : css;
}

/** Названия своих видов: класс → имя. */
export const ownBoxes = (css: string): Record<string, string> => Object.fromEntries([...css.matchAll(/\/\* вид «([^»\n]*)» \*\/\s*\.(vid-\d+) /g)].map(m => [m[2], m[1]]));
