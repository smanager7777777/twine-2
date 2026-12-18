// «Twine СИГНАЛЫ 2», Терминал-09 (блок К6, часть К6-а — терминальная; Т74-22 а — окно «Задания» в Twine):
// задания раздела ЗДН приложения для телефонов — game.tasks. Своя реализация формата (как SG.normTask
// приложения, «Поля для Twine» — app/05, П-138): id, title, text, reward, note, chapter, who, mode, view,
// after, open, openEvent, openMin, doneEvent, actions. Действие «Задание»: {type: 'task', task: id, op: 'done' | 'open'}.
// Хранение — пассаж «Приложение», строки <<app-task>>{…} (signaly-app.ts, appLists).
// Терминал-10 (К6-б — терминальная; «Поля для Twine» — app/05, П-140): у задания asgBy, picks, infKind; у пакета
// taskBoss и influence (infCfg = SG.infCfg); у действия награды — co («всем участникам задания»). «Проверка» — как
// taskProblems приложения П48: Т79-2 а, Т79-6 а, «назначить больше, чем кандидатов», «назначающий — удалённый персонаж».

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
/** «Назначает» (П-140): '' — запрос назначающему, master — только пульт и правила (скрытые поручения). */
export const taskAsgBy = ['', 'master'];
/** «Влияние за назначение» (TASK_INF приложения; 348, 352). */
export const taskInfKinds = ['task', 'res', 'dispute'];
/** Числа влияния по умолчанию (INF_DEF приложения; Т72-33 а, Т72-34 а). */
export const influenceDefaults: Record<string, number> = {task: 1, res: 1, dispute: 2, thanks: 2, share: 60, top: 3, min: 4, wait: 3};
/** Порядок полей карточки «Назначение и влияние» (как bossCard редактора приложения). */
export const influenceKeys = ['wait', 'task', 'res', 'dispute', 'thanks', 'share', 'top', 'min'];

/** Числа влияния пакета со всеми полями — как SG.infCfg: число ≥ 0, иначе умолчание; top ≥ 1 (целое), share ≤ 100. */
export function infCfg(game: AppGame | undefined): Record<string, number> {
	const x = game && game.influence && typeof game.influence === 'object' ? game.influence : {};
	const o: Record<string, number> = {};

	Object.keys(influenceDefaults).forEach(k => {
		const v = Number(x[k]);

		o[k] = isFinite(v) && v >= 0 && x[k] !== '' && x[k] !== null && x[k] !== undefined ? v : influenceDefaults[k];
	});
	o.top = Math.max(1, Math.round(o.top));
	o.share = Math.min(100, o.share);
	return o;
}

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
		actions: Array.isArray(t.actions) ? t.actions : [],
		asgBy: t.asgBy === 'master' ? 'master' : '',
		picks: Math.max(1, Math.min(8, parseInt(t.picks, 10) || 1)),
		infKind: taskInfKinds.includes(t.infKind) ? t.infKind : 'task'
	};
}

/**
 * Копия задания (Т79-7 а): новый id, «Кто» и «после» — как у исходного; название — с пометкой «(копия)».
 * Встаёт следом за исходным (это делает окно).
 */
export function copyTask(t: AppGame): AppGame {
	const x = normTask(t);

	return normTask({
		...JSON.parse(JSON.stringify(x)),
		id: uid('t'),
		title: `${x.title} (копия)`
	});
}

/** Галочка «всем участникам задания» у действий награды (Т78-4 в): «вместе» и «одному» нескольким (как редактор приложения). */
export const taskHasCo = (t: AppGame) => t.mode === 'team' || (t.mode === 'one' && (parseInt(t.picks, 10) || 1) > 1);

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
		// Т79-2 а (П48): «не позже» раньше, чем у задания из «после» той же главы — то закроется заглушкой раньше своего срока.
		if (t.openMin > 0) {
			t.after.forEach((id: string) => {
				const x = byId(id);

				if (x && x.chapter === t.chapter && x.openMin > t.openMin) {
					warn(`Задание ${nm}: «не позже» (${t.openMin} мин) раньше, чем у задания из «после» «${x.title}» (${x.openMin} мин) — то закроется раньше своего срока.`);
				}
			});
		}
		// П48: «двоим по выбору» и больше — кандидатов не хватает.
		if (t.mode === 'one' && t.picks > 1) {
			const n = taskCandidates(accIds, t).length;

			if (n && n < t.picks) {
				warn(`Задание ${nm}: назначить ${t.picks}, а кандидатов ${n}.`);
			}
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

	// Т79-6 а (П48): действие «Задание» ведёт на удалённое задание — коды, правила, мини-игры, приборы, награды заданий.
	const where: Array<[string, (x: AppGame) => string]> = [
		['codes', c => `код «${c.code || c.note || '?'}»`],
		['rules', r => `правило «${r.name || r.id || '?'}»`],
		['games', x => `мини-игра «${x.name || '?'}»`],
		['apps', a => `прибор «${a.name || '?'}»`],
		['tasks', x => `награда задания «${x.title || '?'}»`]
	];
	const bad: string[] = [];
	const walk = (o: unknown, label: string) => {
		if (Array.isArray(o)) {
			o.forEach(x => walk(x, label));
			return;
		}
		if (!o || typeof o !== 'object') {
			return;
		}

		const a = o as AppGame;

		if (a.type === 'task' && a.task && !byId(a.task) && !bad.includes(label)) {
			bad.push(label);
		}
		Object.keys(a).forEach(k => a[k] && typeof a[k] === 'object' && walk(a[k], label));
	};

	if (T.length || JSON.stringify([game.codes, game.rules, game.games, game.apps]).includes('"type":"task"')) {
		where.forEach(([key, name]) => (Array.isArray(game[key]) ? game[key] : []).forEach((x: AppGame) => x && walk(x, name(x))));
	}
	bad.forEach(label => err(`Действие «Задание» ведёт на удалённое задание: ${label}.`));
	if (game.taskBoss && !accIds.includes(String(game.taskBoss))) {
		err('Задания: назначающий — удалённый персонаж.');
	}
}
