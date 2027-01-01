// Конструктор СИГНАЛЫ (КН-10, КН-11): «Проверка» — словами, одним кодом для окна «Проверка» и «Собрать игру». Ошибки (игра
// сломается), недоделки (не сработает то, что задумано), «посмотрите» и ещё не записанные файлы. У каждой строки — место: щелчок
// открывает ту самую деталь, файл, задание или код.

import type {AppGame} from '../../../src/util/signaly/signaly-app';
import {appBlockTag, blockIdOf} from '../../../src/util/signaly/signaly-app';
import {CheckProblem, checkStory} from '../../../src/util/signaly/signaly-check';
import {readCodes} from '../../../src/util/signaly/signaly-codes';
import {isScreen} from './story-file';
import {unfinished} from './unfinished';
import {makeUses, Place, placeOf, UseIndex} from './uses';

export interface BuildNote {
	place?: Place;
	/** Название места: экран, файл телефона. */
	title: string;
	text: string;
}

export interface MissingFile {
	/** Путь в папке игры. */
	path: string;
	/** Где он нужен. */
	place?: Place;
	where: string;
}

export interface BuildCheck {
	/** Ошибки: в этих местах игра сработает неправильно. */
	bad: BuildNote[];
	/** Недоделки: игру не ломают, но задуманное не случится. */
	todo: BuildNote[];
	look: BuildNote[];
	/** «Так и задумано»: автор видела и оставила. */
	fine: BuildNote[];
	/** Файлов нет в папке игры. */
	files: MissingFile[];
}

/** Чем строка узнаётся потом: место и слова. Поменялось что-то из этого — строка снова на виду. */
export function noteKey(n: BuildNote): string {
	const p = n.place;
	const where = !p ? n.title : p.kind === 'app' ? `app:${p.tab}:${p.index}` : p.kind === 'screen' || p.kind === 'window' ? `${p.kind}:${p.name}` : `${p.kind}:${p.id}`;

	return `${where}|${n.text}`;
}

interface Passage {
	name: string;
	tags: string[];
	text: string;
}

const noFile = /нет файла «?([^\s»]+)»?|файла «([^»]+)» нет/;

const words: Record<Exclude<CheckProblem['kind'], 'app' | 'media'>, (detail: string) => string> = {
	code: code => `код ${code} ничего не делает: ни действия, ни ответа, ни экрана`,
	phone: what => `телефонам посылается ${what}, а в телефонах такого нет`,
	screen: name => `ведёт на экран «${name}», которого нет`,
	variable: name => `величина ${name.replace('$', '')} нигде не заведена: до первой записи она пустая`
};

/** Общие экраны истории: чем они называются и какой записи принадлежит место в тексте. */
const lists: Array<{tag: string; title: string; kind?: 'announce' | 'music' | 'news' | 'radio'; row?: RegExp}> = [
	{kind: 'announce', row: /^<<sg-announce\s+"((?:\\.|[^"\\])*)"/gm, tag: 'sg-announce', title: 'Объявление'},
	{kind: 'news', row: /^<<sg-news\s+"((?:\\.|[^"\\])*)"/gm, tag: 'sg-ticker', title: 'Строка событий'},
	{kind: 'radio', row: /^<<sg-radio-view\s+"((?:\\.|[^"\\])*)"/gm, tag: 'sg-radio', title: 'Радио'},
	{kind: 'music', tag: 'sg-music', title: 'Музыка'}
];
const unq = (s: string) => s.replace(/\\(.)/g, '$1');

/** Запись общего списка, в которой стоит это место. */
function listPlace(p: Passage, at: number): {place: Place; title: string} | undefined {
	const list = lists.find(l => p.tags.includes(l.tag));

	if (!list?.kind) {
		return undefined;
	}

	const before = p.text.slice(0, Math.max(0, at) + 1);
	const last = (re: RegExp) => [...before.matchAll(re)].pop();

	if (list.kind === 'music') {
		const folder = last(/^<<sg-folder\s+"((?:\\.|[^"\\])*)"/gm);
		const track = last(/^<<sg-track\s+"((?:\\.|[^"\\])*)"/gm);
		const name = unq(folder?.[1] ?? '');

		return {
			place: {id: track && track.index! > (folder?.index ?? 0) ? `${name}/${unq(track[1])}` : name, kind: 'music'},
			title: `Музыка «${track && track.index! > (folder?.index ?? 0) ? unq(track[1]) : name}»`
		};
	}

	const name = unq((list.row && last(list.row)?.[1]) ?? '');

	return {place: {id: name, kind: list.kind}, title: name ? `${list.title} «${name}»` : list.title};
}

/** У ошибки телефонов нет своей записи — раздел по первым словам. */
const sections: Array<[RegExp, Place]> = [
	[/^(Горячая линия|Фильтр|Шапка|Меню|Не задан мастерский|Мастерский код|Код «[^»]*» повторяется)/, {index: 0, kind: 'app', tab: 'general'}],
	[/^(Шкафчик|Ящик|Вещество)/, {id: '#cabinet', kind: 'res'}],
	[/^(Рекреация|Потасовка|Кражи|Багаж|Экспедиция|Тест|Речь|Каскад|Планшеты|Финал|«Предмет на бейдж|«Камеры телефонов|«Письма|Свет|Ассистент|Действие «Свет|«Свет»)/, {index: 0, kind: 'app', tab: 'scenes'}],
	[/^Задания: назначающий/, {id: '#boss', kind: 'task'}],
	[/^(Особые задания|«Благодарность»)/, {id: '#ideo', kind: 'task'}],
	[/^(Сюжетные файлы|Разделы файлов)/, {index: 0, kind: 'app', tab: 'story'}],
	[/^Взлом|^Шкала/, {index: 0, kind: 'app', tab: 'events/hack'}],
	[/^Шпионаж/, {index: 0, kind: 'app', tab: 'events/spy'}],
	[/^Нет ни одного персонажа/, {id: '', kind: 'person'}]
];

const service: Record<string, string> = {'JavaScript истории': 'Терминал', SSTV: 'Картинки для радио с декодером', StoryInit: 'Переменные', Главы: 'Порядок экранов', Коды: 'QR-коды и персонажи', Приложение: 'Телефоны'};

function appPlace(text: string): Place {
	const [, place] = sections.find(([re]) => re.test(text)) ?? [];
	const own = place ?? {index: 0, kind: 'app' as const, tab: 'general'};

	return /^Шапка/.test(text) ? {index: 0, kind: 'app', tab: 'header'} : /^Меню/.test(text) ? {index: 0, kind: 'app', tab: 'menu'} : own;
}

/** Где на экране стоит найденное: в кавычках, в ссылке или само по себе. */
function spotOf(text: string, kind: CheckProblem['kind'], detail: string): number {
	const name = kind === 'phone' ? /«([^]*)»$/.exec(detail)?.[1] ?? detail : detail;
	const tries = [JSON.stringify(name), `|${name}]`, `[[${name}]`, `->${name}]`, `'${name}'`, name];

	for (const what of kind === 'variable' ? [name] : tries) {
		const at = text.indexOf(what);

		if (at >= 0) {
			return at;
		}
	}
	return 0;
}

/** Слова проверки телефонов — общие с Twine: без номеров решений и с окнами, которые есть здесь. */
const plain = (text: string) =>
	text
		.replace(/\((\d{3}(?:, \d{3})*): /g, '(')
		.replace(/ ?\(\d{3}(?:, \d{3})*\)/g, '')
		.replace(/ \(окно «Коды» → «Сотрудники»[^)]*\)/, ' (окно «Персонажи» → «+»)');

const listOf = (game: AppGame, key: string): AppGame[] => (Array.isArray(game[key]) ? game[key] : []);

export function buildCheck(problems: CheckProblem[], passages: Passage[], ix: UseIndex, unready: BuildNote[] = [], fine: string[] = []): BuildCheck {
	const out: BuildCheck = {bad: [], files: [], fine: [], look: [], todo: unready};
	const files = new Map<string, MissingFile>();
	const {game} = ix;

	problems.forEach(p => {
		const own = passages.find(x => x.name === p.passage);
		let title = own && isScreen(own) ? `Экран «${p.passage}»` : service[p.passage] ?? p.passage.split('/').pop()!;
		let place: Place | undefined;

		if (p.ref) {
			const {id, index, kind} = p.ref;
			const item = (id && listOf(game, kind).find(x => String(x.id) === id)) || listOf(game, kind)[index];

			place = item && placeOf(kind, item, index);
			title = service[p.passage] ? '' : title;
		}
		if (!place && own) {
			if (own.tags.includes(appBlockTag)) {
				place = {id: blockIdOf(own.text) ?? '', kind: 'file'};
			} else if (isScreen(own)) {
				place = {at: spotOf(own.text, p.kind, p.detail), kind: 'screen', name: own.name};
			} else if (p.kind === 'code') {
				const {codes} = readCodes(own.text);
				const i = codes.findIndex(c => c.code === p.detail);

				place = {id: codeId(codes[i]?.phone) || `#${i}`, kind: 'code'};
			} else {
				const found = listPlace(own, spotOf(own.text, p.kind, p.detail));

				place = found?.place ?? (own.name === 'StoryInit' || p.kind === 'variable' ? {kind: 'window', name: 'variables'} : p.kind === 'app' ? appPlace(p.detail) : undefined);
				title = found?.title ?? title;
			}
		}
		if (!place && p.passage === 'Таблица стилей') {
			place = {kind: 'window', name: 'looks'};
			title = 'Оформление';
		}
		if (!place && p.kind === 'app') {
			place = appPlace(p.detail);
		}

		const file = p.kind === 'media' ? p.detail : p.kind === 'app' ? noFile.exec(p.detail)?.slice(1).find(Boolean) : undefined;

		if (file) {
			// Папка в скрипте терминала — не файл.
			if (file.endsWith('/')) {
				return;
			}

			const path = p.kind === 'app' && !file.startsWith('media/') ? `media/app/${file}` : file;

			if (!files.has(path)) {
				files.set(path, {path, place, where: p.kind === 'app' ? p.detail.split(/:\s+нет файла|:\s+файла/)[0] : title});
			}
			return;
		}

		const text = p.kind === 'app' ? plain(p.detail) : words[p.kind as 'code'](p.detail);
		// «Правило «Тревога»: общей переменной «x» нет» — название уже в начале строки.
		const head = p.kind === 'app' ? /^([^«:]*«[^»]*»[^:]{0,60}|[^:]{3,40}):\s+(.+)$/s.exec(text) : null;
		const note = {place, text: head ? head[2] : text, title: head ? head[1] : title || 'Телефоны'};

		(p.kind === 'screen' || p.kind === 'phone' || (p.kind === 'app' && p.level === 'error') ? out.bad : out.look).push(note);
	});
	out.files = [...files.values()].sort((a, b) => a.path.localeCompare(b.path));

	// Ошибку «так и задумано» не прячет: игра в этом месте сработает неправильно.
	const known = new Set(fine);
	const kept = (n: BuildNote) => known.has(noteKey(n));

	out.fine = [...out.todo, ...out.look].filter(kept);
	out.todo = out.todo.filter(n => !kept(n));
	out.look = out.look.filter(n => !kept(n));
	return out;
}

const codeId = (phone: string | undefined): string => {
	try {
		return String(JSON.parse(phone || '{}').id ?? '');
	} catch {
		return '';
	}
};

/** Вся проверка: то же самое — в окне «Проверка», в «Собрать игру» и в зеркале (story.mjs problems). */
export function checkGame(
	story: {passages: Passage[]; script: string; stylesheet: string; start?: string},
	game: AppGame,
	media?: string[],
	appFiles?: string[],
	ix: UseIndex = makeUses(game, story.passages),
	fine: string[] = []
): BuildCheck {
	return buildCheck(checkStory({appFiles, media, passages: story.passages, script: story.script, stylesheet: story.stylesheet}), story.passages, ix, unfinished(ix, story.passages, story.start), fine);
}

/** «видео 12, звуки 310, картинки 45» — чего ещё нет. */
export function filesWords(files: string[]): string {
	const kinds: Array<[string, RegExp]> = [
		['видео', /\.(mp4|webm|mov|m4v|ogv)$/i],
		['звуки и голоса', /\.(mp3|wav|ogg|m4a|flac|opus|aac)$/i],
		['картинки', /\.(jpe?g|png|gif|webp|svg|bmp)$/i],
		['остальное', /./]
	];
	const left = files.slice();

	return kinds
		.map(([name, re]) => {
			const n = left.filter(f => re.test(f)).length;

			for (let i = left.length - 1; i >= 0; i--) {
				if (re.test(left[i])) {
					left.splice(i, 1);
				}
			}
			return n ? `${name} — ${n}` : '';
		})
		.filter(Boolean)
		.join(', ');
}
