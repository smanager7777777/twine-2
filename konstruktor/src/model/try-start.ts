// Конструктор СИГНАЛЫ (КН-07): «Попробовать» у задания, QR-кода и события — терминал и телефон сразу в том состоянии,
// где это работает: нужная глава, прежние задания выполнены, условия верны, на терминале — экран, который с этим связан.

import type {AppGame} from '../../../src/util/signaly/signaly-app';
import {taskChapter} from './phone-phrases';
import {sendersOf, Way, waysToTask} from './phone-side';
import {emptySetup, Setup} from './satisfy';
import {Use, UseIndex, usesOf} from './uses';

export interface TryStart {
	/** Чей телефон открыть. */
	acc?: string;
	chapter: number;
	/** Задания, которые к этому моменту уже выполнены. */
	done: string[];
	/** Задание, которое сейчас на телефоне. */
	task?: {id: string; title: string};
	/** Отсеки, которые должны быть открыты: id → статус. */
	rooms: Record<string, string>;
	/** Чем продолжить: коды, слова, события. */
	ways: Way[];
	/** Заголовок над ними: «Как выполнить». */
	title: string;
	/** Как ещё, словами: осмотр, особое задание. */
	note?: string;
	/** Слова, на которые телефон отзывается сам (голосовой код). */
	say?: string;
	/** Событие, которое пробуют. */
	send?: string;
}

export interface StartTrial {
	screen: string;
	setup: Setup;
	start: TryStart;
}

const list = (v: unknown): AppGame[] => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);
const ids = (v: unknown): string[] => (Array.isArray(v) ? v.map(String).filter(Boolean) : []);

/** Экран терминала, который с этим связан; своего нет — главный. Пульт мастера и события не подходят. */
function screenFor(uses: Use[], home: string, skip: string[] = []) {
	const found = uses.find(u => u.what === 'Экран' && u.place.kind === 'screen' && !/делает вид/.test(u.how) && !skip.includes(u.place.name));

	return found?.place.kind === 'screen' ? found.place.name : home;
}

/** Условие телефона «переменная — значение»: какое поставить, чтобы было верно. */
function meet(w: AppGame, setup: Setup, game: AppGame, acc: string) {
	const n = Number(w.value);
	const raw: string | number = w.value === '' || !isFinite(n) ? String(w.value ?? '') : n;
	const value = typeof raw === 'number' ? (w.op === '>' || w.op === '!=' ? raw + 1 : w.op === '<' ? raw - 1 : raw) : w.op === '!=' ? `${raw}?` : raw;

	if (!w.var) {
		return;
	}
	if (list(game.shared).some(v => v.name === w.var && v.personal)) {
		(setup.personal = setup.personal ?? []).push({acc: String(w.acc || acc), name: String(w.var), value: Number(value) || 0});
	} else {
		setup.vars[String(w.var)] = value;
	}
}

export function taskTrial(ix: UseIndex, id: string, home: string): StartTrial | undefined {
	const {game} = ix;
	const task = list(game.tasks).find(t => String(t.id) === id);

	if (!task) {
		return undefined;
	}

	// Всё, что должно быть сделано раньше, — и то, чего ждут они сами.
	const done = new Set<string>();
	const before = (t: AppGame) =>
		ids(t.after).forEach(x => {
			const other = x !== id && !done.has(x) && list(game.tasks).find(y => String(y.id) === x);

			if (other) {
				done.add(x);
				before(other);
			}
		});

	before(task);

	const setup = emptySetup();
	const uses = [...(task.doneEvent ? usesOf(ix, {kind: 'event', name: task.doneEvent}) : []), ...usesOf(ix, {id, kind: 'task'})];

	if (task.open === 'event' && task.openEvent) {
		setup.got[`event|${task.openEvent}|`] = 1;
	}
	return {
		// На терминале нужнее экран, который задание ждёт, чем плитка на главном.
		screen: screenFor(uses, home, ['Пульт']),
		setup,
		start: {
			acc: ids(task.who)[0] ?? (list(game.accounts)[0]?.id as string | undefined),
			chapter: taskChapter(task),
			done: [...done],
			note: task.examApp
				? `На телефоне прибором «${list(game.apps).find(a => a.id === task.examApp)?.name ?? task.examApp}» сканируют бейджи: «Скан» внизу, бейджи — в списке кодов.`
				: task.perf
				? 'Ведёт само приложение: откройте задание на телефоне.'
				: undefined,
			rooms: {},
			task: {id, title: String(task.title || id)},
			title: 'Как выполнить',
			ways: waysToTask(game, id, 'done')
		}
	};
}

export function codeTrial(ix: UseIndex, id: string, home: string): StartTrial | undefined {
	const {game} = ix;
	const code = list(game.codes).find(c => String(c.id) === id);

	if (!code) {
		return undefined;
	}

	const variants = list(code.variants);
	const own = variants.find(v => ids(v.who).length);
	const acc = ids(code.who)[0] ?? (own ? ids(own.who)[0] : undefined) ?? (list(game.accounts)[0]?.id as string | undefined);
	const setup = emptySetup();
	const room = list(game.rooms).find(r => r.id === code.room);
	const title = String(code.note || (/^\s*черновик агента/i.test(code.comment ?? '') ? '' : code.comment) || code.qrName || code.label || code.code || code.voice || '');

	list(code.when).forEach(w => meet(w, setup, game, acc ?? ''));
	return {
		// Экран, который только упоминает код (каскад, находки), сам начал бы свою сцену — он не нужен.
		screen: screenFor(usesOf(ix, {code: String(code.code ?? ''), id, kind: 'code'}).filter(u => /показывает|взломе/.test(u.how)), home, ['Пульт']),
		setup,
		start: {
			acc,
			chapter: Math.max(1, Number(code.chapter) || 1, ...(code.who?.length ? [] : own && Number(own.chapter) ? [Number(own.chapter)] : [])),
			done: [],
			rooms: room ? {[room.id]: String(code.roomSt || 'open')} : {},
			say: String(code.voice || '').trim() || undefined,
			title: 'Этот QR-код',
			ways: code.code ? [{app: String(code.app ?? ''), code: String(code.code), kind: 'code', title, who: ids(code.who)}] : []
		}
	};
}

/** Событие: терминал — там, где его ждут; прислать его можно так, как в игре, или сразу. */
export function eventStart(ix: UseIndex, name: string, home: string): StartTrial {
	const ways = sendersOf(ix.game, name);
	const chapters = list(ix.game.chapters).length || 1;
	const fromTask = list(ix.game.tasks).find(t => [t.doneEvent, t.openEvent].some(e => e && String(e).toLowerCase() === name.toLowerCase()));
	const uses = usesOf(ix, {kind: 'event', name});
	const guess = /глава (\d)/i.exec(uses.map(u => u.title).join(' '));

	return {
		screen: screenFor(uses.filter(u => !u.sends), home, ['Пульт']),
		setup: emptySetup(),
		start: {
			acc: ways.flatMap(w => w.who)[0],
			chapter: Math.min(chapters, fromTask ? taskChapter(fromTask) : guess ? Number(guess[1]) : 1),
			done: [],
			rooms: {},
			note: ways.length ? undefined : 'С телефонов его не присылают: это делает терминал или само приложение.',
			send: name,
			title: 'Кто его присылает',
			ways
		}
	};
}
