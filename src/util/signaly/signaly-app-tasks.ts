// «Twine СИГНАЛЫ 2», Терминал-09 (блок К6, часть К6-а — терминальная; Т74-22 а — окно «Задания» в Twine):
// задания раздела ЗДН приложения для телефонов — game.tasks. Своя реализация формата (как SG.normTask
// приложения, «Поля для Twine» — app/05, П-138): id, title, text, reward, note, chapter, who, mode, view,
// after, open, openEvent, openMin, doneEvent, actions. Действие «Задание»: {type: 'task', task: id, op: 'done' | 'open'}.
// Хранение — пассаж «Приложение», строки <<app-task>>{…} (signaly-app.ts, appLists).
// Терминал-10 (К6-б — терминальная; «Поля для Twine» — app/05, П-140): у задания asgBy, picks, infKind; у пакета
// taskBoss и influence (infCfg = SG.infCfg); у действия награды — co («всем участникам задания»). «Проверка» — как
// taskProblems приложения П48: Т79-2 а, Т79-6 а, «назначить больше, чем кандидатов», «назначающий — удалённый персонаж».
// Терминал-11 («Поля для Twine» — app/05, П-142…П-144): у задания low, getActions, endMode, opt, ideo; у пакета
// influence.read / idle / hold и ideo (normIdeo = SG.normIdeo); dayProblems — как dayProblems приложения П51:
// что может держать «конец дня» вечно, номера, особые задания (эфир — signaly-app-radio.ts, preAir).
// Терминал-12 («Поля для Twine» — app/05, П-146; Т85-24 в, 25 б): у задания till («действует до главы»), у действия награды
// rnd («случайное из отмеченных»), у «Благодарности» task; прежние награды по счёту — только если есть; taskMins — срок
// «не позже» по умолчанию для главы: подставляется в openMin при сборке пакета (withTaskMins), приложению менять нечего.
// Терминал-13 (Т87-1 б, 2 а, 3 б): следующему в цепочке — на 15 минут позже; сроки глав по умолчанию (defaultTaskMins); свои
// сроки у сюжетных файлов (fileMins) — только личным.

import type {AppGame} from './signaly-app';
import {mPairOf} from './signaly-app-story';
import {normPerf} from './signaly-app-needs';
import {packWays} from './signaly-app-ways';
import {each} from './signaly-problem-at';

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
export const taskOps = ['done', 'open', 'drop'];
/** «Назначает» (П-140): '' — запрос назначающему, master — только пульт и правила (скрытые поручения). */
export const taskAsgBy = ['', 'master'];
/** «Влияние за назначение» (TASK_INF приложения; 348, 352). */
export const taskInfKinds = ['task', 'res', 'dispute'];
/** «В конце главы (не выполнено)» (TASK_END, П-143): self — «само», с наградой; drop — «снимается», без награды. */
export const taskEnds = ['self', 'drop'];
/** Числа влияния по умолчанию (INF_DEF приложения; Т72-33 а, Т72-34 а). */
export const influenceDefaults: Record<string, number> = {task: 1, res: 1, dispute: 2, thanks: 2, share: 60, top: 3, min: 4, wait: 3, read: 5, idle: 3, hold: 5, rest: 10};
/** Порядок полей карточки «Назначение и влияние» (как bossCard редактора приложения). */
export const influenceKeys = ['wait', 'task', 'res', 'dispute', 'thanks', 'share', 'top', 'min', 'read', 'idle', 'hold', 'rest'];

/** Числа влияния пакета со всеми полями — как SG.infCfg: число ≥ 0, иначе умолчание; top ≥ 1 (целое), share ≤ 100, read ≥ 0,5, hold 1–30. */
export function infCfg(game: AppGame | undefined): Record<string, number> {
	const x = game && game.influence && typeof game.influence === 'object' ? game.influence : {};
	const o: Record<string, number> = {};

	Object.keys(influenceDefaults).forEach(k => {
		const v = Number(x[k]);

		o[k] = isFinite(v) && v >= 0 && x[k] !== '' && x[k] !== null && x[k] !== undefined ? v : influenceDefaults[k];
	});
	o.top = Math.max(1, Math.round(o.top));
	o.share = Math.min(100, o.share);
	o.read = Math.max(0.5, o.read);
	o.hold = Math.max(1, Math.min(30, o.hold));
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
		infKind: taskInfKinds.includes(t.infKind) ? t.infKind : 'task',
		low: !!t.low,
		getActions: Array.isArray(t.getActions) ? t.getActions : [],
		endMode: t.endMode === 'drop' ? 'drop' : 'self',
		opt: !!t.opt,
		till: Math.max(0, parseInt(t.till, 10) || 0),
		ideo: !!t.ideo,
		// С4-2 (П-185): что об этом задании можно ассистенту: '' — нельзя, all — всем вслух, secret — тайное.
		orc: t.orc === 'all' || t.orc === 'secret' ? t.orc : '',
		// Экспресс Т24: сколько минут занимает — только для «Карты занятости»; телефоны его не читают (0 — нет, не пишется).
		...(t.takes === undefined ? {} : {takes: Number(t.takes) > 0 ? Number(t.takes) : undefined}),
		// Экспресс Т19 (П-154, П-155): осмотр и особое задание, которое ведёт приложение.
		...normPerf(t)
	};
}

/** Последняя глава задания с учётом «действует до главы» (SG.taskLast). */
export const taskLast = (t: AppGame) => Math.max(Math.max(1, parseInt(t.chapter, 10) || 1), Number(t.till) || 0);

/** «Благодарность» и прежние награды особых заданий по счёту (game.ideo) — как SG.normIdeo приложения (П-144, П-146). */
export function normIdeo(raw: unknown): AppGame {
	const x: AppGame = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as AppGame) : {};
	const th: AppGame = x.thanks && typeof x.thanks === 'object' ? x.thanks : {};

	return {
		first: (Array.isArray(x.first) ? x.first : [])
			.filter((r: unknown) => r && typeof r === 'object')
			.map((r: AppGame) => ({
				id: r.id || uid('if'),
				who: Array.isArray(r.who) ? r.who : [],
				text: String(r.text || ''),
				actions: Array.isArray(r.actions) ? r.actions : []
			})),
		restText: String(x.restText || ''),
		rest: Array.isArray(x.rest) ? x.rest : [],
		thanks: {
			on: !!th.on,
			task: String(th.task || ''),
			chapter: Math.max(1, parseInt(th.chapter, 10) || 1),
			title: String(th.title || ''),
			text: String(th.text || '')
		}
	};
}

/** Есть ли прежние награды «за первое / за следующее» (П51): в новом пакете их нет, показываются только из старого. */
export function oldIdeoRewards(raw: unknown): boolean {
	const x = normIdeo(raw);

	return x.first.length > 0 || x.rest.length > 0 || x.restText !== '';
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

/**
 * Т81-2 б: задание сменило главу — встаёт в конец новой главы (переносится в пакете за последнее её задание).
 * Возвращает новый список и номер задания в нём.
 */
export function moveToChapterEnd(tasks: AppGame[], i: number, chapter: number): {tasks: AppGame[]; index: number} {
	const ch = (t: AppGame) => Math.max(1, parseInt(t.chapter, 10) || 1);
	const moved = {...tasks[i], chapter};
	const rest = tasks.filter((_, k) => k !== i);
	let at = -1;

	rest.forEach((t, k) => {
		if (ch(t) === chapter) {
			at = k;
		}
	});
	// в новой главе заданий ещё нет — место в пакете не важно: остаётся своё
	at = at < 0 ? i : at + 1;
	return {tasks: [...rest.slice(0, at), moved, ...rest.slice(at)], index: at};
}

/** Т81-3 а: «Найти» — по названию и тексту задания (без учёта регистра и «ё»). */
export function taskFound(t: AppGame, query: string): boolean {
	const plain = (s: unknown) => String(s ?? '').toLowerCase().replace(/ё/g, 'е');
	const q = plain(query).trim();

	return !q || plain(t.title).includes(q) || plain(t.text).includes(q);
}

/** Т85-25 б: «Чьё» — задания персонажа и общие (в «Кто» никого не отмечено); '' — все. */
export const taskOfPerson = (t: AppGame, acc: string) => !acc || !Array.isArray(t.who) || !t.who.length || t.who.map(String).includes(acc);

/* ----- срок «не позже» по умолчанию для главы (Т85-24 в) ----- */

/** Сроки по главам: {'1': минут}; пустые и нулевые — нет. */
export function normTaskMins(raw: unknown): Record<string, number> {
	const out: Record<string, number> = {};

	if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
		Object.keys(raw).forEach(k => {
			const n = parseInt(k, 10);
			const v = Number((raw as AppGame)[k]);

			if (n >= 1 && isFinite(v) && v > 0) {
				out[String(n)] = v;
			}
		});
	}
	return out;
}

/**
 * Может ли задание не открыться и держать «конец дня» (условие ошибки dayProblems приложения): личное, не «необязательное»,
 * открывается не с начала главы, своего «не позже» нет. Общее (кандидатов больше, чем назначить) никого не держит.
 */
export function taskNeedsMin(accountIds: string[], raw: AppGame): boolean {
	const t = normTask(raw);

	return !t.opt && !(t.openMin > 0) && !(t.mode === 'one' && taskCandidates(accountIds, t).length > t.picks) && !!(t.open || t.after.length);
}

/** Т87-2 а: сроки по умолчанию, пока в истории их не меняли, — глава: минут от начала (ноль у главы — срока нет). */
export const defaultTaskMins: Record<string, number> = {'1': 150, '2': 105, '3': 90};
/** Т87-3 б: то же для сюжетных файлов — раньше заданий на полчаса: файлы нужны до заданий по ним. */
export const defaultFileMins: Record<string, number> = {'1': 120, '2': 75, '3': 60};
/** Т87-1 б: следующему заданию цепочки — на столько минут позже, чем предыдущему. */
export const chainStep = 15;

/** Сроки глав истории: поле не трогали — по умолчанию; трогали — что записано (пусто — сроков нет). */
export const taskMinsOf = (game: AppGame) => (game.taskMins === undefined ? {...defaultTaskMins} : normTaskMins(game.taskMins));
export const fileMinsOf = (game: AppGame) => (game.fileMins === undefined ? {...defaultFileMins} : normTaskMins(game.fileMins));

const chapterNum = (x: AppGame) => Math.max(1, parseInt(x.chapter, 10) || 1);

/**
 * Файлу главы нужен срок (условие ошибки dayProblems приложения): сюжетный, не «необязательный», открывается не сразу, не «до
 * игры», не «М» другого файла, своего срока нет. personal — только личные: файл для всех («Кому» пусто) сам не открывается —
 * иначе находка одного пришла бы на все телефоны; такому срок ставит автор.
 */
export function fileNeedsMin(blocks: AppGame[], b: AppGame, personal = false): boolean {
	return (
		!!b.story &&
		!b.opt &&
		!b.start &&
		!(Number(b.openMin) > 0) &&
		String(b.chapter) !== '0' &&
		!mPairOf(blocks, b) &&
		(!personal || (Array.isArray(b.who) && b.who.length > 0))
	);
}

/** Пакет для телефонов: заданиям и файлам без своего срока — срок главы; пометка openDef — чтобы обратная загрузка его сняла. */
export function withTaskMins(game: AppGame): AppGame {
	const mins = taskMinsOf(game);
	const fileMins = fileMinsOf(game);
	const ids = (Array.isArray(game.accounts) ? game.accounts : []).map((a: AppGame) => String(a.id));
	const isItem = (x: unknown) => !!x && typeof x === 'object';
	const out: AppGame = {...game};

	if (Object.keys(mins).length && Array.isArray(game.tasks)) {
		const byId = new Map<string, AppGame>(game.tasks.filter(isItem).map((t: AppGame) => [String(t.id), t]));
		const known = new Map<string, number>();
		// Т87-1 б: срок задания цепочки — не раньше, чем через 15 мин после срока каждого из его «после» той же главы.
		const minOf = (t: AppGame, path: string[]): number => {
			const id = String(t.id);
			const own = Number(t.openMin) || 0;
			const min = mins[String(chapterNum(t))] ?? 0;

			if (own > 0 || !min || !taskNeedsMin(ids, t)) {
				return own;
			}
			if (known.has(id)) {
				return known.get(id)!;
			}

			let late = min;

			(Array.isArray(t.after) ? t.after : []).forEach((a: unknown) => {
				const x = byId.get(String(a));

				// круг в «после заданий» — ошибка «Проверки»; здесь — только не зациклиться
				if (x && x !== t && chapterNum(x) === chapterNum(t) && !path.includes(String(x.id))) {
					const before = minOf(x, [...path, id]);

					late = Math.max(late, before > 0 ? before + chainStep : 0);
				}
			});
			if (!path.length) {
				known.set(id, late);
			}
			return late;
		};

		const tasks = game.tasks.map((t: AppGame) => {
			const min = isItem(t) && !(Number(t.openMin) > 0) ? minOf(t, []) : 0;

			return min > 0 ? {...t, openMin: min, openDef: min} : t;
		});

		out.tasks = tasks.some((t: AppGame, i: number) => t !== game.tasks[i]) ? tasks : game.tasks;
	}
	if (Object.keys(fileMins).length && Array.isArray(game.blocks)) {
		const list = game.blocks.filter(isItem);
		const blocks = game.blocks.map((b: AppGame) => {
			const min = isItem(b) && fileNeedsMin(list, b, true) ? fileMins[String(chapterNum(b))] : 0;

			return min ? {...b, openMin: min, openDef: min} : b;
		});

		out.blocks = blocks.some((b: AppGame, i: number) => b !== game.blocks[i]) ? blocks : game.blocks;
	}
	return out;
}

/** Пакет → история: подставленный срок снять (поменяли его в редакторе приложения — остаётся как свой). */
export function withoutTaskMins(game: AppGame): AppGame {
	const clean = (list: unknown) =>
		!Array.isArray(list)
			? list
			: list.map((t: AppGame) => {
					if (!t || typeof t !== 'object' || t.openDef === undefined) {
						return t;
					}

					const {openDef, ...x} = t;

					return Number(x.openMin) === Number(openDef) ? {...x, openMin: 0} : x;
			  });
	const out: AppGame = {...game};

	['tasks', 'blocks'].forEach(k => {
		if (Array.isArray(game[k])) {
			out[k] = clean(game[k]);
		}
	});
	return out;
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
	const clean = (list: unknown) => withoutTaskActions(list, id);

	return tasks
		.filter(t => t.id !== id)
		.map(t => ({
			...t,
			after: (Array.isArray(t.after) ? t.after : []).filter((x: string) => x !== id),
			actions: clean(t.actions),
			...(Array.isArray(t.getActions) ? {getActions: clean(t.getActions)} : {})
		}));
}

/** Действия без ссылки на удалённое задание: «Задание» остаётся, но задание в нём не выбрано. */
export function withoutTaskActions(actions: unknown, id: string): AppGame[] {
	return (Array.isArray(actions) ? actions : []).map((a: AppGame) => (a && a.type === 'task' && a.task === id ? {...a, task: ''} : a));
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
export function taskProblems(
	game: AppGame,
	/** id — задание, о котором строка (Т81-5 а: «!» в списке и текст над формой). */
	err: (text: string, id?: string) => void,
	warn: (text: string, id?: string) => void
) {
	const T = (Array.isArray(game.tasks) ? game.tasks : []).filter((t: unknown) => t && typeof t === 'object').map(normTask);
	// Экспресс Т29: выполнить может что угодно в пакете, а «Как выполняется», осмотр и событие — и без действий (П75).
	const ways = packWays({...game, tasks: T});
	const byId = (id: string) => T.find((x: AppGame) => x.id === id);
	const accIds = (Array.isArray(game.accounts) ? game.accounts : []).map((a: AppGame) => String(a.id));

	each('tasks', T, (t: AppGame) => {
		const nm = `«${t.title}»`;

		t.after.forEach((id: string) => {
			if (!byId(id)) {
				err(`Задание ${nm}: в «после заданий» — удалённое задание.`, t.id);
			}
		});
		if (t.open === 'event' && !t.openEvent) {
			err(`Задание ${nm}: открывается по событию, но событие не указано.`, t.id);
		}
		if (t.who.length && !taskCandidates(accIds, t).length) {
			err(`Задание ${nm}: в «Кто» нет ни одного персонажа пакета.`, t.id);
		}
		// Т79-2 а (П48): «не позже» раньше, чем у задания из «после» той же главы — то закроется заглушкой раньше своего срока.
		if (t.openMin > 0) {
			t.after.forEach((id: string) => {
				const x = byId(id);

				if (x && x.chapter === t.chapter && x.openMin > t.openMin) {
					warn(`Задание ${nm}: «не позже» (${t.openMin} мин) раньше, чем у задания из «после» «${x.title}» (${x.openMin} мин) — то закроется раньше своего срока.`, t.id);
				}
			});
		}
		// П48: «двоим по выбору» и больше — кандидатов не хватает.
		if (t.mode === 'one' && t.picks > 1) {
			const n = taskCandidates(accIds, t).length;

			if (n && n < t.picks) {
				warn(`Задание ${nm}: назначить ${t.picks}, а кандидатов ${n}.`, t.id);
			}
		}
		if (!ways.task.has(String(t.id))) {
			warn(`Задание ${nm}: его нечем выполнить (нет действия «Задание → выполнено» у кода, правила, мини-игры, нет события и «Как выполняется») — только с пульта.`, t.id);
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
					err(`Задание ${nm}: круг в «после заданий» — оно ждёт само себя.`, t.id);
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
	const bad = new Set<string>();
	const broken: Array<{i: number; key: string; label: string; x: AppGame}> = [];
	const walk = (o: unknown, label: string) => {
		if (Array.isArray(o)) {
			o.forEach(x => walk(x, label));
			return;
		}
		if (!o || typeof o !== 'object') {
			return;
		}

		const a = o as AppGame;

		if (a.type === 'task' && a.task && !byId(a.task) && !bad.has(label)) {
			bad.add(label);
		}
		Object.keys(a).forEach(k => a[k] && typeof a[k] === 'object' && walk(a[k], label));
	};

	if (T.length || JSON.stringify([game.codes, game.rules, game.games, game.apps]).includes('"type":"task"')) {
		where.forEach(([key, name]) => each(key, (Array.isArray(game[key]) ? game[key] : []) as AppGame[], (x, i) => {
			const was = bad.size;

			x && walk(x, name(x));
			if (bad.size > was) {
				broken.push({i, key, label: name(x), x});
			}
		}));
	}
	broken.forEach(({i, key, label, x}) => each(key, [x], () => err(`Действие «Задание» ведёт на удалённое задание: ${label}.`), () => ({id: x.id, index: i})));
	if (game.taskBoss && !accIds.includes(String(game.taskBoss))) {
		err('Задания: назначающий — удалённый персонаж.');
	}
}

/** Общее задание (запрос назначающему): «одному», не только мастер, кандидатов больше, чем назначить (SG.taskShared). */
export function taskShared(accountIds: string[], t: AppGame): boolean {
	return t.mode === 'one' && t.asgBy !== 'master' && taskCandidates(accountIds, t).length > t.picks;
}

/**
 * Терминал-11: как dayProblems приложения (П51; Т83-14 б, Т83-16 а; П-144) — личное задание и сюжетный файл, которые могут
 * не открыться и держать «конец дня»; персонаж без номера;
 * П52: особое задание без награды, прежние награды по счёту, «действует до» главы, которой нет, «Благодарность» за
 * удалённое или не выбранное задание. Записи файлов, выданных до игры, в эфире (931) — signaly-app-radio.ts (preAir).
 */
export function dayProblems(
	game: AppGame,
	err: (text: string, ref?: {task?: string; block?: string}) => void,
	warn: (text: string, ref?: {task?: string; block?: string}) => void
) {
	const list = (x: unknown): AppGame[] => (Array.isArray(x) ? x : []).filter((v: unknown) => v && typeof v === 'object');
	const T = list(game.tasks).map(normTask);
	const accounts = list(game.accounts);
	const accIds = accounts.map(a => String(a.id));
	const ideo = normIdeo(game.ideo);

	if (T.length) {
		each('tasks', T, t => {
			if (taskNeedsMin(accIds, t)) {
				err(`Задание «${t.title}»: личное и открывается не с начала главы, а «не позже» не задано — может не открыться и держать «конец дня». Поставьте «не позже» или «необязательно».`, {task: t.id});
			}
		});

		const blocks = list(game.blocks);

		each('blocks', blocks, b => {
			if (!fileNeedsMin(blocks, b)) {
				return;
			}
			err(`Файл «${b.title || '?'}»: открывается не сразу, а «не позже» не задано — может не прийти и держать «конец дня». Поставьте «не позже» или «необязательно».`, {block: String(b.id)});
		});
		each('accounts', accounts, a => {
			if (!a.num) {
				warn(`Персонаж «${a.name || '?'}» без номера: в строке «кого ждём» вместо номера будет «?».`);
			}
		});
	}

	const special = T.filter(t => t.ideo);
	const th = ideo.thanks;
	const chapters = list(game.chapters).length;

	// П52 (Т85-2 б): награда — у самого задания.
	each('tasks', special, t => {
		if (!t.actions.length && t.id !== th.task) {
			warn(`Особое задание «${t.title}»: награды нет (действия награды у задания пусты).`, {task: t.id});
		}
	});
	if (oldIdeoRewards(ideo)) {
		warn('Особые задания: заданы прежние награды «за первое / за следующее» — они выдаются сверх наград самих заданий. Перенесите их в награды заданий и удалите.');
	}
	each('tasks', T, t => {
		if (t.till > chapters) {
			warn(`Задание «${t.title}»: действует до главы ${t.till}, а её нет.`, {task: t.id});
		}
	});
	if (th.on) {
		if (th.task) {
			if (!T.some(t => t.id === th.task)) {
				err('«Благодарность»: выбрано удалённое задание — её никто не получит.');
			}
		} else if (th.chapter > chapters) {
			err(`«Благодарность»: главы ${th.chapter} нет.`);
		} else if (!special.some(t => t.chapter >= th.chapter)) {
			err(`«Благодарность»: с главы ${th.chapter} нет особых заданий — её никто не получит.`);
		} else {
			warn('«Благодарность»: не выбрано задание — достанется первому, кто выполнит любое особое.');
		}
		if (!th.text.trim()) {
			warn('«Благодарность»: нет текста.');
		}
	}
}
