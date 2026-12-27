// «Twine СИГНАЛЫ 2», экспресс Т23 (К13; 06, 192, 249, 367, 372, 550, 629, 884, 888): объявления — экран с тегом sg-announce, по строке
// <<sg-announce "Имя" …>> на объявление (окно «Объявления»). Умолчания не пишутся; чужие строки экрана не трогаются.

import {arg, plain} from './signaly-link-form';
import {scanArgs} from './signaly-screen-blocks';

export const announceTag = 'sg-announce';
export const announcePassageName = 'Объявления';
export const announceHeader = '/* СИГНАЛЫ: объявления терминала. Правьте в окне «Объявления». Этот экран игрокам не показывается. */';

export type AnnounceStart = 'event' | 'chapter' | 'when' | 'manual';
export const announceStarts: AnnounceStart[] = ['event', 'chapter', 'when', 'manual'];
export const announceViews = ['big', 'line', 'none'] as const;

export interface Announce {
	name: string;
	/** Когда: по событию, от начала главы, по условию или только командой <<sg-say>>. */
	start: AnnounceStart;
	event: string;
	chapter: number;
	minutes: number;
	when: string;
	/** Ещё подождать, минут. */
	delay: number;
	text: string;
	audio: string;
	volume: number;
	view: (typeof announceViews)[number];
	/** Без записи: сколько секунд держится текст. */
	seconds: number;
	/** over — поверх музыки; pause — музыка затихает, после — silence секунд тишины. */
	music: 'over' | 'pause';
	silence: number;
	/** Событие телефонам, когда договорено. */
	done: string;
	/** Речь с телефонов (id из пакета приложения). */
	speech: string;
	/** Таймер на весь верх экрана, секунд (0 — нет). */
	timer: number;
	timerat: number;
	timertext: string;
	timerend: string;
	timerevent: string;
	timergoto: string;
	/** Экспресс Т28 (06, 801): важное — голос вне счёта «не чаще раза в N минут». */
	important: boolean;
	/** Незнакомые слова — как были. */
	extra: string[];
}

const numbers: Array<[keyof Announce & string, number]> = [
	['delay', 0],
	['volume', 100],
	['seconds', 8],
	['silence', 10],
	['timer', 0],
	['timerat', 0]
];
const texts = ['text', 'audio', 'done', 'speech', 'timertext', 'timerend', 'timerevent', 'timergoto'] as const;

export function newAnnounce(name: string): Announce {
	return {
		name,
		start: 'event',
		event: '',
		chapter: 1,
		minutes: 0,
		when: '',
		delay: 0,
		text: '',
		audio: '',
		volume: 100,
		view: 'big',
		seconds: 8,
		music: 'over',
		silence: 10,
		done: '',
		speech: '',
		timer: 0,
		timerat: 0,
		timertext: '',
		timerend: '',
		timerevent: '',
		timergoto: '',
		important: false,
		extra: []
	};
}

const lineRe = /^<<sg-announce\s.*>>\s*$/;

export function readAnnounces(text: string): Announce[] {
	return text
		.split('\n')
		.filter(line => lineRe.test(line))
		.map(line => {
			const tokens = scanArgs(line.trim(), '<<sg-announce'.length)?.tokens ?? [];
			// «\n» в тексте — перенос строки: остаётся двумя знаками, как его пишут в окне
			const word = (t: string | undefined) => (t === undefined ? '' : plain(t) === undefined ? t : t.slice(1, -1).replace(/\\(.)/g, (_, c) => (c === 'n' ? '\\n' : c)));
			const a = newAnnounce(word(tokens.shift()));
			const known = new Set<string>([...texts, ...numbers.map(([k]) => k), 'event', 'chapter', 'minutes', 'when', 'view', 'music']);
			const out = a as unknown as Record<string, unknown>;

			while (tokens.length) {
				const key = tokens.shift()!;

				if (key === 'manual') {
					a.start = 'manual';
				} else if (key === 'important') {
					a.important = true;
				} else if (known.has(key) && tokens.length) {
					const value = word(tokens.shift());

					if (key === 'event' || key === 'chapter' || key === 'when') {
						a.start = key;
					}
					out[key] = typeof out[key] === 'number' ? Number(value) || 0 : value;
				} else {
					a.extra.push(key);
				}
			}
			return a;
		});
}

/** Конструктор-05: объявление переименовали — действия «Объявление» зовут его новым именем. names: прежнее → новое. */
export function renameAnnounces(text: string, names: Map<string, string>) {
	return text.replace(/<<sg-say\s+("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')\s*>>/g, (all, word) => {
		const next = names.get(plain(word) ?? '');

		return next === undefined ? all : `<<sg-say ${arg(next)}>>`;
	});
}

/** Условие — всегда в кавычках: $x без них движок подставил бы сразу, а не проверял каждый раз. */
const quoted = (value: string) => (arg(value) === value ? `"${value}"` : arg(value));

export function writeAnnounce(a: Announce): string {
	const d = newAnnounce('');
	const words = [
		arg(a.name),
		...(a.start === 'manual' ? ['manual'] : a.start === 'event' ? [`event ${arg(a.event)}`] : a.start === 'when' ? [`when ${quoted(a.when)}`] : [`chapter ${a.chapter}`, ...(a.minutes ? [`minutes ${a.minutes}`] : [])]),
		...numbers.filter(([k]) => a[k] !== d[k]).map(([k]) => `${k} ${a[k]}`),
		...(a.view !== d.view ? [`view ${a.view}`] : []),
		...(a.music !== d.music ? [`music ${a.music}`] : []),
		...(a.important ? ['important'] : []),
		...texts.filter(k => a[k]).map(k => `${k} ${arg(a[k])}`),
		...a.extra
	];

	return `<<sg-announce ${words.join(' ')}>>`;
}

/** Экспресс Т28 (06, 692): короткие с голосом — не чаще раза в столько минут; 0 — без счёта. Строка <<sg-announce-gap N>>, 10 не пишется. */
export const announceGapDefault = 10;
const gapRe = /^<<sg-announce-gap\s+"?([\d.]+)"?\s*>>\s*$/;

export function readAnnounceGap(text: string): number {
	const line = text.split('\n').find(x => gapRe.test(x));

	return line ? Number(gapRe.exec(line)![1]) || 0 : announceGapDefault;
}

/** Короткое с голосом — то, что попадает под счёт (так же считает движок). */
export const announceShort = (a: Announce) => !!a.audio && !a.important && a.music !== 'pause' && !a.timer;

export function writeAnnounces(text: string, list: Announce[], gap = readAnnounceGap(text)): string {
	const rest = (text.trim() ? text : announceHeader).split('\n').filter(line => !lineRe.test(line) && !gapRe.test(line));

	return [rest.join('\n').replace(/\s*$/, ''), ...(gap === announceGapDefault ? [] : [`<<sg-announce-gap ${gap}>>`]), ...list.map(writeAnnounce)].join('\n');
}

/** Что мешает сохранить. */
export function announceProblems(list: Announce[], gap = announceGapDefault) {
	const names = list.map(a => a.name.trim());

	return {
		emptyName: names.some(n => !n),
		duplicates: [...new Set(names.filter((n, i) => n && names.indexOf(n) !== i))],
		noStart: list.filter(a => (a.start === 'event' && !a.event.trim()) || (a.start === 'when' && !a.when.trim())).map(a => a.name),
		silent: list.filter(a => !a.text.trim() && !a.audio && !a.speech && !a.timer).map(a => a.name),
		/** Лишнее показывается строкой, а показать нечего. */
		noLine: gap > 0 ? list.filter(a => announceShort(a) && !a.text.trim()).map(a => a.name) : []
	};
}
