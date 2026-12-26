// Конструктор СИГНАЛЫ: файл истории .twee — чтение и запись без потерь.
//
// Файл — тот же, что открывает «Twine СИГНАЛЫ 2». Нетронутые экраны записываются буква в букву, как
// были, и в том же порядке: по файлу видно, что именно поменялось. Здесь нет зависимостей от окон
// программы, поэтому тем же кодом пользуются проверки и tools/*.mjs.

export interface TweePassage {
	name: string;
	tags: string[];
	text: string;
	left: number;
	top: number;
	width: number;
	height: number;
	/** Кусок файла, как был, вместе с заголовком — до следующего «::». */
	raw: string;
}

export interface TweeFile {
	passages: TweePassage[];
}

/** Служебные пассажи: у них свои окна, это не экраны. */
export const serviceTags = [
	'script', 'stylesheet', 'sg-codes', 'sg-keys', 'sg-music', 'sg-radio', 'sg-announce', 'sg-ticker', 'sg-sstv',
	'sg-chapters', 'app-settings', 'app-block', 'annotation'
];
const serviceNames = ['StoryTitle', 'StoryData', 'StoryInit', 'StoryCaption', 'StoryMenu', 'StoryInterface', 'PassageReady', 'PassageDone', 'PassageHeader', 'PassageFooter'];

export function isScreen(p: {name: string; tags: string[]}) {
	return !serviceNames.includes(p.name) && !p.tags.some(t => serviceTags.includes(t) || /^app-/.test(t) || /^script$/i.test(t));
}

export const isEvent = (p: {tags: string[]}) => p.tags.includes('sg-event');

const unHeader = (s: string) => s.replace(/\\([[\]{}])/g, '$1').replace(/\\\\/g, '\\');
const toHeader = (s: string) => s.replace(/\\/g, '\\\\').replace(/([[\]{}])/g, '\\$1');

export function readTwee(source: string): TweeFile {
	const text = source.replace(/^\uFEFF/, '');
	const starts = [...text.matchAll(/^::/gm)].map(m => m.index!);
	const passages = starts.map((at, i): TweePassage => {
		const raw = text.slice(at, starts[i + 1] ?? text.length);
		const eol = /\r?\n|$/.exec(raw)!;
		const head = /^::\s*(.*?(?:\\\s)?)\s*(\[.*?\])?\s*(\{.*?\})?\s*$/.exec(raw.slice(0, eol.index));
		const meta = (() => {
			try {
				return JSON.parse(head?.[3] ?? '{}');
			} catch {
				return {};
			}
		})();
		const pair = (value: unknown, a: number, b: number) => {
			const [x, y] = typeof value === 'string' ? value.split(',').map(Number) : [];

			return [Number.isFinite(x) ? x : a, Number.isFinite(y) ? y : b];
		};
		const [left, top] = pair(meta.position, 0, 0);
		const [width, height] = pair(meta.size, 100, 100);

		return {
			name: unHeader((head?.[1] ?? '').replace(/^(\\\s)+/g, m => ' '.repeat(m.length / 2)).replace(/(\\\s)+$/g, m => ' '.repeat(m.length / 2))),
			tags: (head?.[2] ?? '').replace(/^\[(.*)\]$/, '$1').split(/\s/).filter(Boolean).map(unHeader),
			text: raw.slice(eol.index + eol[0].length).split(/\r?\n/).map(l => l.replace(/^\\:/, ':')).join('\n').trim(),
			left, top, width, height, raw
		};
	});

	return {passages};
}

export interface OutPassage {
	/** Как пассаж назывался в файле: переименованный остаётся на своём месте. */
	was?: string;
	name: string;
	tags: string[];
	text: string;
	left: number;
	top: number;
	width: number;
	height: number;
}

/** Заголовок и текст пассажа — как пишет Twine. */
export function writePassage(p: OutPassage) {
	const name = toHeader(p.name).replace(/^\s+/g, m => '\\ '.repeat(m.length)).replace(/\s+$/g, m => '\\ '.repeat(m.length));
	const tags = p.tags.length ? ` [${p.tags.map(toHeader).join(' ')}]` : '';

	return `:: ${name}${tags} {"position":"${p.left},${p.top}","size":"${p.width},${p.height}"}\n${p.text.replace(/^::/gm, '\\::')}\n\n\n`;
}

/**
 * Новый текст файла: порядок и нетронутые куски — из source, изменённые и новые — из passages.
 * Пассаж, которого больше нет в passages, убирается; StoryTitle, StoryData, script и stylesheet
 * остаются как были (меняются только через extra).
 */
export function writeTwee(source: string, passages: OutPassage[], extra: Record<string, string> = {}) {
	const old = readTwee(source).passages;
	const byName = new Map(passages.map(p => [p.was ?? p.name, p]));
	const used = new Set<string>();
	const lead = source.replace(/^\uFEFF/, '').split(/^::/m, 1)[0];
	const kept = old.flatMap((o): string[] => {
		const head = o.raw.slice(0, o.raw.indexOf('\n') + 1);

		if (o.name in extra) {
			return extra[o.name] === o.text ? [o.raw] : [`${head}${extra[o.name].replace(/^::/gm, '\\::')}\n\n\n`];
		}
		if (o.name === 'StoryTitle' || o.name === 'StoryData' || o.tags.some(t => t === 'script' || t === 'stylesheet')) {
			return [o.raw];
		}

		const p = byName.get(o.name);

		if (!p || used.has(o.name)) {
			return [];
		}
		used.add(o.name);
		return [p.name === o.name && p.text === o.text && p.tags.join(' ') === o.tags.join(' ') && p.left === o.left && p.top === o.top ? o.raw : writePassage(p)];
	});
	const fresh = passages.filter(p => !used.has(p.was ?? p.name)).map(writePassage);
	const all = [...kept, ...fresh];

	return lead + all.map((chunk, i) => (i < all.length - 1 && !/\n\s*$/.test(chunk) ? chunk + '\n\n\n' : chunk)).join('');
}
