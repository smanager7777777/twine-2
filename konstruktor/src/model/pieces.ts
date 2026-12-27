// Конструктор СИГНАЛЫ (КН-10): история — кусками. Экран и файл телефона — кусок целиком; общие списки («Приложение», «Коды»,
// музыка, объявления, строка событий, переменные, оформление) — по записи. Сложенные обратно куски дают тот же текст буква в
// букву. По кускам сравнивают файл автора и файл агента (take.ts) — и в программе, и в сборке зеркала.

import {appBlockTag, appSettingsTag, blockIdOf, jsonText} from '../../../src/util/signaly/signaly-app';
import {appearanceMarkers, engineMarkers} from '../../../src/util/signaly/signaly-appearance';
import {codesTag} from '../../../src/util/signaly/signaly-codes';
import {topLevelRules} from '../../../src/util/signaly/signaly-css';
import {chaptersTag} from './chapters';
import {OutPassage, readTwee, TweePassage, writePassage} from './story-file';

/** Запись списка: что в ней, пробелы за ней. */
export interface Row {
	key: string;
	text: string;
	gap: string;
}

/** Экран истории. rows — у списков; остальные — кусок целиком. */
export interface Home {
	key: string;
	p: TweePassage;
	rows?: Row[];
}

/** Служебный экран конструктора: номер выпуска и что напечатано. Метку annotation игра пропускает сама. */
export const notesTag = 'annotation';
export const notesName = 'Для конструктора';

const listTags = [appSettingsTag, codesTag, 'sg-music', 'sg-radio', 'sg-announce', 'sg-ticker', 'sg-sstv', 'sg-keys'];

/** Записи «общих настроек» телефонов — каждая настройка отдельно. */
export const generalKey = 'app-general';

/* ----- Разрезать ----- */

const unq = (s: string) => s.replace(/\\(.)/g, '$1');

function rowKey(text: string): string {
	const app = /^<<(app-[\w-]+)>>(.*)<<\/\1>>$/s.exec(text);

	if (app) {
		if (app[1] === generalKey) {
			return generalKey;
		}
		try {
			const x = JSON.parse(app[2]);

			return `${app[1]}|${x.id ?? x.name ?? ''}`;
		} catch {
			return `${app[1]}|${app[2].slice(0, 60)}`;
		}
	}

	// Имя записи — первое слово в кавычках; у отметок счётчика — число, у «ещё на экране» — экран.
	const command = /^<<sg-([\w-]+)\s*(?:passage\s+)?("(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?)?/.exec(text);

	if (command) {
		const phone = command[1] === 'entry' && /<<sg-phone>>\{"id":"([^"]*)"/.exec(text);

		return `sg-${command[1]}|${phone ? phone[1] : unq((command[2] ?? '').replace(/^"|"$/g, ''))}`;
	}

	const variable = /^<<set \$(\w+) to /.exec(text);

	return variable ? `var|${variable[1]}` : `line|${text.slice(0, 200)}`;
}

/** Одинаковые имена — «имя#2». */
function numbered(rows: Row[]): Row[] {
	const seen = new Map<string, number>();

	return rows.map(r => {
		const n = (seen.get(r.key) ?? 0) + 1;

		seen.set(r.key, n);
		return n > 1 ? {...r, key: `${r.key}#${n}`} : r;
	});
}

function listRows(text: string): Row[] {
	const re = /<<(app-[\w-]+)>>.*?<<\/\1>>|<<sg-(entry|track|key|news)\b(?:(?!\n<<sg-\2\b)[^])*?<<\/sg-\2>>|[^\s][^\n]*/g;
	const out: Row[] = [];
	let at = 0;
	let m: RegExpExecArray | null;

	while ((m = re.exec(text))) {
		// Хвост строки после записи (заметка, лишние пробелы) — вместе с записью.
		const eol = text.indexOf('\n', m.index + m[0].length);
		const to = eol < 0 ? text.length : eol;
		const body = text.slice(m.index, to).trimEnd();
		const next = /[^\s]/.exec(text.slice(m.index + body.length));
		const end = next ? m.index + body.length + next.index : text.length;

		out.push({gap: text.slice(m.index + body.length, end), key: rowKey(body), text: body});
		at = end;
		re.lastIndex = end;
	}
	return at === text.length ? numbered(out) : [{gap: '', key: 'line|', text}];
}

function styleRows(css: string): Row[] {
	const out: Row[] = [];
	const add = (key: string, from: number, to: number) => {
		const text = css.slice(from, to);
		const body = text.trim();
		const lead = text.length - text.trimStart().length;

		if (out.length) {
			out[out.length - 1].gap += text.slice(0, lead);
		}
		if (body) {
			out.push({gap: text.slice(lead + body.length), key, text: body});
		}
	};
	const a = css.indexOf(appearanceMarkers.start);
	const b = css.indexOf(appearanceMarkers.end);
	const look = a >= 0 && b > a ? {from: a, to: b + appearanceMarkers.end.length} : undefined;
	const zone = (from: number, to: number) => {
		const part = css.slice(from, to);
		let at = 0;

		topLevelRules(part).forEach(r => {
			// Пояснение в той же строке за скобкой — к этому правилу, а не к следующему.
			const to = r.to + (/^[ \t]*\/\*[^\n]*?\*\/(?=[ \t]*(?:\n|$))/.exec(part.slice(r.to))?.[0].length ?? 0);

			add(`css|${r.selector}`, from + at, from + to);
			at = to;
		});
		add('css|', from + at, to);
	};

	if (look) {
		zone(0, look.from);
		add('look|', look.from, look.to);
		zone(look.to, css.length);
	} else {
		zone(0, css.length);
	}
	return numbered(out);
}

/** Скрипт истории без движка: движок ставит программа. */
export const bareScript = (text: string) => {
	const from = text.indexOf(engineMarkers.start);
	const to = text.indexOf(engineMarkers.end);

	return (from < 0 || to < 0 ? text : text.slice(0, from) + text.slice(to + engineMarkers.end.length)).trim();
};

export function homeOf(p: TweePassage): Home {
	const has = (tag: string) => p.tags.includes(tag);

	if (has('stylesheet') && !has('script')) {
		return {key: '=style', p, rows: styleRows(p.text)};
	}
	if (has('script')) {
		return {key: '=script', p};
	}
	if (has(appBlockTag)) {
		return {key: `file|${blockIdOf(p.text) || p.name}`, p};
	}
	if (has(chaptersTag)) {
		return {key: '=chapters', p};
	}
	if (has(notesTag)) {
		return {key: p.name === notesName ? '=notes' : `screen|${p.name}`, p};
	}

	const tag = p.name === 'StoryInit' ? 'init' : listTags.find(has);

	return tag ? {key: `=${tag}`, p, rows: listRows(p.text)} : {key: p.name === 'StoryTitle' || p.name === 'StoryData' ? `=${p.name}` : `screen|${p.name}`, p};
}

export const openPieces = (source: string): Home[] => readTwee(source).passages.map(homeOf);

/* ----- Собрать обратно ----- */

export const rowsText = (rows: Row[]) =>
	rows
		.map(r => r.text + r.gap)
		.join('')
		.trim();

/** Экран: нетронутый — буква в букву. */
export const homeRaw = (h: Home) => {
	const text = h.rows ? rowsText(h.rows) : h.p.text;

	return h.p.raw && text === readTwee(h.p.raw).passages[0]?.text ? h.p.raw : headed(h.p, text);
};

/** Заголовок — прежний, если он есть: у StoryData, скрипта и стилей нет места на карте. */
function headed(p: TweePassage, text: string) {
	const eol = p.raw.indexOf('\n');

	return eol > 0 ? `${p.raw.slice(0, eol).trimEnd()}\n${text.replace(/^::/gm, '\\::')}\n\n\n` : writePassage({...p, text} as OutPassage);
}

export const savePieces = (homes: Home[]) =>
	homes
		.map(homeRaw)
		.map((raw, i, all) => (i < all.length - 1 && !/\n\s*$/.test(raw) ? `${raw}\n\n\n` : raw))
		.join('');

/* ----- Куски: ключ → текст ----- */

/** Общие настройки: ключ → значение. */
export function generalOf(text: string): Record<string, unknown> {
	const m = /^<<app-general>>(.*)<<\/app-general>>$/s.exec(text);

	try {
		return m ? JSON.parse(m[1]) : {};
	} catch {
		return {};
	}
}

export const generalText = (value: Record<string, unknown>) => `<<app-general>>${jsonText(value)}<</app-general>>`;

/** Кусок экрана целиком: метки — вместе с текстом (по ним вид и «не перебивать»). */
export const wholeText = (p: Pick<TweePassage, 'name' | 'tags' | 'text'>, key: string) => `${key.startsWith('file|') ? p.name : ''}\u0001${p.tags.join(' ')}\u0001${p.text}`;

export function splitWhole(text: string) {
	const [name, tags, ...rest] = text.split('\u0001');

	return {name, tags: tags.split(' ').filter(Boolean), text: rest.join('\u0001')};
}

/** Все куски истории. Служебное (номер выпуска, номер пакета, движок, шапка файла) — не куски. */
export function piecesOf(homes: Home[]): Map<string, string> {
	const out = new Map<string, string>();

	homes.forEach(h => {
		if (h.key === '=notes' || h.key === '=StoryData' || h.key === '=chapters') {
			return;
		}
		if (h.key === '=script') {
			out.set('=script', bareScript(h.p.text));
		} else if (h.rows) {
			h.rows.forEach(r => {
				if (r.key === generalKey) {
					Object.entries(generalOf(r.text)).forEach(([k, v]) => k !== 'version' && out.set(`${h.key}/${generalKey}|${k}`, jsonText(v)));
				} else {
					out.set(`${h.key}/${r.key}`, r.text);
				}
			});
		} else {
			out.set(h.key, h.key === '=StoryTitle' ? h.p.text : wholeText(h.p, h.key));
		}
	});
	return out;
}
