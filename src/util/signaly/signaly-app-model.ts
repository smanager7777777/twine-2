// «Twine СИГНАЛЫ»: данные приложения для форм (сессия 33, этап Т3 — claude/13 раздел 6б;
// решения app/05 П-59, П-61, twine/05 149). Хранение — signaly-app.ts и 11_APP_IN_STORY.md.
//
// Значения по умолчанию и списки (функции, действия, эффекты сбоев) — как в приложении:
// signaly-app, src/common/logic.js (SG.normalize, MODULES, ACTIONS; MIT — перенос в GPL
// разрешён, П-59). Формы показывают значение по умолчанию, а пишут только то, что поменяли.

import {CodeTable, jsonArg} from './signaly-codes';
import {arg, plain} from './signaly-link-form';
import {scanArgs} from './signaly-screen-blocks';
import {sharedVariables} from './signaly-variables';
import {EventHint, eventHints} from './signaly-app-late';
import {lightKeys} from './signaly-app-light';
import {moduleOwners} from './signaly-app-spyhack';
import {headMore, missingStoryVars, withHeadMore} from './signaly-app-story';
import {
	AppGame,
	appBlockTag,
	jsonText,
	appMediaDir,
	blockPassageName,
	readBlock,
	readSettings,
	settingsPassageOf,
	StoryPassage
} from './signaly-app';

/* eslint-disable @typescript-eslint/no-explicit-any */

export const defaultTexts: Record<string, string> = {
	loginTitle: 'ВВЕДИТЕ КОД ДОСТУПА',
	wrongCode: 'КОД НЕ РАСПОЗНАН',
	denied: 'НЕТ ДОСТУПА',
	already: 'ДАННЫЕ УЖЕ ПОЛУЧЕНЫ',
	tooEarly: 'КОД ПОКА НЕ АКТИВЕН',
	opened: 'ДОСТУП ОТКРЫТ',
	chapter: 'ПЕРЕХОД',
	empty: 'РЕСУРС ИСЧЕРПАН',
	mine: 'ВЫ УЖЕ ПОЛУЧИЛИ СВОЮ ДОЛЮ',
	offline: 'НЕТ СВЯЗИ С ЦЕНТРОМ — ПОВТОРИТЕ',
	sign: 'НУЖНА ЕЩЁ ПОДПИСЬ',
	signed: 'ПОДТВЕРЖДЕНО',
	unknown: 'НЕТ ДАННЫХ',
	used: 'ПРИБОР ИСЧЕРПАН',
	broken: 'ПОВРЕЖДЕНО',
	alarm: 'АВАРИЙНЫЙ РЕЖИМ',
	scanFail: 'СКАНЕР НЕ ОТВЕЧАЕТ',
	busy: 'ЭТОТ ПЕРСОНАЖ УЖЕ В СЕТИ',
	noPaste: 'ВСТАВКА НЕДОСТУПНА — НАБЕРИТЕ ВРУЧНУЮ',
	// Терминал-11 (П47–П51; app/05, П-138…П-144): ЗДН, запрос назначающему, выбор, конец дня, особые задания — как DEFAULT_TEXTS.
	inactive: 'КОД ПОКА НЕ АКТИВЕН',
	taskNow: 'ТЕКУЩИЕ',
	taskWait: 'ЖДУТ НАЗНАЧЕНИЯ',
	taskNew: 'НОВОЕ ЗАДАНИЕ',
	taskDone: 'ЗАДАНИЕ ВЫПОЛНЕНО',
	taskReward: 'НАГРАДА',
	taskAsk: 'НАЗНАЧЬТЕ ИСПОЛНИТЕЛЯ',
	taskAskSec: 'НАЗНАЧИТЬ',
	taskAskBtn: 'НАЗНАЧИТЬ',
	taskAskLater: 'СВЕРНУТЬ',
	taskOffline: 'НЕТ СВЯЗИ',
	idleTitle: 'ВСЕ ДЕЛА СДЕЛАНЫ',
	idleText: 'Все ваши задания выполнены. Можно отдохнуть или продолжить работу.',
	offerTitle: 'НОВОЕ ЗАДАНИЕ — ПРИНЯТЬ?',
	offerSec: 'ЖДУТ ОТВЕТА',
	offerYes: 'ПРИНЯТЬ',
	offerNo: 'ОТКАЗАТЬСЯ',
	dayBtn: 'КОНЕЦ ДНЯ',
	dayAsk: 'Перед завершением проверьте, всё ли прочитано.',
	dayHold: 'УДЕРЖИВАЙТЕ КНОПКУ',
	dayWait: 'НЕ ЗАВЕРШИЛИ:',
	dayDone: 'ДЕНЬ ЗАВЕРШЁН',
	// Терминал-12 (П52; app/05, П-146): свободен, но на главу ещё что-то придёт; повторное назначение; отказались все.
	dayRest: 'ОЖИДАЙТЕ',
	taskOrder: 'НАЗНАЧЕНО ПРИКАЗОМ',
	taskAgain: 'ОТКАЗАЛИСЬ ВСЕ',
	// Экспресс Т16 (П53, П54; app/05, П-148, П-149): назначила система, день завершил мастер; ход главы, связь, чат с мастером.
	taskOrderSys: 'НАЗНАЧЕНО АВТОМАТИЧЕСКИ',
	dayForced: 'ВАШ ДЕНЬ ЗАВЕРШЁН',
	pauseLine: 'ДЕНЬ ОКОНЧЕН',
	noLink: 'НЕТ СВЯЗИ С ЦЕНТРОМ',
	lateTitle: 'ДАННЫЕ ОБНОВЛЕНЫ',
	interTopics: 'О ЧЁМ ПОГОВОРИТЬ',
	interBtn: 'ПРОДОЛЖИТЬ',
	interWait: 'ЖДЁМ:',
	rebootTitle: 'ВЫБЕРИТЕ ЦВЕТ',
	extraTitle: 'МАСТЕР ИГРЫ',
	extraHelp: 'НУЖНА ПОМОЩЬ',
	// Экспресс Т18 (П55–П57; app/05, П-150…П-152): предметы, запрос персонажу, отсеки
	notFit: 'НЕ ПОДХОДИТ. ТОЛЬКО ДЛЯ:',
	lookNone: 'НИЧЕГО ОСОБЕННОГО',
	askYes: 'ПОДТВЕРДИТЬ',
	askNo: 'ОТКЛОНИТЬ',
	giveAsk: 'ОТДАТЬ?',
	itemGot: 'ПОЛУЧЕН ПРЕДМЕТ',
	itemOffer: 'ПРЕДЛАГАЮТ ОБМЕН',
	itemNo: 'ОБМЕН ОТКЛОНЁН',
	roomUnknown: 'НИЧЕГО НЕ ИЗВЕСТНО',
	roomLocked: 'ЗАБЛОКИРОВАНО',
	roomOpen: 'ОТКРЫТ ОТСЕК',
	cabinShut: 'ЗАПЕРТО',
	cabinAsk: 'ПРОНИКНУТЬ?',
	sheetBad: 'ДАННЫЕ ПОВРЕЖДЕНЫ',
	// Экспресс Т19 (П58–П60; app/05, П-153…П-155): дозы, шкафчик, «произнесите», особые задания, зависимости
	doseHint: 'Бейдж — свой или другого, ящик',
	doseTake: 'ПРИНЯТЬ?',
	dosePut: 'УБРАТЬ?',
	doseFit: 'бейдж, ящик',
	doseDeny: 'НЕ ДЕЙСТВУЕТ',
	cabList: 'ЛИСТ ВЫДАЧИ',
	cabNone: 'Пока никому.',
	cabLeft: 'Осталось:',
	cabGive: 'ВЫДАТЬ?',
	sayTitle: 'ПРОИЗНЕСИТЕ',
	sayHint: 'Не расслышано. Говорите громче и чётче.',
	sayKbd: 'ВВЕСТИ ТЕКСТОМ',
	perfGo: 'НАЧАТЬ',
	perfScan: 'НАВЕДИТЕ НА',
	perfNoMate: 'Сначала отсканируйте бейдж напарника.',
	perfTurn: 'ВАШ ХОД',
	perfWait: 'ГОВОРИТ НАПАРНИК',
	perfSys: 'Систем',
	perfAcc: 'Товарищей',
	perfDup: 'Этот бейдж уже засчитан.',
	perfCheck: 'ПРОВЕРКА…',
	perfHeard: 'ВАС УСЛЫШАЛИ',
	sloganAsk: 'ПРОИЗНЕСИТЕ ЛОЗУНГ ДНЯ',
	sloganFail: 'ЗАДАНИЕ ПРОВАЛЕНО',
	depClose: 'ЗАКРЫТЬ',
	depOk: 'ПОДТВЕРДИТЬ',
	depThanks: '+{n} СПОКОЙСТВИЯ',
	depSay: 'ВЫСКАЗАТЬ',
	depDone: 'СКАЗАНО',
	depBadge: 'Бейдж',
	examCount: 'Осмотрено',
	// Экспресс Т21 (П61–П63; app/05, П-156, П-157)
	tempNew: 'В инвентаре что-то новое.',
	spyDeny: 'ДОСТУП ЗАПРЕЩЁН',
	fwSync: 'СИНХРОНИЗАЦИЯ…',
	fwLost: 'СОЕДИНЕНИЕ ПОТЕРЯНО',
	lineAsk: 'ГОВОРИТЕ',
	lineOk: 'ВАС СЛЫШАТ',
	lineNo: 'ПОПРОБУЙТЕ ПОЗЖЕ',
	lineDeny: 'ЛИНИЯ НЕДОСТУПНА',
	airNew: 'НОВОЕ В ЭФИРЕ',
	radioEar: 'ПОДКЛЮЧИТЕ НАУШНИК', // В2 (06, 880)
	// Экспресс Т22 (П64–П66; app/05, П-158…П-160)
	restPick: 'Выберите музыку.',
	restStart: 'Запущена рекреация. {n} минут. Не советуем прерывать процесс.',
	restEarly: 'Вы ещё не устали. Попробуйте позже.',
	restEnough: 'На сегодня вы отдыхали достаточно.',
	restLine: 'РЕКРЕАЦИЯ',
	restBusy: 'Данный сотрудник отдыхает. Дать задание?',
	restMate: 'Ваш коллега отдыхает. Попробуйте позже или обратитесь за помощью лично.',
	psyName: 'ТЕСТЫ',
	psyWait: 'ОЖИДАНИЕ…',
	psyHints: 'ВКЛЮЧИТЬ ПОДСКАЗКИ?',
	psyAsked: 'СПРОСИЛ',
	psyStop: 'НЕ ГОВОРИ',
	robNone: 'НИЧЕГО НЕ НАШЛОСЬ',
	alarmAsk: 'ПОДНЯТЬ ТРЕВОГУ?',
	blkTitle: 'УСТРОЙСТВО ЗАБЛОКИРОВАНО',
	blkText: 'ОБРАТИТЕСЬ К КАПИТАНУ',
	blkBoth: 'ОБРАТИТЕСЬ К КАПИТАНУ ИЛИ К ВЛАДЕЛЬЦУ',
	blkOwner: 'ОБРАТИТЕСЬ К ВЛАДЕЛЬЦУ',
	blkCall: 'ПОПРОСИТЬ СНЯТЬ',
	blkOther: 'устройство заблокировано',
	blkMore: 'ПРОДЛИТЬ НАКАЗАНИЕ',
	blkNothing: 'НИЧЕГО',
	blkFree: 'ПОНЯТЬ И ПРОСТИТЬ',
	blkNo: 'НЕ ПРОЩАТЬ',
	blkDebt: 'БУДЕШЬ ДОЛЖЕН',
	blkShame: 'ОБЪЯВИТЬ ВСЕМ',
	debtAsk: 'СТАТЬ ДОЛЖНИКОМ?',
	visitWait: 'ОЖИДАНИЕ ДОСТУПА…',
	visitAsk: 'ДАТЬ ДОСТУП?',
	visitRob: 'ОБЫСКАТЬ КОМНАТУ?',
	bagEmpty: 'ПУСТО',
	bagOpened: 'Кто-то это уже открывал.',
	bagNoise: 'Рядом с вашими вещами кто-то шумит.',
	tripGo: 'НАЧАТЬ ЭКСПЕДИЦИЮ',
	tripReady: 'Готовы',
	tripWrong: 'НЕ ТО МЕСТО',
	tripMore: 'Нужно ещё участников:',
	duelOpp: 'СОПЕРНИК',
	duelFree: 'ВЫ ПРОХОДИТЕ ДАЛЬШЕ',
	duelOut: 'ВЫ ВЫБЫЛИ',
	duelNext: 'ПОБЕДА. ЖДИТЕ СЛЕДУЮЩЕГО',
	duelDraw: 'НИЧЬЯ',
	duelWon: 'ВЫ ВЫИГРАЛИ',
	duelLost: 'ВЫ ПРОИГРАЛИ',
	duelGive: 'ОТДАЙТЕ ПРЕДМЕТ',
	duelTake: 'ВЫ ПОБЕДИЛИ',
	duelGot: 'ПОЛУЧЕНО',
	duelPick: 'ВЫБЕРИТЕ ЦЕЛИ',
	duelFire: 'ОГОНЬ',
	sceneInfo: 'СВЕДЕНИЯ',
	sceneSynth: 'СИНТЕЗАТОР',
	sceneScan: 'СКАНИРОВАТЬ',
	sceneScanHint: 'Наведите камеру на код синтезатора.',
	sceneCut: 'СЦЕНА УДАЛЕНА',
	sceneLeave: 'ВЫЙДИТЕ В ДРУГУЮ КОМНАТУ',
	sceneBack: 'ПЕРЕЗАГРУЗКА ПРОФИЛЯ',
	notSent: 'НЕ ДОСТАВЛЕНО',
	synthGive: 'СКОЛЬКО ОТДАТЬ?',
	ideoReward: 'ОСОБАЯ НАГРАДА',
	thanksTitle: 'БЛАГОДАРНОСТЬ',
	thanksBtn: 'ЗАКРЫТЬ',
	// Экспресс Т25 (П68–П71; app/05, П-163…П-166): планшеты, каскад, разделы ДОК, ознакомительная версия, блокировка
	tabName: 'ПЛАНШЕТ',
	tabBroken: 'ДАННЫЕ ПОВРЕЖДЕНЫ',
	tabNeed: 'Нужен ремонт:',
	tabNobody: 'Восстановление начнётся само. Ожидайте.',
	tabRest: 'ВОССТАНОВЛЕНИЕ ДАННЫХ',
	tabCode: 'ПОКАЗАТЬ КОД',
	tabCodeHint: 'Дайте отсканировать этот код.',
	tabOwn: 'Свой починить нельзя.',
	tabTool: 'РЕМОНТ',
	tabToolHint: 'Наведите на код на чужом экране',
	tabHot: 'Инструмент перегрелся, попробуйте позже.',
	tabFixed: 'Починено.',
	tabAlready: 'Уже починено.',
	tabLimit: 'Больше чинить нельзя.',
	tabOn: 'Включился. Данные восстанавливаются.',
	tabOpen: 'ДАННЫЕ ВОССТАНОВЛЕНЫ',
	tabSay: 'Говорите так, чтобы вас услышало это устройство.',
	tabHear: 'УСТРОЙСТВО СЛУШАЕТ',
	tabHeard: 'УСЛЫШАНО',
	tabSilent: 'Молчит. Попробуйте позже.',
	docIntro: 'ЗАГРУЗ',
	introTitle: 'ЗАКРЫТО',
	introShut: 'ДОСТУПНО ПОСЛЕ НАЧАЛА ИГРЫ',
	lockTitle: 'ИГРА ОКОНЧЕНА',
	lockText: 'Приложение заблокировано.',
	docMine: 'ЛИЧНОЕ',
	postersAll: 'Все плакаты',
	termBusy: 'ТЕРМИНАЛ ЗАНЯТ',
	flowerBusy: 'Сейчас не время.',
	cascNo: 'Эту систему чинит другой сотрудник.',
	cascWhole: 'Система исправна.',
	cascLook: 'ТРЕБУЕТСЯ РЕМОНТ',
	cascEnd: 'РЕМОНТ ПРЕКРАЩЁН',
	// Экспресс Т27 (П72, П73; app/05, П-170, П-171): письмо, финал, пролог
	letterSend: 'ОТПРАВИТЬ',
	letterSure: 'ТОЧНО ОТПРАВИТЬ?',
	letterHold: 'ОТЛОЖИТЬ',
	letterLate: 'Время вышло. Отправьте письмо.',
	letterYour: 'ВАШЕ ПИСЬМО',
	letterBack: 'НЕ ДОСТАВЛЕНО',
	letterBackWhy: 'Почтовый ящик отсутствует.',
	// С3-5: вопрос ассистенту
	asRow: 'спросить — ответит вслух',
	asSend: 'СПРОСИТЬ',
	asHold: 'Вопрос принят. Ответ будет позже.',
	asWait: 'В очереди.',
	asThink: 'Обдумывает.',
	asSay: 'Отвечает вслух.',
	asLate: 'Без ответа.',
	asBusy: 'Сначала дождитесь ответа на прежний вопрос.',
	asSoon: 'Не так часто. Подождите.',
	asOff: 'Молчит.',
	asOwnOne: 'Сейчас: «{задание}». {шаг}|Ваше дело — «{задание}». {шаг}',
	asOwnMany: 'Сейчас у вас: {список}. Начните с первого. {шаг}|Дел — {число}: {список}. Сначала первое. {шаг}',
	asOwnWait: 'Ждёт назначения: {список}.',
	asOwnNone: 'Для вас сейчас ничего нет.',
	asOwnSecret: 'Есть личное поручение. Откройте задания, когда рядом никого.',
	asOwnOpen: 'ОТКРЫТЬ ПЕРЕПИСКУ',
	sayRole: 'НАЗВАНИЕ СВОЕЙ РОЛИ',
	inkAsk: 'КАКИМ ЦВЕТОМ НАПИСАНО СЛОВО НА ЭКРАНЕ?',
	inkOk: 'ВЕРНО',
	inkNo: 'НЕВЕРНО',
	crewYour: 'ВАША ГРУППА',
	finalWait: 'ОЖИДАНИЕ РЕШЕНИЯ',
	finalVote: 'ВАШ ГОЛОС',
	// Экспресс Т28 (П74; app/05, П-172)
	tcamMark: 'КАМЕРА ВКЛЮЧЕНА'
};

/** Терминал-11 (П-142; 06, 925): код бейджа по умолчанию — «ID-» и 5 знаков из id персонажа (то же вычисление, что SG.badgeOf). */
export function badgeOf(id: unknown): string {
	const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
	let x = 7;
	let out = '';

	String(id ?? '')
		.split('')
		.forEach(ch => {
			x = (x * 31 + ch.charCodeAt(0)) >>> 0;
		});
	for (let i = 0; i < 5; i++) {
		x = (x * 1103515245 + 12345) >>> 0;
		out += abc[(x >>> 11) % abc.length];
	}
	return `ID-${out}`;
}

/** Код бейджа персонажа: свой или по умолчанию. */
export const badgeCode = (a: AppGame): string => String(a.badge ?? '').trim() || badgeOf(a.id);

export const defaultChat: AppGame = {
	master: 'Руководитель',
	masterProf: '',
	anon: 'НЕИЗВЕСТНЫЙ',
	noPaste: true,
	delayMax: 60,
	masterContact: false,
	auto: true,
	bossColor: '',
	anonColor: ''
};

/** Сессия 36 (Т4-6 Б): шапка и нижнее меню телефона (как SG.normHeader и MENU_TABS приложения). */
export const defaultHeader: AppGame = {title: '', sub: '', chapter: true, infoTitle: '', items: [], info: [], chapters: []};
export const menuTabs: Array<[string, string]> = [
	['data', 'ДАННЫЕ'],
	['code', 'КОД'],
	['scan', 'СКАНЕР'],
	['chat', 'СВЯЗЬ'],
	['apps', 'ПРИБОРЫ'],
	['photo', 'КАМЕРА'],
	['notes', 'ЗАМЕТКИ']
];

/** Нижнее меню по порядку (заданные — первыми, остальные — по умолчанию). */
export interface MenuRow {
	tab: string;
	label: string;
	hidden: boolean;
	/** Сессия 37 (Т6-5 Б): с главы и кому (id персонажей; пусто — всем). */
	chapter: number;
	who: string[];
	def: string;
}

export function fullMenu(menu: unknown): MenuRow[] {
	const given = (Array.isArray(menu) ? menu : []).filter(m => m && menuTabs.some(t => t[0] === m.tab));
	const out: MenuRow[] = given.map(m => ({
		tab: String(m.tab),
		label: String(m.label ?? ''),
		hidden: !!m.hidden,
		chapter: Number(m.chapter) || 1,
		who: Array.isArray(m.who) ? m.who.map(String) : [],
		def: ''
	}));

	menuTabs.forEach(([tab]) => {
		if (!out.some(m => m.tab === tab)) {
			out.push({tab, label: '', hidden: false, chapter: 1, who: [], def: ''});
		}
	});
	return out.map(m => ({...m, def: menuTabs.find(t => t[0] === m.tab)![1]}));
}

/** Меню без изменений — пустой список (как «Как было» в редакторе приложения). */
export function menuValue(list: Array<{tab: string; label: string; hidden: boolean; chapter?: number; who?: string[]}>) {
	const out = list.map(m => ({tab: m.tab, label: m.label, hidden: m.hidden, chapter: Number(m.chapter) || 1, who: m.who ?? []}));

	return out.every((m, i) => !m.label && !m.hidden && m.chapter === 1 && !m.who.length && m.tab === menuTabs[i][0]) ? [] : out;
}

export const defaultVoice: AppGame = {minConf: 0.6, digits: true, sens: 1, comment: '', unknown: ''};

export const defaultPhoto: AppGame = {
	tint: '#33ff66',
	pixel: 3,
	grain: true,
	scan: true,
	stamp: true,
	stampText: 'КАМЕРА 01',
	mono: true
};

export const defaultTheme: AppGame = {
	bg: '#030803',
	panel: '#071407',
	text: '#33ff66',
	dim: '#1d8a3a',
	accent: '#a8ffbf',
	warn: '#ff4d4d',
	scanlines: true,
	glow: true,
	flicker: false,
	font: 'mono'
};

export const defaultPalette: AppGame[] = [
	{id: 'green', name: 'Зелёный', color: '#33ff66'},
	{id: 'lightgreen', name: 'Светло-зелёный', color: '#9dffb8'},
	{id: 'darkgreen', name: 'Тёмно-зелёный', color: '#22b84e'},
	{id: 'pink', name: 'Розовый', color: '#ff66c4'},
	{id: 'amber', name: 'Янтарный', color: '#ffb43a'},
	{id: 'blue', name: 'Голубой', color: '#4fd2ff'},
	{id: 'violet', name: 'Фиолетовый', color: '#b58cff'},
	{id: 'red', name: 'Красный', color: '#ff5a4a'},
	{id: 'white', name: 'Белый', color: '#dfe9df'}
];

/** Функции приложения у персонажа (MODULES_ON; «Приём сигналов» убран — П-45; Терминал-01 — «Перехват» и «Взлом», П25). */
/** Терминал-05 (П40 — 06, 179, 248): «Голосовой ввод» (dictate) — перед «Голосом», как MODULES приложения. */
export const appModules = ['chat', 'anon', 'delay', 'photo', 'notes', 'spy', 'hack', 'dictate', 'voice'];
/** Что видно без функции (MOD_OFF). */
export const moduleOff = ['hidden', 'denied', 'broken'];
export const voiceModes = ['off', 'button', 'screen', 'always'];
/** Действия кода и правила (ACTIONS). */
/** Сессия 38 (П16, основа 2): события самого телефона (правило on: 'phone', как SG.PHONE_SENSORS приложения). */
export const phoneSensors = ['shake', 'facedown', 'faceup', 'flip', 'locked', 'unlocked', 'away', 'photo', 'scan', 'hands'];
/** Сессия 39 (П17, Т8-6 Б): когда работает правило «на телефоне» (следит служба Android — и в фоне). */
export const phoneScreens = ['', 'on', 'off'];

export const actionTypes = [
	'open',
	'notify',
	'alarm',
	'glitch',
	'fix',
	'module',
	'app',
	'chapter',
	'term',
	'event',
	'countdown',
	'vote',
	'color',
	// Сессия 38 (П16, основа 2): вспышка и короткий сигнал
	'torch',
	'beep',
	// Сессия 40 (П-79, основа 4): убрать событие из бегущей строки
	'unticker',
	// Терминал-01 (К0): мини-игра (П25) и вид перехвата (П28, П-104)
	'game',
	'spykind',
	// Терминал-09 (К6-а, П-138): задание — выполнено / открыть
	'task',
	// Экспресс Т18 (П-151, П-152): запрос «подтвердить / отклонить» и статус отсека
	'ask',
	'room',
	// Экспресс Т19 (П-154, П-155): зависимость, фильтр цензуры
	'dep',
	'censor',
	// Экспресс Т21 (П-156): временный перехват
	'temp',
	// Экспресс Т22 (П-158): потасовка
	'duel',
	// Экспресс Т23 (П-161): речь с телефонов, строка вверху
	'speech',
	'topline',
	// Экспресс Т25 (П-166): после игры — заблокировать приложения
	'lock',
	// Экспресс Т27 (П-170): финал, письма вернулись
	'final',
	'letterback',
	// Экспресс С3-4 (П-181): свет на игре
	'light'
];
/** Эффекты сбоя «искажение экрана». */
export const glitchEffects = [
	'noise',
	'shift',
	'blur',
	'shake',
	'tunnel',
	'dark',
	'bright',
	'tint',
	'invert',
	'scramble',
	'jam'
];
export const themeColors = ['bg', 'panel', 'text', 'dim', 'accent', 'warn'];

export function uid(prefix: string) {
	return prefix + Math.random().toString(36).slice(2, 8);
}

/** Случайный код из цифр, которого нет среди used (нормализованных). */
export function randomDigits(length: number, used: Set<string> = new Set()) {
	for (let i = 0; i < 200; i++) {
		let s = String(1 + Math.floor(Math.random() * 9));

		while (s.length < length) {
			s += String(Math.floor(Math.random() * 10));
		}
		if (!used.has(s)) {
			return s;
		}
	}
	return String(Date.now()).slice(-length);
}

export const normCode = (code: unknown) =>
	String(code ?? '')
		.replace(/\s+/g, '')
		.toUpperCase();

export function parseObject(text: string | undefined): AppGame | undefined {
	if (!text || !text.trim()) {
		return undefined;
	}
	try {
		const v = JSON.parse(text);

		return v && typeof v === 'object' && !Array.isArray(v) ? v : undefined;
	} catch {
		return undefined;
	}
}

/* ----- новые записи (как «+ Добавить» в редакторе приложения) ----- */

export function newAccount(used: Set<string>): AppGame {
	let id = uid('a');

	// Экспресс Т24: разных бейджей по умолчанию мало (у восьми новых персонажей совпадали два — примерно в 1 случае из 16)
	for (let i = 0; i < 200 && used.has(badgeOf(id)); i++) {
		id = uid('a');
	}
	return {
		id,
		name: '',
		profession: '',
		login: randomDigits(6, used),
		items: [],
		modules: ['chat', 'notes'],
		modState: {},
		modChapter: {},
		colors: {},
		comment: '',
		where: '',
		voiceMode: 'off'
	};
}

export function newPhoneCode(): AppGame {
	return {id: uid('k')};
}

export function newChapter(prev: AppGame | undefined, n: number, used: Set<string>): AppGame {
	return {
		id: uid('c'),
		name: `Глава ${n}`,
		code: randomDigits(5, used),
		message: '',
		theme: {...defaultTheme, ...(prev?.theme ?? {})},
		colors: Array.isArray(prev?.colors) ? [...prev!.colors] : [],
		senderColor: !!prev?.senderColor,
		colorReset: false,
		jam: 0,
		comment: '',
		where: ''
	};
}

export const newItem: Record<string, () => AppGame> = {
	apps: () => ({
		id: uid('p'),
		name: 'Градусник',
		title: '',
		hint: 'Наведите на бейдж пациента',
		who: [],
		chapter: 1,
		start: true,
		uses: 0,
		showUses: false,
		emptyText: '',
		unknown: '',
		color: ''
	}),
	notices: () => ({id: uid('n'), name: 'Уведомление', title: 'СООБЩЕНИЕ', text: '', to: [], chapter: 0, minutes: 0}),
	alarms: () => ({
		id: uid('r'),
		name: 'Авария',
		title: 'АВАРИЯ',
		text: '',
		red: true,
		full: true,
		siren: true,
		vibrate: true,
		torch: true,
		jam: true
	}),
	glitches: () => ({
		id: uid('g'),
		name: 'Сбой экрана',
		kind: 'visual',
		fx: ['noise', 'shift'],
		text: '',
		seconds: 20,
		fix: 'time',
		state: false,
		chapters: [],
		every: 0,
		who: []
	}),
	rules: () => ({id: uid('e'), name: 'Правило', on: 'event', event: '', chapter: 1, minutes: 0, chapters: [], actions: []}),
	votes: () => ({
		id: uid('v'),
		name: 'Голосование',
		title: '',
		options: ['Вариант 1', 'Вариант 2'],
		seconds: 120,
		to: [],
		every: 0,
		chapters: [],
		term: ''
	})
};

/** Пустые общие настройки для истории без приложения. */
export function newSettings(title: string): AppGame {
	return {
		format: 1,
		title,
		version: 1,
		masterCode: randomDigits(8),
		settingsCode: '0000',
		chapters: [{id: uid('c'), name: 'Глава 1', code: '', theme: {...defaultTheme}}],
		apps: [],
		notices: [],
		alarms: [],
		glitches: [],
		rules: [],
		votes: []
	};
}

/* ----- что можно выбрать в формах ----- */

export interface AppAccountRef {
	id: string;
	/** Номер сотрудника (= «Номер на терминале»). */
	num: string;
	name: string;
	/** Терминал-01: функции персонажа (есть ли в игре перехват и взлом). */
	modules?: string[];
}

export interface AppRefs {
	chapters: Array<{n: number; name: string}>;
	accounts: AppAccountRef[];
	/** Терминал-03 (Т49-2 б): у блока — сюжетный ли он и «кому» (список «Пара для „М“»). */
	blocks: Array<{id: string; name: string; title?: string; story?: boolean; who?: string[]}>;
	notices: AppGame[];
	alarms: AppGame[];
	glitches: AppGame[];
	apps: AppGame[];
	votes: AppGame[];
	palette: AppGame[];
	voice: AppGame;
	/** Терминал-01 (К0): мини-игры (окно «Мини-игры») и общие настройки шпионажа (виды перехвата старого пакета). */
	games: Array<{id: string; name: string}>;
	/** Терминал-09 (К6-а): задания ЗДН (окно «Задания») — для действия «Задание». */
	tasks: Array<{id: string; title: string; chapter: number}>;
	/** Экспресс Т18 (К5): отсеки (вкладка «Отсеки»). */
	rooms: Array<{id: string; name: string}>;
	/** Экспресс Т19 (К9): вещества и зависимости. */
	res: Array<{id: string; name: string}>;
	deps: Array<{id: string; name: string}>;
	/** Экспресс Т23 (К13): речь с телефонов. */
	speeches?: Array<{id: string; name: string}>;
	/** Экспресс С3-4: моменты света — ключ и название. */
	lights?: Array<{id: string; name: string}>;
	/** Экспресс Т25: названия событий телефонов — подсказки в полях «Событие». */
	events?: EventHint[];
	spy: AppGame;
	/** Сессия 35 (Т4-3): общие с телефонами переменные (StoryInit). */
	shared: Array<{name: string; label: string; value: unknown; personal?: boolean; byAcc?: Record<string, unknown>; maxBy?: Record<string, number>}>;
}

/** Персонажи приложения из таблицы «Коды»: id аккаунта (или n<номер>), номер, имя. */
export function accountsOf(table: CodeTable): AppAccountRef[] {
	return table.people
		.map(p => ({p, data: parseObject(p.phone)}))
		.filter(x => !!x.data)
		.map(({p, data}) => ({
			id: String(data!.id || `n${p.id}`),
			num: p.id,
			name: String(data!.name || ''),
			modules: Array.isArray(data!.modules) ? data!.modules.map(String) : []
		}));
}

/** Списки для форм: главы и прочее — из пассажа «Приложение» (или settings), персонажи — из table. */
export function appRefs(passages: StoryPassage[], table: CodeTable, settings?: AppGame): AppRefs {
	const game = settings ?? readSettings(settingsPassageOf(passages)?.text ?? '').game;
	const chapters: AppGame[] = Array.isArray(game.chapters) && game.chapters.length ? game.chapters : [{name: 'Глава 1'}];
	const list = (key: string) => (Array.isArray(game[key]) ? game[key] : []);
	const people = accountsOf(table);
	const whole = {
		...game,
		accounts: people,
		codes: table.codes.map(c => parseObject(c.phone)).filter(Boolean),
		blocks: passages.filter(p => p.tags.includes(appBlockTag)).map(p => readBlock(p.name, p.text, n => n)).filter(Boolean)
	};
	// В2: «Перехват» и «Взлом», которые выдаёт код, правило или задание, — тоже функции персонажа
	const given = ['spy', 'hack'].map(m => ({m, who: moduleOwners(whole, m).who}));

	return {
		chapters: chapters.map((c, i) => ({n: i + 1, name: String(c.name ?? `Глава ${i + 1}`)})),
		accounts: people.map(a => ({...a, modules: [...(a.modules ?? []), ...given.filter(g => g.who.includes(a.id) && !(a.modules ?? []).includes(g.m)).map(g => g.m)]})),
		blocks: passages
			.filter(p => p.tags.includes(appBlockTag))
			.map(p => readBlock(p.name, p.text, n => n))
			.filter((b): b is AppGame => !!b)
			.map(b => ({id: String(b.id), name: blockPassageName(b), title: String(b.title ?? ''), story: !!b.story, who: Array.isArray(b.who) ? b.who.map(String) : []}))
			.sort((a, b) => a.name.localeCompare(b.name, 'ru')),
		notices: list('notices'),
		alarms: list('alarms'),
		glitches: list('glitches'),
		apps: list('apps'),
		votes: list('votes'),
		palette: Array.isArray(game.palette) && game.palette.length ? game.palette : defaultPalette,
		voice: {...defaultVoice, ...(game.voice ?? {})},
		games: list('games')
			.filter((x: AppGame) => x && typeof x === 'object')
			.map((x: AppGame) => ({id: String(x.id ?? ''), name: String(x.name || x.id || '')})),
		tasks: list('tasks')
			.filter((x: AppGame) => x && typeof x === 'object')
			.map((x: AppGame) => ({id: String(x.id ?? ''), title: String(x.title || 'Задание'), chapter: Math.max(1, parseInt(x.chapter, 10) || 1)})),
		...Object.fromEntries(
			(['res', 'deps', 'speeches'] as const).map(key => [
				key,
				list(key)
					.filter((x: AppGame) => x && typeof x === 'object')
					.map((x: AppGame) => ({id: String(x.id ?? ''), name: String(x.name || x.id || '')}))
			])
		) as Pick<AppRefs, 'res' | 'deps' | 'speeches'>,
		rooms: list('rooms')
			.filter((x: AppGame) => x && typeof x === 'object')
			.map((x: AppGame) => ({id: String(x.id ?? ''), name: String(x.name || 'Отсек')})),
		lights: lightKeys(game),
		events: eventHints(whole),
		spy: game.spy && typeof game.spy === 'object' ? game.spy : {},
		shared: withStoryVars(passages, sharedVariables(passages.find(p => p.name === 'StoryInit')?.text ?? ''))
	};
}

/** Терминал-02 (К2, Т47-33 а): если есть сюжетный файл — в списках переменных и $storyOpened, $storyRead (их добавляет приложение). */
function withStoryVars<T extends {name: string}>(passages: StoryPassage[], shared: T[]): T[] {
	const blocks = passages
		.filter(p => p.tags.includes(appBlockTag))
		.map(p => readBlock(p.name, p.text, n => n))
		.filter((b): b is AppGame => !!b);

	return [...shared, ...(missingStoryVars(blocks, shared) as unknown as T[])];
}

/* ----- голос: подсказки к словам фразы (voiceWordHints приложения) ----- */

export function voiceNorm(s: string) {
	return String(s || '')
		.toLowerCase()
		.replace(/ё/g, 'е')
		.replace(/[^a-zа-я0-9[\] ]+/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

export type VoiceHint = 'unknown' | 'latin' | 'digits' | 'abbr';

export function voiceHints(unknown: string, text: string): Array<{word: string; why: VoiceHint}> {
	const unk = new Set(
		String(unknown || '')
			.toLowerCase()
			.replace(/ё/g, 'е')
			.split(/[^a-zа-я0-9]+/)
			.filter(Boolean)
	);
	const out: Array<{word: string; why: VoiceHint}> = [];

	String(text || '')
		.split(/\s+/)
		.forEach(raw => {
			const w = voiceNorm(raw);

			if (!w) {
				return;
			}
			if (unk.has(w)) {
				out.push({word: w, why: 'unknown'});
			} else if (/[a-z]/.test(w)) {
				out.push({word: w, why: 'latin'});
			} else if (/\d/.test(w)) {
				out.push({word: w, why: 'digits'});
			} else if (w.length >= 3 && !/[аеиоуыэюя]/.test(w)) {
				out.push({word: w, why: 'abbr'});
			}
		});
	return out;
}

/* ----- первая строка блока <<app-block …>> (кнопка «Блок приложения») ----- */

export interface BlockHead {
	id: string;
	/** Номера персонажей (П-61 Т2-7). */
	who: string[];
	chapter: number;
	start: boolean;
	share: boolean;
	/** Сессия 39 (П17, Т8-5 А): скрытый — только кодом, в списке не виден. */
	hidden?: boolean;
	garble: number;
	/** Остальные слова строки (title, folder, more) — без изменений. */
	rest: string[];
}

const headRe = /^\s*<<app-block(?=[\s>])/;

export function hasBlockHead(text: string) {
	return headRe.test(text.split('\n', 1)[0]);
}

const val = (t: string | undefined) => (t === undefined ? undefined : (plain(t) ?? t));

export function readBlockHead(text: string): BlockHead | undefined {
	const line = text.split('\n', 1)[0];
	const m = headRe.exec(line);

	if (!m) {
		return undefined;
	}

	const words = scanArgs(line, m[0].length)?.tokens ?? [];
	const head: BlockHead = {
		id: String(val(words.shift()) ?? ''),
		who: [],
		chapter: 1,
		start: false,
		share: false,
		garble: 0,
		rest: []
	};

	while (words.length) {
		const w = words.shift()!;

		if (w === 'start' || w === 'share' || w === 'hidden') {
			head[w] = true;
		} else if (w === 'who' && words.length) {
			head.who = String(val(words.shift()) ?? '')
				.split(',')
				.map(s => s.trim())
				.filter(Boolean);
		} else if ((w === 'chapter' || w === 'garble') && words.length) {
			// Терминал-11 (П51): глава 0 — «до игры», не заменять на 1.
			const raw = String(val(words.shift()) ?? '').trim();
			const n = Number(raw);

			head[w] = raw !== '' && isFinite(n) ? n : w === 'chapter' ? 1 : 0;
		} else if ((w === 'title' || w === 'folder' || w === 'more') && words.length) {
			head.rest.push(w, words.shift()!);
		} else {
			head.rest.push(w);
		}
	}
	return head;
}

export function blockHeadLine(head: BlockHead) {
	const words = [arg(head.id)];

	if (head.who.length) {
		words.push('who', arg(head.who.join(', ')));
	}
	if (head.chapter !== 1) {
		words.push('chapter', String(head.chapter));
	}
	if (head.start) {
		words.push('start');
	}
	if (head.share) {
		words.push('share');
	}
	if (head.hidden) {
		words.push('hidden');
	}
	if (head.garble) {
		words.push('garble', String(head.garble));
	}
	words.push(...head.rest);
	return `<<app-block ${words.join(' ')}>>`;
}

/** Текст пассажа с новой первой строкой блока (нет строки — добавляется сверху). */
export function writeBlockHead(text: string, head: BlockHead) {
	const line = blockHeadLine(head);

	if (hasBlockHead(text)) {
		const nl = text.indexOf('\n');

		return nl === -1 ? line : line + text.slice(nl);
	}
	return text === '' ? line + '\n' : `${line}\n${text}`;
}

/** Убрать первую строку блока (текст остаётся). */
export function removeBlockHead(text: string) {
	if (!hasBlockHead(text)) {
		return text;
	}

	const nl = text.indexOf('\n');

	return nl === -1 ? '' : text.slice(nl + 1);
}

/** id для нового блока, которого ещё нет в истории. */
export function newBlockId(passages: StoryPassage[]) {
	const taken = new Set(
		passages.filter(p => p.tags.includes(appBlockTag)).map(p => readBlockHead(p.text)?.id ?? '')
	);
	let id = uid('b');

	while (taken.has(id)) {
		id = uid('b');
	}
	return id;
}

/* ----- картинки и звук блока: строки <<app-img …>> и <<app-audio …>> ----- */

export interface BlockMedia {
	/** Номер строки в тексте пассажа. */
	line: number;
	type: 'image' | 'audio';
	/** Имя файла в media/app/ (или путь, как записан). */
	file: string;
	/** Подпись картинки или название звука. */
	caption: string;
	/** Слово more '{…}' — без изменений. */
	more: string[];
}

const mediaRe = /^<<app-(img|audio)(\s[^\n]*)?>>[ \t]*$/;

export function blockMedia(text: string): BlockMedia[] {
	const out: BlockMedia[] = [];

	text.split('\n').forEach((line, i) => {
		if (i === 0 && hasBlockHead(text)) {
			return;
		}

		const m = mediaRe.exec(line);

		if (!m) {
			return;
		}

		const t = scanArgs(line, line.indexOf(m[1]) + m[1].length)?.tokens ?? [];
		const moreAt = t.indexOf('more');
		const more = moreAt === -1 ? [] : t.splice(moreAt, 2);
		const path = String(val(t[0]) ?? '');

		out.push({
			line: i,
			type: m[1] === 'img' ? 'image' : 'audio',
			file: path.startsWith(appMediaDir) ? path.slice(appMediaDir.length) : path,
			caption: String(val(t[1]) ?? ''),
			more
		});
	});
	return out;
}

export function mediaLine(item: Pick<BlockMedia, 'type' | 'file' | 'caption' | 'more'>) {
	const path = item.file && !item.file.includes('/') ? appMediaDir + item.file : item.file;
	const words = [arg(path), arg(item.caption), ...item.more];

	return `<<app-${item.type === 'image' ? 'img' : 'audio'} ${words.join(' ')}>>`;
}

/** Заменить (item) или убрать (undefined) строку картинки или звука. */
export function setBlockMedia(text: string, line: number, item: BlockMedia | undefined) {
	const lines = text.split('\n');

	if (item) {
		lines[line] = mediaLine(item);
	} else {
		lines.splice(line, 1);
	}
	return lines.join('\n');
}

/** Добавить строку картинки или звука в конец текста. */
export function addBlockMedia(
	text: string,
	item: Pick<BlockMedia, 'type' | 'file' | 'caption'>,
	at?: {line: number; ch: number}
) {
	const line = mediaLine({...item, more: []});

	// Сессия 34 (ответ Т3-10 А): туда, где курсор — перед строкой, если курсор в её начале, иначе после неё;
	// не выше первой строки блока. Без курсора — в конец текста, как раньше.
	if (at && text !== '') {
		const lines = text.split('\n');
		let index = at.ch === 0 ? at.line : at.line + 1;

		if (index < 1) {
			index = 1;
		}
		if (index < lines.length || (index === lines.length && !text.endsWith('\n'))) {
			lines.splice(Math.min(index, lines.length), 0, line);
			return lines.join('\n');
		}
	}
	return text.endsWith('\n') || text === '' ? text + line + '\n' : `${text}\n${line}\n`;
}

/** Блоки, которые открывают коды телефона (по id блока): код → подпись. */
export function codesOpening(table: CodeTable, blockId: string) {
	return table.codes
		.filter(e => e.where === 'phone' || e.where === 'both')
		.filter(e => {
			const d = parseObject(e.phone);
			const has = (list: unknown) => Array.isArray(list) && list.includes(blockId);

			return (
				!!d &&
				(has(d.opens) ||
					has(d.deniedOpens) ||
					(Array.isArray(d.variants) && d.variants.some((v: AppGame) => has(v?.opens))) ||
					(Array.isArray(d.actions) && d.actions.some((a: AppGame) => a?.type === 'open' && has(a.blocks))))
			);
		})
		.map(e => (e.code || (parseObject(e.phone)?.voice ? `🎙 ${parseObject(e.phone)!.voice}` : '—')) + (e.label ? ` — ${e.label}` : ''));
}

/* ----- вкладка «Блоки»: папки блоков деревом (сессия 34, ответ Т3-11 А) ----- */

export interface BlockEntry<P extends StoryPassage = StoryPassage & {id: string}> {
	passage: P;
	id: string;
	/** Папка «А/Б» (из названия пассажа или слова folder). */
	folder: string;
	title: string;
	/** Папка задана словом folder в первой строке (не названием пассажа). */
	ownFolder: boolean;
}

export interface FolderNode {
	path: string;
	name: string;
	folders: FolderNode[];
	blocks: BlockEntry<StoryPassage & {id: string}>[];
	/** Блоков в папке со всеми подпапками. */
	count: number;
}

function restWord(rest: string[], word: string) {
	const i = rest.indexOf(word);

	return i >= 0 && i + 1 < rest.length ? String(val(rest[i + 1]) ?? '') : undefined;
}

export function blockEntries<P extends StoryPassage>(passages: P[]): BlockEntry<P>[] {
	return passages
		.filter(p => p.tags.includes(appBlockTag) && hasBlockHead(p.text))
		.map(p => {
			const head = readBlockHead(p.text)!;
			const parts = p.name.split('/');
			const fromName = parts.pop() ?? '';
			const folder = restWord(head.rest, 'folder');
			const title = restWord(head.rest, 'title');

			return {
				passage: p,
				id: head.id,
				folder: folder ?? parts.join('/'),
				title: title ?? fromName,
				ownFolder: folder !== undefined
			};
		});
}

/** Дерево папок; блоки внутри — по названию. */
export function blockTree(passages: Array<StoryPassage & {id: string}>): FolderNode {
	const root: FolderNode = {path: '', name: '', folders: [], blocks: [], count: 0};
	const node = (path: string): FolderNode => {
		let cur = root;

		path.split('/')
			.filter(Boolean)
			.forEach((name, i, all) => {
				const p = all.slice(0, i + 1).join('/');
				let next = cur.folders.find(f => f.path === p);

				if (!next) {
					next = {path: p, name, folders: [], blocks: [], count: 0};
					cur.folders.push(next);
				}
				cur = next;
			});
		return cur;
	};

	blockEntries(passages).forEach(b => node(b.folder).blocks.push(b));

	const finish = (n: FolderNode): number => {
		n.folders.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
		n.blocks.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
		n.count = n.blocks.length + n.folders.reduce((s, f) => s + finish(f), 0);
		return n.count;
	};

	finish(root);
	return root;
}

function withWord(rest: string[], word: string, value: string) {
	const out = rest.slice();
	const i = out.indexOf(word);

	if (i >= 0 && i + 1 < out.length) {
		out[i + 1] = arg(value);
	} else {
		out.push(word, arg(value));
	}
	return out;
}

/** Свободное имя пассажа: «имя», «имя (2)»… */
function freeName(name: string, taken: Set<string>) {
	if (!taken.has(name)) {
		return name;
	}

	let n = 2;

	while (taken.has(`${name} (${n})`)) {
		n++;
	}
	return `${name} (${n})`;
}

export interface PassageChange {
	id: string;
	name?: string;
	text?: string;
}

/** Переименовать папку целиком (с подпапками): названия пассажей или слово folder. */
export function renameFolder(passages: Array<StoryPassage & {id: string}>, from: string, to: string): PassageChange[] {
	const clean = (s: string) =>
		s
			.split('/')
			.map(x => x.trim())
			.filter(Boolean)
			.join('/');
	const src = clean(from);
	const dst = clean(to);

	if (!src || src === dst) {
		return [];
	}

	const inside = blockEntries(passages).filter(b => b.folder === src || b.folder.startsWith(src + '/'));
	const moving = new Set(inside.map(b => b.passage.id));
	const taken = new Set(passages.filter(p => !moving.has(p.id)).map(p => p.name));

	return inside.map(b => {
		const folder = dst + b.folder.slice(src.length);
		const head = readBlockHead(b.passage.text)!;

		if (b.ownFolder) {
			taken.add(b.passage.name);
			return {id: b.passage.id, text: writeBlockHead(b.passage.text, {...head, rest: withWord(head.rest, 'folder', folder)})};
		}

		const want = folder ? `${folder}/${b.title}` : b.title;
		const name = freeName(want, taken);

		taken.add(name);
		if (name === want) {
			return {id: b.passage.id, name};
		}
		// Имя занято — к названию « (2)», настоящие папка и название — словами (как при загрузке пакета).
		return {
			id: b.passage.id,
			name,
			text: writeBlockHead(b.passage.text, {...head, rest: withWord(withWord(head.rest, 'title', b.title), 'folder', folder)})
		};
	});
}

/** Конструктор-08: другое название или папка одного блока. Имя пассажа занято — настоящие остаются словами title и folder. */
export function renameBlock(passages: Array<StoryPassage & {id: string}>, id: string, title: string, folder: string): PassageChange | undefined {
	const b = blockEntries(passages).find(x => x.passage.id === id);
	const dst = folder
		.split('/')
		.map(x => x.trim())
		.filter(Boolean)
		.join('/');
	const name = title.replace(/\s+/g, ' ').trim();

	if (!b || !name || (name === b.title && dst === b.folder)) {
		return undefined;
	}

	const head = readBlockHead(b.passage.text)!;
	const plainRest = head.rest.filter((w, i, all) => !['title', 'folder'].includes(w) && !['title', 'folder'].includes(all[i - 1]));
	const want = (dst ? `${dst}/` : '') + name;
	const got = name.includes('/') ? want.replace(name, name.replace(/\//g, '-')) : want;
	const free = freeName(got, new Set(passages.filter(p => p.id !== id).map(p => p.name)));
	const rest = free === want ? plainRest : withWord(withWord(plainRest, 'title', name), 'folder', dst);
	const text = rest.join(' ') === head.rest.join(' ') ? undefined : writeBlockHead(b.passage.text, {...head, rest});

	return {id, ...(free === b.passage.name ? {} : {name: free}), ...(text === undefined ? {} : {text})};
}

/** Новый блок в папке: имя пассажа и текст с первой строкой. */
export function newBlockIn(passages: StoryPassage[], folder: string, title: string) {
	const taken = new Set(passages.map(p => p.name));
	const t = title.trim() || 'Новый блок';
	const want = (folder ? `${folder}/` : '') + t;
	const id = newBlockId(passages);
	const name = freeName(want, taken);
	const rest = name === want ? [] : withWord(withWord([], 'title', t), 'folder', folder);

	return {name, id, text: blockHeadLine({id, who: [], chapter: 1, start: false, share: false, garble: 0, rest}) + '\n'};
}

/**
 * Терминал-03 (Т49-5 б): сюжетные файлы с задержкой действий 60 с — след прежнего значения по умолчанию
 * приложения (до П34) — получают 15 с (06, 644). Возвращает новые тексты пассажей.
 */
export function storyDelayFixes(passages: Array<StoryPassage & {id: string}>): Array<{id: string; text: string}> {
	const out: Array<{id: string; text: string}> = [];

	passages
		.filter(p => p.tags.includes(appBlockTag))
		.forEach(p => {
			const head = readBlockHead(p.text);
			const more = head ? headMore(head) : {};

			if (head && more.story && Number(more.readDelay) === 60) {
				const nl = p.text.indexOf('\n');

				out.push({id: p.id, text: blockHeadLine(withHeadMore(head, {readDelay: 15})) + (nl === -1 ? '' : p.text.slice(nl))});
			}
		});
	return out;
}

/* ----- Терминал-04 → Терминал-05: коды настроек и иконки меню (П39, П40 приложения; app/05, П-123, П-124) ----- */

/**
 * Терминал-05 (06, 791; twine2/20): код настроек один у всех (0000) во всех главах — свои коды персонажей
 * (a.settingsCode) и «общий код до главы N» (settingsCodeTo) из Терминал-04 в приложении build-118 не действуют.
 * Формы их больше не показывают; старые пакеты читаются как раньше. Сколько их осталось в пакете и истории.
 */
export function oldSettingsCodes(game: AppGame, table: CodeTable) {
	const people = table.people.filter(p => normCode(parseObject(p.phone)?.settingsCode)).map(p => p.id);

	return {to: Number(game.settingsCodeTo) > 0 ? Number(game.settingsCodeTo) : 0, people};
}

/** «Убрать»: settingsCodeTo из пакета и свои коды настроек у персонажей таблицы «Коды». */
export function dropOldSettingsCodes(game: AppGame, table: CodeTable) {
	const nextGame: AppGame = {...game};

	delete nextGame.settingsCodeTo;

	const people = table.people.map(p => {
		const data = parseObject(p.phone);

		if (!data || !('settingsCode' in data)) {
			return p;
		}

		const next: AppGame = {...data};

		delete next.settingsCode;
		return {...p, phone: jsonText(next), raw: undefined};
	});

	return {game: nextGame, table: {...table, people}};
}

/* ----- Терминал-05: поля К3-в приложения (П40 — app/05, П-124; 06, 540, 544, 179, 248) ----- */

/** Голос проверки звука (game.soundCheck): файлы для чисел 1…9 (Т61-2 а: записи → синтез речи → сигналы). Приложение
 *  build-118 берёт записи, если их не меньше трёх, и называет только записанные числа; иначе — синтез речи (как checkSource). */
export const soundCheckDigits = 9;
export const soundCheckMin = 3;

/** Файл для числа d (1…9) или ''. */
export function soundCheckOf(game: AppGame, d: number): string {
	return Array.isArray(game.soundCheck) ? String(game.soundCheck[d - 1] ?? '') : '';
}

/** Файл для числа d; пустые в конце не пишутся, все пустые — поля нет (как SG.normalize: soundCheck — до 9 строк). */
export function withSoundCheck(game: AppGame, d: number, file: string): AppGame {
	const list = Array.from({length: soundCheckDigits}, (_, i) => (i === d - 1 ? file.trim() : soundCheckOf(game, i + 1)));

	while (list.length && !list[list.length - 1]) {
		list.pop();
	}

	const next: AppGame = {...game, soundCheck: list};

	if (!list.length) {
		delete next.soundCheck;
	}
	return next;
}

/** Числа 1…9 с записью. */
export function soundCheckRecorded(game: AppGame): number[] {
	return Array.from({length: soundCheckDigits}, (_, i) => i + 1).filter(d => soundCheckOf(game, d));
}

/** Числа 1…9 без записи. */
export function soundCheckMissing(game: AppGame): number[] {
	return Array.from({length: soundCheckDigits}, (_, i) => i + 1).filter(d => !soundCheckOf(game, d));
}

/**
 * Т61-3 в: «громко, из динамика» — поле `loud` у действия «Короткий сигнал» (beep) и у своего звука (soundSet).
 * Нет поля: у своего звука — громко только «мини-игра: провал» (lose), у сигнала — тихо; новые сигналы в действиях
 * провала мини-игры и перегрева программ Twine создаёт уже с `loud: true` (по умолчанию отмечено — Т61-3 в).
 */
export const loudByDefault = ['lose'];

export function soundLoud(x: AppGame): boolean {
	return typeof x.loud === 'boolean' ? x.loud : loudByDefault.includes(String(x.ev ?? ''));
}

/** Галочка своего звука: совпало с умолчанием события — поля нет. */
export function withSoundLoud(x: AppGame, loud: boolean): AppGame {
	const next: AppGame = {...x, loud};

	if (loud === loudByDefault.includes(String(x.ev ?? ''))) {
		delete next.loud;
	}
	return next;
}

/**
 * Терминал-06 (Т63-1 а; 06, 828; П-126 (6) приложения): отметка «шёпот» — звук на ползунке «Тихий». Поле `quiet: true`
 * у своего звука (soundSet[]), действия «Короткий сигнал» (beep), записи блока данных (строка <<app-audio … more '{"quiet":true}'>>)
 * и `audioQuiet: true` у записи сюжетного файла; нет поля — не шёпот (SG.normalize хранит только true). «Громко» важнее.
 */
export const soundQuiet = (x: AppGame) => x.quiet === true;

/** Галочка «шёпот»: отмечено — `quiet: true`, снято — поля нет. */
export function withSoundQuiet(x: AppGame, quiet: boolean): AppGame {
	const next: AppGame = {...x};

	if (quiet) {
		next.quiet = true;
	} else {
		delete next.quiet;
	}
	return next;
}

/**
 * Терминал-06 (Т63-2 б; П-127): «Образец текста» — одна запись `media/app` (строка, как элемент soundCheck), образец
 * ползунка «Текст». Пусто или нет поля — образец «Текста» числами из голоса проверки звука (как раньше).
 */
export const textSampleOf = (game: AppGame) => (typeof game.textSample === 'string' ? game.textSample.trim() : '');

export function withTextSample(game: AppGame, file: string): AppGame {
	const next: AppGame = {...game};
	const f = file.trim();

	if (f) {
		next.textSample = f;
	} else {
		delete next.textSample;
	}
	return next;
}

/** Поля слова more строки <<app-img>> / <<app-audio>> ({} — нет или не читается). */
export function mediaMoreOf(m: Pick<BlockMedia, 'more'>): AppGame {
	if (m.more.length < 2) {
		return {};
	}
	try {
		const v = JSON.parse(String(plain(m.more[1]) ?? m.more[1]));

		return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
	} catch {
		return {};
	}
}

/** Строка картинки или звука с исправленным словом more: undefined — поле убрать; пусто — слова more нет. */
export function withMediaMore<T extends Pick<BlockMedia, 'more'>>(m: T, patch: AppGame): T {
	const more: AppGame = {...mediaMoreOf(m), ...patch};

	Object.keys(patch).forEach(k => patch[k] === undefined && delete more[k]);
	return {...m, more: Object.keys(more).length ? ['more', jsonArg(jsonText(more))] : []};
}

/** Иконки меню 9×9 (Т56-7 а): «1» — пиксель цветом приложения. Ключи — вкладки нижнего меню и разделы
 *  (game.menuIcons приложения; П39, Т57-5 а). Значения по умолчанию — как в приложении (SG.MENU_ICONS, SG.SEC_ICONS). */
export const menuIconSize = 9;
export const menuIconTabs = ['dok', 'zdn', 'svz', 'inv', 'kod'];
/** Терминал-05 (Т60-У19, twine2/20): без SSTV — в ИНВ раздела SSTV не будет (Т44-2 в); своя иконка sstv в пакете не трогается. */
export const menuIconSections = ['data', 'notes', 'spy', 'hack'];
/** Сверка-2 (П70; SG.DOC_TABS приложения): разделы файлов ДОК по номерам 1…10; названия — docSecNames, порядок на экране — docSecOrder. */
export const menuIconDocs = ['s1', 'news', 'agit', 'video', 's5', 's6', 's7', 's8', 's9', 's10'];
/** Терминал-13 (К4-а; app/05, П-133): предметы ИНВ — три основных, камера, прибор (общая), планшет, «Настройка». «СКАНЕРА» нет (Т69-2 а). */
/** Сверка-2: solder — инструмент ремонта планшетов (П68), res — вещество (П58). */
export const menuIconItems = ['look', 'use', 'spec', 'photo', 'apps', 'tab', 'solder', 'res', 'cfg'];
/** Ключ своей иконки прибора: game.menuIcons['app-<id>']; своей нет — общая иконка приборов. */
export const appIconKey = (id: unknown) => `app-${id}`;
export const menuIconDefaults: Record<string, string[]> = {
	dok: ['011111100', '010000110', '010000111', '010111101', '010000001', '010111101', '010000001', '010111101', '011111111'],
	zdn: ['000000000', '000000001', '000000011', '000000110', '100001100', '110011000', '011110000', '001100000', '000000000'],
	svz: ['111000000', '111000000', '110000000', '110000000', '111000000', '011100000', '001110111', '000111111', '000011111'],
	inv: ['001111100', '010000010', '111111111', '100000001', '100111001', '100101001', '100000001', '100000001', '111111111'],
	kod: ['111011101', '111011101', '000000000', '111011101', '111011101', '000000000', '111011101', '111011101', '000000000'],
	data: ['111110000', '100011000', '100011100', '101000100', '100000100', '101110100', '100000100', '101110100', '111111100'],
	notes: ['000000110', '000001111', '000011110', '000111100', '001111000', '011110000', '011100000', '110000000', '111111111'],
	apps: ['001111100', '010000010', '100010001', '100010001', '100100001', '101000101', '100000001', '010000010', '001111100'],
	photo: ['000000000', '001110000', '111111111', '100000001', '100111001', '101000101', '100111001', '100000001', '111111111'],
	spy: ['100000001', '010000010', '001000100', '000111000', '000111000', '000010000', '000010000', '000111000', '001111100'],
	hack: ['001111100', '010000010', '010000010', '111111111', '110000011', '110010011', '110010011', '110000011', '111111111'],
	news: ['111111110', '100000110', '101110101', '100000101', '101110101', '100000101', '101110101', '100000101', '111111111'],
	agit: ['000000011', '000001111', '111111111', '111111111', '111111111', '000001111', '010000011', '010000000', '010000000'],
	video: ['111111111', '100000001', '101000001', '101100001', '101110001', '101100001', '101000001', '100000001', '111111111'],
	look: ['000000000', '000000000', '001111100', '010000010', '100111001', '100111001', '010000010', '001111100', '000000000'],
	use: ['000101000', '010101000', '010101010', '010101010', '011111110', '011111110', '001111110', '001111100', '000111100'],
	spec: ['001111100', '011000110', '000000110', '000001100', '000011000', '000110000', '000000000', '000110000', '000110000'],
	cfg: ['000010000', '010111010', '001111100', '111000111', '011010110', '111000111', '001111100', '010111010', '000010000'],
	s1: ['001111100', '010000010', '100010001', '100000001', '100110001', '100010001', '010010010', '001111100', '000000000'],
	s5: ['111111111', '100000001', '111111111', '010000010', '010111010', '010000010', '010000010', '010000010', '011111110'],
	s6: ['011111110', '010000010', '010111010', '010101010', '010111010', '010000010', '011111010', '010000010', '011111110'],
	s7: ['100000001', '010000010', '001000100', '000101000', '000010000', '000111000', '000010000', '000010000', '001111100'],
	s8: ['001110000', '010001000', '100000100', '100000100', '100000100', '010001000', '001111100', '000000110', '000000011'],
	s9: ['000010000', '000110000', '000110100', '001101100', '011001110', '110010011', '110111011', '011111110', '001111100'],
	s10: ['011111110', '100000001', '101010101', '100000001', '011111110', '000110000', '000100000', '001000000', '000000000'],
	solder: ['000000011', '000000111', '000001110', '000111100', '000111000', '001100000', '011000000', '110000000', '100010100'],
	res: ['000111000', '001000100', '001000100', '001000100', '001111100', '001111100', '001111100', '001111100', '000111000'],
	tab: ['011111110', '010000010', '010101010', '010000010', '010111010', '010000010', '010111010', '010000010', '011111110']
};

/** Три основных предмета ИНВ (SG.BASE_TOOLS приложения): код с таким «прибором» срабатывает только у этого предмета. */
export const baseTools = [
	{id: 'look', name: 'ОСМОТРЕТЬ'},
	{id: 'use', name: 'ИСПОЛЬЗОВАТЬ'},
	{id: 'spec', name: 'ОСОБОЕ'}
];

/** «Прибор» кода (SG.toolOf): прибор пакета или основной предмет. */
export const toolOf = (apps: AppGame[], id: unknown): AppGame | undefined =>
	id ? apps.find(a => String(a.id) === String(id)) ?? baseTools.find(t => t.id === id) : undefined;

/** Строки иконки, если это квадрат 5…16 из 0 и 1 (как iconRows приложения), иначе undefined. */
export function iconRowsOk(rows: unknown): string[] | undefined {
	if (!Array.isArray(rows) || rows.length < 5 || rows.length > 16) {
		return undefined;
	}
	return rows.every(r => typeof r === 'string' && r.length === rows.length && /^[01]+$/.test(r)) ? rows.slice() : undefined;
}

/** Иконка без своей: по умолчанию; у прибора — общая иконка приборов (itemIcon приложения). */
export const defaultIcon = (game: AppGame, key: string): string[] =>
	menuIconDefaults[key] ?? (key.startsWith('app-') ? iconRowsOk(game.menuIcons?.apps) ?? menuIconDefaults.apps : []);

/** Иконка, которую покажет приложение: своя из game.menuIcons или по умолчанию. */
export function menuIconOf(game: AppGame, key: string): string[] {
	return iconRowsOk(game.menuIcons?.[key]) ?? defaultIcon(game, key);
}

/** Пиксель (r, c) переключён; своя иконка, равная иконке по умолчанию, из game.menuIcons убирается. */
export function toggleMenuIcon(game: AppGame, key: string, r: number, c: number): AppGame {
	const rows = menuIconOf(game, key).map((row, i) => (i === r ? row.slice(0, c) + (row[c] === '1' ? '0' : '1') + row.slice(c + 1) : row));

	return withMenuIcon(game, key, rows);
}

/** Своя иконка (undefined или равная по умолчанию — убрать). Пустой набор — без поля menuIcons. */
export function withMenuIcon(game: AppGame, key: string, rows: string[] | undefined): AppGame {
	const icons: AppGame = {...(game.menuIcons && typeof game.menuIcons === 'object' && !Array.isArray(game.menuIcons) ? game.menuIcons : {})};

	if (!rows || rows.join() === defaultIcon(game, key).join()) {
		delete icons[key];
	} else {
		icons[key] = rows;
	}

	const next: AppGame = {...game, menuIcons: icons};

	if (!Object.keys(icons).length) {
		delete next.menuIcons;
	}
	return next;
}

/* ----- Терминал-05 (Т60-5 б): инструменты конструктора — «Очистить», «Инвертировать», «Сдвинуть», «Скопировать иконку…» ----- */

/** Все пиксели погашены (пустая иконка — тоже своя). */
export function clearMenuIcon(game: AppGame, key: string): AppGame {
	const n = menuIconOf(game, key).length || menuIconSize;

	return withMenuIcon(game, key, Array(n).fill('0'.repeat(n)));
}

/** Пиксели наоборот. */
export function invertMenuIcon(game: AppGame, key: string): AppGame {
	return withMenuIcon(
		game,
		key,
		menuIconOf(game, key).map(row => row.replace(/[01]/g, px => (px === '1' ? '0' : '1')))
	);
}

/** Сдвиг на клетку (dr, dc — −1, 0 или 1) по кругу: ушедшее за край появляется с другой стороны — без потерь. */
export function shiftMenuIcon(game: AppGame, key: string, dr: number, dc: number): AppGame {
	const rows = menuIconOf(game, key);
	const n = rows.length;

	if (!n) {
		return game;
	}
	return withMenuIcon(
		game,
		key,
		rows.map((_, r) => {
			const src = rows[(((r - dr) % n) + n) % n];

			return src
				.split('')
				.map((_, c) => src[(((c - dc) % n) + n) % n])
				.join('');
		})
	);
}

/** «Скопировать иконку…» — та, что сейчас у вкладки или раздела `from` (своя или по умолчанию). */
export function copyMenuIcon(game: AppGame, key: string, from: string): AppGame {
	return from === key ? game : withMenuIcon(game, key, menuIconOf(game, from));
}
