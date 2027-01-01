// Конструктор СИГНАЛЫ: детали, условия и действия — словами. Отсюда берут названия список деталей,
// заголовки справа и фразы «когда → что сделать → кому».

import {firstBoxes} from './first-game';
import {Action} from '../../../src/util/signaly/signaly-actions';
import {Cond} from '../../../src/util/signaly/signaly-logic';
import {BlockType} from '../../../src/util/signaly/signaly-screen-blocks';
import {CompareOp, CondNode, parseCond} from './cond';
import {blockOf, linkOf, Part, rawOf} from './parts';

/** Что известно об игре: чтобы вместо «$cargoOpen» и «t1-04» стояли названия. */
export interface Dict {
	/** Имя переменной → пояснение автора. */
	vars: Record<string, string>;
	/** Событие → пояснение. */
	events: Record<string, string>;
	/** Код → подпись. */
	codes: Record<string, string>;
	/** Номер сотрудника → имя. */
	people: Record<string, string>;
	/** id файла → название. */
	files: Record<string, string>;
	/** id экспедиции → название; id красного листа → подпись. */
	trips: Record<string, string>;
	sheets: Record<string, string>;
	/** Момент света (ключ) → название. */
	lights?: Record<string, string>;
}

export const emptyDict: Dict = {vars: {}, events: {}, codes: {}, people: {}, files: {}, trips: {}, sheets: {}};

/** Виды рамок шаблона: класс → название. Остальные — «Рамка» с именем вида. */
export const boxNames: Record<string, string> = {
	't-head': 'Заголовок',
	't-mid': 'По центру, крупно',
	't-small': 'Мелкая строка',
	't-foot': 'Низ экрана',
	't-box': 'Рамка с текстом',
	't-room': 'Карточка места',
	't-photo': 'Место для фото',
	't-photo t-find': 'Фото находки',
	't-about': 'Описание рядом с фото',
	't-now': 'Состояние под фото',
	'sg-video-text': 'Текст вместо видео',
	't-more': 'Подробности',
	't-two': 'В два столбца',
	't-cols': 'Два столбца рядом',
	't-list': 'Строки списком',
	't-say': 'Крупнее, в середине',
	't-code': 'Код крупно',
	't-field': 'Поле для кода',
	't-titles': 'Титры, по центру',
	't-note': 'Примечание внизу',
	't-sign': 'Очень крупно',
	't-in': 'Проявляется плавно',
	't-blink': 'Мигающая надпись',
	'center-text': 'По центру',
	'side-text': 'Справа',
	...firstBoxes
};

export const blockNames: Record<BlockType, string> = {
	image: 'Картинка',
	video: 'Видео',
	alarm: 'Экран тревоги',
	dialog: 'Окно-сообщение',
	code: 'Поле для кода',
	place: 'Кнопка на экране',
	timer: 'Таймер',
	chain: 'Видео подряд',
	articles: 'Список статей',
	list: 'Список с состояниями',
	hack: 'Взлом: подбор слова',
	camera: 'Камера',
	pick: 'Переключатель',
	include: 'Другой экран внутри',
	volume: 'Громкость музыки',
	radio: 'Радио',
	ambient: 'Каталог атмосферы',
	published: 'Раскрытые файлы',
	bridge: 'Файлы для всех',
	systems: 'Плитки систем',
	heaps: 'Плитки: ящик и кучи',
	cascade: 'Каскад поломок',
	finale: 'Финал: кто что нашёл',
	decision: 'Решение и голосование',
	rooms: 'Список отсеков',
	roomcode: 'QR-код места',
	synth: 'Синтезатор',
	letters: 'Письма игроков',
	ink: 'Игра «Цвета»',
	order: 'Замок по порядку',
	messages: 'Список сообщений',
	scale: 'Шкала',
	names: 'Бегущий список имён',
	nth: 'Слово по номеру',
	silence: 'Тишина с отсчётом',
	inbox: 'Входящие записи',
	pulse: 'Пульс'
};

const cut = (s: string, n = 46) => {
	const line = s.replace(/\s+/g, ' ').trim();

	return line.length > n ? `${line.slice(0, n - 1)}…` : line;
};

/** Текст без разметки. */
export const plainText = (s: string) =>
	s
		.replace(/<<[^]*?>>/g, ' ')
		.replace(/<[^>]*>/g, ' ')
		.replace(/\[\[([^\]|]*)(?:\|[^\]]*)?\](?:\[[^\]]*\])?\]/g, '$1')
		.replace(/''|\/\/|__|==/g, '')
		.replace(/&lt;/g, '<')
		.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));

/** Виды, которые автор завела в «Оформлении»: класс → название. */
let ownNames: Record<string, string> = {};
export const nameBoxes = (names: Record<string, string>) => void (ownNames = names);

export function boxTitle(cls: string) {
	return ownNames[cls] ?? boxNames[cls] ?? boxNames[cls.split(' ')[0]] ?? (cls ? `Рамка «${cls}»` : 'Рамка');
}

/** Название детали. */
export function partName(part: Part): string {
	switch (part.type) {
		case 'text':
			return 'Текст';
		case 'gap':
			return 'Отступ';
		case 'box':
			return boxTitle(part.cls ?? '');
		case 'variants':
			return 'Показывать по условию';
		case 'link':
			return 'Кнопка';
		case 'block':
			return blockNames[part.block!];
		case 'value':
			return 'Значение';
		case 'effect':
			return 'Эффект текста';
		case 'do':
			return part.tag === 'event' ? 'Что сделать' : 'Когда экран показан';
		case 'event':
			return 'Когда случается';
		case 'note':
			return 'Заметка';
		default:
			return 'Вставка кода';
	}
}

/** Короткое пояснение к детали: её текст, надпись, файл, первое действие. */
export function partHint(text: string, part: Part, dict: Dict): string {
	const raw = rawOf(text, part);

	switch (part.type) {
		case 'gap':
			return `строк: ${Math.max(1, (raw.match(/\n/g) ?? []).length)}`;
		case 'link':
			return cut(linkOf(text, part)?.label ?? raw);
		case 'variants':
			return part.slots!.map(s => (s.expr === undefined ? 'иначе' : cut(condPhrase(parseCond(s.expr), dict), 30))).join(' / ');
		case 'block': {
			const v = blockOf(text, part)?.values ?? {};

			return cut(String(v.title ?? v.src ?? v.label ?? v.head ?? v.var ?? v.passage ?? v.id ?? v.view ?? v.name ?? v.phones ?? ''));
		}
		case 'do':
			return cut((part.actions ?? []).map(a => actionPhrase(a, dict).what).join('; '), 60);
		case 'code':
			return cut(raw);
		case 'value': {
			const list = /setup\.marked\("([^"]*)"/.exec(raw)?.[1];
			const trip = /setup\.tripReady\("([^"]*)"/.exec(raw)?.[1];
			const name = /\$(\w+)/.exec(raw)?.[1];

			return cut(/_who\b/.test(raw) ? 'кто ввёл' : /_code\b/.test(raw) ? 'введённый код' : list ? `отмечено в «${list}»` : trip ? `готовы: «${dict.trips[trip] ?? trip}»` : name ? varName(name, dict) : '');
		}
		default:
			return cut(plainText(raw));
	}
}

/* ----- Условия ----- */

const compare: Record<CompareOp, string> = {eq: '=', ne: 'не', gt: 'больше', lt: 'меньше', ge: 'не меньше', le: 'не больше'};
const varName = (name: string, dict: Dict) => (dict.vars[name] ? `«${dict.vars[name]}»` : `$${name}`);
const show = (v: unknown) => (v === true ? 'да' : v === false ? 'нет' : typeof v === 'string' ? `«${v}»` : String(v ?? ''));
export const personName = (n: string, dict: Dict) => dict.people[n] ?? `№ ${n}`;
const eventName = (n: string, dict: Dict) => (dict.events[n] ? `«${dict.events[n]}»` : `«${n}»`);

function simplePhrase(c: Cond, dict: Dict): string {
	const n = Number(c.value) || 0;
	const times = c.op === 'ge' ? ` не меньше ${n} раз` : c.op === 'eq' ? ` ровно ${n} раз` : '';

	switch (c.kind) {
		case 'visits':
			return c.op === 'off' ? `не были на экране «${c.screen}»` : `были на экране «${c.screen}»${times}`;
		case 'entered':
			return `${personName(c.person ?? '', dict)} ${c.op === 'off' ? 'не вводил' : 'ввёл'} код ${dict.codes[c.code ?? ''] ? `«${dict.codes[c.code ?? '']}»` : c.code}`;
		case 'phone': {
			const what = c.phone === 'event' ? `событие ${eventName(c.code ?? '', dict)}` : `код ${dict.codes[c.code ?? ''] ? `«${dict.codes[c.code ?? '']}»` : `«${c.code}»`}`;
			const who = c.person ? ` от ${personName(c.person, dict)}` : '';

			if (c.op === 'new') {
				return `пришло ${what}${who} — каждый раз заново`;
			}
			return c.op === 'off' ? `ещё не пришло ${what}${who}` : `пришло ${what}${who}${times}`;
		}
		case 'marks':
			return c.item
				? `в списке «${c.list}» ${c.op === 'off' ? 'не отмечено' : 'отмечено'} «${c.item}»`
				: `в списке «${c.list}» отмечено ${compare[(c.op === 'on' || c.op === 'off' || c.op === 'new' ? 'ge' : c.op) as CompareOp].replace('=', 'ровно')} ${n}`;
		case 'messages':
			return c.op === 'off' ? 'новых сообщений нет' : 'есть новые сообщения';
		case 'calm':
			return c.op === 'off' ? 'открыт экран, который нельзя перебивать' : 'открыт обычный экран (его можно перебить)';
		case 'trip': {
			const trip = `экспедиция «${dict.trips[c.trip ?? ''] ?? c.trip}»`;

			return c.stage === 'wait' ? `${trip} — собираются` : c.stage === 'on' ? `${trip} идёт` : `${trip} не идёт`;
		}
		case 'chance':
			return `случайно: ${n}-й из ${c.of ?? 1}`;
		case 'turn':
			return `по очереди: ${n}-й из ${c.of ?? 1}, смена раз в ${c.minutes ?? 6} мин`;
		case 'music':
			return c.op === 'off' ? 'музыка не играет' : 'играет музыка';
		case 'personal':
			return `у ${personName(c.person ?? '', dict)} ${varName(c.name, dict)} ${compare[(c.op === 'on' || c.op === 'off' ? 'ge' : c.op) as CompareOp]} ${n}${c.minutes ? ` за ${c.minutes} мин` : ''}`;
		default:
			return c.op === 'on'
				? `${varName(c.name, dict)} — да`
				: c.op === 'off'
				? `${varName(c.name, dict)} — нет`
				: `${varName(c.name, dict)} ${compare[c.op as CompareOp]} ${show(c.value)}`;
	}
}

export function condPhrase(node: CondNode, dict: Dict, inside = false): string {
	switch (node.kind) {
		case 'group': {
			const text = node.items.map(x => condPhrase(x, dict, true)).join(node.join === 'and' ? ' и ' : ' или ');

			return inside ? `(${text})` : text;
		}
		case 'not':
			// «Не пришло событие» — проще, чем «не так, что пришло».
			if (node.item.kind === 'simple' && node.item.cond.op === 'on' && node.item.cond.kind && node.item.cond.kind !== 'chance' && node.item.cond.kind !== 'turn') {
				return simplePhrase({...node.item.cond, op: 'off'}, dict);
			}
			return `не так, что ${condPhrase(node.item, dict, true)}`;
		case 'simple':
			return simplePhrase(node.cond, dict);
		case 'var':
			return `${varName(node.name, dict)} ${compare[node.op]} ${show(node.value)}`;
		case 'chapter':
			return `идёт глава ${node.op === 'eq' ? '' : `${compare[node.op]} `}${node.value}`;
		case 'screen':
			return `${node.op === 'eq' ? 'открыт' : 'открыт не'} экран «${node.screen}»`;
		case 'digit':
			return `последняя цифра ${varName(node.name, dict)} ${compare[node.op]} ${node.value}`;
		default:
			return `код: ${node.code}`;
	}
}

/* ----- Действия: что сделать → кому ----- */

export interface Phrase {
	what: string;
	/** Кому: терминал, телефоны всех, конкретные люди. */
	whom: string;
}

const terminal = 'терминал';
const netWhom = (to: string, dict: Dict) =>
	to === '' ? 'всем телефонам' : to === 'self' ? 'тому, кто ввёл код' : to.split(',').map(n => personName(n.trim(), dict)).join(', ');

export function actionPhrase(a: Action, dict: Dict): Phrase {
	switch (a.type) {
		case 'set':
			return {
				what:
					a.op === 'toggle'
						? `переключить ${varName(a.name, dict)}`
						: a.op === 'to'
						? `${varName(a.name, dict)} = ${show(a.value)}`
						: `${varName(a.name, dict)} ${a.op === 'add' ? '+' : '−'}${show(a.value)}`,
				whom: terminal
			};
		case 'goto':
			return {what: a.passage ? `перейти на экран «${a.passage}»` : 'перейти на экран (не выбран)', whom: terminal};
		case 'qr':
			return {what: `показать QR-код ${a.title ? `«${a.title}»` : a.code} на ${a.seconds} с`, whom: terminal};
		case 'replace':
			return {what: `заменить текст: «${cut(plainText(a.text), 32)}»`, whom: terminal};
		case 'screenmusic':
			return {
				what: `музыка: ${[a.music.now === 'stop' ? 'остановить' : a.music.now === 'fade' ? 'затихает' : '', a.music.play ? `включить ${a.music.target ? `«${a.music.target}»` : 'атмосферу'}` : ''].filter(Boolean).join(', ') || 'не менять'}`,
				whom: terminal
			};
		case 'record':
			return {what: `${a.off ? 'убрать запись' : 'открыть запись'} «${dict.files[a.id] ?? a.id}» на терминале`, whom: terminal};
		case 'got':
			return {
				what: `сделать вид, что пришло событие ${eventName(a.event, dict)}${a.who ? ` от ${personName(a.who, dict)}` : ''}`,
				whom: a.send ? 'терминал и все телефоны' : terminal
			};
		case 'mark':
			return {what: `${a.off ? 'снять отметку' : 'отметить'} «${a.item}» в списке «${a.list}»`, whom: terminal};
		case 'sheet':
			return {what: `${a.ids.length > 1 ? 'листы опознаны' : 'лист опознан'}: ${cut(a.ids.map(id => dict.sheets[id] ?? id).join(', ') || 'не выбран', 60)}`, whom: 'терминал и все телефоны'};
		case 'again':
			return {what: `начать решение заново${a.passage ? ` — экран «${a.passage}»` : ''}`, whom: 'терминал и все телефоны'};
		case 'cascade':
			return {what: 'начать каскад поломок', whom: 'терминал и все телефоны'};
		case 'say':
			return {what: `объявление «${a.name || 'не выбрано'}»`, whom: terminal};
		case 'aftervideo':
			return {
				what: `после видео — ${a.passage ? `экран «${a.passage}»` : 'остаться на экране'}${a.event ? ` и событие ${eventName(a.event, dict)} (один раз)` : ''}`,
				whom: a.event ? 'терминал и все телефоны' : terminal
			};
		case 'signal':
			return {what: `звук «${a.src.split('/').pop()}»`, whom: terminal};
		case 'audio':
			return {what: 'звук или плейлист', whom: terminal};
		case 'music':
			return {what: `музыка: ${a.op}${a.target ? ` «${a.target}»` : ''}`, whom: terminal};
		case 'dialog':
			return {what: `окно «${a.title || a.passage}»`, whom: terminal};
		case 'timer':
			return {what: `запустить таймер «${a.values.name ?? ''}»`, whom: terminal};
		case 'stop':
			return {what: `остановить таймер «${a.name}»`, whom: terminal};
		case 'back':
			return {what: 'вернуться на прошлый экран', whom: terminal};
		case 'if':
			return {
				what: `если ${condPhrase(parseCond(a.expr), dict)}: ${a.then.map(x => actionPhrase(x, dict).what).join(', ') || 'ничего'}${a.else?.length ? `; иначе: ${a.else.map(x => actionPhrase(x, dict).what).join(', ')}` : ''}`,
				whom: [...new Set([...a.then, ...(a.else ?? [])].map(x => actionPhrase(x, dict).whom))].join(', ')
			};
		case 'delay':
			return {what: `через ${a.seconds} с: ${a.actions.map(x => actionPhrase(x, dict).what).join(', ')}`, whom: [...new Set(a.actions.map(x => actionPhrase(x, dict).whom))].join(', ')};
		case 'progress':
			return {what: `прогресс +${a.amount}`, whom: 'тому, кто ввёл код'};
		case 'personal':
			return {
				what: `${varName(a.name, dict)} ${a.op === 'add' ? '+' : '= '}${show(a.value)}`,
				whom: a.who === 'all' ? 'каждому' : a.who ? personName(a.who, dict) : 'тому, кто ввёл код'
			};
		case 'net': {
			const whom = netWhom(a.to, dict);

			switch (a.op) {
				case 'event':
					return {what: `сообщить событие ${eventName(a.a, dict)}${a.once ? ' — один раз за игру' : ''}`, whom: 'всем телефонам'};
				case 'notify':
					return {what: `уведомление «${cut(a.a, 24)}»: ${cut(a.b, 32)}`, whom};
				case 'open':
					return {what: `открыть файлы: ${cut(a.a, 32)}`, whom};
				case 'glitch':
					return {what: `сбой «${a.a}»`, whom};
				case 'fix':
					return {what: a.a ? `снять сбой «${a.a}»` : 'снять все сбои', whom};
				case 'alarm':
					return {what: `авария «${cut(a.a, 24)}»`, whom: 'всем телефонам'};
				case 'alarmoff':
					return {what: 'убрать аварию', whom: 'всем телефонам'};
				case 'chapter':
					return {what: `глава ${a.a}`, whom: 'всем телефонам'};
				case 'countdown':
					return {what: `отсчёт ${a.a} с`, whom: 'всем телефонам'};
				case 'countdownoff':
					return {what: 'убрать отсчёт', whom: 'всем телефонам'};
				case 'module':
					return {what: `функция «${a.a}»: ${a.b}`, whom};
				case 'room':
					return {what: `отсек «${a.a}»: ${a.b}`, whom: 'всем телефонам'};
				case 'ask':
					return {what: `вопрос «${cut(a.a, 24)}»`, whom};
				case 'final':
					return {
						what: a.a === 'after' ? `финал: личное «после» — ${a.b === 'vote' ? 'по решению' : a.b ? `итог ${a.b}` : 'любой итог'}` : a.a === 'off' ? 'финал: убрать чёрный экран' : 'финал: чёрный экран «ожидание»',
						whom: 'всем телефонам'
					};
				case 'censor':
					return {what: /^\d+$/.test(a.a) ? `фильтр цензуры не слушает ${a.a} с` : `фильтр цензуры: ${a.a === 'on' ? 'вернуть' : 'снять у всех'}`, whom: 'всем телефонам'};
				case 'lock':
					return {what: a.a === 'off' ? 'снять блокировку приложений' : 'заблокировать приложения', whom: 'всем телефонам'};
				case 'light':
					return {
						what: a.b === 'auto' ? 'свет: вернуть ходу игры' : `свет ${a.a ? `«${dict.lights?.[a.a] ?? a.a}»` : '— момент не выбран'}${a.b === 'on' ? ': включить' : a.b === 'off' ? ': убрать' : a.b === 'scene' ? ': показать именно этот' : a.sec ? ` на ${a.sec} с` : ': короткое событие'}`,
						whom: 'ленте'
					};
				case 'letterback':
					return {what: 'вернуть письма', whom: 'всем телефонам'};
				default:
					return {what: `команда телефонам: ${(a as {op: string}).op}`, whom: 'всем телефонам'};
			}
		}
		default:
			return {what: `код: ${cut(a.type === 'code' ? a.code : '', 60)}`, whom: terminal};
	}
}
