// Конструктор СИГНАЛЫ (КН-10): «Собрать игру» — терминал (.html) и пакет для телефонов (.sgpack) из одной истории. Окон здесь
// нет: тем же кодом собирает и зеркало (tools/story.mjs), поэтому из одного файла выходит одно и то же, байт в байт.

import {strToU8, Zippable, zipSync} from 'fflate';
import type {Story} from '../../../src/store/stories';
import {AppFiles, AppGame, BuiltGame, storyToGame} from '../../../src/util/signaly/signaly-app';
import {publishStoryWithFormat} from '../../../src/util/publish';
import {generalKey, generalOf, generalText, notesTag} from './pieces';

/** Логика приложения (public/signaly-app/logic.js): приводит пакет к тому виду, в каком его ждут телефоны. */
export interface GameLogic {
	normalize: (game: AppGame) => AppGame;
	/** Пакет «до игры»: одному персонажу — только то, что читают дома. */
	introPack?: (game: AppGame, id: string) => AppGame | null;
	usedFiles?: (game: AppGame) => Record<string, unknown>;
}

/** Кем собрано: от номера программы игра не зависит. */
const maker = {name: 'Twine', version: '2.12.1'};
/** У файлов пакета — одно и то же время: тот же состав — тот же файл. */
const packTime = new Date(2026, 0, 1);

export const fileTitle = (name: string) => name.replace(/[\\/:*?"<>|]+/g, '_').trim() || 'Игра';

/** Страница терминала. Служебный экран конструктора в игру не идёт. */
export function terminalPage(story: Story, format: string): string {
	const passages = story.passages.filter(p => !p.tags.includes(notesTag));

	return publishStoryWithFormat({...story, passages}, format, maker);
}

/**
 * Записи без служебного номера (новая строка шапки, новый ответ) получают его при сборке случайным числом: из одной истории
 * выходили бы разные пакеты. Здесь «случайные» числа — каждый раз одни и те же.
 */
export function packGame(built: BuiltGame, logic: GameLogic): AppGame {
	const random = Math.random;
	let seed = 20261227;

	Math.random = () => {
		seed = (seed + 0x6d2b79f5) | 0;

		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);

		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
	try {
		return logic.normalize(JSON.parse(JSON.stringify(built.game)));
	} finally {
		Math.random = random;
	}
}

export function packBytes(game: AppGame, files: AppFiles): Uint8Array {
	const zip: Zippable = {'game.json': [strToU8(JSON.stringify(game, null, 1)), {level: 9, mtime: packTime}]};

	Object.keys(files)
		.sort()
		.forEach(name => (zip[`media/${name}`] = [files[name], {level: 0, mtime: packTime}]));
	return zipSync(zip);
}

export interface Assembled {
	game: AppGame;
	html: string;
	htmlName: string;
	/** Файлы телефонов, которых в папке игры нет: путь «media/app/…». */
	missing: string[];
	pack: Uint8Array;
	packName: string;
	problems: string[];
	/** Пакеты «до игры» — по одному на персонажа. */
	intro: Array<{data: Uint8Array; name: string}>;
	/** Сколько файлов положено в пакет. */
	put: number;
	/** Что в пакете, без номера версии: поменялось — нужен новый номер. */
	content: string;
}

export async function assemble(p: {
	/** Файлы media/app/ папки игры. */
	appFiles?: string[];
	/** Файлы media/audio/ папки игры; нет папки — undefined. */
	audio?: string[];
	format: string;
	/** КН-В17 (а): и маленькие пакеты «до игры». */
	intro?: boolean;
	logic: GameLogic;
	/** Файл папки игры; нет его — undefined. */
	read?: (path: string) => Promise<Uint8Array | undefined>;
	story: Story;
}): Promise<Assembled> {
	// Описания «что сюда положить» (.txt) лежат рядом с файлами, но игрокам не достаются.
	const built = storyToGame(p.story.passages, (p.appFiles ?? []).filter(f => !/\.txt$/i.test(f)), p.audio);
	const files: AppFiles = {};
	const missing: string[] = [];

	for (const f of built.files) {
		const data = await p.read?.(f.path);

		if (data) {
			files[f.name] = data;
		} else {
			missing.push(f.path);
		}
	}

	const game = packGame(built, p.logic);
	const title = fileTitle(p.story.name);
	const intro = !p.intro
		? []
		: (Array.isArray(game.accounts) ? game.accounts : [])
				.filter((a: AppGame) => a.id && !a.tester)
				.flatMap((a: AppGame) => {
					const own = p.logic.introPack?.(JSON.parse(JSON.stringify(game)), String(a.id));

					if (!own?.blocks?.length) {
						return [];
					}

					const used = p.logic.usedFiles?.(own) ?? {};

					return [{data: packBytes(own, Object.fromEntries(Object.entries(files).filter(([name]) => name in used))), name: `До игры/${fileTitle(String(a.name || a.id))} — до игры.sgpack`}];
				});

	return {
		content: JSON.stringify([{...game, version: 0}, Object.keys(files).sort().map(name => [name, files[name].length])]),
		game,
		html: terminalPage(p.story, p.format),
		htmlName: `${title}.html`,
		intro,
		missing,
		pack: packBytes(game, files),
		packName: `${title}-v${game.version}.sgpack`,
		problems: [...built.problems, ...built.airErrors],
		put: Object.keys(files).length
	};
}

/** «Приложение» со следующим номером версии: по нему телефон мастера видит, у кого старый пакет. */
export function nextVersion(settings: string): string {
	return settings.replace(/<<app-general>>.*<<\/app-general>>/, line => {
		const value = generalOf(line);

		return generalText({...value, version: (parseInt(String(value.version), 10) || 0) + 1});
	});
}

export {generalKey};
