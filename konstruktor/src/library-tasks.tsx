// Конструктор СИГНАЛЫ (КН-07): окно «Задания» — слева список по главам, в середине карточка словами (кому, когда
// появляется, чем выполняют, что даёт) и «Где используется», справа — форма задания, та же, что в Twine.

import * as React from 'react';
import {IdeoForm} from '../../src/dialogs/signaly-tasks/signaly-ideo-form';
import {TaskForm} from '../../src/dialogs/signaly-tasks/signaly-task-form';
import {BossCard, BossPart, MinsCard, TaskProblem} from '../../src/dialogs/signaly-tasks/signaly-tasks-cards';
import type {AppGame} from '../../src/util/signaly/signaly-app';
import {AppRefs} from '../../src/util/signaly/signaly-app-model';
import {copyTask, moveToChapterEnd, newTask, normIdeo, normTask, taskFound, taskOfPerson, withoutTask, withoutTaskActions} from '../../src/util/signaly/signaly-app-tasks';
import {Fact, Group, GroupList, PhoneText, Phrases, UseList} from './library';
import {PhoneNames, taskChapter, taskOpensWhen, taskWhom} from './model/phone-phrases';
import {waysToTask} from './model/phone-side';
import {Place, UseIndex, usesOf} from './model/uses';
import {WayList} from './way-list';

/** Общие настройки заданий — тоже строками списка. */
const common: Record<string, string> = {'#boss': 'Кто назначает и влияние', '#ideo': 'Награды за особые задания', '#mins': 'Сроки по главам'};

export const tasksOf = (game: AppGame): AppGame[] => (Array.isArray(game.tasks) ? game.tasks : []).filter((t: unknown) => t && typeof t === 'object');

export interface TasksProps {
	defs: Record<string, number>;
	game: AppGame;
	id?: string;
	ix: UseIndex;
	names: PhoneNames;
	/** Новый QR-код, который открывает или выполняет это задание. */
	onCode: (task: AppGame, op: 'done' | 'open') => void;
	onGame: (game: AppGame) => void;
	onOpen: (place: Place) => void;
	onPick: (id: string) => void;
	onTry: (id: string) => void;
	problems: Record<string, TaskProblem[]>;
	refs: AppRefs;
}

export const TasksLibrary: React.FC<TasksProps> = ({defs, game, id, ix, names, onCode, onGame, onOpen, onPick, onTry, problems, refs}) => {
	const [search, setSearch] = React.useState('');
	const [person, setPerson] = React.useState('');
	const tasks = tasksOf(game);
	const at = tasks.findIndex(t => String(t.id) === id);
	// Пустое название — пустое, пока его набирают: «Задание» подставит телефон.
	const x: AppGame | undefined = at < 0 ? undefined : {...normTask(tasks[at]), title: String(tasks[at].title ?? '')};
	const setTasks = (next: AppGame[]) => onGame({...game, tasks: next});
	const boss: BossPart = {fileMins: game.fileMins, ideo: game.ideo, influence: game.influence, taskBoss: game.taskBoss, taskMins: game.taskMins};
	const setBoss = (patch: BossPart) => onGame({...game, ...patch});
	const chapters = [...new Set([...refs.chapters.map(c => c.n), ...tasks.map(taskChapter)])].sort((a, b) => a - b);

	const add = (chapter: number) => {
		// Назначающего в игре нет — выбрать одного некому: задание каждому.
		const made: AppGame = {...newTask(chapter), ...(ix.game.taskBoss ? {} : {mode: 'each'})};

		made.title = 'Новое задание';
		setSearch('');
		setPerson('');
		setTasks([...tasks, made]);
		onPick(String(made.id));
	};
	const set = (patch: AppGame) => {
		const next = tasks.map((t, k) => (k === at ? {...x, ...patch} : t));

		// Сменило главу — встаёт в конец новой (Т81-2 б).
		setTasks(patch.chapter !== undefined && patch.chapter !== taskChapter(x!) ? moveToChapterEnd(next, at, patch.chapter).tasks : next);
	};
	/** Соседнее задание той же главы. */
	const near = (d: number) => {
		for (let k = at + d; k >= 0 && k < tasks.length; k += d) {
			if (taskChapter(tasks[k]) === taskChapter(x!)) {
				return k;
			}
		}
		return -1;
	};
	const move = (d: number) => {
		const k = near(d);
		const next = tasks.slice();

		[next[at], next[k]] = [next[k], next[at]];
		setTasks(next);
	};
	const remove = () => {
		if (!window.confirm(`Удалить задание «${x!.title}»? Другие задания перестанут его ждать. Вернуть можно кнопкой ↶.`)) {
			return;
		}

		const near2 = near(1) >= 0 ? near(1) : near(-1);
		const rest = withoutTask(tasks.filter((_, k) => k !== at), String(x!.id));
		const ideo = game.ideo && normIdeo(game.ideo);
		const cut = (actions: unknown) => withoutTaskActions(actions, String(x!.id));

		onGame({...game, tasks: rest, ...(ideo ? {ideo: {...ideo, first: ideo.first.map((r: AppGame) => ({...r, actions: cut(r.actions)})), rest: cut(ideo.rest)}} : {})});
		onPick(near2 >= 0 ? String(tasks[near2].id) : '');
	};

	const groups: Group[] = chapters.map(n => {
		const own = refs.chapters.find(c => c.n === n)?.name ?? '';

		return {
			addLabel: `Новое задание в главе ${n}`,
			key: String(n),
			onAdd: () => add(n),
			rows: tasks
				.filter(t => taskChapter(t) === n && taskFound(t, search) && taskOfPerson(t, person))
				.map(t => ({
					bad: (problems[t.id] ?? []).filter(p => p.level === 'error').map(p => p.text).join('\n'),
					id: String(t.id),
					note: names.people(t.who, 'все'),
					title: String(t.title || 'Без названия')
				})),
			title: /^глава/i.test(own) ? own : own ? `Глава ${n} — ${own}` : `Глава ${n}`
		};
	});

	if (!search && !person) {
		groups.push({key: 'common', plain: true, rows: Object.entries(common).map(([key, title]) => ({id: key, title})), title: 'Общее для всех заданий'});
	}

	const uses = x ? usesOf(ix, {id: String(x.id), kind: 'task'}) : [];
	const does = (list: unknown) => (Array.isArray(list) ? list : []).map((a: AppGame) => names.action(a, true));
	const given = does(x?.getActions);
	const reward = does(x?.actions);
	const ways = x ? waysToTask(ix.game, String(x.id), 'done') : [];
	const openers = x ? waysToTask(ix.game, String(x.id), 'open') : [];
	const eventLinks = [
		['Событие, от которого появляется', x?.open === 'event' ? x.openEvent : ''],
		['Событие, которое его выполняет', x?.doneEvent]
	].filter(([, name]) => name);

	return (
		<>
			<aside className="kk-left kk-library">
				<div className="kk-column-head kk-stack">
					<div className="kk-row">
						<input aria-label="Найти задание" className="kk-input" onChange={e => setSearch(e.target.value)} placeholder="Найти задание или слово в нём" value={search} />
						<button className="kk-button kk-main" onClick={() => add(x ? taskChapter(x) : 1)} type="button">
							+ Задание
						</button>
					</div>
					<select aria-label="Чьи задания" className="kk-input" onChange={e => setPerson(e.target.value)} value={person}>
						<option value="">Все персонажи</option>
						{refs.accounts.map(a => (
							<option key={a.id} value={a.id}>
								{a.name || a.num}
							</option>
						))}
					</select>
				</div>
				<GroupList current={id} empty={tasks.length ? 'Ничего не нашлось.' : 'Заданий пока нет.'} groups={groups} onPick={onPick} open={!!search || !!person} />
			</aside>
			<main className="kk-center">
				{x ? (
					<div className="kk-card-page" data-testid="task-card">
						<div className="kk-title">
							<h1>{x.title || 'Без названия'}</h1>
							<span className="kk-where">Задание, глава {taskChapter(x)}{x.opt ? ', необязательное' : ''}</span>
						</div>
						<div className="kk-card-cols">
							<div aria-label="Как на телефоне" className="kk-phone-card" role="group">
								<h3>{x.title || 'ЗАДАНИЕ'}</h3>
								<p>{x.text ? <PhoneText text={x.text} /> : <i>Текста пока нет.</i>}</p>
								{x.reward && (
									<p>
										<b>Награда:</b> <PhoneText text={x.reward} />
									</p>
								)}
							</div>
							<dl className="kk-facts">
								<Fact label="Кому">{taskWhom(x, names)}</Fact>
								<Fact label="Появляется">
									{taskOpensWhen(x, names, defs[String(x.id)])}
									<WayList names={names} onOpen={onOpen} ways={openers} />
								</Fact>
								{given.length > 0 && (
									<Fact label="Сразу при получении">
										<Phrases items={given} />
									</Fact>
								)}
								<Fact label="Чем выполняют">
									{x.doneEvent && <p>когда пришло событие {names.event(x.doneEvent)}</p>}
									{x.examApp && <p>осмотреть прибором {`«${refs.apps.find(a => a.id === x.examApp)?.name ?? x.examApp}»`}</p>}
									{x.perf && <p>особое задание — ведёт само приложение</p>}
									<WayList names={names} onOpen={onOpen} ways={ways} />
									{!ways.length && !x.doneEvent && !x.perf && !x.examApp && <p className="kk-notice">Пока ничем — только с пульта мастера.</p>}
									<div className="kk-row">
										<button className="kk-link" onClick={() => onCode(x, 'done')} type="button">
											+ QR-код, который его выполняет
										</button>
										{x.open === 'manual' && (
											<button className="kk-link" onClick={() => onCode(x, 'open')} type="button">
												+ QR-код, который его открывает
											</button>
										)}
									</div>
								</Fact>
								<Fact label="За выполнение">{reward.length ? <Phrases items={reward} /> : 'ничего не происходит, только отметка'}</Fact>
							</dl>
						</div>
						<UseList empty="На это задание больше ничто не ссылается." onOpen={onOpen} title="Где используется" uses={uses} />
						{eventLinks.map(([label, name]) => (
							<UseList
								key={label}
								onOpen={onOpen}
								title={`${label}: ${names.event(name)}`}
								uses={usesOf(ix, {kind: 'event', name: String(name)}).filter(u => !(u.place.kind === 'task' && u.place.id === String(x.id)))}
							/>
						))}
					</div>
				) : (
					<div className="kk-card-page">
						<div className="kk-title">
							<h1>{common[id ?? ''] ?? 'Задания'}</h1>
						</div>
						<p className="kk-empty">{common[id ?? ''] ? 'Настройки — справа.' : 'Выберите задание слева или добавьте новое.'}</p>
					</div>
				)}
			</main>
			<aside className="kk-right">
				{x ? (
					<>
						<div className="kk-tools">
							<button className="kk-button kk-main" onClick={() => onTry(String(x.id))} type="button">
								▶ Попробовать
							</button>
							<button aria-label="Выше" className="kk-button" disabled={near(-1) < 0} onClick={() => move(-1)} title="Выше в разделе заданий" type="button">
								↑
							</button>
							<button aria-label="Ниже" className="kk-button" disabled={near(1) < 0} onClick={() => move(1)} title="Ниже в разделе заданий" type="button">
								↓
							</button>
							<button
								className="kk-button"
								onClick={() => {
									const made = copyTask(x);

									setTasks([...tasks.slice(0, at + 1), made, ...tasks.slice(at + 1)]);
									onPick(String(made.id));
								}}
								type="button"
							>
								Копия
							</button>
							<button className="kk-button" onClick={remove} type="button">
								Удалить
							</button>
						</div>
						<div className="kk-scroll">
							<div className="kk-props" data-testid="library-form">
								<TaskForm chapterMin={defs[String(x.id)]} key={String(x.id)} problems={problems[x.id]} set={set} tasks={tasks} x={x} />
							</div>
						</div>
					</>
				) : (
					<div className="kk-scroll">
						<div className="kk-props" data-testid="library-form">
							{id === '#boss' && <BossCard accounts={refs.accounts} boss={boss} onChange={setBoss} />}
							{id === '#ideo' && <IdeoForm ideo={normIdeo(game.ideo)} onChange={ideo => setBoss({ideo})} tasks={tasks} />}
							{id === '#mins' && <MinsCard boss={boss} chapters={chapters} onChange={setBoss} />}
						</div>
					</div>
				)}
			</aside>
		</>
	);
};
