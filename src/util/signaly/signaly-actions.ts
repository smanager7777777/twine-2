// «Twine СИГНАЛЫ»: действия ссылок и кнопок (шаг 3.2, ответы автора 1А–6А).
// Ссылка или кнопка — обычная команда SugarCube 2.37:
//   <<link "Надпись" "Экран">>действия<</link>>, <<button …>>…<</button>>,
//   [[Надпись|Экран]] и [[Надпись|Экран][$x to 1]].
// Действия — команды внутри, по порядку; потом переход на экран (если задан):
//   изменить переменную  — <<set $x to 2>>, <<set $x += 1>>, <<set $x -= 1>>, <<set $x to !$x>>
//   звук                 — <<audio "кто" volume 0.1 loop play>>, <<playlist "имя" skip>>
//   открыть окно         — <<sg-open "Заголовок" passage "Экран">>текст<</sg-open>>
//   запустить таймер     — <<sg-timer "Имя" minutes 1 goto "Экран" hidden>>
//   остановить таймер    — <<sg-timer-stop "Имя">>
//   звук-сигнал          — <<sg-sound "media/audio/x.wav" volume 100 [keep]>> (шаг 3.3)
//   если … то … иначе    — <<if $x is 1>>действия<<else>>действия<</if>> (шаг 3.3)
//   через N секунд       — <<timed 8s>>действия<</timed>> (шаг 3.3)
//   телефонам            — <<sg-net notify "Заголовок" "Текст" [to self | to "3, 5"]>> и др. (сессия 31, NetAction)
//   перейти на экран     — <<goto "Экран">> (Конструктор-01)
//   показать QR-код      — <<run setup.signaly.qrShow("код", "подпись", 30)>> (Конструктор-01)
//   заменить текст       — <<replace "#место">>текст<</replace>> (Конструктор-01)
//   музыка экрана        — <<sg-screen-music now stop>> (Конструктор-01; форма — та же, что у первой строки экрана)
//   открыть запись       — <<sg-record "id файла" from "кто">> (Конструктор-02: файл телефонов — раскрыт для всех на терминале)
//   как будто пришло     — <<sg-got "событие" who "3" send>> (Конструктор-02: событие с телефона, которого не было)
//   отметить в списке    — <<sg-mark "Список" "строка" [off]>> (Конструктор-02; сколько отмечено — setup.marked)
//   лист опознан         — <<sg-sheet "id" "id">> (Конструктор-04: красные листы — как прочитанные целиком, за всех)
//   решение заново       — <<sg-decision-again "Экран">> (Конструктор-04)
//   объявление           — <<sg-say "Имя">> (Конструктор-05: из окна «Объявления», второй раз — тоже)
//   начать каскад        — <<run setup.signaly.cascadeStart()>> (Конструктор-05: у «Каскада поломок», который ждёт команды)
//   после видео — экран  — <<sg-after-video "Экран" event "событие">> (Конструктор-02)
// Чего форма не понимает, остаётся строкой «код» как есть. Нетронутое действие
// записывается дословно (raw), поэтому открыть и закрыть форму ничего не меняет.

import {arg, markupSafe, parseMarkup, plain} from './signaly-link-form';
import {findConditions} from './signaly-logic';
import {findScreenMusic, ScreenMusic, screenMusicDefaults, writeScreenMusic} from './signaly-music';
import {findBlocks, findClose, scanArgs, Values, writeBlockHead} from './signaly-screen-blocks';
import {literal, parseLiteral, VarValue} from './signaly-variables';

/* ----- Действия ----- */

export type SetOp = 'to' | 'add' | 'sub' | 'toggle';

export interface SetAction {
	type: 'set';
	/** Имя переменной без «$». */
	name: string;
	op: SetOp;
	value?: VarValue;
	raw?: string;
}

/** Кто звучит: файл, группа, плейлист или «все играющие / на паузе, кроме группы». */
export type AudioWho =
	| {kind: 'track' | 'group' | 'playlist'; id: string}
	| {kind: 'playing' | 'paused' | 'all'; except?: string}
	| {kind: 'other'; selector: string};

/** play, pause, stop; fade — плавно к уровню; skip — следующий трек плейлиста; '' — только настройки. */
export type AudioAct = 'play' | 'pause' | 'stop' | 'fade' | 'skip' | '';

export interface AudioAction {
	type: 'audio';
	who: AudioWho;
	act: AudioAct;
	/** Уровень 0–1 для fade. */
	level?: number;
	/** За сколько секунд (fade); нет — 5 с, как в SugarCube. */
	over?: number;
	/** Громкость 0–1. */
	volume?: number;
	/** Перемотать на секунду (только файлы и группы). */
	time?: number;
	loop?: boolean;
	raw?: string;
}

export type DialogClose = '' | 'ok' | 'time';

export interface DialogAction {
	type: 'dialog';
	title: string;
	passage: string;
	text: string;
	close: DialogClose;
	seconds?: number;
	ok?: string;
	raw?: string;
}

export interface TimerAction {
	type: 'timer';
	/** Слова блока «Таймер» (имя, время, что по окончании). */
	values: Values;
	extra: string[];
	raw?: string;
}

export interface TimerStopAction {
	type: 'stop';
	name: string;
	raw?: string;
}

export interface CodeAction {
	type: 'code';
	code: string;
	raw?: string;
}

/**
 * Звук-сигнал (шаг 3.3, ответ 3А): файл из папки игры мимо групп и громкости
 * A–E. keep — не начинать заново, если ещё звучит.
 */
export interface SignalAction {
	type: 'signal';
	src: string;
	/** Громкость 0–100 %. */
	volume: number;
	keep: boolean;
	/** Этап 6: что приглушить на время файла (группа или «:playing»), до скольких %. */
	duck?: string;
	duckTo?: number;
	raw?: string;
}

/** «Если … то … иначе …» (шаг 3.3, ответ 7А). */
export interface IfAction {
	type: 'if';
	/** Условие, как написано после if. */
	expr: string;
	then: Action[];
	/** «Иначе»; undefined — его нет. */
	else?: Action[];
	multiline: boolean;
	raw?: string;
}

/**
 * «Прогресс вводящего +N» (шаг 3.4, ответ 4А) — только в общей таблице кодов:
 * прибавляет N к переменной прогресса того сотрудника, кто ввёл код.
 */
export interface ProgressAction {
	type: 'progress';
	amount: number;
	raw?: string;
}

/**
 * «Вернуться на экран, где были» (шаг 3.5, ответ 5А) — <<sg-back>>: на экран,
 * откуда терминал перешёл на событие (если события не было — на предыдущий).
 */
export interface BackAction {
	type: 'back';
	raw?: string;
}

/**
 * Музыка (шаг 7.1) — <<sg-mus …>>: общий плеер каталога «Музыка».
 * play track "Папка/Трек" | play folder "Папка" | play section ambient|radio | toggle ambient|radio | pause | resume |
 * stop | next | volume 30 | volume +5 | volume -5 | auto on|off|toggle.
 */
export type MusicOp = 'track' | 'folder' | 'section' | 'toggle' | 'pause' | 'resume' | 'stop' | 'next' | 'volume' | 'louder' | 'quieter' | 'auto';
export const musicOps: MusicOp[] = ['track', 'folder', 'section', 'toggle', 'pause', 'resume', 'stop', 'next', 'volume', 'louder', 'quieter', 'auto'];

export interface MusicAction {
	type: 'music';
	op: MusicOp;
	/** Трек «Папка/Трек», папка или раздел (ambient, radio). */
	target: string;
	/** Громкость или шаг; у auto: 1 — вкл, 0 — выкл, -1 — переключить. */
	amount: number;
	raw?: string;
}

/**
 * «Телефонам: …» (сессия 31, этап Т1 — приложение СИГНАЛЫ): команда телефонам игроков через центр сети.
 *   <<sg-net notify "Заголовок" "Текст">>        уведомление
 *   <<sg-net open "Блок 1, Блок 2" "Заголовок">> открыть блоки (id или названия из редактора приложения)
 *   <<sg-net glitch "Сбой">> / <<sg-net fix "Сбой">> сбой / снять сбой (пусто — все сбои)
 *   <<sg-net alarm "Заголовок" "Текст">> / <<sg-net alarm off>> авария на телефонах
 *   <<sg-net chapter 2>>                          глава для всех
 *   <<sg-net countdown 300 "Заголовок">> / <<sg-net countdown off>> общий обратный отсчёт
 *   <<sg-net module "chat" broken>>               функция приложения: on | broken | denied | hidden
 *   <<sg-net room "id отсека" open>>               статус отсека: unknown | locked | open | better | truth (Экспресс Т18; 06, 411)
 *   <<sg-net ask "Заголовок" "Текст" yes "событие" no "событие" to "1">>  запрос «подтвердить / отклонить» (06, 176)
 *   <<sg-net censor off|on>> / <<sg-net censor 60>>  фильтр цензуры: снять, вернуть, не слушать N секунд (Экспресс Т19; 06, 354)
 *   <<sg-net lock on ask>> / <<sg-net lock off>>  после игры: заблокировать приложения (ask — спросить на терминале) (Экспресс Т25; 06, 867)
 *   <<sg-net final wait>> / final after 2 / final off  финал: «ожидание решения», личное «после» итога (0 — любой, vote — по решению), убрать (Экспресс Т27; 06, 204)
 *   <<sg-net letterback>>                         письма вернулись: у каждого, кто отправил, — «не доставлено» (Экспресс Т27; 06, 203)
 *   <<sg-net light "момент" flash [5] | on | off | scene>> / light auto   свет на ленте: событие (на 5 с), включить, убрать, показать именно это, по ходу игры (С3-4)
 *   <<sg-net event "имя" once>>                   то же, но один раз за игру (Конструктор-02)
 *   <<sg-net event "имя">>                        событие для правил центра (вкладка «Сеть и события» → «Правила»)
 * Кому (уведомление, блоки, сбой, функция): всем (по умолчанию), to self — тому, кто ввёл код, to "3, 5" — номерам сотрудников.
 */
export type NetOp = 'notify' | 'open' | 'glitch' | 'fix' | 'alarm' | 'alarmoff' | 'chapter' | 'countdown' | 'countdownoff' | 'module' | 'event' | 'room' | 'ask' | 'censor' | 'lock' | 'final' | 'letterback' | 'light';
export const netOps: NetOp[] = ['notify', 'open', 'glitch', 'fix', 'alarm', 'alarmoff', 'chapter', 'countdown', 'countdownoff', 'module', 'event', 'room', 'ask', 'censor', 'lock', 'final', 'letterback', 'light'];
/** Команды, у которых есть «кому». */
export const netPersonal: NetOp[] = ['notify', 'open', 'glitch', 'fix', 'module', 'ask'];
export const netRoomStates = ['unknown', 'locked', 'open', 'better', 'truth'];
// Терминал-05 (П40): «Голосовой ввод» — тоже открывается событием терминала.
export const netModules = ['chat', 'anon', 'delay', 'photo', 'notes', 'dictate', 'voice'];
export const netModuleStates = ['on', 'broken', 'denied', 'hidden'];

export interface NetAction {
	type: 'net';
	op: NetOp;
	/** Первое поле: заголовок (уведомление, авария), блоки, сбой, функция, событие; у главы и отсчёта — число. */
	a: string;
	/** Второе поле: текст, заголовок окна или отсчёта, состояние функции. */
	b: string;
	/** '' — всем, 'self' — тому, кто ввёл код, иначе номера сотрудников через запятую. */
	to: string;
	/** Сессия 40 (Т31-5 А): уведомление — в бегущую строку (слово ticker) и проходов (repeat N; 0 — пока не уберут). */
	ticker?: boolean;
	repeat?: number;
	/** Событие (event): только один раз за игру (Конструктор-02). */
	once?: boolean;
	/** Запрос (ask): события ответа. */
	yes?: string;
	no?: string;
	/** Свет (light): сколько секунд длится событие; нет — как настроено в «Свете». */
	sec?: number;
	raw?: string;
}

/**
 * Сессия 40 (Т31-2 А): личная переменная («у каждого своя») — значение у каждого персонажа своё, хранит центр.
 *   <<sg-personal-add "hacks" 1>>        +1 у того, кто ввёл код (личный код)
 *   <<sg-personal-add "hacks" 1 "3">>    +1 у сотрудника №3
 *   <<sg-personal-add "hacks" 1 "all">>  +1 у всех
 *   <<sg-personal-set "hacks" 0 "all">>  записать
 */
export interface PersonalAction {
	type: 'personal';
	name: string;
	op: 'add' | 'set';
	value: VarValue;
	/** '' — у вводящего, 'all' — у всех, иначе номер сотрудника. */
	who: string;
	raw?: string;
}

/** Конструктор-01: перейти на экран сразу — <<goto "Экран">>. */
export interface GotoAction {
	type: 'goto';
	passage: string;
	raw?: string;
}

/** Конструктор-01: показать QR-код на терминале — его сканируют телефоном. */
export interface QrAction {
	type: 'qr';
	/** Код из таблицы кодов. */
	code: string;
	title: string;
	seconds: number;
	raw?: string;
}

/** Конструктор-01: заменить текст в месте на экране — <span id="место"></span>. */
export interface ReplaceAction {
	type: 'replace';
	/** Имя места без «#». */
	place: string;
	text: string;
	raw?: string;
}

/** Конструктор-01: что сделать с музыкой, когда экран показан, — <<sg-screen-music …>>. */
export interface ScreenMusicAction {
	type: 'screenmusic';
	music: Omit<ScreenMusic, 'from' | 'to'>;
	raw?: string;
}

/** Конструктор-02: открыть запись на терминале — файл приложения раскрыт для всех. */
export interface RecordAction {
	type: 'record';
	/** id файла (блока приложения). */
	id: string;
	/** Кто раскрыл — строкой у записи. */
	from: string;
	off?: boolean;
	raw?: string;
}

/** Конструктор-02: сделать вид, что событие пришло с телефона. */
export interface GotAction {
	type: 'got';
	event: string;
	/** Номер сотрудника; '' — от любого. */
	who: string;
	/** Ещё и сообщить событие телефонам и правилам. */
	send: boolean;
	raw?: string;
}

/** Конструктор-02: отметить строку в списке (или снять отметку). */
export interface MarkAction {
	type: 'mark';
	list: string;
	item: string;
	off?: boolean;
	raw?: string;
}

/** Конструктор-04: терминал сам отмечает красные листы опознанными (id кодов). */
export interface SheetAction {
	type: 'sheet';
	ids: string[];
	raw?: string;
}

/** Конструктор-04: стереть ответы и голоса и открыть решение заново. */
export interface AgainAction {
	type: 'again';
	/** Экран с решением. */
	passage: string;
	raw?: string;
}

/** Конструктор-05: прозвучит объявление терминала (окно «Объявления»), сколько бы раз его ни звали. */
export interface SayAction {
	type: 'say';
	/** Имя объявления. */
	name: string;
	raw?: string;
}

/** Конструктор-05: «Каскад поломок» этого экрана начинается по команде. */
export interface CascadeAction {
	type: 'cascade';
	raw?: string;
}

/** Конструктор-02: видео экрана кончилось — событие (один раз за игру) и другой экран. */
export interface AfterVideoAction {
	type: 'aftervideo';
	passage: string;
	event: string;
	raw?: string;
}

/** «Через N секунд» (шаг 3.3, ответ 7А) — <<timed>>. */
export interface DelayAction {
	type: 'delay';
	seconds: number;
	actions: Action[];
	multiline: boolean;
	raw?: string;
}

export type Action =
	| SetAction
	| AudioAction
	| SignalAction
	| DialogAction
	| TimerAction
	| TimerStopAction
	| IfAction
	| DelayAction
	| ProgressAction
	| BackAction
	| MusicAction
	| NetAction
	| PersonalAction
	| GotoAction
	| QrAction
	| ReplaceAction
	| ScreenMusicAction
	| RecordAction
	| GotAction
	| MarkAction
	| SheetAction
	| AgainAction
	| SayAction
	| CascadeAction
	| AfterVideoAction
	| CodeAction;
export type ActionType = Action['type'];

/* ----- Разбор действий ----- */

const name = '([A-Za-z_]\\w*)';
const setRe = new RegExp(`^<<set\\s+\\$${name}\\s+(to|=|\\+=|-=)\\s+([^]*?)\\s*>>$`);

function parseSet(piece: string): SetAction | undefined {
	const m = setRe.exec(piece);

	if (!m) {
		return undefined;
	}

	const [, n, op, rest] = m;
	const toggle = new RegExp(`^(?:!\\s*|not\\s+)\\$${n}$`).exec(rest);

	if ((op === 'to' || op === '=') && toggle) {
		return {type: 'set', name: n, op: 'toggle', raw: piece};
	}

	const value = parseLiteral(rest);

	if (value === undefined) {
		return undefined;
	}
	if (op === '+=' || op === '-=') {
		return typeof value === 'number'
			? {type: 'set', name: n, op: op === '+=' ? 'add' : 'sub', value, raw: piece}
			: undefined;
	}
	return {type: 'set', name: n, op: 'to', value, raw: piece};
}

/** Выражение из [[…][выражение]] — то же, что в <<set>>. */
function parseSetter(setter: string): SetAction | undefined {
	const set = parseSet(`<<set ${setter.trim()}>>`);

	return set && {...set, raw: undefined};
}

export function parseWho(selector: string, playlist: boolean): AudioWho {
	if (playlist) {
		return {kind: 'playlist', id: selector};
	}

	const multi = /^:(playing|paused|all)(?::not\(:([^\s:()]+)\))?$/.exec(selector);

	if (multi) {
		return {kind: multi[1] as 'playing' | 'paused' | 'all', ...(multi[2] ? {except: ':' + multi[2]} : {})};
	}
	if (/^:[^\s:()]+$/.test(selector) && !/^:(playing|paused|stopped|all|looped|muted)$/.test(selector)) {
		return {kind: 'group', id: selector};
	}
	// Имя файла в окне «Звуки» — любое, без пробелов, двоеточий и скобок.
	if (/^[^\s:()]*$/.test(selector)) {
		return {kind: 'track', id: selector};
	}
	return {kind: 'other', selector};
}

export function writeWho(who: AudioWho) {
	switch (who.kind) {
		case 'track':
		case 'group':
		case 'playlist':
			return who.id;
		case 'other':
			return who.selector;
		default:
			return `:${who.kind}${who.except ? `:not(${who.except})` : ''}`;
	}
}

function parseAudio(piece: string): AudioAction | undefined {
	const m = /^<<(audio|playlist)\s/.exec(piece);

	if (!m) {
		return undefined;
	}

	const head = scanArgs(piece, m[0].length - 1);

	if (!head || head.end !== piece.length || head.tokens.length < 2) {
		return undefined;
	}

	const selector = plain(head.tokens[0]);

	if (selector === undefined) {
		return undefined;
	}

	const playlist = m[1] === 'playlist';
	const action: AudioAction = {type: 'audio', who: parseWho(selector, playlist), act: '', raw: piece};
	const words = head.tokens.slice(1);
	const num = () => {
		const n = Number(words.shift());

		return isFinite(n) ? n : NaN;
	};
	const setAct = (act: AudioAct) => {
		if (action.act !== '') {
			return false;
		}
		action.act = act;
		return true;
	};

	while (words.length) {
		const word = words.shift()!;
		let ok = true;

		switch (word) {
			case 'play':
			case 'pause':
			case 'stop':
				ok = setAct(word);
				break;
			case 'skip':
				ok = playlist && setAct('skip');
				break;
			case 'fadein':
			case 'fadeout':
				ok = setAct('fade');
				action.level = word === 'fadein' ? 1 : 0;
				break;
			case 'fadeto':
				ok = setAct('fade');
				action.level = num();
				break;
			case 'fadeoverto':
				ok = setAct('fade');
				action.over = num();
				action.level = num();
				break;
			case 'volume':
				action.volume = num();
				break;
			case 'time':
				ok = !playlist;
				action.time = num();
				break;
			case 'loop':
			case 'unloop':
				action.loop = word === 'loop';
				break;
			default:
				ok = false;
		}
		if (!ok || [action.level, action.over, action.volume, action.time].some(v => v !== undefined && isNaN(v))) {
			return undefined;
		}
	}
	return action;
}

/** Окно-сообщение, как в PRCDTEST шаблона: <<script>>Dialog.create(…) … Dialog.open();<</script>>. */
const scriptDialogRe =
	/^<<script>>\s*Dialog\.create\(\s*(["'])((?:\\.|(?!\1).)*)\1\s*\);?\s*Dialog\.(wikiPassage|wiki)\(\s*(["'])((?:\\.|(?!\4).)*)\4\s*\);?\s*Dialog\.open\(\s*\);?\s*<<\/script>>$/;

function unescape(s: string) {
	return s.replace(/\\(.)/g, '$1');
}

function parseDialog(piece: string): DialogAction | undefined {
	const script = scriptDialogRe.exec(piece);

	if (script) {
		const passage = script[3] === 'wikiPassage';

		return {
			type: 'dialog',
			title: unescape(script[2]),
			passage: passage ? unescape(script[5]) : '',
			text: passage ? '' : unescape(script[5]),
			close: '',
			raw: piece
		};
	}
	if (!piece.startsWith('<<sg-open')) {
		return undefined;
	}

	const head = scanArgs(piece, '<<sg-open'.length);
	const close = head && findClose(piece, 'sg-open', head.end);

	if (!head || !close || close.end !== piece.length) {
		return undefined;
	}

	const tokens = head.tokens.slice();
	const result: DialogAction = {type: 'dialog', title: '', passage: '', text: '', close: '', raw: piece};

	if (tokens.length && !['passage', 'close', 'seconds', 'ok'].includes(tokens[0])) {
		const title = plain(tokens.shift());

		if (title === undefined) {
			return undefined;
		}
		result.title = title;
	}
	while (tokens.length) {
		const word = tokens.shift()!;
		const value = tokens.shift();

		if (value === undefined) {
			return undefined;
		}
		if (word === 'passage' || word === 'ok') {
			const v = plain(value);

			if (v === undefined) {
				return undefined;
			}
			result[word] = v;
		} else if (word === 'close' && (value === 'ok' || value === 'time')) {
			result.close = value;
		} else if (word === 'seconds' && isFinite(Number(value))) {
			result.seconds = Number(value);
		} else {
			return undefined;
		}
	}
	result.text = piece
		.slice(head.end, close.at)
		.replace(/^[ \t]*\n/, '')
		.replace(/\n\s*$/, '');
	return result;
}

function parseTimer(piece: string): TimerAction | TimerStopAction | undefined {
	const stop = /^<<sg-timer-stop\s+(["'][^]*["'])\s*>>$/.exec(piece);

	if (stop) {
		const n = plain(stop[1]);

		return n === undefined ? undefined : {type: 'stop', name: n, raw: piece};
	}

	const blocks = findBlocks(piece);
	const block = blocks[0];

	if (
		blocks.length !== 1 ||
		block.type !== 'timer' ||
		block.from !== 0 ||
		block.to !== piece.length ||
		block.values.start === 'running'
	) {
		return undefined;
	}
	return {type: 'timer', values: block.values, extra: block.extra, raw: piece};
}

function parseSignal(piece: string): SignalAction | undefined {
	if (!/^<<sg-sound\s/.test(piece)) {
		return undefined;
	}

	const head = scanArgs(piece, '<<sg-sound'.length);
	const src = head && plain(head.tokens[0]);

	if (!head || head.end !== piece.length || src === undefined) {
		return undefined;
	}

	const result: SignalAction = {type: 'signal', src, volume: 100, keep: false, raw: piece};
	const words = head.tokens.slice(1);

	while (words.length) {
		const word = words.shift();

		if (word === 'keep') {
			result.keep = true;
		} else if (word === 'volume' && words.length && isFinite(Number(words[0]))) {
			result.volume = Number(words.shift());
		} else if (word === 'duck' && words.length && plain(words[0]) !== undefined) {
			result.duck = plain(words.shift()!);
		} else if (word === 'to' && words.length && isFinite(Number(words[0]))) {
			result.duckTo = Number(words.shift());
		} else {
			return undefined;
		}
	}
	return result;
}

function parseIf(piece: string): IfAction | undefined {
	if (!/^<<if\s/.test(piece)) {
		return undefined;
	}

	const cond = findConditions(piece).find(c => c.from === 0);

	if (!cond || cond.to !== piece.length) {
		return undefined;
	}

	const end = piece.length - '<</if>>'.length;

	return {
		type: 'if',
		expr: cond.expr,
		then: splitBody(piece.slice(cond.contentFrom, cond.contentTo)).map(parseAction),
		...(cond.elseContentFrom !== undefined
			? {else: splitBody(piece.slice(cond.elseContentFrom, end)).map(parseAction)}
			: {}),
		multiline: piece.includes('\n'),
		raw: piece
	};
}

/** Время <<timed>> в секундах: 8s, 1.5s, 500ms; undefined — не понять. */
export function timeSeconds(word: string) {
	const m = /^(\d+(?:\.\d+)?|\.\d+)(ms|s)$/i.exec(word);

	return m ? Number(m[1]) / (m[2].toLowerCase() === 'ms' ? 1000 : 1) : undefined;
}

function parseDelay(piece: string): DelayAction | undefined {
	if (!/^<<timed\s/.test(piece)) {
		return undefined;
	}

	const head = scanArgs(piece, '<<timed'.length);
	const close = head && findClose(piece, 'timed', head.end);
	const seconds = head && head.tokens.length === 1 ? timeSeconds(head.tokens[0]) : undefined;

	if (!head || !close || close.end !== piece.length || seconds === undefined) {
		return undefined;
	}

	const pieces = splitBody(piece.slice(head.end, close.at));

	// <<next>> — цепочка «через N, потом через M» — пока строкой «Код».
	if (pieces.some(p => /^<<next[\s>]/.test(p))) {
		return undefined;
	}
	return {type: 'delay', seconds, actions: pieces.map(parseAction), multiline: piece.includes('\n'), raw: piece};
}

const personalRe = /^<<sg-personal-(add|set)\s+("[^"]*"|'[^']*')\s+([^\s>]+|"(?:\\.|[^"\\])*")(?:\s+("[^"]*"|'[^']*'))?\s*>>$/;

function parsePersonal(piece: string): PersonalAction | undefined {
	const m = personalRe.exec(piece);

	if (!m) {
		return undefined;
	}

	const nameV = parseLiteral(m[2]);
	const value = parseLiteral(m[3]);
	const who = m[4] === undefined ? '' : parseLiteral(m[4]);

	if (typeof nameV !== 'string' || !/^\$?[A-Za-z_]\w*$/.test(nameV) || value === undefined || typeof who !== 'string') {
		return undefined;
	}
	if (m[1] === 'add' && typeof value !== 'number') {
		return undefined;
	}
	return {type: 'personal', name: nameV.replace(/^\$/, ''), op: m[1] as 'add' | 'set', value, who: who.trim(), raw: piece};
}

export function writePersonalAction(action: PersonalAction) {
	const value = action.op === 'add' ? String(Number(action.value) || 0) : literal(action.value);
	const who = action.who.trim();

	return `<<sg-personal-${action.op} ${arg(action.name)} ${value}${who ? ` ${arg(who)}` : ''}>>`;
}

function parseProgress(piece: string): ProgressAction | undefined {
	const m = /^<<sg-progress(?:\s+(-?\d+(?:\.\d+)?))?\s*>>$/.exec(piece);

	return m ? {type: 'progress', amount: m[1] === undefined ? 1 : Number(m[1]), raw: piece} : undefined;
}

function parseMusic(piece: string): MusicAction | undefined {
	if (!/^<<sg-mus\s/.test(piece)) {
		return undefined;
	}

	const head = scanArgs(piece, '<<sg-mus'.length);

	if (!head || head.end !== piece.length) {
		return undefined;
	}

	const [a, b, c] = head.tokens.map(t => plain(t) ?? t);
	const base = {type: 'music' as const, target: '', amount: 0, raw: piece};

	if (a === 'play' && (b === 'track' || b === 'folder') && c !== undefined && head.tokens.length === 3) {
		return {...base, op: b, target: c};
	}
	if (a === 'play' && b === 'section' && (c === 'ambient' || c === 'radio') && head.tokens.length === 3) {
		return {...base, op: 'section', target: c};
	}
	if (a === 'toggle' && (b === 'ambient' || b === 'radio') && head.tokens.length === 2) {
		return {...base, op: 'toggle', target: b};
	}
	if ((a === 'pause' || a === 'resume' || a === 'stop' || a === 'next') && head.tokens.length === 1) {
		return {...base, op: a};
	}
	if (a === 'volume' && head.tokens.length === 2 && /^[+-]?\d+$/.test(b)) {
		const n = Number(b);

		return {...base, op: b.startsWith('+') ? 'louder' : b.startsWith('-') ? 'quieter' : 'volume', amount: Math.abs(n)};
	}
	if (a === 'auto' && head.tokens.length === 2 && (b === 'on' || b === 'off' || b === 'toggle')) {
		return {...base, op: 'auto', amount: b === 'on' ? 1 : b === 'off' ? 0 : -1};
	}
	return undefined;
}

function parseNet(piece: string): NetAction | undefined {
	if (!/^<<sg-net\s/.test(piece)) {
		return undefined;
	}

	const head = scanArgs(piece, '<<sg-net'.length);

	if (!head || head.end !== piece.length || !head.tokens.length) {
		return undefined;
	}

	const tokens = head.tokens.slice();
	let to = '';
	const at = tokens.indexOf('to');

	if (at !== -1) {
		if (at !== tokens.length - 2) {
			return undefined;
		}

		const who = tokens[at + 1];

		to = who === 'self' ? 'self' : who === 'all' ? '' : plain(who) ?? '';
		if (who !== 'self' && who !== 'all' && plain(who) === undefined) {
			return undefined;
		}
		tokens.splice(at, 2);
	}

	const [op, ...rest] = tokens;
	const text = (t: string | undefined) => (t === undefined ? '' : plain(t));
	const base = {type: 'net' as const, to, raw: piece};
	const a = text(rest[0]);
	const b = text(rest[1]);
	let ticker = false;
	let repeat: number | undefined;

	// Сессия 40 (Т31-5 А): у уведомления — ticker и repeat N после текста.
	if (op === 'notify' && rest.length > 2) {
		const extra = rest.splice(2);

		for (let i = 0; i < extra.length; i++) {
			if (extra[i] === 'ticker' && !ticker) {
				ticker = true;
			} else if (extra[i] === 'repeat' && repeat === undefined && /^\d+$/.test(extra[i + 1] ?? '')) {
				repeat = Number(extra[++i]);
			} else {
				return undefined;
			}
		}
		if (!ticker && repeat !== undefined) {
			return undefined;
		}
	}
	if (op === 'ask') {
		const ends = {yes: '', no: ''};

		for (let i = 2; i < rest.length; i += 2) {
			const value = text(rest[i + 1]);

			if ((rest[i] !== 'yes' && rest[i] !== 'no') || rest[i + 1] === undefined || value === undefined) {
				return undefined;
			}
			ends[rest[i] as 'yes' | 'no'] = value;
		}
		return rest.length < 2 || a === undefined || b === undefined ? undefined : {...base, op, a, b, ...ends};
	}
	if (op === 'light') {
		if (rest[0] === 'auto' && rest.length === 1) {
			return {...base, op, a: '', b: 'auto'};
		}
		return a === undefined || !/^(flash|on|off|scene)$/.test(rest[1] ?? '') || rest.length > (rest[1] === 'flash' ? 3 : 2) || (rest.length === 3 && !/^\d+$/.test(rest[2]))
			? undefined
			: {...base, op, a, b: rest[1], ...(rest[2] ? {sec: Number(rest[2])} : {})};
	}
	if (rest.length > 2) {
		return undefined;
	}
	switch (op) {
		case 'notify':
			return a === undefined || b === undefined
				? undefined
				: {...base, op, a, b, ...(ticker ? {ticker} : {}), ...(repeat !== undefined ? {repeat} : {})};
		case 'open':
		case 'alarm':
			if (op === 'alarm' && rest[0] === 'off' && rest.length === 1) {
				return {...base, op: 'alarmoff', a: '', b: ''};
			}
			return a === undefined || b === undefined ? undefined : {...base, op, a, b};
		case 'event':
			return rest.length === 2 && rest[1] === 'once' && a !== undefined
				? {...base, op, a, b: '', once: true}
				: rest.length > 1 || a === undefined
				? undefined
				: {...base, op, a, b: ''};
		case 'glitch':
		case 'fix':
			return rest.length > 1 || a === undefined ? undefined : {...base, op, a, b: ''};
		case 'chapter':
			return rest.length === 1 && /^\d+$/.test(rest[0]) ? {...base, op, a: rest[0], b: ''} : undefined;
		case 'countdown':
			if (rest[0] === 'off' && rest.length === 1) {
				return {...base, op: 'countdownoff', a: '', b: ''};
			}
			return /^\d+$/.test(rest[0] ?? '') && b !== undefined ? {...base, op, a: rest[0], b} : undefined;
		case 'censor':
			return rest.length === 1 && /^(on|off|\d+)$/.test(rest[0]) ? {...base, op, a: rest[0], b: ''} : undefined;
		case 'lock':
			return /^(on|off)$/.test(rest[0] ?? '') && (rest.length === 1 || (rest.length === 2 && rest[1] === 'ask'))
				? {...base, op, a: rest[0], b: rest[1] ?? ''}
				: undefined;
		case 'final':
			return (rest.length === 1 && /^(wait|off|after)$/.test(rest[0])) || (rest.length === 2 && rest[0] === 'after' && /^(?:[0-3]|vote)$/.test(rest[1]))
				? {...base, op, a: rest[0], b: rest[1] ?? ''}
				: undefined;
		case 'letterback':
			return rest.length ? undefined : {...base, op, a: '', b: ''};
		case 'room':
			return rest.length === 2 && a !== undefined && netRoomStates.includes(rest[1]) ? {...base, op, a, b: rest[1]} : undefined;
		case 'module':
			return rest.length === 2 && a !== undefined && netModuleStates.includes(rest[1]) ? {...base, op, a, b: rest[1]} : undefined;
		default:
			return undefined;
	}
}

export function writeNetAction(action: NetAction) {
	const q = (v: string) => arg(v);
	const n = (v: string, fallback: number) => String(Math.max(1, Math.round(Number(v) || fallback)));
	const to = netPersonal.includes(action.op) && action.to.trim() ? (action.to.trim() === 'self' ? ' to self' : ` to ${q(action.to.trim())}`) : '';

	switch (action.op) {
		case 'notify':
			return (
				`<<sg-net notify ${q(action.a)} ${q(action.b)}` +
				(action.ticker ? ' ticker' + (action.repeat !== undefined ? ` repeat ${Math.max(0, Math.round(action.repeat))}` : '') : '') +
				`${to}>>`
			);
		case 'open':
			return `<<sg-net ${action.op} ${q(action.a)} ${q(action.b)}${to}>>`;
		case 'alarm':
			return `<<sg-net alarm ${q(action.a)} ${q(action.b)}>>`;
		case 'alarmoff':
			return '<<sg-net alarm off>>';
		case 'chapter':
			return `<<sg-net chapter ${n(action.a, 1)}>>`;
		case 'countdown':
			return `<<sg-net countdown ${n(action.a, 60)} ${q(action.b)}>>`;
		case 'countdownoff':
			return '<<sg-net countdown off>>';
		case 'censor':
			return `<<sg-net censor ${/^(on|off)$/.test(action.a) ? action.a : n(action.a, 60)}>>`;
		case 'lock':
			return `<<sg-net lock ${action.a === 'off' ? 'off' : 'on'}${action.b === 'ask' ? ' ask' : ''}>>`;
		case 'final':
			return `<<sg-net final ${/^(after|off)$/.test(action.a) ? action.a : 'wait'}${action.a === 'after' && /^(?:[1-3]|vote)$/.test(action.b) ? ` ${action.b}` : ''}>>`;
		case 'letterback':
			return '<<sg-net letterback>>';
		case 'light':
			return action.b === 'auto' ? '<<sg-net light auto>>' : `<<sg-net light ${q(action.a)} ${/^(on|off|scene)$/.test(action.b) ? action.b : `flash${action.sec ? ` ${Math.round(action.sec)}` : ''}`}>>`;
		case 'room':
			return `<<sg-net room ${q(action.a)} ${netRoomStates.includes(action.b) ? action.b : 'open'}>>`;
		case 'ask':
			return `<<sg-net ask ${q(action.a)} ${q(action.b)}${action.yes?.trim() ? ` yes ${q(action.yes)}` : ''}${action.no?.trim() ? ` no ${q(action.no)}` : ''}${to}>>`;
		case 'module':
			return `<<sg-net module ${q(action.a)} ${netModuleStates.includes(action.b) ? action.b : 'on'}${to}>>`;
		case 'event':
			return `<<sg-net event ${q(action.a)}${action.once ? ' once' : ''}>>`;
		default:
			return `<<sg-net ${action.op} ${q(action.a)}${to}>>`;
	}
}

const quoted = `("(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*')`;
const gotoRe = new RegExp(`^<<goto\\s+${quoted}\\s*>>$`);
const qrRe = new RegExp(`^<<run\\s+setup\\.signaly\\.qrShow\\(\\s*${quoted}\\s*(?:,\\s*${quoted}\\s*(?:,\\s*(\\d+(?:\\.\\d+)?)\\s*)?)?\\)\\s*>>$`);
const replaceRe = /^<<replace\s+(?:"#([\w-]+)"|'#([\w-]+)')\s*>>([^]*)<<\/replace>>$/;

/** Конструктор-01: переход, QR-код, замена текста на месте, музыка экрана. */
function parseScreen(piece: string): Action | undefined {
	const go = gotoRe.exec(piece);

	if (go) {
		return {type: 'goto', passage: String(parseLiteral(go[1]) ?? ''), raw: piece};
	}

	const qr = qrRe.exec(piece);

	if (qr) {
		return {
			type: 'qr',
			code: String(parseLiteral(qr[1]) ?? ''),
			title: qr[2] === undefined ? '' : String(parseLiteral(qr[2]) ?? ''),
			seconds: qr[3] === undefined ? 30 : Number(qr[3]),
			raw: piece
		};
	}

	const place = replaceRe.exec(piece);

	if (place && !/<<\/?replace[\s>]/.test(place[3])) {
		return {type: 'replace', place: place[1] ?? place[2], text: place[3], raw: piece};
	}
	if (/^<<sg-screen-music[\s>]/.test(piece)) {
		const head = findScreenMusic(piece);

		if (head && head.extra.length === 0 && head.from === 0 && head.to === piece.length) {
			return {
				type: 'screenmusic',
				music: {delay: head.delay, now: head.now, fade: head.fade, play: head.play, target: head.target, after: head.after, rise: head.rise, extra: []},
				raw: piece
			};
		}
	}
	return undefined;
}

/** Слова команды: сначала имена в кавычках, потом слово — значение и флаги; лишнее — не наше. */
function wordArgs(piece: string, macro: string, names: number, keys: string[], flags: string[]) {
	if (!new RegExp(`^<<${macro}\\s`).test(piece)) {
		return undefined;
	}

	const head = scanArgs(piece, macro.length + 2);

	if (!head || head.end !== piece.length || head.tokens.length < names) {
		return undefined;
	}

	const values = head.tokens.slice(0, names).map(t => plain(t));
	const rest = head.tokens.slice(names);
	const found: Record<string, string | true> = {};

	while (rest.length) {
		const word = rest.shift()!;

		if (word in found) {
			return undefined;
		}
		if (flags.includes(word)) {
			found[word] = true;
		} else {
			const value = keys.includes(word) && rest.length ? plain(rest.shift()!) : undefined;

			if (value === undefined) {
				return undefined;
			}
			found[word] = value;
		}
	}
	return values.some(v => v === undefined) ? undefined : {values: values as string[], found};
}

/** Конструктор-02: запись на терминале, «как будто пришло», отметка в списке, «после видео». */
function parseDetail(piece: string): Action | undefined {
	const rec = wordArgs(piece, 'sg-record', 1, ['from'], ['off']);

	if (rec) {
		return {type: 'record', id: rec.values[0], from: String(rec.found.from ?? ''), ...(rec.found.off ? {off: true} : {}), raw: piece};
	}

	const got = wordArgs(piece, 'sg-got', 1, ['who'], ['send']);

	if (got) {
		return {type: 'got', event: got.values[0], who: String(got.found.who ?? ''), send: !!got.found.send, raw: piece};
	}

	const mark = wordArgs(piece, 'sg-mark', 2, [], ['off']);

	if (mark) {
		return {type: 'mark', list: mark.values[0], item: mark.values[1], ...(mark.found.off ? {off: true} : {}), raw: piece};
	}

	if (/^<<sg-sheet\s/.test(piece)) {
		const head = scanArgs(piece, '<<sg-sheet'.length);
		const ids = head && head.end === piece.length ? head.tokens.map(t => (/^["']/.test(t) ? plain(t) : undefined)) : [];

		return ids.length && ids.every(id => id !== undefined) ? {type: 'sheet', ids: ids as string[], raw: piece} : undefined;
	}

	const again = wordArgs(piece, 'sg-decision-again', 1, [], []);

	if (again) {
		return {type: 'again', passage: again.values[0], raw: piece};
	}

	if (/^<<run\s+setup\.signaly\.cascadeStart\(\s*\);?\s*>>$/.test(piece)) {
		return {type: 'cascade', raw: piece};
	}

	const say = wordArgs(piece, 'sg-say', 1, [], []);

	if (say) {
		return {type: 'say', name: say.values[0], raw: piece};
	}

	const after = wordArgs(piece, 'sg-after-video', 1, ['event'], []);

	return after && {type: 'aftervideo', passage: after.values[0], event: String(after.found.event ?? ''), raw: piece};
}

/** Списки отметок и их строки, как они записаны в действиях «Отметить в списке» и в условиях. */
export function markLists(texts: string[]) {
	const lists = new Map<string, Set<string>>();
	const re = /<<sg-mark\s+("(?:\\.|[^"\\])*")\s+("(?:\\.|[^"\\])*")|setup\.marked\(\s*("(?:\\.|[^"\\])*")/g;

	texts.forEach(text => {
		for (const m of text.matchAll(re)) {
			const list = String(parseLiteral(m[1] ?? m[3]) ?? '');
			const items = lists.get(list) ?? new Set<string>();

			if (m[2]) {
				items.add(String(parseLiteral(m[2]) ?? ''));
			}
			lists.set(list, items);
		}
	});
	lists.delete('');
	return [...lists].map(([list, items]) => ({items: [...items].filter(Boolean), list}));
}

/** Одна команда (или кусок кода) внутри ссылки → действие. */
export function parseAction(piece: string): Action {
	return (
		parseSet(piece) ??
		parseAudio(piece) ??
		parseSignal(piece) ??
		parseDialog(piece) ??
		parseTimer(piece) ??
		parseIf(piece) ??
		parseDelay(piece) ??
		parseProgress(piece) ??
		parseMusic(piece) ??
		parseNet(piece) ??
		parsePersonal(piece) ??
		parseScreen(piece) ??
		parseDetail(piece) ??
		(/^<<sg-back\s*>>$/.test(piece) ? {type: 'back', raw: piece} : undefined) ?? {type: 'code', code: piece, raw: piece}
	);
}

/** Список действий в тексте: по одному на строке или подряд. */
export function writeActions(actions: Action[], multiline: boolean) {
	const list = actions.map(writeAction);

	if (multiline || list.length > 1) {
		return list.length ? `\n${list.join('\n')}\n` : '\n';
	}
	return list.join('');
}

/** Куски тела ссылки: команды (парные — вместе с закрывающей) и прочий текст. */
export function splitBody(body: string): string[] {
	const pieces: string[] = [];
	let i = 0;

	while (i < body.length) {
		if (/\s/.test(body[i])) {
			i++;
			continue;
		}

		const start = i;

		if (body.startsWith('/*', i)) {
			const end = body.indexOf('*/', i + 2);

			i = end === -1 ? body.length : end + 2;
		} else if (body.startsWith('<!--', i)) {
			const end = body.indexOf('-->', i + 4);

			i = end === -1 ? body.length : end + 3;
		} else {
			const macro = /^<<([A-Za-z][\w-]*|=|-)/.exec(body.slice(i));
			const head = macro && scanArgs(body, i + macro[0].length);

			if (macro && head) {
				const close = findClose(body, macro[1].replace(/[-=]/g, '\\$&'), head.end);

				i = close ? close.end : head.end;
			} else {
				// Обычный текст — до следующей команды.
				const next = ['<<', '/*', '<!--']
					.map(m => body.indexOf(m, i + 1))
					.filter(n => n !== -1);

				i = next.length ? Math.min(...next) : body.length;
				while (i > start && /\s/.test(body[i - 1])) {
					i--;
				}
			}
		}
		pieces.push(body.slice(start, i));
	}
	return pieces;
}

/* ----- Запись действий ----- */

function percent(level: number) {
	return Number(level.toFixed(4));
}

export function writeAction(action: Action): string {
	if (action.raw !== undefined) {
		return action.raw;
	}
	switch (action.type) {
		case 'set': {
			const v = `$${action.name}`;

			if (action.op === 'toggle') {
				return `<<set ${v} to !${v}>>`;
			}
			if (action.op === 'add' || action.op === 'sub') {
				return `<<set ${v} ${action.op === 'add' ? '+=' : '-='} ${Number(action.value) || 0}>>`;
			}
			return `<<set ${v} to ${literal(action.value ?? 0)}>>`;
		}
		case 'audio': {
			const playlist = action.who.kind === 'playlist';
			const words = [arg(writeWho(action.who))];

			if (action.volume !== undefined) {
				words.push('volume', String(percent(action.volume)));
			}
			if (action.time !== undefined && !playlist) {
				words.push('time', String(action.time));
			}
			if (action.loop !== undefined) {
				words.push(action.loop ? 'loop' : 'unloop');
			}
			if (action.act === 'fade') {
				const level = String(percent(action.level ?? 1));

				words.push(...(action.over !== undefined ? ['fadeoverto', String(action.over), level] : ['fadeto', level]));
			} else if (action.act !== '' && (action.act !== 'skip' || playlist)) {
				words.push(action.act);
			}
			return `<<${playlist ? 'playlist' : 'audio'} ${words.join(' ')}>>`;
		}
		case 'dialog': {
			const words = [arg(action.title)];

			if (action.passage) {
				words.push('passage', arg(action.passage));
			}
			if (action.close) {
				words.push('close', action.close);
			}
			if (action.close === 'ok' && action.ok) {
				words.push('ok', arg(action.ok));
			}
			if (action.close === 'time' && action.seconds !== undefined) {
				words.push('seconds', String(action.seconds));
			}
			return `<<sg-open ${words.join(' ')}>>${action.passage ? '' : action.text}<</sg-open>>`;
		}
		case 'timer':
			return writeBlockHead('timer', {...action.values, start: undefined, hidden: true}, action.extra);
		case 'stop':
			return `<<sg-timer-stop ${arg(action.name)}>>`;
		case 'signal':
			return (
				`<<sg-sound ${arg(action.src)} volume ${Number(action.volume.toFixed(1))}${action.keep ? ' keep' : ''}` +
				(action.duck ? ` duck ${arg(action.duck)} to ${Number((action.duckTo ?? 30).toFixed(1))}` : '') +
				'>>'
			);
		case 'if': {
			const multiline =
				action.multiline || action.then.length > 1 || (action.else !== undefined && action.else.length > 1);

			return (
				`<<if ${action.expr.trim()}>>${writeActions(action.then, multiline)}` +
				(action.else !== undefined ? `<<else>>${writeActions(action.else, multiline)}` : '') +
				'<</if>>'
			);
		}
		case 'delay':
			return `<<timed ${Number(action.seconds.toFixed(3))}s>>${writeActions(action.actions, action.multiline)}<</timed>>`;
		case 'progress':
			return `<<sg-progress ${Number(action.amount) || 0}>>`;
		case 'back':
			return '<<sg-back>>';
		case 'music':
			return writeMusicAction(action);
		case 'net':
			return writeNetAction(action);
		case 'personal':
			return writePersonalAction(action);
		case 'goto':
			return `<<goto ${literal(action.passage)}>>`;
		case 'qr':
			return `<<run setup.signaly.qrShow(${literal(action.code)}, ${literal(action.title)}, ${Math.max(1, Math.round(action.seconds) || 30)})>>`;
		case 'replace':
			return `<<replace "#${action.place.replace(/[^\w-]/g, '')}">>${action.text}<</replace>>`;
		case 'screenmusic':
			return writeScreenMusic(action.music);
		case 'record':
			return `<<sg-record ${arg(action.id)}${action.from.trim() ? ` from ${arg(action.from.trim())}` : ''}${action.off ? ' off' : ''}>>`;
		case 'got':
			return `<<sg-got ${arg(action.event)}${action.who.trim() ? ` who ${arg(action.who.trim())}` : ''}${action.send ? ' send' : ''}>>`;
		case 'mark':
			return `<<sg-mark ${arg(action.list)} ${arg(action.item)}${action.off ? ' off' : ''}>>`;
		case 'sheet':
			return `<<sg-sheet ${(action.ids.length ? action.ids : ['']).map(arg).join(' ')}>>`;
		case 'again':
			return `<<sg-decision-again ${arg(action.passage)}>>`;
		case 'cascade':
			return '<<run setup.signaly.cascadeStart()>>';
		case 'say':
			return `<<sg-say ${arg(action.name)}>>`;
		case 'aftervideo':
			return `<<sg-after-video ${arg(action.passage)}${action.event.trim() ? ` event ${arg(action.event.trim())}` : ''}>>`;
		default:
			return action.code;
	}
}

export function writeMusicAction(action: MusicAction) {
	const n = Math.max(0, Math.min(99, Math.round(Number(action.amount) || 0)));

	switch (action.op) {
		case 'track':
		case 'folder':
			return `<<sg-mus play ${action.op} ${arg(action.target)}>>`;
		case 'toggle':
			return `<<sg-mus toggle ${action.target === 'radio' ? 'radio' : 'ambient'}>>`;
		case 'section':
			return `<<sg-mus play section ${action.target === 'radio' ? 'radio' : 'ambient'}>>`;
		case 'volume':
			return `<<sg-mus volume ${n}>>`;
		case 'louder':
			return `<<sg-mus volume +${n}>>`;
		case 'quieter':
			return `<<sg-mus volume -${n}>>`;
		case 'auto':
			return `<<sg-mus auto ${action.amount === 1 ? 'on' : action.amount === 0 ? 'off' : 'toggle'}>>`;
		default:
			return `<<sg-mus ${action.op}>>`;
	}
}

/** Выражение для [[…][…]]; undefined — действие так не записать. */
function writeSetter(action: Action) {
	if (action.type !== 'set') {
		return undefined;
	}
	if (action.raw !== undefined) {
		const m = /^<<set\s+([^]*?)\s*>>$/.exec(action.raw);

		return m ? m[1] : undefined;
	}
	return writeAction(action).slice('<<set '.length, -2);
}

/* ----- Ссылки и кнопки ----- */

export interface LinkItem {
	/** Где ссылка в тексте (целиком, с закрывающей командой). */
	from: number;
	to: number;
	/** Записана разметкой [[…]]. */
	markup: boolean;
	form: 'link' | 'button';
	/** Надпись; undefined — задана кодом (переменной, картинкой). */
	label?: string;
	/** Экран после действий; '' — остаться. */
	passage: string;
	/** Голова записана кодом, который форма не меняет (надпись и экран не правятся). */
	headCode?: string;
	actions: Action[];
	/** Действия — каждое на своей строке. */
	multiline: boolean;
	/** Где начинаются действия (для щелчка по ссылке в тексте). */
	bodyFrom?: number;
	/** Разметка была без «|» ([[Экран]]). */
	samePassage?: boolean;
	/** Как было написано: без правок ссылка записывается дословно. */
	source?: {
		raw: string;
		head: string;
		body: string;
		pieces: string[];
		form: 'link' | 'button';
		label?: string;
		passage: string;
		/** Старый блок «Окно-сообщение» <<sg-dialog>> (порция 2, ответ 1А). */
		dialog?: boolean;
	};
}

const linkRe = /<<(link|button)(?=[\s>])/g;

function parseMacroLink(text: string, match: RegExpExecArray): LinkItem | undefined {
	const form = match[1] as 'link' | 'button';
	const head = scanArgs(text, match.index + match[0].length);

	if (!head) {
		return undefined;
	}

	const close = findClose(text, form, head.end);

	if (!close) {
		return undefined;
	}

	const body = text.slice(head.end, close.at);
	const pieces = splitBody(body);
	const item: LinkItem = {
		from: match.index,
		to: close.end,
		markup: false,
		form,
		passage: '',
		actions: pieces.map(parseAction),
		multiline: body.includes('\n'),
		bodyFrom: head.end
	};
	const tokens = head.tokens;
	const label = plain(tokens[0]);
	const passage = tokens.length > 1 ? plain(tokens[1]) : '';

	if (tokens.length >= 1 && tokens.length <= 2 && label !== undefined && passage !== undefined) {
		item.label = label;
		item.passage = passage;
	} else if (tokens.length === 1 && tokens[0].startsWith('[[')) {
		// <<link [[Надпись|Экран]]>>
		const markup = parseMarkup(tokens[0], 0);

		if (markup && markup.setters.length === 0 && markup.end === tokens[0].length) {
			item.label = markup.label;
			item.passage = markup.passage;
		} else {
			item.headCode = text.slice(match.index, head.end);
		}
	} else {
		item.headCode = text.slice(match.index, head.end);
	}
	item.source = {
		raw: text.slice(item.from, item.to),
		head: text.slice(match.index, head.end),
		body,
		pieces,
		form,
		label: item.label,
		passage: item.passage
	};
	return item;
}

/** Все ссылки и кнопки текста (и вложенные). */
export function findLinks(text: string): LinkItem[] {
	const items: LinkItem[] = [];
	let match: RegExpExecArray | null;

	linkRe.lastIndex = 0;
	while ((match = linkRe.exec(text))) {
		const item = parseMacroLink(text, match);

		if (item) {
			items.push(item);
		}
	}

	// Старый блок «Окно-сообщение» (<<sg-dialog>>) — та же ссылка или кнопка
	// с действием «Открыть окно» (порция 2, ответ 1А). Без правок пишется как был.
	for (const block of findBlocks(text)) {
		if (block.type !== 'dialog' || block.extra.length > 0 || items.some(i => block.from >= i.from && block.to <= i.to)) {
			continue;
		}

		const v = block.values;
		const close = v.close === 'ok' || v.close === 'time' ? v.close : '';
		const open: DialogAction = {
			type: 'dialog',
			title: String(v.title ?? ''),
			passage: String(v.passage ?? ''),
			text: v.passage ? '' : (block.content ?? '').trim(),
			close
		};

		if (close === 'ok' && typeof v.ok === 'string') {
			open.ok = v.ok;
		}
		if (close === 'time' && typeof v.seconds === 'number') {
			open.seconds = v.seconds;
		}

		const form = v.button === true ? 'button' : 'link';
		const raw = text.slice(block.from, block.to);
		const label = String(v.label ?? '');

		items.push({
			from: block.from,
			to: block.to,
			markup: false,
			form,
			label,
			passage: '',
			actions: [open],
			multiline: false,
			bodyFrom: block.from + raw.indexOf('>>') + 2,
			source: {raw, head: raw, body: '', pieces: [writeAction(open)], form, label, passage: '', dialog: true}
		});
	}

	const markupRe = /\[\[/g;

	while ((match = markupRe.exec(text))) {
		const at = match.index;

		// [[…]] внутри <<link [[…]]>> — часть головы.
		if (items.some(item => at > item.from && item.bodyFrom !== undefined && at < item.bodyFrom)) {
			continue;
		}

		const parsed = parseMarkup(text, at);

		if (!parsed) {
			continue;
		}

		const setters = parsed.setters.map(parseSetter);
		const raw = text.slice(at, parsed.end);
		const link = raw.slice(2, raw.indexOf(']'));

		items.push({
			from: at,
			to: parsed.end,
			markup: true,
			form: 'link',
			label: parsed.label,
			passage: parsed.passage,
			actions: parsed.setters.map(
				(s, i): Action =>
					setters[i] ? {...setters[i]!, raw: `<<set ${s}>>`} : {type: 'code', code: `<<set ${s}>>`}
			),
			multiline: false,
			samePassage: !/\||->|<-/.test(link),
			source: {
				raw,
				head: raw,
				body: '',
				pieces: parsed.setters.map(s => `<<set ${s}>>`),
				form: 'link',
				label: parsed.label,
				passage: parsed.passage
			}
		});
		markupRe.lastIndex = parsed.end;
	}
	return items.sort((a, b) => a.from - b.from);
}

/** Можно ли записать ссылку разметкой [[…]] (ответ 6А). */
export function fitsMarkup(item: Pick<LinkItem, 'label' | 'passage' | 'actions' | 'form' | 'headCode'>) {
	return (
		item.form === 'link' &&
		item.headCode === undefined &&
		item.label !== undefined &&
		markupSafe(item.label) &&
		markupSafe(item.passage) &&
		item.actions.length <= 1 &&
		item.actions.every(a => writeSetter(a) !== undefined)
	);
}

/** Текст ссылки по её описанию. */
export function writeLink(item: Omit<LinkItem, 'from' | 'to'>) {
	const src = item.source;
	const actions = item.actions.map(writeAction);
	const sameHead =
		src !== undefined && src.form === item.form && src.label === item.label && src.passage === item.passage;
	const sameBody = src !== undefined && actions.length === src.pieces.length && actions.every((a, i) => a === src.pieces[i]);

	if ((item.markup || src?.dialog) && sameHead && sameBody) {
		return src!.raw;
	}
	if (item.markup && fitsMarkup(item)) {
		const link =
			item.label === item.passage && item.samePassage !== false ? item.passage : `${item.label}|${item.passage}`;
		const setter = item.actions.length ? `[${writeSetter(item.actions[0])}]` : '';

		return `[[${link}]${setter}]`;
	}

	const head =
		sameHead && !item.markup && !src!.dialog
			? src!.head
			: item.headCode !== undefined
			? `<<${item.form}${item.headCode.replace(/^<<(?:link|button)/, '')}`
			: `<<${item.form} ${arg(item.label ?? '')}${item.passage ? ` ${arg(item.passage)}` : ''}>>`;
	const multiline = item.multiline || actions.length > 1;
	const body =
		sameBody && !item.markup && !src!.dialog
			? src!.body
			: actions.length === 0
			? ''
			: multiline
			? `\n${actions.join('\n')}\n`
			: actions.join('');

	return `${head}${body}<</${item.form}>>`;
}

/** Заменить ссылку в тексте. */
export function replaceLink(text: string, item: LinkItem, next: Omit<LinkItem, 'from' | 'to'>) {
	return text.slice(0, item.from) + writeLink(next) + text.slice(item.to);
}

/* ----- Новые действия для формы ----- */

export function newAction(type: ActionType, variable?: {name: string; type?: string}): Action {
	switch (type) {
		case 'set':
			return variable?.type === 'bool'
				? {type: 'set', name: variable.name, op: 'toggle'}
				: {type: 'set', name: variable?.name ?? 'x', op: 'to', value: variable?.type === 'text' ? '' : 1};
		case 'audio':
			return {type: 'audio', who: {kind: 'track', id: ''}, act: 'play'};
		case 'dialog':
			return {type: 'dialog', title: '', passage: '', text: '', close: ''};
		case 'timer':
			return {type: 'timer', values: {name: 'Таймер', minutes: 1, seconds: 0}, extra: []};
		case 'stop':
			return {type: 'stop', name: 'Таймер'};
		case 'signal':
			return {type: 'signal', src: '', volume: 100, keep: false};
		case 'if':
			return {type: 'if', expr: `$${variable?.name ?? 'x'}`, then: [], multiline: true};
		case 'delay':
			return {type: 'delay', seconds: 1, actions: [], multiline: false};
		case 'progress':
			return {type: 'progress', amount: 1};
		case 'back':
			return {type: 'back'};
		case 'music':
			return {type: 'music', op: 'toggle', target: 'ambient', amount: 0};
		case 'net':
			return {type: 'net', op: 'notify', a: 'ТЕРМИНАЛ', b: '', to: ''};
		case 'personal':
			return {type: 'personal', name: variable?.name ?? 'hacks', op: 'add', value: 1, who: ''};
		case 'goto':
			return {type: 'goto', passage: ''};
		case 'qr':
			return {type: 'qr', code: '', title: '', seconds: 30};
		case 'replace':
			return {type: 'replace', place: '', text: ''};
		case 'screenmusic':
			return {type: 'screenmusic', music: {...screenMusicDefaults, extra: []}};
		case 'record':
			return {type: 'record', id: '', from: ''};
		case 'got':
			return {type: 'got', event: '', who: '', send: true};
		case 'mark':
			return {type: 'mark', list: '', item: ''};
		case 'sheet':
			return {type: 'sheet', ids: []};
		case 'again':
			return {type: 'again', passage: ''};
		case 'cascade':
			return {type: 'cascade'};
		case 'say':
			return {type: 'say', name: ''};
		case 'aftervideo':
			return {type: 'aftervideo', passage: '', event: ''};
		default:
			return {type: 'code', code: ''};
	}
}

/* ----- Перенос шаблона (ответ 5А) ----- */

/**
 * Окна-сообщения, открытые кодом <<script>>Dialog.create…<</script>> внутри
 * ссылок и кнопок, → действие <<sg-open>>. Поведение то же: заголовок и
 * пассаж или текст, закрытие крестиком.
 */
export function moveScriptDialogs(text: string) {
	const edits: Array<{from: number; to: number; insert: string}> = [];

	for (const link of findLinks(text)) {
		if (link.markup || link.bodyFrom === undefined) {
			continue;
		}

		const body = text.slice(link.bodyFrom, link.to - `<</${link.form}>>`.length);
		let at = 0;

		for (const piece of splitBody(body)) {
			const start = body.indexOf(piece, at);

			at = start + piece.length;
			if (!scriptDialogRe.test(piece)) {
				continue;
			}

			const dialog = parseDialog(piece)!;

			edits.push({
				from: link.bodyFrom + start,
				to: link.bodyFrom + at,
				insert: writeAction({...dialog, raw: undefined})
			});
		}
	}

	// Вложенные ссылки дают одну и ту же правку дважды.
	const unique = edits.filter((e, i) => edits.findIndex(o => o.from === e.from) === i);

	return unique
		.sort((a, b) => b.from - a.from)
		.reduce((result, e) => result.slice(0, e.from) + e.insert + result.slice(e.to), text);
}
