// «Twine СИГНАЛЫ», Терминал-02 (блок К2 плана claude/21): сюжетные файлы приложения в формах Twine.
// Поля блока (как SG.normalize приложения, П32–П33): story — сюжетный файл; audio — запись того же текста;
// flash — видео-вспышка перед первым чтением; readSec — «Прочтено» через N с; readActions — действия после
// «Прочтено» через readDelay с; mOf — пара файла «М» (только по полю, без угадывания по названию);
// expectMin — ожидаемая минута главы (для отставания от графика). В пассаже блока они живут в слове
// more '{…}' первой строки <<app-block …>> — поэтому через историю проходят без потерь.
// Общие настройки — game.story (пассаж «Приложение», <<app-general>>): напоминания, их тексты и записи,
// повтор окна, папка «Видео», подпись кнопки, «тишина, мин».

import {AppGame, jsonText} from './signaly-app';
import type {BlockHead} from './signaly-app-model';
import {jsonArg} from './signaly-codes';
import {plain} from './signaly-link-form';

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Общие настройки, которые приложение (build-111) уже знает, — его значения по умолчанию. */
export const storyAppDefaults = {
	remind1: 10,
	remind1Text: 'У вас непрочитанный файл',
	remind2: 20,
	remind2Text: 'Откройте непрочитанный файл',
	remind2Mp3: '',
	remindTitle: 'НАПОМИНАНИЕ',
	videoFolder: 'Видео',
	readLabel: 'ПРОЧТЕНО',
	quietMin: 10
};

/**
 * Новые общие настройки (06, 645): приложение научится им в следующей сессии «Приложение».
 * remindEvery — после второго напоминания окно повторяется каждые N мин, пока файл не открыт (0 — нет);
 * remind2More — ещё записи голосового напоминания (первая — remind2Mp3); remind2Pick — по очереди или случайно.
 */
export const storyNewDefaults = {remindEvery: 15, remind2More: [] as string[], remind2Pick: 'seq', remindEveryText: ''};

/**
 * Терминал-07 (поля П45 — app/05, П-131; 06, 675, 795): «РАСКРЫТИЕ» — файл можно опубликовать через revealMin мин после
 * «Прочтено»; когда это впервые стало можно — одно окно revealTitle / revealHint (пусто — без подсказки). Значения по
 * умолчанию — как DEFAULT_STORY приложения (build-122; текст нейтральный — репозиторий открытый).
 */
export const storyRevealDefaults = {revealMin: 15, revealTitle: 'СИСТЕМА', revealHint: 'Файлы можно опубликовать: Настройки → Раскрытие.'};

export const storyDefaults = {...storyAppDefaults, ...storyNewDefaults, ...storyRevealDefaults, docSecs: true};

// Терминал-11 (П51, app/05, П-144): openMin — «не позже», мин от начала главы; opt — «необязательный» (не держит «конец дня»).
/** Поля блока, как их дополняет SG.normalize приложения (build-111): так пакеты сравниваются без ложных отличий. */
// Терминал-03: readDelay по умолчанию у приложения с П34 (build-112) — 15 с (06, 644; было 60).
export const storyBlockAppDefaults = {story: false, audio: '', flash: '', readSec: 120, readDelay: 15, readActions: [] as AppGame[], mOf: '', cycle: false, revOf: '', openMin: 0, opt: false, air: false};

/** Прежнее значение по умолчанию задержки (до П34): у несюжетного блока его ставил SG.normalize. */
export const oldReadDelay = 60;

/** Новый сюжетный файл в Twine: «Прочтено» через 2 мин (552), действия — через 15 с (06, 644; пишется явно). */
export const storyBlockNew = {readSec: 120, readDelay: 15};

/** Личные переменные «открыто / прочтено сюжетных файлов» (П32, Т47-33 а) — приложение добавляет их само. */
export const storyVars = [
	{name: 'storyOpened', label: 'Открыто сюжетных файлов'},
	{name: 'storyRead', label: 'Прочтено сюжетных файлов'}
];

const num = (v: unknown, d: number, min: number, max: number) => {
	const n = Number(v);

	return v === '' || v === null || v === undefined || !isFinite(n) ? d : Math.min(max, Math.max(min, n));
};
const str = (v: unknown, d: string) => (typeof v === 'string' ? v : d);

/** Общие настройки сюжетных файлов со всеми полями (как SG.normalize + новые поля). */
export function normStorySettings(s: unknown): AppGame {
	const x: AppGame = s && typeof s === 'object' && !Array.isArray(s) ? s : {};

	return {
		...storyDefaults,
		...x,
		remind1: num(x.remind1, 10, 0, 1440),
		remind2: num(x.remind2, 20, 0, 1440),
		quietMin: num(x.quietMin, 10, 0, 120),
		remindEvery: num(x.remindEvery, 15, 0, 1440),
		remind1Text: str(x.remind1Text, storyDefaults.remind1Text),
		remind2Text: str(x.remind2Text, storyDefaults.remind2Text),
		remindTitle: str(x.remindTitle, storyDefaults.remindTitle),
		remindEveryText: str(x.remindEveryText, ''),
		remind2Mp3: str(x.remind2Mp3, ''),
		remind2More: Array.isArray(x.remind2More) ? x.remind2More.map(String).filter(Boolean) : [],
		remind2Pick: x.remind2Pick === 'random' ? 'random' : 'seq',
		revealMin: num(x.revealMin, 15, 0, 1440),
		revealTitle: str(x.revealTitle, storyRevealDefaults.revealTitle),
		revealHint: str(x.revealHint, storyRevealDefaults.revealHint),
		videoFolder: str(x.videoFolder, storyDefaults.videoFolder),
		readLabel: str(x.readLabel, storyDefaults.readLabel),
		// Экспресс Т25 (П-165; 06, 860): ДОК телефона — по разделам терминала
		docSecs: x.docSecs !== false
	};
}

/** Все записи голосового напоминания по порядку (первая — remind2Mp3, её понимает и build-111). */
export function remindVoices(s: AppGame): string[] {
	// Без пустых и повторов (как storyVoices приложения, П34).
	return chapterVoices(normStorySettings(s));
}

/** Записи напоминания → поля настроек (первая — remind2Mp3, остальные — remind2More). */
export function withRemindVoices(s: AppGame, voices: string[]): AppGame {
	const list = voices.map(v => v.trim()).filter(Boolean);

	return {...s, remind2Mp3: list[0] ?? '', remind2More: list.slice(1)};
}

/**
 * Терминал-03 (поля П35, `app/05` П-113; Т51-5 — свой ответ автора): у каждой главы свой список записей
 * голосового напоминания (chapter.remind2Mp3 — первая, remind2More — ещё) и порядок remind2Pick
 * ('' — как у игры, 'seq', 'random'). Записи не заданы — у главы второе напоминание без голоса.
 */
export function chapterVoices(c: AppGame | undefined): string[] {
	const out: string[] = [];

	[c?.remind2Mp3, ...(Array.isArray(c?.remind2More) ? c!.remind2More : [])].forEach(f => {
		const t = typeof f === 'string' ? f.trim() : '';

		if (t && !out.includes(t)) {
			out.push(t);
		}
	});
	return out;
}

/** Порядок записей главы: '' — как у игры. */
export const chapterPick = (c: AppGame | undefined) => (c?.remind2Pick === 'seq' || c?.remind2Pick === 'random' ? c.remind2Pick : '');

/**
 * Общие записи игры (game.story) — прежнее место записей: по Т51-5 голос звучит только из записей главы.
 * «Раздать главам» — главам без своих записей ставятся общие (так звучало до Т51-5), общие очищаются.
 */
export function spreadVoices(game: AppGame): AppGame {
	const common = remindVoices(game.story ?? {});
	const chapters: AppGame[] = Array.isArray(game.chapters) ? game.chapters : [];

	return {
		...game,
		story: withRemindVoices({...(game.story ?? {})}, []),
		chapters: chapters.map(c => (chapterVoices(c).length ? c : withRemindVoices({...c}, common)))
	};
}

/** Поля блока со значениями по умолчанию приложения (для показа в форме). */
export function normStoryBlock(more: AppGame): AppGame {
	return {
		...storyBlockAppDefaults,
		...more,
		story: !!more.story,
		readSec: num(more.readSec, 120, 0, 3600),
		readDelay: num(more.readDelay, 15, 0, 3600),
		readActions: Array.isArray(more.readActions) ? more.readActions : [],
		audio: str(more.audio, ''),
		flash: str(more.flash, ''),
		mOf: str(more.mOf, ''),
		cycle: !!more.cycle,
		revOf: str(more.revOf, '').trim(),
		openMin: Math.max(0, Number(more.openMin) || 0),
		opt: !!more.opt,
		air: !!more.air,
		pub: storyPub(more),
		docSec: docSecOf(more),
		showName: str(more.showName, '').trim(),
		expectMin: num(more.expectMin, 0, 0, 1440)
	};
}

/* ----- слово more '{…}' первой строки блока ----- */

const val = (t: string | undefined) => (t === undefined ? undefined : (plain(t) ?? t));

/** Лишние поля блока из слова more (нет — {}). */
export function headMore(head: BlockHead): AppGame {
	const i = head.rest.indexOf('more');

	if (i === -1 || i + 1 >= head.rest.length) {
		return {};
	}
	try {
		const v = JSON.parse(String(val(head.rest[i + 1]) ?? ''));

		return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
	} catch {
		return {};
	}
}

/** Голова блока с исправленными лишними полями: undefined — поле убрать; пусто — слова more нет. */
export function withHeadMore(head: BlockHead, patch: AppGame): BlockHead {
	const more: AppGame = {...headMore(head), ...patch};

	Object.keys(patch).forEach(k => patch[k] === undefined && delete more[k]);

	const rest = head.rest.slice();
	const i = rest.indexOf('more');

	if (i !== -1) {
		rest.splice(i, 2);
	}
	if (Object.keys(more).length) {
		rest.push('more', jsonArg(jsonText(more)));
	}
	return {...head, rest};
}

/**
 * Включить или выключить «сюжетный файл»: при включении — время «Прочтено» и задержка, если их не было.
 * Задержка 60 с у несюжетного блока — след SG.normalize (прежнее значение по умолчанию), а не выбор
 * автора: при включении она становится 15 с (06, 644).
 */
export function storyToggle(more: AppGame, on: boolean): AppGame {
	if (!on) {
		return {story: undefined};
	}
	return {
		story: true,
		readSec: more.readSec ?? storyBlockNew.readSec,
		readDelay:
			more.readDelay === undefined || (!more.story && Number(more.readDelay) === oldReadDelay)
				? storyBlockNew.readDelay
				: more.readDelay
	};
}

/** Название похоже на файл «М» (кончается на русскую или латинскую «М»). */
export const looksLikeM = (title: unknown) => /[МM]$/.test(String(title ?? '').trim());

/** Т49-3 б: есть ли в пакете файл с тем же названием без «М» («3-2-1000М» → «3-2-1000»). */
export const mBase = (title: unknown) => String(title ?? '').trim().replace(/[МM]$/, '').trim();

export function mTwin(blocks: AppGame[], b: AppGame): AppGame | undefined {
	const base = mBase(b?.title);

	return base ? blocks.find(y => y !== b && String(y?.title ?? '').trim() === base) : undefined;
}

/**
 * Терминал-07 (06, 833): отметка публикации сюжетного файла — поле pub блока. '' — «ОпубМож» (по умолчанию: можно раскрыть
 * через «РАСКРЫТИЕ» — 675), 'now' — «ОпубСраз» (на терминале сразу после прочтения владельцем), 'no' — отметка снята
 * (опубликовать нельзя, в списке «РАСКРЫТИЯ» файла нет). Файл «М» (есть mOf) — всегда «ОпубМож» (833 (3); 831).
 */
export type StoryPub = '' | 'now' | 'no';

export function storyPub(more: AppGame): StoryPub {
	if (more?.mOf) {
		return '';
	}
	return more?.pub === 'now' || more?.pub === 'no' ? more.pub : '';
}

/**
 * Терминал-08 (06, 860 — меняет 838; 858; К11): разделы файлов — одни на терминале и в телефоне, десять (десятый — «Реклама», 901), порядок — docSecOrder.
 * Поле docSec блока — номер раздела 1…10 (пусто — по умолчанию, defaultDocSec); названия — game.story.docSecNames
 * (10 строк по номерам; пусто — название по умолчанию; у девятого по умолчанию нейтральное «Раздел 9» — настоящее автор
 * задаёт во вкладке «Сюжетные файлы»: репозиторий открытый, 14, ошибка 22). showName — имя, под которым файл видят все
 * (на терминале и у других; без номера персонажа, с датой в мире игры — `claude/27`, 5б; пусто — название блока).
 * Порядок в разделе — по дате в мире игры (worldDays). Телефон (переделка ДОК по 860, К3) читает те же поля.
 */
export const docSecDefaults = ['Земуслуги', 'Новости', 'Плакаты', 'Видео', 'Архив', 'Записи экипажа', 'Световолновая связь', 'Найденное', 'Раздел 9', 'Реклама'];
/** Порядок разделов на экранах (860, 901): «Реклама» — номер 10, чтобы номера прежних файлов не сдвинулись, — после «Видео». */
export const docSecOrder = [1, 2, 3, 4, 10, 5, 6, 7, 8, 9];
/** Раздел, у которого название по умолчанию нейтральное (открытый репозиторий). */
export const docSecNameless = 9;

/** Названия десяти разделов: свои из game.story.docSecNames, пустые — по умолчанию. */
export function docSecNames(story: AppGame | undefined): string[] {
	const own = Array.isArray(story?.docSecNames) ? story!.docSecNames : [];

	return docSecDefaults.map((d, i) => String(own[i] ?? '').trim() || d);
}

/** Поле docSec: номер 1…10 или 0 (не задан или не номер раздела). */
export function docSecOf(more: AppGame): number {
	const n = Number(more?.docSec);

	return Number.isInteger(n) && n >= 1 && n <= docSecDefaults.length ? n : 0;
}

/**
 * Раздел по умолчанию (860, `17д`): «объявление цикла» — 2 («Новости»); файл «М» (пара или название на «М») — 6 («Записи
 * экипажа»); код с «Б» (`2-2-Б009` — письма адресатам) — 7 («Световолновая связь»); остальное — 5 («Архив»).
 */
export function defaultDocSec(more: AppGame, title: string): number {
	if (more?.cycle) {
		return 2;
	}
	if (more?.mOf || looksLikeM(title)) {
		return 6;
	}
	return /-[БB]\d/.test(String(title ?? '')) ? 7 : 5;
}

/** Раздел файла: своё поле или по умолчанию. */
export function storyDocSec(more: AppGame, title: string): number {
	return docSecOf(more) || defaultDocSec(more, title);
}

/**
 * Дата в мире игры, дни от вылета (− до, + после): из начала имени на экранах («−1 год 1 месяц. …», «+7 лет. …»; год —
 * 365, месяц — 30, неделя — 7 дней); нет — из кода без «Б» (`1-1-0010` — годы, месяцы, недели, дни до вылета); нет и
 * его — null (в конце раздела, по времени публикации). У кодов с «Б» запись цифр разная (`17г`), поэтому только по имени.
 */
export function worldDays(showName: string, title: string): number | null {
	const m = /^\s*([−–+-])\s*((?:\d+\s*[а-яё]+\.?\s*)+)/i.exec(String(showName ?? ''));

	if (m) {
		let days = 0;
		const re = /(\d+)\s*([а-яё]+)/gi;
		let u;

		while ((u = re.exec(m[2]))) {
			const w = u[2].toLowerCase();
			const k = /^(год|лет)/.test(w) ? 365 : /^месяц/.test(w) ? 30 : /^недел/.test(w) ? 7 : /^(дн|ден)/.test(w) ? 1 : 0;

			days += Number(u[1]) * k;
		}
		return m[1] === '+' ? days : -days;
	}

	const c = /-(\d)(\d)(\d)(\d)\s*[МM]?\s*$/.exec(String(title ?? ''));

	return c ? -(Number(c[1]) * 365 + Number(c[2]) * 30 + Number(c[3]) * 7 + Number(c[4])) : null;
}

/**
 * Терминал-07 (Т67-4 б; П-131): «редакция того же» — кандидаты: другие блоки и события (уведомления). id — как в пакете,
 * у события — его id. Ссылка на себя — ошибка «Проверки» (как SG.problems).
 */
export function revOfOptions(blocks: Array<{id: string; name: string}>, notices: AppGame[], selfId: string) {
	return [
		...blocks.filter(b => b.id !== selfId).map(b => ({id: b.id, label: b.name, kind: 'block' as const})),
		...notices
			.filter(n => n && String(n.id ?? '') && String(n.id) !== selfId)
			.map(n => ({id: String(n.id), label: String(n.name || n.title || n.id), kind: 'event' as const}))
	];
}

/** Пара «М» — только по полю mOf (06, 646); нет пары или блок удалён — undefined. */
export function mPairOf(blocks: AppGame[], b: AppGame): AppGame | undefined {
	if (!b || !b.mOf) {
		return undefined;
	}

	const x = blocks.find(y => String(y.id) === String(b.mOf));

	return x && x !== b ? x : undefined;
}

/** Имя файла без папок и расширения — для сравнения записи файла с передачей («media/audio/X.flac» и «X.mp3» — одно и то же). */
const fileBase = (path: unknown) => String(path ?? '').trim().replace(/^.*[\\/]/, '').replace(/\.[^.]*$/, '').toLowerCase();

/**
 * Терминал-11 (06, 931; SG.preFiles приложения П51): записи и видео сюжетных файлов, выданных до игры (глава 0; и их «М»), в
 * эфир радио не попадают — {имя файла без папок и расширения: название блока}. То же — preAir в движке терминала.
 */
export function preFiles(blocks: AppGame[]): Record<string, string> {
	const out: Record<string, string> = {};

	blocks.forEach(b => {
		const p = mPairOf(blocks, b);

		if (!b || !b.story || !(b.chapter === 0 || (p && p.chapter === 0))) {
			return;
		}
		[b.audio, b.flash, ...(Array.isArray(b.items) ? b.items : []).filter((i: AppGame) => i && i.type === 'audio').map((i: AppGame) => i.file)].forEach(f => {
			if (fileBase(f)) {
				out[fileBase(f)] = String(b.title || '?');
			}
		});
	});
	return out;
}

/** Название файла, выданного до игры, если src — его запись; иначе ''. */
export const preFileOf = (pre: Record<string, string>, src: unknown): string =>
	Object.prototype.hasOwnProperty.call(pre, fileBase(src)) ? pre[fileBase(src)] : '';

/** Личные переменные сюжетных файлов, которых нет среди общих (если в пакете есть сюжетный файл). */
export function missingStoryVars(blocks: AppGame[], shared: AppGame[]): AppGame[] {
	if (!blocks.some(b => b && b.story)) {
		return [];
	}
	return storyVars
		.filter(v => !shared.some(s => s && s.name === v.name))
		.map(v => ({name: v.name, label: v.label, value: 0, personal: true, byAcc: {}, maxBy: {}}));
}
