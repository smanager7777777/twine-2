// Конструктор СИГНАЛЫ (КН-07): телефон — словами. Действия и условия кодов, заданий и правил — фразами («открыть файл
// «…» → Первому»), и целиком: когда задание появляется, как его выполняют, что делает QR-код.

import type {AppGame} from '../../../src/util/signaly/signaly-app';
import type {PhoneWords} from '../../../src/dialogs/signaly-app/signaly-phone-words';
import {lightKeys} from '../../../src/util/signaly/signaly-app-light';
import type {Dict} from './names';
import {goodName} from './wire';

/* eslint-disable @typescript-eslint/no-explicit-any */

const list = (v: unknown): AppGame[] => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);
const ids = (v: unknown): string[] => (Array.isArray(v) ? v.map(String).filter(Boolean) : []);
const cut = (s: unknown, n: number) => ((t: string) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t))(String(s ?? '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim());

const modules: Record<string, string> = {
	anon: 'Анонимная отправка',
	chat: 'Связь',
	delay: 'Отложенная отправка',
	dictate: 'Голосовой ввод',
	hack: 'Взлом',
	notes: 'Заметки',
	photo: 'Камера-улика',
	spy: 'Перехват',
	voice: 'Голос'
};
const moduleOn: Record<string, string> = {broken: 'сломать', denied: '«НЕТ ДОСТУПА»', hidden: 'скрыть', on: 'включить', open: 'открыть скрытую программу'};
export const roomWords: Record<string, string> = {better: 'улучшен', locked: 'заблокирован', open: 'открыт', truth: 'правда', unknown: 'неизвестен'};
const depOps: Record<string, string> = {calm: 'снять тягу', go: 'продолжить счётчик', hold: 'приостановить счётчик', off: 'убрать насовсем', start: 'начать сейчас'};
const compare: Record<string, string> = {'!=': 'не', '<': 'меньше', '<=': 'не больше', '=': '—', '>': 'больше', '>=': 'не меньше'};

export interface PhoneNames extends PhoneWords {
	/** Имена персонажей через запятую; никто не назван — «любой». */
	people: (who: unknown, none?: string) => string;
	event: (name: unknown) => string;
	files: (blocks: unknown) => string;
	task: (id: unknown) => string;
	variable: (name: unknown) => string;
}

/** self — кто такой «тот, кто ввёл код»: у задания это тот, кто его выполнил. */
export function phoneNames(game: AppGame, dict: Dict, self = 'тому, кто отсканировал'): PhoneNames {
	const by = (key: string, id: unknown, ...fields: string[]) => {
		const x = list(game[key]).find(y => String(y.id) === String(id));

		return id ? `«${cut(fields.map(f => goodName(x?.[f])).find(Boolean) || id, 60)}»` : '(не выбрано)';
	};
	const person = (id: string) => String(list(game.accounts).find(a => String(a.id) === id)?.name || id);
	const lights = lightKeys(game);
	const people = (who: unknown, none = 'любой') => ids(who).map(person).join(', ') || none;
	const whom = (a: AppGame, hasSelf: boolean) =>
		a.to === 'hit'
			? 'тому, у кого сработало'
			: a.to === 'hands'
			? 'у кого телефон в руках'
			: a.to === 'master'
			? 'мастеру'
			: a.to === 'self' || (a.to == null && hasSelf)
			? hasSelf
				? self
				: 'всем'
			: people(a.to, 'всем');
	const event = (name: unknown) => {
		const n = String(name ?? '').trim();
		const text = goodName(dict.events[n]);

		return n ? `«${n}»${text && text !== n ? ` (${cut(text, 60)})` : ''}` : '(не названо)';
	};
	const variable = (name: unknown) => {
		const n = String(name ?? '').replace(/^\$/, '');

		return n ? `«${cut(dict.vars[n] || n, 60)}»` : '(не выбрано)';
	};
	const task = (id: unknown) => by('tasks', id, 'title');
	const files = (blocks: unknown) => ids(blocks).map(id => by('blocks', id, 'title')).join(', ');
	const say = (a: AppGame, hasSelf: boolean): {what: string; whom: string} => {
		const to = whom(a, hasSelf);

		switch (a.type) {
			case 'open':
				return {what: ids(a.blocks).length ? `открыть ${ids(a.blocks).length > 1 ? 'файлы' : 'файл'} ${files(a.blocks)}` : 'открыть файл (не выбран)', whom: to};
			case 'notify':
				return {what: `уведомление ${a.notice ? by('notices', a.notice, 'title', 'name') : `«${cut([a.title, a.text].filter(Boolean).join(': ') || 'без текста', 70)}»`}`, whom: to};
			case 'unticker':
				return {what: a.notice ? `убрать из бегущей строки ${by('notices', a.notice, 'title', 'name')}` : 'очистить бегущую строку', whom: to};
			case 'alarm':
				return {
					what: `${a.on === false ? 'снять аварию' : 'авария'}${a.alarm ? ` ${by('alarms', a.alarm, 'name', 'title')}` : ''}`,
					whom: a.one ? people(a.accs, hasSelf ? self : 'тому, у кого сработало') : 'всем'
				};
			case 'glitch':
				return {what: `сбой ${by('glitches', a.glitch, 'name', 'title')}`, whom: to};
			case 'fix':
				return {what: a.glitch ? `убрать сбой ${by('glitches', a.glitch, 'name', 'title')}` : 'убрать все сбои', whom: to};
			case 'module':
				return {what: `функция «${modules[a.module ?? 'chat'] ?? a.module}» — ${moduleOn[a.on ?? 'on'] ?? a.on}`, whom: to};
			case 'app':
				return {what: `дать предмет ${by('apps', a.app, 'name')}`, whom: to};
			case 'chapter':
				return {what: `начать главу ${Number(a.n) || 2}`, whom: 'всем'};
			case 'term': {
				const personal = list(game.shared).some(v => v.name === String(a.name ?? '').replace(/^\$/, '') && v.personal);
				const n = Number(a.value);

				return {
					what: `${variable(a.name)} ${a.op === 'add' ? (n < 0 ? `− ${-n}` : `+ ${Number(a.value) || a.value || 0}`) : `= ${a.value === '' || a.value == null ? 'пусто' : a.value}`}`,
					whom: personal ? (ids(a.accs).includes('*') ? 'у всех' : people(a.accs, hasSelf ? self : 'у каждого')) : ''
				};
			}
			case 'event':
				return {what: `прислать событие ${event(a.name)}`, whom: 'терминалу и правилам'};
			case 'countdown':
				return a.on === false ? {what: 'убрать отсчёт', whom: 'всем'} : {what: `отсчёт ${Number(a.seconds) || 0} с${a.title ? ` «${cut(a.title, 40)}»` : ''}`, whom: 'всем'};
			case 'vote':
				return {what: `голосование ${by('votes', a.vote, 'name', 'title')}`, whom: 'всем'};
			case 'color':
				return {
					what: a.mode === 'set' ? 'поменять цвет экрана' : a.mode === 'any-on' ? 'разрешить менять цвет' : a.mode === 'any-off' ? 'запретить менять цвет' : 'предложить сменить цвет',
					whom: to
				};
			case 'torch':
				return {what: `мигнуть фонариком ${Number(a.n) || 3} раз`, whom: to};
			case 'beep':
				return {what: `короткий сигнал${a.sound === 'ok' ? ' «успех»' : a.sound === 'err' ? ' «ошибка»' : ''}${a.loud ? ', громко' : a.quiet === true ? ', тихо' : ''}`, whom: to};
			case 'game':
				return {what: `мини-игра ${by('games', a.game, 'name', 'title')}${Number(a.level) > 1 ? `, уровень ${a.level}` : ''}`, whom: to};
			case 'spykind':
				return {
					what: `${a.on === false ? 'закрыть' : 'открыть'} перехват: ${[a.text && 'текст', a.sound && 'звук', a.video && 'видео'].filter(Boolean).join(', ') || 'ничего не отмечено'}`,
					whom: people(a.accs, hasSelf ? self : 'тому, у кого сработало')
				};
			case 'task':
				return {what: `задание ${task(a.task)} — ${a.op === 'open' ? 'открыть' : a.op === 'drop' ? 'снять' : 'выполнено'}`, whom: a.op === 'drop' && ids(a.accs).length ? people(a.accs) : ''};
			case 'ask':
				return {what: `спросить «${cut(a.title || a.text || 'без вопроса', 60)}»: ${a.yes || 'да'} / ${a.no || 'нет'}`, whom: to};
			case 'room':
				return {what: `отсек ${by('rooms', a.room, 'name')} — ${roomWords[a.st || 'open'] ?? a.st}`, whom: ''};
			case 'dep':
				return {what: `зависимость${a.dep ? ` ${by('deps', a.dep, 'name')}` : ''}: ${depOps[a.op ?? 'calm'] ?? a.op}`, whom: to};
			case 'censor':
				return {what: `фильтр цензуры: ${a.op === 'on' ? 'включить' : a.op === 'hold' ? `не слушать ${Number(a.sec) || 60} с` : 'выключить'}`, whom: to};
			case 'temp':
				return a.op === 'stop' ? {what: 'временный перехват больше никому не открывать', whom: ''} : {what: 'открыть временный перехват', whom: to};
			case 'duel':
				return {what: 'потасовка', whom: people(a.to, 'все')};
			case 'speech':
				return {what: `${a.on === false ? 'остановить речь' : 'речь с телефонов'} ${by('speeches', a.speech, 'name')}`, whom: ''};
			case 'topline':
				return {what: a.text ? `строка вверху экрана «${cut(a.text, 50)}»` : 'убрать строку вверху экрана', whom: 'всем'};
			case 'lock':
				return {what: a.on === false ? 'снять блокировку приложений' : 'заблокировать приложения', whom: 'всем'};
			case 'final':
				return {what: a.st === 'after' ? 'финал: личное «после»' : a.st === 'off' ? 'финал: убрать' : 'финал: ожидание решения', whom: 'всем'};
			case 'light': {
				const name = lights.find(x => x.id === a.key)?.name ?? a.key;

				return {
					what: a.op === 'auto' ? 'свет: вернуть ходу игры' : `свет ${name ? `«${name}»` : '— момент не выбран'}${a.op === 'on' ? ': включить' : a.op === 'off' ? ': убрать' : a.op === 'scene' ? ': показать именно этот' : Number(a.seconds) ? ` на ${a.seconds} с` : ': короткое событие'}`,
					whom: 'ленте'
				};
			}
			case 'letterback':
				return {what: 'письма вернулись', whom: 'всем'};
			default:
				return {what: `другое действие (${String(a.type)})`, whom: ''};
		}
	};

	return {
		action(a, hasSelf) {
			const p = say(a, hasSelf);
			const extra = [a.co ? 'у всех участников' : '', a.rnd ? 'случайное: выпадет одно из отмеченных' : '', a.cmp === 'min' ? 'у кого меньше' : a.cmp === 'max' ? 'остальным' : ''].filter(Boolean);

			return extra.length ? {what: p.what, whom: [p.whom, `(${extra.join('; ')})`].filter(Boolean).join(' ')} : p;
		},
		event,
		files,
		people,
		self,
		task,
		variable,
		when(w) {
			const personal = list(game.shared).some(v => v.name === w.var && v.personal);
			const op = String(w.op || '>=');

			return `${variable(w.var)} ${compare[op] ?? op} ${String(w.value ?? '') || 'пусто'}${Number(w.win) > 0 ? ` за последние ${w.win} мин` : ''}${personal ? ` — ${w.acc ? `у персонажа ${people([w.acc])}` : 'у того, кто сканирует'}` : ''}`;
		}
	};
}

/* ----- Задание целиком ----- */

export const taskChapter = (t: AppGame) => Math.max(1, parseInt(t.chapter, 10) || 1);

/** Кому и как: «Первый, Второй — вместе». */
export function taskWhom(t: AppGame, n: PhoneNames): string {
	const who = n.people(t.who, 'все персонажи');
	const many = ids(t.who).length !== 1;

	return t.mode === 'team'
		? `${who}${many ? ' — вместе, хватит одного' : ''}`
		: t.mode === 'each'
		? `${who}${many ? ' — каждому своё' : ''}`
		: `${who}${many ? ` — ${Number(t.picks) > 1 ? `${t.picks} из них` : 'одному из них'}, ${t.asgBy === 'master' ? 'выбирает мастер' : 'выбирает назначающий'}` : ''}`;
}

/** Когда появляется у игроков. */
export function taskOpensWhen(t: AppGame, n: PhoneNames, chapterMin = 0): string {
	const after = ids(t.after);
	const parts = [
		t.open === 'event' ? `когда пришло событие ${n.event(t.openEvent)}` : t.open === 'manual' ? 'когда его откроет QR-код, правило или мастер' : `с начала главы ${taskChapter(t)}`
	];
	const min = Number(t.openMin) || chapterMin;

	if (after.length) {
		parts.push(`после ${after.length > 1 ? 'заданий' : 'задания'} ${after.map(n.task).join(', ')}`);
	}
	return `${parts.join(' и ')}${min && t.open !== '' ? `; не позже ${min}-й минуты главы` : min && after.length ? `; не позже ${min}-й минуты главы` : ''}`;
}

/* ----- Файл, предмет, правило (КН-08) ----- */

/** Когда файл появляется: «до игры», «с главы 2», «сразу в начале главы 1». */
export function fileWhen(b: AppGame): string {
	const n = b.chapter === undefined || b.chapter === '' ? 1 : Number(b.chapter) || 0;

	return n === 0 ? 'выдан до игры' : b.start ? `сам, в начале главы ${n}` : `с главы ${n} — когда его откроют`;
}

/** Глава правила: 0 — работает в любой. */
export const ruleChapter = (r: AppGame): number => (r.on === 'chapter' ? Math.max(1, Number(r.chapter) || 1) : ids(r.chapters).length === 1 ? Number(r.chapters[0]) || 0 : 0);

/** Отчего срабатывает правило. sensor — название датчика телефона. */
export function ruleWhen(r: AppGame, n: PhoneNames, sensor: (id: string) => string = id => id): string {
	const min = Number(r.minutes) || 0;
	const after = min ? `через ${min} мин после ` : 'сразу в ';
	const only = r.on !== 'chapter' && ids(r.chapters).length ? `, только в ${ids(r.chapters).length > 1 ? 'главах' : 'главе'} ${ids(r.chapters).join(', ')}` : '';
	const what = () => {
		switch (r.on) {
			case 'chapter':
				return `${after}начал${min ? 'а' : 'е'} главы ${ruleChapter(r)}`;
			case 'dayend':
				return 'когда день завершён: все нажали «Закончить день»';
			case 'every':
				return `каждые ${min} мин`;
			case 'interend':
				return min ? `через ${min} мин после интерлюдии` : 'когда интерлюдия закончилась';
			case 'limit':
				return `когда счётчик ${n.variable(r.var)} дошёл до ${r.side === 'min' ? 'нижнего' : 'верхнего'} предела`;
			case 'phone':
				return `когда на телефоне: ${sensor(String(r.sensor || 'shake'))}${ids(r.who).length ? ` — ${n.people(r.who)}` : ''}`;
			case 'skew':
				return r.side ? `когда перекос влияния: ${n.people(r.acc ? [r.acc] : [], 'любой')} стал «${r.side === 'top' ? 'верхним' : 'нижним'}»` : 'когда у кого-то перекос влияния';
			case 'var':
				return r.var ? `когда ${n.when({...r, op: r.op || '='}).replace(/ — у того, кто сканирует$/, ' — у любого персонажа')}` : 'когда счётчик (не выбран)…';
			default:
				return r.event ? `когда пришло событие ${n.event(r.event)}` : 'когда пришло событие (не названо)';
		}
	};

	return `${what()}${only}`;
}

/* ----- QR-код целиком ----- */

export const toolWords: Record<string, string> = {look: 'осмотреть', spec: 'особое', use: 'использовать'};

/** Чем сканируют: «осмотреть», «Щуп», «сканер». */
export const codeTool = (c: AppGame, game: AppGame) => {
	const app = String(c.app ?? '');

	return !app ? 'сканер' : toolWords[app] ?? String(list(game.apps).find(a => String(a.id) === app)?.name || app);
};

/** Что ещё должно быть, чтобы код сработал. */
export function codeLimits(c: AppGame, n: PhoneNames, game: AppGame): string[] {
	const out: string[] = [];

	if (Number(c.chapter) > 1) {
		out.push(`с главы ${c.chapter}`);
	}
	if (c.room) {
		const room = String(list(game.rooms).find(r => r.id === c.room)?.name || c.room);

		out.push(`отсек «${room}» ${c.roomSt ? `— ${roomWords[c.roomSt] ?? c.roomSt}` : 'уже открыт'}`);
	}
	list(c.when).forEach(w => out.push(n.when(w)));
	if (Number(c.limit) > 0) {
		out.push(`не больше ${c.limit} раз за игру`);
	}
	if (c.perAcc) {
		out.push('каждому — один раз');
	}
	if (Number(c.sign) > 1) {
		out.push(`нужны ${c.sign} человека сразу`);
	}
	return out;
}

/** Все действия кода по порядку: что сразу после скана. */
export const codeActions = (c: AppGame): AppGame[] => list(c.actions);
