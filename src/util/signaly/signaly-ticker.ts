// «Twine СИГНАЛЫ»: строка событий и цикл на главном экране (шаг 4.1, ответы
// автора 3 и 6 порции к этапу 4). Настройки — обычный пассаж «Строка событий» с
// тегом sg-ticker (виден на карте, правится и в обычном Twine):
//   <<sg-ticker screen "Start" height 48 size 22 font "Consolas" speed 60
//     pause 2 hold 8 change 1.5 mode fade order "new,general,seen" home 120 articles>>
//   <<sg-ticker-also passage "Экран">>       — строка и цикл ещё и на этом экране
//   <<sg-cycle var "$progress" spin 10 gap 0.5 from "20,20,20,20,20"
//     to "2,2,2,2,2" sound "media/audio/x.wav" volume 100>>
//   <<sg-cycle-at 7 "00487">>                — прогресс 7 = цикл 00487
//   <<sg-news "ВИП" general priority 1 minutes 10 times 3 color "#ff0000"
//     bold italic effect blink>>условие<<sg-text>>текст<</sg-news>>
//   <<sg-phones wait "ЖДЁМ:" thanks "…" title "…" close "…" music "media/audio/x.mp3" musicvolume 100
//     voice "media/audio/y.mp3" voicevolume 100 font "…" signal "…" signalvolume 100 phrase "…" photo color late 60 nowait nothanks>> — сообщения с телефонов (Терминал-11,
//     движок 40): «кого ждём» и «Благодарность»; всё по умолчанию — команды нет.
// Условие пустое — сообщение включено всегда. Движок (с версии 11) рисует
// строку на экране screen, а условия и смену цикла проверяет на любом экране.
// Движок 58 (06, 686): articles — и на статьях и их списках, home — секунд без мыши до возврата на screen.

import {arg} from './signaly-link-form';
import {Cond, parseExpr} from './signaly-logic';
import {findClose, scanArgs, timerDefaults} from './signaly-screen-blocks';

export const tickerTag = 'sg-ticker';
export const tickerPassageName = 'Строка событий';

export const tickerHeader =
	'/* СИГНАЛЫ: строка событий и цикл — правьте в окне «Строка событий» (вкладка «История»).\n' +
	'   Этот экран игрокам не показывается. */';

/** Что показывать раньше: новые, общие, уже увиденные. */
export type NewsRank = 'new' | 'general' | 'seen';
export const defaultOrder: NewsRank[] = ['new', 'general', 'seen'];

export interface TickerLine {
	/** Экран, на котором стоит строка. */
	screen: string;
	height: number;
	size: number;
	/** Шрифт: '' — как у терминала, файл из media/fonts или имя системного. */
	font: string;
	/** Скорость прокрутки, точек в секунду. */
	speed: number;
	/** Секунды до начала прокрутки. */
	pause: number;
	/** Сколько секунд стоит текст, который умещается. */
	hold: number;
	/** Длительность смены сообщений, секунды. */
	change: number;
	mode: 'fade' | 'scroll';
	order: NewsRank[];
	/** Строка и цикл — и на экранах-статьях и списках статей. */
	articles: boolean;
	/** Ещё экраны со строкой и циклом. */
	also: string[];
	/** Через сколько секунд без мыши терминал возвращается на screen (0 — не возвращается). */
	home: number;
}

export interface CycleRow {
	progress: number;
	value: string;
}

export interface TickerCycle {
	/** Переменная прогресса без $ ('' — цикла нет). */
	variable: string;
	/** Через сколько секунд останавливается самая правая цифра. */
	spin: number;
	/** Сколько секунд проходит до остановки каждой следующей цифры левее. */
	gap: number;
	/** Скорость каждой из 5 цифр в начале, смен в секунду, слева направо. */
	from: number[];
	/** Скорость каждой из 5 цифр к остановке. */
	to: number[];
	sound: string;
	volume: number;
	/** Шрифт цифр: файл из media/fonts; 'none' — как у строки (сессия 26: по умолчанию DSEG7). */
	font: string;
	rows: CycleRow[];
}

export interface News {
	name: string;
	text: string;
	/** Условие, как написано ('' — всегда). */
	expr: string;
	/** Общее: новое общее сменяет старое. */
	general: boolean;
	priority: number;
	/** Сколько минут показывается после включения (0 — без срока). */
	minutes: number;
	/** Сколько раз показывается (0 — без счёта). */
	times: number;
	color: string;
	bold: boolean;
	italic: boolean;
	effect: '' | 'blink' | 'glitch';
}

/** Сообщения с телефонов (Терминал-11): кого ждём (06, 748; Т83-14 б) и «Благодарность» (06, 417, 927). */
export interface TickerPhones {
	waitOn: boolean;
	/** Слово перед номерами. */
	wait: string;
	thanksOn: boolean;
	/** Строка, пока не откроют. */
	thanks: string;
	/** Заголовок окна. */
	title: string;
	/** Кнопка окна. */
	close: string;
	music: string;
	musicVolume: number;
	voice: string;
	voiceVolume: number;
	/** Шрифт окна: '' — с засечками, системный или файл из media/fonts. */
	font: string;
	/** Терминал-12 (Т85-18 б): сигнал при появлении «Благодарности» — на любом экране. */
	signal: string;
	signalVolume: number;
	/** Терминал-12 (Т85-21 в): фраза под снимком. */
	phrase: string;
	/** Терминал-13 (Т87-5 в): снимок чёрно-белый, с рамкой; 'color' — как с телефона. */
	photo: 'mono' | 'color';
	/** Терминал-13 (Т87-4 б): глава сменилась, а окно не открыли, — откроется само через столько секунд. */
	late: number;
	/** Экспресс Т14 (06, 891, 918): щелчок по циклу — сводка главы: проценты по персонажам. */
	dutyOn: boolean;
	/** Экспресс Т18 (06, 874): «открылся отсек» — строкой. */
	roomsOn: boolean;
	/** Экспресс Т19 (06, 862): выдача из шкафчика — строкой; начало строки. */
	issueOn: boolean;
	/** Экспресс Т22 (06, 591): порицание — снимок, роль, слово, отсчёт; (418) — музыка сцены. */
	shameOn: boolean;
	shame: string;
	shameSec: number;
	/** Экспресс Т25 (06, 352, 886): сколько минут терминал занят одним заданием; запрос назначающему, кого пустить вперёд. */
	busyMin: number;
	busyAsk: boolean;
	shameSound: string;
	shameVolume: number;
	sceneMusic: string;
	sceneVolume: number;
	issue: string;
	/** Заголовок сводки. */
	duty: string;
	/** Подписи строк: профессия (нет — имя) или имя. */
	dutyNames: 'prof' | 'name';
	/** Экспресс Т16 (06, 632, 859, 887): конец дня, интерлюдия и экран главы на терминале. */
	dayOn: boolean;
	/** Картинка интерлюдии — на весь экран. */
	interImg: string;
	/** Тихая музыка паузы и интерлюдии. */
	dayMusic: string;
	dayVolume: number;
	/** Звук экрана новой главы. */
	chapSound: string;
	chapVolume: number;
	/** Сколько секунд держать экран главы и заголовок интерлюдии. */
	chapSec: number;
	/** Экран терминала после интерлюдии за главой 1 и 2. */
	after1: string;
	after2: string;
}

export const defaultPhones: TickerPhones = {
	waitOn: true,
	wait: 'ЖДЁМ:',
	thanksOn: true,
	thanks: 'ОСОБАЯ БЛАГОДАРНОСТЬ',
	title: 'БЛАГОДАРНОСТЬ',
	close: 'ЗАКРЫТЬ',
	music: '',
	musicVolume: 100,
	voice: '',
	voiceVolume: 100,
	font: '',
	signal: '',
	signalVolume: 100,
	phrase: '',
	photo: 'mono',
	late: 60,
	dutyOn: true,
	roomsOn: true,
	issueOn: true,
	shameOn: true,
	shame: 'НАРУШИТЕЛЬ',
	shameSec: 60,
	busyMin: 10,
	busyAsk: true,
	shameSound: '',
	shameVolume: 100,
	sceneMusic: '',
	sceneVolume: 100,
	issue: 'ВЫДАНО:',
	duty: 'СВОДКА ГЛАВЫ',
	dutyNames: 'prof',
	dayOn: true,
	interImg: '',
	dayMusic: '',
	dayVolume: 40,
	chapSound: '',
	chapVolume: 100,
	chapSec: 7,
	after1: '',
	after2: ''
};

export interface TickerData {
	phones: TickerPhones;
	line: TickerLine;
	cycle: TickerCycle;
	news: News[];
}

export const defaultLine = (screen: string): TickerLine => ({
	screen,
	height: 48,
	size: 22,
	font: '',
	speed: 60,
	pause: 2,
	hold: 8,
	change: 1.5,
	mode: 'fade',
	order: defaultOrder,
	articles: true,
	also: [],
	home: 120
});

export const cycleDigits = 5;

export const defaultCycle: TickerCycle = {
	variable: '',
	spin: 10,
	gap: 0.5,
	from: [20, 20, 20, 20, 20],
	to: [2, 2, 2, 2, 2],
	sound: '',
	volume: 100,
	font: timerDefaults.font,
	rows: []
};

export function newNews(news: News[]): News {
	let n = news.length + 1;

	while (news.some(item => item.name === `Сообщение ${n}`)) {
		n++;
	}
	return {
		name: `Сообщение ${n}`,
		text: '',
		expr: '',
		general: false,
		priority: 0,
		minutes: 0,
		times: 0,
		color: '',
		bold: false,
		italic: false,
		effect: ''
	};
}

/** Копия сообщения с новым именем (имя — ключ отметок в игре, оно одно на сообщение). */
export function copyNews(news: News[], item: News): News {
	let name = `${item.name} (копия)`;
	let n = 2;

	while (news.some(other => other.name === name)) {
		name = `${item.name} (копия ${n++})`;
	}
	return {...item, name};
}

/** Условие для формы: строки или undefined, если оно записано кодом. */
export function newsConds(expr: string): {conds: Cond[]; join: 'and' | 'or'} | undefined {
	if (expr.trim() === '') {
		return {conds: [], join: 'and'};
	}

	const parsed = parseExpr(expr);

	return parsed ? {conds: parsed.conds, join: parsed.join} : undefined;
}

interface Found {
	from: number;
	to: number;
	tokens: string[];
	body: string;
}

function findAll(text: string, name: string, container: boolean) {
	const result: Found[] = [];
	const re = new RegExp(`<<${name}(?=[\\s>])`, 'g');
	let m: RegExpExecArray | null;

	while ((m = re.exec(text))) {
		const head = scanArgs(text, m.index + name.length + 2);

		if (!head) {
			continue;
		}

		const close = container ? findClose(text, name, head.end) : undefined;

		if (container && !close) {
			continue;
		}
		result.push({
			from: m.index,
			to: close ? close.end : head.end,
			tokens: head.tokens,
			body: close ? text.slice(head.end, close.at) : ''
		});
		re.lastIndex = close ? close.end : head.end;
	}
	return result;
}

function unquote(token: string | undefined) {
	if (token === undefined) {
		return '';
	}

	const q = token[0];

	return (q === '"' || q === "'") && token[token.length - 1] === q
		? token.slice(1, -1).replace(/\\(.)/g, '$1')
		: token;
}

/** Слова команды: «ключ значение» и флаги. */
function readWords(tokens: string[], keys: string[]) {
	const values: Record<string, string> = {};
	const flags = new Set<string>();
	const words = tokens.slice();

	while (words.length) {
		const word = words.shift()!;

		if (keys.includes(word) && words.length) {
			values[word] = unquote(words.shift());
		} else {
			flags.add(word);
		}
	}
	return {values, flags};
}

function num(value: string | undefined, fallback: number) {
	const n = Number(value);

	return value === undefined || value === '' || !isFinite(n) ? fallback : n;
}

/** Скорости пяти цифр: «20,20,20,20,20»; непонятное — значение по умолчанию. */
function readRates(value: string | undefined, fallback: number[]) {
	const words = (value ?? '').split(',');

	return fallback.map((rate, i) => {
		const n = Number(words[i]);

		return words[i] !== undefined && words[i] !== '' && n > 0 ? n : rate;
	});
}

function readOrder(value: string | undefined) {
	const list = (value ?? '').split(',').filter((r): r is NewsRank => defaultOrder.includes(r as NewsRank));

	return defaultOrder.every(r => list.includes(r)) ? list : defaultOrder;
}

/** Строка, цикл и сообщения из текста пассажа. */
export function readTicker(text: string, startScreen: string): TickerData {
	const lineHead = findAll(text, 'sg-ticker', false)[0];
	const cycleHead = findAll(text, 'sg-cycle', false)[0];
	const line = defaultLine(startScreen);
	const cycle: TickerCycle = {...defaultCycle, rows: []};

	if (lineHead) {
		const {values, flags} = readWords(lineHead.tokens, ['screen', 'height', 'size', 'font', 'speed', 'pause', 'hold', 'change', 'mode', 'order', 'home']);

		line.screen = values.screen ?? startScreen;
		line.height = num(values.height, line.height);
		line.size = num(values.size, line.size);
		line.font = values.font ?? '';
		line.speed = num(values.speed, line.speed);
		line.pause = num(values.pause, line.pause);
		line.hold = num(values.hold, line.hold);
		line.change = num(values.change, line.change);
		line.mode = values.mode === 'scroll' ? 'scroll' : 'fade';
		line.order = readOrder(values.order);
		line.articles = flags.has('articles');
		line.also = findAll(text, 'sg-ticker-also', false)
			.map(f => readWords(f.tokens, ['passage']).values.passage ?? '')
			.filter(Boolean);
		line.home = Math.max(0, num(values.home, 0));
	}
	if (cycleHead) {
		const {values} = readWords(cycleHead.tokens, ['var', 'spin', 'gap', 'from', 'to', 'rate', 'sound', 'volume', 'font']);
		// rate — запись сборок до сессии 15: одна скорость на все цифры,
		// к концу в 15 раз меньше.
		const rate = num(values.rate, 0);

		cycle.variable = (values.var ?? '').replace(/^\$/, '');
		cycle.spin = num(values.spin, cycle.spin);
		cycle.gap = num(values.gap, cycle.gap);
		cycle.from = readRates(values.from, rate > 0 ? cycle.from.map(() => rate) : cycle.from);
		cycle.to = readRates(values.to, rate > 0 ? cycle.to.map(() => Math.max(1, Math.round(rate / 15))) : cycle.to);
		cycle.sound = values.sound ?? '';
		cycle.volume = num(values.volume, cycle.volume);
		cycle.font = values.font ?? cycle.font;
	}
	cycle.rows = findAll(text, 'sg-cycle-at', false).map(f => ({
		progress: num(unquote(f.tokens[0]), 0),
		value: unquote(f.tokens[1])
	}));

	const news = findAll(text, 'sg-news', true).map(f => {
		const words = f.tokens.slice();
		const name = unquote(words.shift());
		const {values, flags} = readWords(words, ['priority', 'minutes', 'times', 'color', 'effect']);
		const split = f.body.indexOf('<<sg-text>>');

		return {
			name,
			text: split === -1 ? '' : f.body.slice(split + '<<sg-text>>'.length).trim(),
			expr: (split === -1 ? f.body : f.body.slice(0, split)).trim(),
			general: flags.has('general'),
			priority: num(values.priority, 0),
			minutes: num(values.minutes, 0),
			times: num(values.times, 0),
			color: values.color ?? '',
			bold: flags.has('bold'),
			italic: flags.has('italic'),
			effect: values.effect === 'blink' || values.effect === 'glitch' ? values.effect : ''
		} as News;
	});

	const phones: TickerPhones = {...defaultPhones};
	const phonesHead = findAll(text, 'sg-phones', false)[0];

	if (phonesHead) {
		const {values, flags} = readWords(phonesHead.tokens, ['wait', 'thanks', 'title', 'close', 'music', 'musicvolume', 'voice', 'voicevolume', 'font', 'signal', 'signalvolume', 'phrase', 'photo', 'late', 'duty', 'dutynames', 'interimg', 'daymusic', 'dayvolume', 'chapsound', 'chapvolume', 'chapsec', 'after1', 'after2', 'issue', 'shame', 'shamesec', 'shamesound', 'shamevolume', 'scenemusic', 'scenevolume', 'busymin']);

		phones.waitOn = !flags.has('nowait');
		phones.thanksOn = !flags.has('nothanks');
		phones.wait = values.wait ?? phones.wait;
		phones.thanks = values.thanks ?? phones.thanks;
		phones.title = values.title ?? phones.title;
		phones.close = values.close ?? phones.close;
		phones.music = values.music ?? '';
		phones.musicVolume = num(values.musicvolume, 100);
		phones.voice = values.voice ?? '';
		phones.voiceVolume = num(values.voicevolume, 100);
		phones.font = values.font ?? '';
		phones.signal = values.signal ?? '';
		phones.signalVolume = num(values.signalvolume, 100);
		phones.phrase = values.phrase ?? '';
		phones.photo = values.photo === 'color' ? 'color' : 'mono';
		phones.late = Math.max(0, num(values.late, defaultPhones.late));
		phones.dutyOn = !flags.has('noduty');
		phones.roomsOn = !flags.has('norooms');
		phones.issueOn = !flags.has('noissue');
		phones.shameOn = !flags.has('noshame');
		phones.shame = values.shame ?? phones.shame;
		phones.shameSec = Math.max(5, num(values.shamesec, 60));
		phones.busyMin = Math.max(1, num(values.busymin, 10));
		phones.busyAsk = !flags.has('nobusyask');
		phones.shameSound = values.shamesound ?? '';
		phones.shameVolume = num(values.shamevolume, 100);
		phones.sceneMusic = values.scenemusic ?? '';
		phones.sceneVolume = num(values.scenevolume, 100);
		phones.issue = values.issue ?? phones.issue;
		phones.duty = values.duty ?? phones.duty;
		phones.dutyNames = values.dutynames === 'name' ? 'name' : 'prof';
		phones.dayOn = !flags.has('noday');
		phones.interImg = values.interimg ?? '';
		phones.dayMusic = values.daymusic ?? '';
		phones.dayVolume = num(values.dayvolume, 40);
		phones.chapSound = values.chapsound ?? '';
		phones.chapVolume = num(values.chapvolume, 100);
		phones.chapSec = Math.max(1, num(values.chapsec, 7));
		phones.after1 = values.after1 ?? '';
		phones.after2 = values.after2 ?? '';
	}

	return {line, cycle, news, phones};
}

/** Команда сообщений с телефонов: только то, что отличается от умолчаний; всё по умолчанию — ''. */
export function writePhones(p: TickerPhones): string {
	const d = defaultPhones;
	const words = [
		...(p.waitOn ? [] : ['nowait']),
		...(p.wait !== d.wait ? [`wait ${arg(p.wait)}`] : []),
		...(p.thanksOn ? [] : ['nothanks']),
		...(p.thanks !== d.thanks ? [`thanks ${arg(p.thanks)}`] : []),
		...(p.title !== d.title ? [`title ${arg(p.title)}`] : []),
		...(p.close !== d.close ? [`close ${arg(p.close)}`] : []),
		...(p.music ? [`music ${arg(p.music)}`, `musicvolume ${p.musicVolume}`] : []),
		...(p.voice ? [`voice ${arg(p.voice)}`, `voicevolume ${p.voiceVolume}`] : []),
		...(p.font ? [`font ${arg(p.font)}`] : []),
		...(p.signal ? [`signal ${arg(p.signal)}`, `signalvolume ${p.signalVolume}`] : []),
		...(p.phrase ? [`phrase ${arg(p.phrase)}`] : []),
		...(p.photo !== d.photo ? [`photo ${p.photo}`] : []),
		...(p.late !== d.late ? [`late ${p.late}`] : []),
		...(p.dutyOn ? [] : ['noduty']),
		...(p.roomsOn ? [] : ['norooms']),
		...(p.issueOn ? [] : ['noissue']),
		...(p.shameOn ? [] : ['noshame']),
		...(p.shame !== d.shame ? [`shame ${arg(p.shame)}`] : []),
		...(p.shameSec !== d.shameSec ? [`shamesec ${p.shameSec}`] : []),
		...(p.busyMin !== d.busyMin ? [`busymin ${p.busyMin}`] : []),
		...(p.busyAsk ? [] : ['nobusyask']),
		...(p.shameSound ? [`shamesound ${arg(p.shameSound)}`, `shamevolume ${p.shameVolume}`] : []),
		...(p.sceneMusic ? [`scenemusic ${arg(p.sceneMusic)}`, `scenevolume ${p.sceneVolume}`] : []),
		...(p.issue !== d.issue ? [`issue ${arg(p.issue)}`] : []),
		...(p.duty !== d.duty ? [`duty ${arg(p.duty)}`] : []),
		...(p.dutyNames !== d.dutyNames ? [`dutynames ${p.dutyNames}`] : []),
		...(p.dayOn ? [] : ['noday']),
		...(p.interImg ? [`interimg ${arg(p.interImg)}`] : []),
		...(p.dayMusic ? [`daymusic ${arg(p.dayMusic)}`, `dayvolume ${p.dayVolume}`] : []),
		...(p.chapSound ? [`chapsound ${arg(p.chapSound)}`, `chapvolume ${p.chapVolume}`] : []),
		...(p.chapSec !== d.chapSec ? [`chapsec ${p.chapSec}`] : []),
		...(p.after1 ? [`after1 ${arg(p.after1)}`] : []),
		...(p.after2 ? [`after2 ${arg(p.after2)}`] : [])
	];

	return words.length ? `<<sg-phones ${words.join(' ')}>>` : '';
}

export function writeNews(n: News) {
	const words = [arg(n.name)];

	if (n.general) {
		words.push('general');
	}
	if (n.priority) {
		words.push(`priority ${n.priority}`);
	}
	if (n.minutes) {
		words.push(`minutes ${n.minutes}`);
	}
	if (n.times) {
		words.push(`times ${n.times}`);
	}
	if (n.color) {
		words.push(`color ${arg(n.color)}`);
	}
	if (n.bold) {
		words.push('bold');
	}
	if (n.italic) {
		words.push('italic');
	}
	if (n.effect) {
		words.push(`effect ${n.effect}`);
	}
	return `<<sg-news ${words.join(' ')}>>${n.expr.trim()}<<sg-text>>${n.text.trim()}<</sg-news>>`;
}

function writeLine(l: TickerLine) {
	const words = [
		`screen ${arg(l.screen)}`,
		`height ${l.height}`,
		`size ${l.size}`,
		...(l.font ? [`font ${arg(l.font)}`] : []),
		`speed ${l.speed}`,
		`pause ${l.pause}`,
		`hold ${l.hold}`,
		`change ${l.change}`,
		`mode ${l.mode}`,
		`order "${l.order.join(',')}"`,
		...(l.home > 0 ? [`home ${l.home}`] : []),
		...(l.articles ? ['articles'] : [])
	];

	return `<<sg-ticker ${words.join(' ')}>>`;
}

function writeCycle(c: TickerCycle) {
	const words = [
		`var "$${c.variable}"`,
		`spin ${c.spin}`,
		`gap ${c.gap}`,
		`from "${c.from.join(',')}"`,
		`to "${c.to.join(',')}"`,
		...(c.sound ? [`sound ${arg(c.sound)}`, `volume ${c.volume}`] : []),
		...(c.font !== timerDefaults.font ? [`font ${arg(c.font || 'none')}`] : [])
	];

	return [
		`<<sg-cycle ${words.join(' ')}>>`,
		...c.rows.map(r => `<<sg-cycle-at ${r.progress} ${arg(r.value)}>>`)
	];
}

/** Записывает настройки в текст пассажа; всё остальное в нём остаётся. */
export function writeTicker(text: string, data: TickerData) {
	const found = ['sg-ticker', 'sg-ticker-also', 'sg-phones', 'sg-cycle', 'sg-cycle-at']
		.flatMap(name => findAll(text, name, false))
		.concat(findAll(text, 'sg-news', true))
		.sort((a, b) => b.from - a.from);
	let rest = text;

	found.forEach(f => {
		rest = rest.slice(0, f.from) + rest.slice(f.to).replace(/^[ \t]*\n/, '');
	});

	const lines = [
		writeLine(data.line),
		...data.line.also.map(name => `<<sg-ticker-also passage ${arg(name)}>>`),
		// без phones — данные до Терминал-11 (проверки): по умолчанию
		...[writePhones(data.phones ?? defaultPhones)].filter(Boolean),
		...(data.cycle.variable ? writeCycle(data.cycle) : []),
		...data.news.map(writeNews)
	];
	const kept = rest.trim() || tickerHeader;

	return `${kept}\n${lines.join('\n')}`;
}

/** Цикл показывается пятью цифрами и только цифрами. */
export function validCycle(value: string) {
	return /^\d{1,5}$/.test(value);
}

/** Что мешает сохранить: повторы имён, строки цикла. */
export function tickerProblems(data: TickerData) {
	const names = data.news.map(n => n.name.trim());
	const progress = data.cycle.rows.map(r => r.progress);

	return {
		emptyName: names.some(n => n === ''),
		duplicateNames: [...new Set(names.filter((n, i) => n !== '' && names.indexOf(n) !== i))],
		badCycle: data.cycle.rows.some(r => !validCycle(r.value)),
		duplicateProgress: [...new Set(progress.filter((p, i) => progress.indexOf(p) !== i))]
	};
}
