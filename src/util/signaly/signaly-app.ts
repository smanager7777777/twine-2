// «Twine СИГНАЛЫ»: данные приложения для телефонов в истории (сессия 32, этап Т2,
// claude/13 раздел 6б; решения автора app/05 П-59, П-61).
//
// Пакет приложения .sgpack (game.json + media/) живёт в истории так:
//   - пассаж «Приложение» с тегом app-settings — общие настройки, палитра, главы
//     и стили, приборы, уведомления, аварии, сбои, правила, голосования; по строке
//     на запись: <<app-general>>{…}<</app-general>>, <<app-chapter>>{…}<</app-chapter>>,
//     <<app-device>>, <<app-notice>>, <<app-alarm>>, <<app-glitch>>, <<app-rule>>, <<app-vote>>;
//   - блоки данных — пассажи с тегом app-block: название пассажа — «Папка/Подпапка/Блок»,
//     первая строка <<app-block "id" who "1, 3" chapter 2 start share garble 2>>, дальше
//     текст блока; картинки и звук — строками <<app-img "media/app/x.jpg" "подпись">> и
//     <<app-audio "media/app/x.mp3" "название">> (файлы — в папке игры media/app/);
//   - персонажи — сотрудники таблицы «Коды»: <<sg-person "1" pin "417" phone '{…}'>>
//     (номер сотрудника = «Номер на терминале», П-61 Т2-7);
//   - коды телефона — в той же таблице: <<sg-entry "4242" "Подпись" where phone|both>>
//     …<<sg-phone>>{…}<</sg-entry>> (код «оба» — два набора действий, П-59 А4).
// В JSON внутри пассажей знаки < > [ ] в строках записаны как \u003c и т. п.: так ни
// SugarCube, ни карта Twine не примут их за команды и ссылки.
//
// Код только для программы (не движок): сборка пакета из истории, загрузка пакета в
// историю, отличия, zip.

import {strFromU8, strToU8, unzipSync, zipSync, Zippable} from 'fflate';
import {
	CodeTable,
	codesHeader,
	codesPassageName,
	codesTag,
	jsonArg,
	Person,
	readCodes,
	TableCode,
	writeCodes
} from './signaly-codes';
import {arg, plain} from './signaly-link-form';
import {scanArgs} from './signaly-screen-blocks';
import {normBtn, normGame} from './signaly-app-games';
import {awayOf, normFlow} from './signaly-app-flow';
import {normBox, normCabinet, normCensor, normDep, normRes, voiceStrict} from './signaly-app-needs';
import {lightKey, normAssist, normLight} from './signaly-app-light';
import {normCascade, normFinal, normFlowers, normProtect, normTablet, normTablets, normTcam} from './signaly-app-late';
import {normBag, normDuel, normPsy, normRest, normSpeech, normTheft, normTrip, sirenSecOf} from './signaly-app-scenes';
import {codeRoomDefaults, normItem, normRoom, toolsOf} from './signaly-app-rooms';
import {fileMinsOf, infCfg, normIdeo, normTask, normTaskMins, taskMinsOf, withoutTaskMins, withTaskMins} from './signaly-app-tasks';
import {badgeCode, defaultTexts, defaultVoice} from './signaly-app-model';
import {missingStoryVars, normStorySettings, preFiles, storyBlockAppDefaults} from './signaly-app-story';
import {normAir, normHack, normLine, normSpy, normTemp, normWave} from './signaly-app-spyhack';
import {sharedVariables, withShared} from './signaly-variables';
import {noMp3Text, phoneRadio, preAirText} from './signaly-app-radio';

/* eslint-disable @typescript-eslint/no-explicit-any */
export type AppGame = Record<string, any>;
export type AppFiles = Record<string, Uint8Array>;

export const appSettingsTag = 'app-settings';
export const appSettingsName = 'Приложение';
export const appBlockTag = 'app-block';
export const appMediaDir = 'media/app/';
/** Цвет тега блоков на карте (П-61 Т2-8). */
export const appBlockColor = 'blue';
export const appSettingsColor = 'purple';

export const appSettingsHeader =
	'/* СИГНАЛЫ: приложение для телефонов игроков — общие настройки пакета (.sgpack).\n' +
	'   Правьте в окне «Приложение» или в редакторе приложения (затем «Загрузить пакет»).\n' +
	'   Блоки данных — пассажи с тегом app-block, персонажи и коды — в «Кодах».\n' +
	'   Этот экран игрокам не показывается. */';

/** Списки настроек: ключ game.json → команда пассажа «Приложение». */
export const appLists: Array<[string, string]> = [
	['chapters', 'app-chapter'],
	['apps', 'app-device'],
	['notices', 'app-notice'],
	['alarms', 'app-alarm'],
	['glitches', 'app-glitch'],
	['rules', 'app-rule'],
	['votes', 'app-vote'],
	// Терминал-01 (К0, П25): мини-игры — по строке на игру (окно «Мини-игры»); в старой истории — в <<app-general>>.
	['games', 'app-game'],
	// Терминал-09 (К6-а, Т74-22 а): задания ЗДН — по строке на задание (окно «Задания»); в старой истории — в <<app-general>>.
	['tasks', 'app-task'],
	// Экспресс Т18 (К5, П-152): отсеки — по строке на отсек (вкладка «Отсеки»).
	['rooms', 'app-room'],
	// Экспресс Т19 (К9, П-153, П-154): вещества, ящики, зависимости — вкладки «Вещества» и «Зависимости».
	['res', 'app-res'],
	['boxes', 'app-box'],
	['deps', 'app-dep'],
	// Экспресс Т22 (К12, П-159, П-160): багаж, экспедиции, тесты — вкладка «Сцены».
	['bags', 'app-bag'],
	['trips', 'app-trip'],
	['psy', 'app-psy'],
	// Экспресс Т23 (К13, П-161): речь с телефонов — вкладка «Сцены».
	['speeches', 'app-speech']
];
const ownKeys = [
	'accounts',
	'blocks',
	'codes',
	// Сессия 35 (Т4-3): общие переменные — из StoryInit (галочка в окне «Переменные»).
	'shared',
	// Сессия 42 (= П23, Т32-1 А): окна «за N мин» из условий терминала — из пассажей (sgPersonalWin).
	'termWins',
	// Терминал-06 (06, 829; П-128): радио телефона — из окон «Музыка» и «Радио» (signaly-app-radio.ts), в «Приложение» не пишется.
	'radio',
	...appLists.map(([key]) => key)
];

/* ----- JSON внутри пассажей ----- */

const safeChar: Record<string, string> = {
	'<': '\\u003c',
	'>': '\\u003e',
	'[': '\\u005b',
	']': '\\u005d'
};

/** JSON одной строкой: в строках < > [ ] — через \u, между скобками массивов — пробел. */
export function jsonText(value: unknown) {
	const json = JSON.stringify(value) ?? 'null';
	let out = '';
	let inString = false;

	for (let i = 0; i < json.length; i++) {
		const ch = json[i];

		if (inString) {
			if (ch === '\\') {
				out += ch + json[i + 1];
				i++;
				continue;
			}
			if (ch === '"') {
				inString = false;
			}
			out += safeChar[ch] ?? ch;
			continue;
		}
		if (ch === '"') {
			inString = true;
		}
		out += ch;
		if (
			(ch === '[' && json[i + 1] === '[') ||
			(ch === ']' && json[i + 1] === ']')
		) {
			out += ' ';
		}
	}
	return out;
}

function parseJson(text: string | undefined): any {
	if (!text || !text.trim()) {
		return undefined;
	}
	try {
		return JSON.parse(text);
	} catch {
		return undefined;
	}
}

const isObject = (v: unknown): v is Record<string, any> =>
	!!v && typeof v === 'object' && !Array.isArray(v);

/* ----- пассаж «Приложение» ----- */

export function writeSettings(game: AppGame) {
	const general: AppGame = {};

	Object.keys(game).forEach(key => {
		if (!ownKeys.includes(key)) {
			general[key] = game[key];
		}
	});

	const lines = [
		appSettingsHeader,
		`<<app-general>>${jsonText(general)}<</app-general>>`
	];

	appLists.forEach(([key, macro]) => {
		(Array.isArray(game[key]) ? game[key] : []).forEach((item: unknown) => {
			lines.push(`<<${macro}>>${jsonText(item)}<</${macro}>>`);
		});
	});
	return lines.join('\n');
}

/** Настройки из пассажа: общие ключи и списки (пустые списки — []). */
export function readSettings(text: string) {
	const game: AppGame = {};
	const problems: string[] = [];

	appLists.forEach(([key]) => (game[key] = []));

	const re = /<<(app-[a-z]+)>>(.*?)<<\/\1>>/g;
	let m: RegExpExecArray | null;

	while ((m = re.exec(text))) {
		const value = parseJson(m[2]);

		if (value === undefined) {
			problems.push(`${m[1]}: ${m[2].slice(0, 60)}`);
			continue;
		}
		if (m[1] === 'app-general') {
			if (isObject(value)) {
				Object.assign(game, value);
			}
			continue;
		}

		const list = appLists.find(([, macro]) => macro === m![1]);

		if (list) {
			game[list[0]].push(value);
		}
	}
	// Терминал-13: до build-16 публикация оставляла в истории подставленные заданиям сроки глав — снять (withoutTaskMins).
	return {game: withoutTaskMins(game), problems};
}

/* ----- номера персонажей (П-61 Т2-7: персонаж в окнах — по номеру) ----- */

interface PhonePerson {
	person: Person;
	data: AppGame;
}

function phonePeople(table: CodeTable): PhonePerson[] {
	return table.people
		.filter(p => p.phone)
		.map(person => ({person, data: parseJson(person.phone)}))
		.filter((x): x is PhonePerson => isObject(x.data));
}

/** Аккаунт приложения из сотрудника: id из JSON (или n<номер>), номер — номер сотрудника. */
function accountOf(x: PhonePerson): AppGame {
	return {...x.data, id: x.data.id || `n${x.person.id}`, num: x.person.id};
}

/* ----- пассажи блоков ----- */

const blockOwn = [
	'id',
	'title',
	'section',
	'who',
	'chapter',
	'start',
	'share',
	'hidden',
	'garble',
	'items'
];

/** Название пассажа блока: «Папка/Подпапка/Название». */
export function blockPassageName(block: AppGame) {
	const title = String(block.title ?? '').trim() || `Блок ${block.id}`;
	const section = String(block.section ?? '').trim();

	return section ? `${section}/${title}` : title;
}

function itemLine(item: AppGame) {
	const more: AppGame = {};
	const known =
		item.type === 'image'
			? ['type', 'file', 'caption']
			: item.type === 'audio'
				? ['type', 'file', 'title']
				: ['type', 'text'];

	Object.keys(item).forEach(k => {
		if (!known.includes(k)) {
			more[k] = item[k];
		}
	});

	const extra = Object.keys(more).length
		? ` more ${jsonArg(jsonText(more))}`
		: '';
	const path = (file: unknown) => arg(file ? appMediaDir + String(file) : '');

	if (item.type === 'image') {
		return `<<app-img ${path(item.file)} ${arg(String(item.caption ?? ''))}${extra}>>`;
	}
	if (item.type === 'audio') {
		return `<<app-audio ${path(item.file)} ${arg(String(item.title ?? ''))}${extra}>>`;
	}
	return `<<app-text${extra}>>`;
}

/** Текст пассажа блока; numOf — номер персонажа по id аккаунта. */
export function writeBlock(
	block: AppGame,
	numOf: (id: string) => string,
	name = blockPassageName(block)
) {
	const words = [arg(String(block.id))];
	const who: string[] = Array.isArray(block.who)
		? block.who.map((id: string) => numOf(String(id)))
		: [];
	const more: AppGame = {};

	if (who.length) {
		words.push('who', arg(who.join(', ')));
	}
	if (block.chapter !== undefined && block.chapter !== 1) {
		words.push('chapter', String(block.chapter));
	}
	if (block.start) {
		words.push('start');
	}
	if (block.share) {
		words.push('share');
	}
	// Сессия 39 (П17, Т8-5 А): скрытый блок — только кодом, в списке не виден.
	if (block.hidden) {
		words.push('hidden');
	}
	if (block.garble) {
		words.push('garble', String(block.garble));
	}
	// Название и папка — из названия пассажа; если пассаж назван иначе (повтор) — явно.
	const title = String(block.title ?? '');
	const section = String(block.section ?? '');
	const fromName = splitName(name);

	if (fromName.title !== title) {
		words.push('title', arg(title));
	}
	if (fromName.section !== section) {
		words.push('folder', arg(section));
	}
	Object.keys(block).forEach(k => {
		if (!blockOwn.includes(k)) {
			more[k] = block[k];
		}
	});
	if (Object.keys(more).length) {
		words.push('more', jsonArg(jsonText(more)));
	}

	const lines = [`<<app-block ${words.join(' ')}>>`];
	const items: AppGame[] = Array.isArray(block.items) ? block.items : [];

	items.forEach((item, i) => {
		if (item.type === 'image' || item.type === 'audio') {
			lines.push(itemLine(item));
			return;
		}

		const text = String(item.text ?? '');
		const prev = items[i - 1];
		const plainText =
			Object.keys(item).every(k => k === 'type' || k === 'text') &&
			item.type === 'text';

		// Свой знак начала: пустой текст, два текста подряд, лишние поля.
		if (
			!plainText ||
			text.trim() === '' ||
			(prev && prev.type !== 'image' && prev.type !== 'audio')
		) {
			lines.push(itemLine(item));
		}
		// Строка текста, похожая на команду блока, — с лишней «\\» впереди.
		lines.push(text.replace(/^(\\*<<app-(?:img|audio|text))/gm, '\\$1'));
	});
	return lines.join('\n');
}

function splitName(name: string) {
	const parts = name.split('/');
	const title = parts.pop() ?? '';

	return {title, section: parts.join('/')};
}

const itemRe = /^<<app-(img|audio|text)(\s[^\n]*)?>>[ \t]*$/;

function tokensOf(line: string, at: number) {
	return scanArgs(line, at)?.tokens ?? [];
}

const val = (t: string | undefined) =>
	t === undefined ? undefined : (plain(t) ?? t);

/** Блок из пассажа; idOf — id аккаунта по номеру персонажа. undefined — это не блок. */
export function readBlock(
	name: string,
	text: string,
	idOf: (num: string) => string
): AppGame | undefined {
	const nl = text.indexOf('\n');
	const head = nl === -1 ? text : text.slice(0, nl);
	const m = /^\s*<<app-block(?=[\s>])/.exec(head);

	if (!m) {
		return undefined;
	}

	const words = tokensOf(head, m[0].length);
	const fromName = splitName(name);
	const block: AppGame = {
		id: val(words.shift()) ?? '',
		title: fromName.title,
		section: fromName.section,
		who: [],
		chapter: 1,
		start: false,
		items: [],
		share: false,
		garble: 0
	};

	while (words.length) {
		const w = words.shift()!;

		if (w === 'start' || w === 'share' || w === 'hidden') {
			block[w] = true;
		} else if (w === 'who' && words.length) {
			block.who = String(val(words.shift()) ?? '')
				.split(',')
				.map(s => s.trim())
				.filter(Boolean)
				.map(idOf);
		} else if ((w === 'chapter' || w === 'garble') && words.length) {
			const raw = String(val(words.shift()));
			const n = Number(raw);

			block[w] = raw.trim() !== '' && isFinite(n) ? n : raw;
		} else if (w === 'title' && words.length) {
			block.title = String(val(words.shift()) ?? '');
		} else if (w === 'folder' && words.length) {
			block.section = String(val(words.shift()) ?? '');
		} else if (w === 'more' && words.length) {
			const more = parseJson(val(words.shift()));

			if (isObject(more)) {
				Object.assign(block, more);
			}
		}
	}

	const lines = nl === -1 ? [] : text.slice(nl + 1).split('\n');
	let buffer: string[] = [];
	let open: AppGame | undefined;

	const flush = () => {
		if (open || buffer.some(l => l.trim() !== '')) {
			block.items.push({
				...(open ?? {type: 'text'}),
				type: 'text',
				text: buffer.join('\n')
			});
		}
		buffer = [];
		open = undefined;
	};

	lines.forEach(line => {
		const im = itemRe.exec(line);

		if (!im) {
			buffer.push(line.replace(/^\\(\\*<<app-(?:img|audio|text))/, '$1'));
			return;
		}
		flush();

		const t = tokensOf(line, line.indexOf(im[1]) + im[1].length);
		const moreAt = t.indexOf('more');
		const more = moreAt === -1 ? undefined : parseJson(val(t[moreAt + 1]));

		if (moreAt !== -1) {
			t.splice(moreAt, 2);
		}
		if (im[1] === 'text') {
			open = isObject(more) ? {type: 'text', ...more} : {type: 'text'};
			return;
		}

		const path = String(val(t[0]) ?? '');
		const file = path.startsWith(appMediaDir)
			? path.slice(appMediaDir.length)
			: path.replace(/^media\//, '');
		const item: AppGame =
			im[1] === 'img'
				? {type: 'image', file, caption: String(val(t[1]) ?? '')}
				: {type: 'audio', file, title: String(val(t[1]) ?? '')};

		block.items.push(
			isObject(more) ? {...item, ...more, type: item.type} : item
		);
	});
	flush();
	return block;
}

/** id блока из первой строки пассажа (без разбора остального). */
export function blockIdOf(text: string) {
	const m = /^\s*<<app-block\s+("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\S+)/.exec(
		text
	);

	return m ? String(val(m[1].replace(/>>$/, ''))) : undefined;
}

/* ----- коды телефона ----- */

/** Код приложения → часть телефона (без самого кода; у кода «только телефон» подпись — комментарий). */
function phoneOfCode(code: AppGame, phoneOnly: boolean) {
	const rest: AppGame = {};

	Object.keys(code).forEach(k => {
		if (k !== 'code' && !(phoneOnly && k === 'comment')) {
			rest[k] = code[k];
		}
	});
	return jsonText(rest);
}

function codeOfEntry(entry: TableCode, index: number): AppGame {
	const data = parseJson(entry.phone);
	const code: AppGame = {
		id: `t${index + 1}`,
		...(isObject(data) ? data : {}),
		code: entry.code
	};

	if (entry.where === 'phone') {
		code.comment = entry.label;
	}
	return code;
}

const normCode = (code: unknown) =>
	String(code ?? '')
		.replace(/\s+/g, '')
		.toUpperCase();

/* ----- история → пакет ----- */

export interface StoryPassage {
	name: string;
	tags: string[];
	text: string;
}

export interface BuiltGame {
	game: AppGame;
	/** Файлы пакета: имя в media/ пакета → путь в папке игры. */
	files: Array<{name: string; path: string}>;
	problems: string[];
	/** Терминал-06: предупреждения сборки (радио телефона — «добавьте mp3», П-128). */
	warnings: string[];
	/** Терминал-11 (06, 931): записи файлов, выданных до игры, среди передач и помех (пассаж «Музыка»). */
	airErrors: string[];
}

export function codesPassageOf<T extends StoryPassage>(passages: T[]) {
	return (
		passages.find(p => p.tags.includes(codesTag)) ??
		passages.find(p => p.name === codesPassageName)
	);
}

export function settingsPassageOf<T extends StoryPassage>(passages: T[]) {
	return passages.find(p => p.tags.includes(appSettingsTag));
}

/** Есть ли в истории данные приложения. */
export function hasAppData(passages: StoryPassage[]) {
	if (
		settingsPassageOf(passages) ||
		passages.some(p => p.tags.includes(appBlockTag))
	) {
		return true;
	}

	const codes = codesPassageOf(passages);

	return !!codes && /\sphone\s|\swhere\s+(phone|both)\b/.test(codes.text);
}

/** Пакет со сроками глав (Терминал-13). Сами сроки — в пакете явно; пустых нет: пакет редактора приложения возвращается каким был. */
function packMins(game: AppGame): AppGame {
	const out = withTaskMins({...game, taskMins: taskMinsOf(game), fileMins: fileMinsOf(game)});

	['taskMins', 'fileMins'].forEach(k => {
		if (!Object.keys(out[k]).length) {
			delete out[k];
		}
	});
	return out;
}

/**
 * Пакет из истории. appFiles — файлы папки игры media/app/ (пути «media/app/…»): все
 * попадают в пакет (как «Медиа» редактора приложения), а файлы блоков вне media/app/ —
 * тоже, под своим путём без «media/».
 */
export function storyToGame(
	passages: StoryPassage[],
	appFiles: string[] = [],
	/** Терминал-06: файлы папки игры («media/audio/x.flac»); есть — у звуков радио телефона проверяется mp3 (П-128). */
	gameFiles?: string[]
): BuiltGame {
	const problems: string[] = [];
	const settings = settingsPassageOf(passages);
	const read = settings
		? readSettings(settings.text)
		: {game: {}, problems: []};
	const game: AppGame = read.game;

	problems.push(
		...read.problems.map(p => `«${settings!.name}»: не читается ${p}`)
	);
	appLists.forEach(([key]) => (game[key] = game[key] ?? []));

	const codesPassage = codesPassageOf(passages);
	const table = codesPassage ? readCodes(codesPassage.text) : undefined;
	const people = table ? phonePeople(table) : [];

	table?.people
		.filter(p => p.phone && !isObject(parseJson(p.phone)))
		.forEach(p =>
			problems.push(`«Коды»: сотрудник ${p.id} — данные телефона не читаются`)
		);
	game.accounts = people.map(accountOf);
	const shared = sharedVariables(passages.find(p => p.name === 'StoryInit')?.text ?? '');

	if (shared.length) {
		game.shared = shared;
	} else {
		delete game.shared;
	}

	const idOf = (num: string) =>
		people.find(x => x.person.id === num)?.data.id ||
		(people.some(x => x.person.id === num) ? `n${num}` : num);
	const termWins = terminalWindows(passages, who => {
		const w = who.trim().replace(/^#/, '');

		if (!w) {
			return '';
		}
		return people.some(x => x.person.id === w)
			? idOf(w)
			: game.accounts.find((a: AppGame) => a.id === w || a.name === w)?.id ?? w;
	});

	if (termWins.length) {
		game.termWins = termWins;
	} else {
		delete game.termWins;
	}

	game.blocks = passages
		.filter(p => p.tags.includes(appBlockTag))
		.map(p => {
			const block = readBlock(p.name, p.text, idOf);

			if (!block) {
				problems.push(`«${p.name}»: нет первой строки <<app-block …>>`);
			}
			return block;
		})
		.filter(Boolean);
	game.codes = (table?.codes ?? [])
		.map((entry, i) => ({entry, i}))
		.filter(({entry}) => entry.where === 'phone' || entry.where === 'both')
		.map(({entry, i}) => {
			if (entry.phone && !isObject(parseJson(entry.phone))) {
				problems.push(`«Коды»: код ${entry.code} — часть телефона не читается`);
			}
			return codeOfEntry(entry, i);
		});

	const files = new Map<string, string>();

	// Описания «что сюда положить» (.txt) лежат рядом с файлами, но игрокам не достаются (Конструктор-11).
	appFiles.forEach(path => {
		if (path.startsWith(appMediaDir) && !/\.txt$/i.test(path)) {
			files.set(path.slice(appMediaDir.length), path);
		}
	});
	[...game.accounts, ...game.blocks].forEach((owner: AppGame) =>
		(Array.isArray(owner.items) ? owner.items : []).forEach((it: AppGame) => {
			if (!it.file || files.has(it.file)) {
				return;
			}
			files.set(
				String(it.file),
				String(it.file).includes('/') && !String(it.file).startsWith('app/')
					? `media/${it.file}`
					: appMediaDir + it.file
			);
		})
	);
	// Терминал-06 (06, 829; Т64-2 — П-128): всё, что может попасть на шкалу радио терминала, — в пакет; только mp3.
	const radio = phoneRadio(passages, gameFiles, preFiles(game.blocks));

	if (radio.radio) {
		game.radio = radio.radio;
	} else {
		delete game.radio;
	}
	radio.files.forEach(f => files.has(f.name) || files.set(f.name, f.path));
	return {
		// Терминал-12 (Т85-24 в): заданиям без своего «не позже» — срок по умолчанию их главы.
		// Терминал-13 (Т87-2 а, 3 б): сроки, которых в истории не меняли, — по умолчанию; в пакет — явно, чтобы загрузка их не потеряла.
		game: packMins(game),
		files: [...files].map(([name, path]) => ({name, path})),
		problems,
		warnings: radio.noMp3.map(noMp3Text),
		airErrors: radio.preAir.map(preAirText)
	};
}

/**
 * Сессия 42 (= П23, Т32-1 А, `app/05` П-81): окна «за N мин» из условий терминала — вызовы
 * sgPersonalWin("имя", "кто", N) во всех пассажах (их пишет форма «Условие», можно и руками).
 * В пакет — [{var, min, acc}] (acc — id персонажа; '' — у каждого), центр считает их, как окна шапки.
 */
export function terminalWindows(
	passages: StoryPassage[],
	accOf: (who: string) => string
): Array<{var: string; min: number; acc: string}> {
	const out = new Map<string, {var: string; min: number; acc: string}>();
	const str = String.raw`(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')`;
	const re = new RegExp(
		String.raw`\bsgPersonalWin\s*\(\s*` +
			str +
			String.raw`\s*,\s*(?:` +
			str +
			String.raw`|(\d+))\s*,\s*(\d+(?:\.\d+)?)\s*\)`,
		'g'
	);
	const unq = (s: string) => s.replace(/\\(.)/g, '$1');

	passages.forEach(p => {
		for (const m of p.text.matchAll(re)) {
			const name = unq(m[1] ?? m[2] ?? '').replace(/^\$/, '').trim();
			const who = m[5] ?? unq(m[3] ?? m[4] ?? '');
			const min = Number(m[6]);

			if (!name || !(min > 0)) {
				continue;
			}

			const acc = accOf(who);
			const key = `${name}@${acc}:${min}`;

			if (!out.has(key)) {
				out.set(key, {var: name, min, acc});
			}
		}
	});
	return [...out.values()].sort(
		(a, b) => a.var.localeCompare(b.var) || a.acc.localeCompare(b.acc) || a.min - b.min
	);
}

/* ----- пакет → история ----- */

export interface AppImport {
	settingsText: string;
	codesText: string;
	/** Пассажи блоков: existing — нынешнее название (если пассаж уже есть). */
	blocks: Array<{id: string; name: string; text: string; existing?: string}>;
	/** Пассажи блоков, которых нет в пакете. */
	removeBlocks: string[];
	/** Файлы для media/app/ папки игры. */
	files: Array<{path: string; name: string}>;
	/** Персонажам без номера даны номера: «имя → номер». */
	numbered: string[];
	/** Сессия 35: новый текст StoryInit (общие переменные пакета) или undefined — без изменений. */
	initText?: string;
}

export function gameToStory(
	passages: StoryPassage[],
	pack: AppGame,
	fileNames: string[]
): AppImport {
	// Терминал-12 (Т85-24 в): подставленный при сборке срок задания — снять, в истории он хранится у главы.
	// Терминал-13: пакет, где сроков глав нет (из редактора приложения), их и не получает: игра не меняется от одной загрузки.
	const game = withoutTaskMins({...pack, taskMins: normTaskMins(pack.taskMins), fileMins: normTaskMins(pack.fileMins)});
	const codesPassage = codesPassageOf(passages);
	const table = readCodes(codesPassage?.text ?? '');
	const numbered: string[] = [];
	const accounts: AppGame[] = Array.isArray(game.accounts) ? game.accounts : [];
	const people = table.people.map(p => ({...p}));
	const taken = new Set(people.map(p => p.id));
	const used = new Set<Person>();
	const numById = new Map<string, string>();
	const phoneId = (p: Person) => {
		const d = parseJson(p.phone);

		return isObject(d) ? String(d.id ?? `n${p.id}`) : undefined;
	};

	// Терминал-01: номера, которые персонажи пакета просят сами (num), свободным номером не раздаются —
	// иначе персонаж без номера раньше в списке забирал чужой (8 персонажей пакета П24: Психолог №7 → №8).
	const wanted = new Set(accounts.map(a => String(a.num ?? '').trim()).filter(Boolean));

	function freeNumber() {
		let n = 1;

		while (taken.has(String(n)) || wanted.has(String(n))) {
			n++;
		}
		return String(n);
	}

	accounts.forEach(acc => {
		const id = String(acc.id ?? '');
		let person =
			people.find(p => !used.has(p) && phoneId(p) === id) ??
			(acc.num
				? people.find(
						p =>
							!used.has(p) &&
							p.id === String(acc.num).trim() &&
							(!p.phone || phoneId(p) === id)
					)
				: undefined);
		const num = person
			? person.id
			: String(acc.num ?? '').trim() && !taken.has(String(acc.num).trim())
				? String(acc.num).trim()
				: freeNumber();

		if (!person) {
			person = {id: num, pin: '', variable: '', extra: []};
			people.push(person);
			taken.add(num);
		}
		if (!String(acc.num ?? '').trim() || String(acc.num).trim() !== num) {
			numbered.push(`${acc.name || id} → ${num}`);
		}

		const data: AppGame = {};

		Object.keys(acc).forEach(k => {
			if (k !== 'num') {
				data[k] = acc[k];
			}
		});
		person.phone = jsonText(data);
		delete person.raw;
		used.add(person);
		numById.set(id, num);
	});
	// Персонажи, которых нет в пакете: только для телефона — убрать, сотрудник терминала остаётся.
	const keptPeople = people.filter(p => {
		if (!p.phone || used.has(p)) {
			return true;
		}
		delete p.raw;
		p.phone = undefined;
		return p.pin !== '' || p.variable !== '' || p.extra.length > 0;
	});

	// Коды.
	const codes: AppGame[] = Array.isArray(game.codes) ? game.codes : [];
	const entries = table.codes.map(e => ({...e}));
	const entryId = (e: TableCode) => {
		const d = parseJson(e.phone);

		return isObject(d) ? String(d.id ?? '') : undefined;
	};
	const doneEntries = new Set<TableCode>();
	const added: TableCode[] = [];
	const countByCode = new Map<string, number>();

	codes.forEach(c =>
		countByCode.set(
			normCode(c.code),
			(countByCode.get(normCode(c.code)) ?? 0) + 1
		)
	);
	codes.forEach(code => {
		const id = String(code.id ?? '');
		let entry = entries.find(
			e =>
				!doneEntries.has(e) &&
				(e.where === 'phone' || e.where === 'both') &&
				entryId(e) === id
		);

		if (
			entry &&
			entry.where === 'both' &&
			normCode(entry.code) !== normCode(code.code)
		) {
			// Код на телефоне поменяли: терминальная часть остаётся, телефонная — отдельно.
			entry.where = '';
			entry.phone = undefined;
			delete entry.raw;
			entry = undefined;
		}
		if (
			!entry &&
			normCode(code.code) !== '' &&
			countByCode.get(normCode(code.code)) === 1
		) {
			// Первый раз: тот же код на терминале — один код «оба».
			entry = entries.find(
				e =>
					!doneEntries.has(e) &&
					!e.where &&
					!e.phone &&
					normCode(e.code) === normCode(code.code)
			);
			if (entry) {
				entry.where = 'both';
			}
		}
		if (entry) {
			if (entry.where === 'phone') {
				entry.code = String(code.code ?? '');
				entry.label = String(code.comment ?? '');
			}
			entry.phone = phoneOfCode(code, entry.where === 'phone');
			delete entry.raw;
			doneEntries.add(entry);
			return;
		}

		const fresh: TableCode = {
			code: String(code.code ?? ''),
			label: String(code.comment ?? ''),
			decoder: false,
			who: [],
			once: '',
			title: '',
			answer: '',
			goto: '',
			denied: '',
			used: '',
			when: '',
			lock: '',
			actions: [],
			multiline: true,
			where: 'phone',
			phone: phoneOfCode(code, true),
			extra: []
		};

		added.push(fresh);
		doneEntries.add(fresh);
	});

	const keptEntries = entries.filter(e => {
		if (doneEntries.has(e) || (e.where !== 'phone' && e.where !== 'both')) {
			return true;
		}
		if (e.where === 'both') {
			e.where = '';
			e.phone = undefined;
			delete e.raw;
			return true;
		}
		return false;
	});
	const codesText = writeCodes(codesPassage?.text ?? codesHeader, {
		...table,
		people: keptPeople,
		codes: [...keptEntries, ...added]
	});

	// Блоки.
	const existing = new Map<string, StoryPassage>();

	passages
		.filter(p => p.tags.includes(appBlockTag))
		.forEach(p => {
			const id = blockIdOf(p.text);

			if (id !== undefined && !existing.has(id)) {
				existing.set(id, p);
			}
		});

	const blocks: AppGame[] = Array.isArray(game.blocks) ? game.blocks : [];
	const ids = new Set(blocks.map(b => String(b.id)));
	// Пассажи блоков с id либо получат новое название, либо уберутся — их имена свободны.
	const names = new Set(
		passages
			.filter(
				p => !(p.tags.includes(appBlockTag) && blockIdOf(p.text) !== undefined)
			)
			.map(p => p.name)
	);
	const numOf = (id: string) => numById.get(id) ?? id;
	const outBlocks = blocks.map(block => {
		let name = blockPassageName(block);

		if (names.has(name)) {
			let n = 2;

			while (names.has(`${name} (${n})`)) {
				n++;
			}
			name = `${name} (${n})`;
		}
		names.add(name);
		return {
			id: String(block.id),
			name,
			// Т49-5 б: у сюжетных файлов задержка 60 с — след прежнего значения по умолчанию приложения → 15 с (06, 644).
			text: writeBlock(block.story && Number(block.readDelay) === 60 ? {...block, readDelay: 15} : block, numOf, name),
			existing: existing.get(String(block.id))?.name
		};
	});
	const removeBlocks = [...existing]
		.filter(([id]) => !ids.has(id))
		.map(([, p]) => p.name);

	// Лишние пассажи с тегом app-block без первой строки — не трогаем.
	return {
		settingsText: writeSettings(game),
		codesText,
		blocks: outBlocks,
		removeBlocks,
		files: fileNames.map(name => ({name, path: appMediaDir + name})),
		numbered,
		initText: withShared(
			passages.find(p => p.name === 'StoryInit')?.text ?? '',
			(Array.isArray(game.shared) ? game.shared : [])
				.filter((v: AppGame) => isObject(v) && typeof v.name === 'string')
				.map((v: AppGame) => ({
					name: String(v.name).replace(/^\$/, ''),
					label: v.label,
					value: v.value,
					// Сессия 40 (П-79): «у каждого своя» — начальное и максимум у персонажа
					...(v.personal ? {personal: true, byAcc: v.byAcc, maxBy: v.maxBy} : {})
				}))
		)
	};
}

/* ----- отличия (П-61 Т2-11: изменённый в старом редакторе пакет — показать и спросить) ----- */

const same = (a: unknown, b: unknown) =>
	JSON.stringify(sortKeys(a)) === JSON.stringify(sortKeys(b));

function sortKeys(v: unknown): unknown {
	if (Array.isArray(v)) {
		return v.map(sortKeys);
	}
	if (isObject(v)) {
		return Object.keys(v)
			.sort()
			.reduce((o, k) => ({...o, [k]: sortKeys(v[k])}), {} as AppGame);
	}
	return v;
}

export const appSections: Array<[string, string, (x: AppGame) => string]> = [
	[
		'accounts',
		'Персонажи',
		x => `${x.name || x.id}${x.num ? ` (№${x.num})` : ''}`
	],
	['blocks', 'Блоки', x => blockPassageName(x)],
	[
		'codes',
		'Коды',
		x => `${x.code || x.voice || x.id}${x.comment ? ` — ${x.comment}` : ''}`
	],
	['chapters', 'Главы', x => x.name || x.id],
	['apps', 'Приборы', x => x.name || x.id],
	['notices', 'Уведомления', x => x.name || x.title || x.id],
	['alarms', 'Аварии', x => x.name || x.id],
	['glitches', 'Сбои', x => x.name || x.id],
	['rules', 'Правила', x => x.name || x.id],
	['votes', 'Голосования', x => x.name || x.id],
	// Терминал-01 (К0): мини-игры (окно «Мини-игры»).
	['games', 'Мини-игры', x => x.name || x.id],
	// Терминал-09 (К6-а): задания ЗДН (окно «Задания»).
	['tasks', 'Задания', x => `гл.${x.chapter ?? 1} · ${x.title || x.id}`],
	// Экспресс Т18 (К5): отсеки.
	['rooms', 'Отсеки', x => x.name || x.id],
	['res', 'Вещества', x => x.name || x.id],
	['boxes', 'Ящики', x => x.name || x.id],
	['deps', 'Зависимости', x => x.name || x.id],
	['bags', 'Багаж', x => x.name || x.id],
	['trips', 'Экспедиции', x => x.name || x.id],
	['psy', 'Психотесты', x => x.title || x.id],
	['speeches', 'Речь с телефонов', x => x.name || x.id],
	['shared', 'Общие переменные', x => `$${x.name}`],
	// Сессия 42 (Т32-1 А): окна «за N мин» из условий терминала — центр считает их точно.
	['termWins', 'Окна терминала «за N мин»', x => `$${x.var}${x.acc ? ` у ${x.acc}` : ''} — ${x.min} мин`]
];

export interface AppDiff {
	section: string;
	added: string[];
	removed: string[];
	changed: string[];
}

const blockDefaults = {
	title: '',
	section: '',
	who: [],
	chapter: 1,
	start: false,
	items: [],
	share: false,
	garble: 0
};

/**
 * Значения по умолчанию там, где история их не пишет (как SG.normalize приложения): блок без
 * «главы» — глава 1 и т. п., у кода «только телефон» комментарий — подпись. Так пакет из
 * старого редактора и тот же пакет, прошедший через историю, совпадают.
 */
export function withDefaults(game: AppGame): AppGame {
	return {
		...game,
		blocks: (Array.isArray(game.blocks) ? game.blocks : []).map(
			(b: AppGame) => ({...blockDefaults, ...b})
		),
		codes: (Array.isArray(game.codes) ? game.codes : []).map((c: AppGame) => ({
			comment: '',
			...c
		})),
		// Терминал-01 (К0): у пакета без мини-игр — пустой список (история пишет его всегда, как SG.normalize).
		games: Array.isArray(game.games) ? game.games : [],
		// Терминал-09 (К6-а): задания — тоже всегда список (SG.normalize пишет g.tasks всегда).
		tasks: Array.isArray(game.tasks) ? game.tasks : [],
		rooms: Array.isArray(game.rooms) ? game.rooms : [],
		res: Array.isArray(game.res) ? game.res : [],
		boxes: Array.isArray(game.boxes) ? game.boxes : [],
		deps: Array.isArray(game.deps) ? game.deps : [],
		bags: Array.isArray(game.bags) ? game.bags : [],
		trips: Array.isArray(game.trips) ? game.trips : [],
		psy: Array.isArray(game.psy) ? game.psy : [],
		speeches: Array.isArray(game.speeches) ? game.speeches : [],
		...(Array.isArray(game.shared) && game.shared.length
			? {shared: game.shared.map((v: AppGame) => ({label: '', value: 0, ...v}))}
			: {})
	};
}

/**
 * Для сравнения (сессия 36): ещё и поля, которые старый редактор приложения дописывает сам
 * (SG.normalize): условие «когда» у кода, пустые шапка и меню.
 */
const TAP0 = {kind: 'auto', title: '', text: '', block: ''};
/** Сессия 40 (П-79, основа 4): поля события у уведомления и бегущая строка — как normEvent и g.ticker приложения. */
export const eventDefaults = {
	img: '',
	mp3: '',
	// Терминал-02 (К0-б): видео в окне события (П25).
	video: '',
	playNow: false,
	ticker: false,
	open: true,
	repeat: 0,
	leaveMin: 0,
	leaveOpen: false,
	leaveChapter: false,
	save: true,
	folder: '',
	// Терминал-07 (П45 — app/05, П-131; Т67-3 а, Т67-4 б): «объявление цикла», «редакция того же».
	cycle: false,
	revOf: ''
};
export const tickerDefaults = {speed: 60, color: '', k: 5, chapter: 1, who: [], adsEvery: 0, adsOrder: 'seq', ads: []};

function diffDefaults(game: AppGame): AppGame {
	const g = withDefaults(game);

	return {
		...g,
		// Сессия 40 (П-79): «После ввода», у условия «когда» — «за N мин» и чья личная.
		codes: g.codes.map((c: AppGame) => ({
			when: [],
			whenText: '',
			whenMode: '',
			after: '',
			// Терминал-01 (К0, П-107): кнопки у кода — пустые по умолчанию, у кнопок — поля шага.
			buttons: [],
			// Экспресс Т18 (П-150…П-152): название QR, «рано», отсек, красный лист, ловушка.
			...codeRoomDefaults,
			...c,
			...(Array.isArray(c.buttons) ? {buttons: c.buttons.map((b: AppGame) => normBtn(b))} : {}),
			...(Array.isArray(c.when) ? {when: c.when.map((w: AppGame) => ({win: 0, acc: '', ...w}))} : {})
		})),
		header: {
			title: '',
			sub: '',
			chapter: true,
			infoTitle: '',
			info: [],
			// Сессия 40 (долги П19): размер шапки и «не больше N показателей».
			size: 'normal',
			maxItems: 0,
			...(g.header ?? {}),
			// Сессия 38 (П16): нажатие на части шапки (Т6-8 Б) и текст окна главы — по умолчанию не отличие.
			taps: {who: {...TAP0, ...(g.header?.taps?.who ?? {})}, chapter: {...TAP0, ...(g.header?.taps?.chapter ?? {})}},
			chapters: (Array.isArray(g.header?.chapters) ? g.header.chapters : []).map((c: AppGame) => ({about: '', ...c})),
			// Сессия 37 (П15): новые поля показателя — по умолчанию не отличие; сессия 38 — слои и нажатие.
			items: (Array.isArray(g.header?.items) ? g.header.items : []).map((it: AppGame) => ({
				low: '',
				lowColor: '',
				look: 'cell',
				fit: false,
				over: false,
				layers: [],
				win: 0,
				...it,
				tap: {...TAP0, ...(it.tap ?? {})}
			}))
		},
		menu: (Array.isArray(g.menu) ? g.menu : []).map((m: AppGame) => ({chapter: 1, who: [], ...m})),
		// Сессия 38 (П16, основа 2): правило «на телефоне» — поля по умолчанию не отличие.
		// Сессия 39 (П17): «когда работает» у правила «на телефоне», скрытые блоки и приборы, скрытые программы и заметки персонажа.
		rules: (Array.isArray(g.rules) ? g.rules : []).map((r: AppGame) =>
			r.on === 'phone'
				? {sensor: 'shake', seconds: 0, every: 0, who: [], screen: '', ...r}
				: r.on === 'var' || r.on === 'limit'
				? {win: 0, acc: '', ...r}
				: r.on === 'skew'
				? {side: '', acc: '', ...r}
				: r
		),
		// Терминал-02 (К2): поля сюжетного файла и общие настройки — по умолчанию не отличие (как SG.normalize).
		// Терминал-07 (06, 833; контракт twine2/26): pub '' — «ОпубМож» по умолчанию (приложение дописывает так же).
		blocks: g.blocks.map((b: AppGame) => ({hidden: false, ...storyBlockAppDefaults, pub: '', docSec: 0, showName: '', ...b, tablet: normTablet(b.tablet)})),
		story: {docSecNames: [], ...normStorySettings(g.story)},
		apps: (Array.isArray(g.apps) ? g.apps : []).map((a: AppGame) => normItem({hidden: false, till: 0, ...a})),
		rooms: g.rooms.map((r: AppGame) => normRoom(r)),
		tools: toolsOf(g),
		// Экспресс Т19 (П-153…П-155): вещества, шкафчик, ящики, зависимости, фильтр — по умолчанию не отличие.
		res: g.res.map((r: AppGame) => normRes(r)),
		boxes: g.boxes.map((b: AppGame) => normBox(b)),
		deps: g.deps.map((d: AppGame) => normDep(d)),
		cabinet: normCabinet(g.cabinet),
		// Экспресс Т22 (П-158…П-160): сцены.
		bags: g.bags.map((b: AppGame) => normBag(b)),
		trips: g.trips.map((t: AppGame) => normTrip(t)),
		psy: g.psy.map((t: AppGame) => normPsy(t)),
		// Экспресс Т23 (П-161): речь, сирена на телефоне, голосование окном.
		speeches: g.speeches.map((x: AppGame) => normSpeech(x)),
		alarms: (Array.isArray(g.alarms) ? g.alarms : []).map((x: AppGame) => ({...x, sirenSec: sirenSecOf(x), light: x.light === '-' ? '-' : lightKey(x.light)})),
		votes: (Array.isArray(g.votes) ? g.votes : []).map((x: AppGame) => ({...x, win: !!x.win, quiet: !!x.quiet})),
		// Экспресс Т25 (П-163…П-166): планшеты, каскад, предмет на бейдж другого, запреты.
		tablets: normTablets(g.tablets),
		cascade: normCascade(g.cascade),
		flowers: normFlowers(g.flowers),
		protect: normProtect(g.protect),
		// Экспресс Т27 (П-170): личное «после».
		final: normFinal(g.final),
		// Экспресс Т28 (П-172).
		tcam: normTcam(g.tcam),
		// Экспресс С3-4 (П-181): свет на игре.
		light: normLight(g.light),
		assist: normAssist(g.assist),
		duel: normDuel(g.duel),
		theft: normTheft(g.theft),
		rest: normRest(g.rest),
		censor: normCensor(g.censor),
		depFade: String(g.depFade || ''),
		voice: {...defaultVoice, ...(isObject(g.voice) ? g.voice : {}), strict: voiceStrict(g)},
		glitches: (Array.isArray(g.glitches) ? g.glitches : []).map((x: AppGame) => ({say: '', fixActions: [], hush: false, ...x})),
		// Терминал-01 (К0, П-104): поля шпионажа персонажа по умолчанию — не отличие.
		accounts: (Array.isArray(g.accounts) ? g.accounts : []).map((a: AppGame) => ({
			notes: [],
			secret: [],
			tester: false,
			spyCode: '',
			spyFake: '',
			hackFreq: '',
			spyCam: 'both',
			spyCodes: [],
			names: {},
			call: '',
			breakText: '',
			spyDeny: [],
			firewall: false,
			firewallImg: '',
			...a,
			// Терминал-11 (П-142): код бейджа по умолчанию — из id.
			badge: badgeCode(a)
		})),
		// Терминал-01 (К0): мини-игры — со всеми полями редактора приложения (normGame).
		games: (Array.isArray(g.games) ? g.games : []).map((x: AppGame) => normGame(x)),
		// Терминал-09 (К6-а): задания — со всеми полями (SG.normTask).
		tasks: (Array.isArray(g.tasks) ? g.tasks : []).filter((x: unknown) => x && typeof x === 'object').map((x: AppGame) => normTask(x)),
		// Терминал-10 (К6-б, П-140): назначающий и числа влияния — по умолчанию не отличие (как SG.normalize: taskBoss '', infCfg).
		taskBoss: typeof g.taskBoss === 'string' ? g.taskBoss : '',
		influence: infCfg(g),
		// Терминал-12 (Т85-24 в): сроки глав по умолчанию (в старом пакете их нет) — пустые не отличие.
		taskMins: normTaskMins(g.taskMins),
		fileMins: normTaskMins(g.fileMins),
		// Терминал-11 (К6-г, П-144): награды особых заданий; служебные надписи — недостающие дописывает и приложение.
		// (id строк «За первое» — служебные: у строки без id он каждый раз новый, не отличие)
		ideo: (x => ({...x, first: x.first.map((r: AppGame) => ({...r, id: ''}))}))(normIdeo(g.ideo)),
		texts: {...defaultTexts, ...(isObject(g.texts) ? g.texts : {})},
		limits: Array.isArray(g.limits) ? g.limits : [],
		// Терминал-03 (поля П35): записи голосового напоминания у главы — по умолчанию не отличие.
		// Экспресс Т16 (П-149): ход главы, имена по главам, прибор до главы, авторежим — по умолчанию не отличие.
		chapters: (Array.isArray(g.chapters) ? g.chapters : []).map((c: AppGame, i: number, all: AppGame[]) => normFlow({remind2Mp3: '', remind2More: [], remind2Pick: '', ...c}, i, all.length)),
		away: awayOf(g),
		// Терминал-03 (остаток К0-б): общие настройки шпионажа, взлома и шкалы — со всеми полями (как SG.normalize).
		spy: normSpy(g.spy),
		hack: normHack(g.hack),
		wave: normWave(g.wave),
		// Экспресс Т21 (П-156, П-157): временный инструмент, горячая линия, чужие записи.
		temp: normTemp(g.temp),
		line: normLine(g.line),
		air: normAir(g.air),
		// Терминал-02 (К0-б): свои звуки, звук вкл., порог «в руках» — по умолчанию не отличие (как SG.normalize).
		sounds: g.sounds !== false,
		soundSet: (Array.isArray(g.soundSet) ? g.soundSet : []).map((x: AppGame) => ({file: '', chapter: 1, who: [], ...x})),
		handsThr: Number(g.handsThr) > 0 ? Math.min(2, Number(g.handsThr)) : 0.08,
		// Сессия 40 (П-79): события у уведомлений, бегущая строка, личные переменные — по умолчанию не отличие.
		notices: (Array.isArray(g.notices) ? g.notices : []).map((n: AppGame) => ({...eventDefaults, ...n})),
		ticker: {...tickerDefaults, ...(isObject(g.ticker) ? g.ticker : {})},
		// Терминал-02: «открыто / прочтено сюжетных файлов» приложение добавляет само — их отсутствие не отличие.
		shared: [...(Array.isArray(g.shared) ? g.shared : []), ...missingStoryVars(g.blocks, Array.isArray(g.shared) ? g.shared : [])].map(
			(v: AppGame) => ({personal: false, byAcc: {}, maxBy: {}, ...v})
		)
	};
}

/** Что поменяется, если историю заменить пакетом: было (из истории) → станет (пакет). */
export function diffGames(
	wasGame: AppGame,
	nowGame: AppGame,
	wasFiles: AppFiles = {},
	nowFiles: AppFiles = {}
): AppDiff[] {
	const out: AppDiff[] = [];
	const was = diffDefaults(wasGame);
	const now = diffDefaults(nowGame);
	const general = (g: AppGame) =>
		Object.keys(g).filter(k => !ownKeys.includes(k));
	const keys = [...new Set([...general(was), ...general(now)])].filter(
		k => !same(was[k], now[k])
	);

	if (keys.length) {
		out.push({
			section: 'Общие настройки',
			added: [],
			removed: [],
			changed: keys
		});
	}
	appSections.forEach(([key, section, label]) => {
		const a: AppGame[] = Array.isArray(was[key]) ? was[key] : [];
		const b: AppGame[] = Array.isArray(now[key]) ? now[key] : [];
		// Общие переменные — по имени (у них нет id).
		const idOf = (x: AppGame) =>
			key === 'shared' ? x.name : key === 'termWins' ? `${x.var}@${x.acc}:${x.min}` : x.id;
		const byId = (list: AppGame[], id: unknown) => list.find(x => idOf(x) === id);
		const d: AppDiff = {
			section,
			added: b.filter(x => !byId(a, idOf(x))).map(label),
			removed: a.filter(x => !byId(b, idOf(x))).map(label),
			changed: b
				.filter(x => byId(a, idOf(x)) && !same(byId(a, idOf(x)), x))
				.map(label)
		};

		if (d.added.length || d.removed.length || d.changed.length) {
			out.push(d);
		}
	});

	const files: AppDiff = {
		section: 'Файлы media/app',
		added: [],
		removed: [],
		changed: []
	};

	Object.keys(nowFiles).forEach(n => {
		if (!wasFiles[n]) {
			files.added.push(n);
		} else if (!sameBytes(wasFiles[n], nowFiles[n])) {
			files.changed.push(n);
		}
	});
	// Файлов, которых нет в пакете, программа из папки не удаляет — их не показываем.
	if (files.added.length || files.removed.length || files.changed.length) {
		out.push(files);
	}
	return out;
}

function sameBytes(a: Uint8Array, b: Uint8Array) {
	if (a.length !== b.length) {
		return false;
	}
	for (let i = 0; i < a.length; i++) {
		if (a[i] !== b[i]) {
			return false;
		}
	}
	return true;
}

/** Совпадают ли два пакета по смыслу (порядок ключей не важен). */
export function sameGame(a: AppGame, b: AppGame) {
	return same(a, b);
}

/* ----- zip ----- */

export function readSgpack(data: Uint8Array): {game: AppGame; files: AppFiles} {
	const all = unzipSync(data);
	const json = all['game.json'];

	if (!json) {
		throw new Error('В пакете нет game.json');
	}

	const files: AppFiles = {};

	Object.keys(all).forEach(name => {
		if (name.startsWith('media/') && !name.endsWith('/')) {
			files[name.slice('media/'.length)] = all[name];
		}
	});
	return {game: JSON.parse(strFromU8(all['game.json'])), files};
}

export function writeSgpack(game: AppGame, files: AppFiles) {
	const zip: Zippable = {'game.json': strToU8(JSON.stringify(game, null, 1))};

	Object.keys(files).forEach(
		name => (zip['media/' + name] = [files[name], {level: 0}])
	);
	return zipSync(zip, {level: 6});
}
