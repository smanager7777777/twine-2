// «Twine СИГНАЛЫ 2», Терминал-09 (блок К6, часть К6-а — терминальная; Т74-22 а — окно «Задания» в Twine):
// задания раздела ЗДН приложения для телефонов — game.tasks. Своя реализация формата (как SG.normTask
// приложения, «Поля для Twine» — app/05, П-138): id, title, text, reward, note, chapter, who, mode, view,
// after, open, openEvent, openMin, doneEvent, actions. Действие «Задание»: {type: 'task', task: id, op: 'done' | 'open'}.
// Хранение — пассаж «Приложение», строки <<app-task>>{…} (signaly-app.ts, appLists).

import type {AppGame} from './signaly-app';

/* eslint-disable @typescript-eslint/no-explicit-any */

/** id как uid('t') приложения (без импорта модели — signaly-app.ts берёт normTask отсюда). */
const uid = (prefix: string) => prefix + Math.random().toString(36).slice(2, 8);

/** «Кому» (TASK_MODES приложения). */
export const taskModes = ['one', 'team', 'each'];
/** «Что видно» (TASK_VIEWS; виды 352, 417). */
export const taskViews = ['open', 'hideReward', 'hideTask', 'closed'];
/** «Когда открывается» (TASK_OPEN): '' — с начала главы, event — по событию, manual — действием. */
export const taskOpens = ['', 'event', 'manual'];
/** Что делает действие «Задание». */
export const taskOps = ['done', 'open'];

/** Задание со всеми полями — как SG.normTask приложения (новый объект, исходный не меняется). */
export function normTask(raw: unknown): AppGame {
	const t: AppGame = raw && typeof raw === 'object' && !Array.isArray(raw) ? {...(raw as AppGame)} : {};
	const open = t.open === 'min' ? 'manual' : taskOpens.includes(t.open) ? t.open : '';

	return {
		...t,
		id: t.id || uid('t'),
		title: String(t.title || 'Задание'),
		text: String(t.text || ''),
		reward: String(t.reward || ''),
		note: String(t.note || ''),
		chapter: Math.max(1, parseInt(t.chapter, 10) || 1),
		who: Array.isArray(t.who) ? t.who : [],
		mode: taskModes.includes(t.mode) ? t.mode : 'one',
		view: taskViews.includes(t.view) ? t.view : 'open',
		after: Array.isArray(t.after) ? t.after.filter((x: unknown) => typeof x === 'string' && x) : [],
		open,
		openEvent: String(t.openEvent || ''),
		openMin: Math.max(0, Number(t.openMin) || 0),
		doneEvent: String(t.doneEvent || ''),
		actions: Array.isArray(t.actions) ? t.actions : []
	};
}

/** Новое задание (как «+ Добавить» вкладки «Задания» редактора приложения). */
export function newTask(chapter = 1): AppGame {
	return normTask({chapter});
}

/** Подпись задания в списках: «гл.N · Название». */
export const taskLabel = (t: AppGame) => `гл.${Math.max(1, parseInt(t.chapter, 10) || 1)} · ${t.title || t.id}`;

/** Задания, которые может ждать t («после заданий»): другие, не позже его главы (как форма редактора). */
export function afterChoices(tasks: AppGame[], t: AppGame): AppGame[] {
	const ch = Math.max(1, parseInt(t.chapter, 10) || 1);

	return tasks.filter(x => x && x.id !== t.id && (Math.max(1, parseInt(x.chapter, 10) || 1)) <= ch);
}

/** Убрать задание: ссылки на него в «после» других заданий и в действиях «Задание» — пустые (как удаление в редакторе). */
export function withoutTask(tasks: AppGame[], id: string): AppGame[] {
	return tasks
		.filter(t => t.id !== id)
		.map(t => ({
			...t,
			after: (Array.isArray(t.after) ? t.after : []).filter((x: string) => x !== id),
			actions: (Array.isArray(t.actions) ? t.actions : []).map((a: AppGame) => (a && a.type === 'task' && a.task === id ? {...a, task: ''} : a))
		}));
}

/** Кандидаты задания: «Кто» среди персонажей пакета; пусто — все (SG.taskCands). */
export function taskCandidates(accountIds: string[], t: AppGame): string[] {
	const who = Array.isArray(t.who) ? t.who.map(String) : [];

	return who.length ? who.filter(id => accountIds.includes(id)) : accountIds;
}

/**
 * Ошибки и предупреждения заданий — как taskProblems приложения (П47): удалённое в «после», круг,
 * «по событию» без события, «Кто» без персонажей пакета; предупреждение — «нечем выполнить».
 */
export function taskProblems(game: AppGame, err: (text: string) => void, warn: (text: string) => void) {
	const T = (Array.isArray(game.tasks) ? game.tasks : []).filter((t: unknown) => t && typeof t === 'object').map(normTask);
	const used = JSON.stringify([game.codes, game.rules, game.games, game.apps, T]);
	const byId = (id: string) => T.find((x: AppGame) => x.id === id);
	const accIds = (Array.isArray(game.accounts) ? game.accounts : []).map((a: AppGame) => String(a.id));

	T.forEach((t: AppGame) => {
		const nm = `«${t.title}»`;

		t.after.forEach((id: string) => {
			if (!byId(id)) {
				err(`Задание ${nm}: в «после заданий» — удалённое задание.`);
			}
		});
		if (t.open === 'event' && !t.openEvent) {
			err(`Задание ${nm}: открывается по событию, но событие не указано.`);
		}
		if (t.who.length && !taskCandidates(accIds, t).length) {
			err(`Задание ${nm}: в «Кто» нет ни одного персонажа пакета.`);
		}
		if (!t.doneEvent && !used.includes(`"task":"${t.id}"`)) {
			warn(`Задание ${nm}: его нечем выполнить (нет действия «Задание → выполнено» у кода, правила, мини-игры и нет события) — только с пульта.`);
		}

		const seen: Record<string, boolean> = {};
		const stack = [t.id];

		while (stack.length) {
			const x = byId(stack.pop()!);

			if (!x) {
				continue;
			}

			let found = false;

			for (const a of x.after) {
				if (a === t.id) {
					err(`Задание ${nm}: круг в «после заданий» — оно ждёт само себя.`);
					found = true;
					break;
				}
				if (!seen[a]) {
					seen[a] = true;
					stack.push(a);
				}
			}
			if (found) {
				break;
			}
		}
	});
}
