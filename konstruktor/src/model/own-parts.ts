// Конструктор СИГНАЛЫ (КН-12): «свои детали» — деталь или рамка с деталями, которую автор сохранил, чтобы ставить снова, и в
// другой игре тоже. Вместе с текстом едет то, без чего она не та же: свои рамки, виды кнопок и текста, величины с начальными
// значениями. Чего в другой игре нет (экран, событие телефонов, картинка) — называется словами.

import type {Passage, Story} from '../../../src/store/stories';
import {appearanceMarkers, readAppearance, withAppearance} from '../../../src/util/signaly/signaly-appearance';
import {checkStory} from '../../../src/util/signaly/signaly-check';
import {CssRule, topLevelRules} from '../../../src/util/signaly/signaly-css';
import {Kind, readKinds, SignalyKinds, withKinds} from '../../../src/util/signaly/signaly-kinds';
import {TextStyle, textStyleClass} from '../../../src/util/signaly/signaly-screens';
import {readVariables, Variable, variablesInTexts, withVariables} from '../../../src/util/signaly/signaly-variables';
import {withBase} from './base-styles';
import {ownBoxes, ownPrefix} from './styles';

export interface OwnPart {
	id: string;
	name: string;
	text: string;
	/** Снимок с экрана (data:image/jpeg); нет — рисуется картинка из каталога. */
	art?: string;
	/** Из какой игры и когда. */
	from?: string;
	date?: string;
	/** Правила рамок этой детали: с названиями, движениями и частями. */
	css?: string;
	/** Свои рамки: класс → название. */
	boxes?: Record<string, string>;
	kinds?: Kind[];
	styles?: TextStyle[];
	vars?: Variable[];
}

/** Что ставится на экран: деталь каталога, своя деталь, образец экрана. */
export type Placed = Pick<OwnPart, 'boxes' | 'css' | 'kinds' | 'styles' | 'text' | 'vars'>;

type Source = Pick<Story, 'passages' | 'stylesheet'>;
const initName = 'StoryInit';
const initText = (s: Source) => s.passages.find(p => p.name === initName)?.text ?? '';
const classesOf = (text: string) => new Set([...text.matchAll(/\bclass="([^"]*)"/g)].flatMap(m => m[1].split(/\s+/)).filter(Boolean));
const esc = (s: string) => s.replace(/[-.]/g, '\\$&');
/** Имя стоит словом в кавычках: class="amber", kind "amber". */
const quoted = (text: string, word: string) => !!word && new RegExp(`"(?:[^"\\n]*\\s)?${esc(word)}(?:\\s[^"\\n]*)?"`).test(text);
const ruleClass = (r: CssRule) => (r.at ? '' : /^(?:html\S*\s+)?(?:#passages\s+)?\.([\w-]+)/.exec(r.selector)?.[1] ?? '');

/** Правила рамок с этими классами и движения, на которые они ссылаются. */
function cssFor(css: string, classes: Set<string>): string {
	const blocks = [appearanceMarkers.start, appearanceMarkers.end].map(m => css.indexOf(m));
	const rules = topLevelRules(css).filter(r => !(blocks[0] >= 0 && r.from > blocks[0] && r.to < blocks[1]));
	const own = rules.filter(r => classes.has(ruleClass(r)));
	const moves = new Set(own.flatMap(r => [...css.slice(r.bodyFrom, r.bodyTo).matchAll(/animation(?:-name)?:\s*([\w-]+)/g)].map(m => m[1])));

	return [...rules.filter(r => moves.has(/^@keyframes ([\w-]+)/.exec(r.at ?? '')?.[1] ?? '')), ...own].map(r => css.slice(r.from, r.to)).join('\n');
}

/** Запомнить деталь: текст и то, что должно приехать вместе с ним. */
export function packPart(story: Source, text: string, name: string): Omit<OwnPart, 'art' | 'date' | 'from' | 'id'> {
	const classes = classesOf(text);
	const boxes = Object.fromEntries(Object.entries(ownBoxes(story.stylesheet)).filter(([cls]) => classes.has(cls)));
	const css = cssFor(story.stylesheet, classes);
	const kinds = (readKinds(story.stylesheet)?.kinds ?? []).filter(k => quoted(text, k.cls));
	const styles = (readAppearance(story.stylesheet)?.textStyles ?? []).filter(s => quoted(text, textStyleClass(s)));
	const used = new Set(variablesInTexts([text]));
	const vars = readVariables(initText(story))
		.variables.filter(v => used.has(v.name))
		// Значения «у каждого своё» — по персонажам той игры: в другой их нет.
		.map(({byAcc, maxBy, ...v}) => v);

	return {
		name,
		text,
		...(css ? {css} : {}),
		...(Object.keys(boxes).length ? {boxes} : {}),
		...(kinds.length ? {kinds} : {}),
		...(styles.length ? {styles} : {}),
		...(vars.length ? {vars} : {})
	};
}

export interface PlacedResult {
	/** Текст детали — с классами рамок этой игры. */
	text: string;
	stylesheet: string;
	/** Экран «StoryInit», если величин не хватало. */
	init?: string;
	/** Что завелось само — словами. */
	added: string[];
}

const body = (css: string, cls: string) => {
	const r = topLevelRules(css).find(x => x.selector === `.${cls}`);

	return r && css.slice(r.bodyFrom, r.bodyTo).replace(/\s+/g, ' ').trim();
};

/** Поставить деталь в игру: недостающие рамки, виды и величины заводятся сами, свои одинаковые — не двоятся. */
export function placePart(story: Source, part: Placed, tags: string[] = []): PlacedResult {
	const added: string[] = [];
	let {text} = part;
	let css = story.stylesheet;
	let own = part.css ?? '';

	const names: Record<string, string> = {};

	Object.entries(part.boxes ?? {}).forEach(([cls, name]) => {
		const same = Object.entries(ownBoxes(css)).find(([c, n]) => n === name && body(css, c) === body(own, cls));
		let n = 1;

		while (css.includes(`.${ownPrefix}${n} `)) {
			n++;
		}
		names[cls] = same?.[0] ?? `${ownPrefix}${n}`;

		const rules = topLevelRules(own).filter(r => ruleClass(r) === cls);

		if (!same && rules.length) {
			css = `${css.replace(/\s+$/, '')}\n/* вид «${name}» */\n${rules.map(r => own.slice(r.from, r.to).replace(new RegExp(`\\.${esc(cls)}(?![\\w-])`, 'g'), `.${names[cls]}`)).join('\n')}\n`;
			added.push(`рамка «${name}»`);
		}
		own = rules.reduceRight((s, r) => s.slice(0, r.from) + s.slice(r.to), own);
	});
	text = text.replace(/\bclass="([^"]*)"/g, (all, list: string) => `class="${list.split(/\s+/).map(c => names[c] ?? c).join(' ')}"`);

	// Остальные рамки: общие и те, что были только в той игре.
	const has = new Set(topLevelRules(css).map(r => ruleClass(r) || r.at || ''));
	const extra = topLevelRules(own).filter(r => !has.has(ruleClass(r) || r.at || ''));

	if (extra.length) {
		css = `${css.replace(/\s+$/, '')}\n${extra.map(r => own.slice(r.from, r.to)).join('\n')}\n`;
	}
	css = withBase(css, text, tags);

	const missingKinds = (part.kinds ?? []).filter(k => !(readKinds(css)?.kinds ?? []).some(x => x.cls === k.cls));

	if (missingKinds.length) {
		const old: SignalyKinds = readKinds(css) ?? {kinds: [], places: []};

		css = withKinds(css, {...old, kinds: [...old.kinds, ...missingKinds]}, appearanceMarkers);
		missingKinds.forEach(k => added.push(`вид кнопки «${k.name}»`));
	}

	const look = readAppearance(css);
	const missingStyles = look ? (part.styles ?? []).filter(s => !look.textStyles.some(x => x.id === s.id)) : [];

	if (look && missingStyles.length) {
		css = withAppearance(css, {...look, textStyles: [...look.textStyles, ...missingStyles]});
		missingStyles.forEach(s => added.push(`вид текста «${s.name}»`));
	}

	const init = initText(story);
	const {variables} = readVariables(init);
	const missingVars = (part.vars ?? []).filter(v => !variables.some(x => x.name === v.name));

	missingVars.forEach(v => added.push(`величина «${v.label || v.name}»`));
	return {
		added,
		stylesheet: css,
		text,
		...(missingVars.length ? {init: withVariables(init, [...variables, ...missingVars])} : {})
	};
}

/** Чего детали не хватает в этой игре: экрана, события, картинки. */
export function missingFor(story: Source & Pick<Story, 'script'>, text: string, media?: string[]): string[] {
	const name = '\u0001';
	const own = (p: {passage: string}) => p.passage === name;
	const words: Record<string, (d: string) => string> = {
		media: d => `файл «${d}» — положите его в папку игры`,
		phone: d => `${d} — в телефонах такого нет`,
		screen: d => `экран «${d}» — выберите, куда вести`
	};
	const found = checkStory({media, passages: [...story.passages, {name, tags: [], text}], script: story.script, stylesheet: story.stylesheet}).filter(own);

	return [...new Set(found.map(p => words[p.kind]?.(p.detail)).filter(Boolean) as string[])];
}

/** Всё вместе — одной правкой истории: экраны (этот и служебный с величинами) и стили. */
export function placedPassages(story: Pick<Story, 'id' | 'passages'>, placed: PlacedResult, change?: {id: string; text: string}): Passage[] {
	const passages = story.passages.map(p => (p.id === change?.id ? {...p, text: change!.text} : p.name === initName && placed.init !== undefined ? {...p, text: placed.init} : p));

	if (placed.init !== undefined && !passages.some(p => p.name === initName)) {
		passages.push({height: 100, highlighted: false, id: `init-${Date.now()}`, left: 0, name: initName, selected: false, story: story.id, tags: [], text: placed.init, top: 0, width: 100});
	}
	return passages;
}

/* ----- Файл «Свои детали» ----- */

const fileKind = 'konstruktor-own-parts';

export const writeOwn = (parts: OwnPart[]) => `${JSON.stringify({kind: fileKind, parts, v: 1}, null, 1)}\n`;

/** Детали из файла; не наш файл — ошибка словами. Чужое и битое не берётся. */
export function readOwn(text: string): OwnPart[] {
	let data: {kind?: string; parts?: unknown};

	try {
		data = JSON.parse(text);
	} catch {
		throw new Error('Это не файл своих деталей.');
	}
	if (data?.kind !== fileKind || !Array.isArray(data.parts)) {
		throw new Error('Это не файл своих деталей.');
	}

	const str = (v: unknown) => (typeof v === 'string' ? v : undefined);
	const list = <T,>(v: unknown): T[] | undefined => (Array.isArray(v) && v.length ? (v.filter(x => x && typeof x === 'object') as T[]) : undefined);

	return data.parts.flatMap((p): OwnPart[] => {
		const x = (p ?? {}) as Record<string, unknown>;
		const art = str(x.art);

		if (!str(x.id) || !str(x.name) || !str(x.text)) {
			return [];
		}
		return [
			{
				art: art && /^data:image\/(png|jpeg|webp);base64,[\w+/=]+$/.test(art) ? art : undefined,
				boxes: x.boxes && typeof x.boxes === 'object' ? (x.boxes as Record<string, string>) : undefined,
				css: str(x.css),
				date: str(x.date),
				from: str(x.from),
				id: str(x.id)!,
				kinds: list<Kind>(x.kinds),
				name: str(x.name)!,
				styles: list<TextStyle>(x.styles),
				text: str(x.text)!,
				vars: list<Variable>(x.vars)
			}
		];
	});
}

/** Добавить детали из файла к своим: та же самая второй раз не нужна, другая с тем же именем — рядом. */
export function mergeOwn(mine: OwnPart[], fresh: OwnPart[]): {parts: OwnPart[]; put: number} {
	const parts = [...mine];
	let put = 0;

	fresh.forEach(p => {
		if (parts.some(x => x.text === p.text && x.css === p.css && x.name === p.name)) {
			return;
		}
		parts.push({...p, id: parts.some(x => x.id === p.id) ? newId(parts) : p.id, name: freeOwnName(parts, p.name)});
		put++;
	});
	return {parts, put};
}

export const newId = (parts: OwnPart[]) => {
	let n = parts.length + 1;

	while (parts.some(p => p.id === `own${n}`)) {
		n++;
	}
	return `own${n}`;
};

export function freeOwnName(parts: OwnPart[], name: string) {
	let n = 2;

	if (!parts.some(p => p.name === name)) {
		return name;
	}
	while (parts.some(p => p.name === `${name} ${n}`)) {
		n++;
	}
	return `${name} ${n}`;
}
