// «Twine СИГНАЛЫ 2»: окно «Задания» (Терминал-09, блок К6 плана claude/21, часть К6-а — терминальная; Т74-22 а —
// новое окно «Задания»). Список заданий раздела ЗДН (порядок — как в пакете, Т78-6 а) и форма по «Полям для Twine»
// (app/05, П-138). Хранение — пассаж «Приложение», строки <<app-task>>{…} (signaly-app.ts, appLists). Ничего не
// пишется в историю до «Сохранить». Выполнить или открыть задание — действие «Задание» у кода, правила, мини-игры.
// Терминал-10 (К6-б — терминальная; «Поля для Twine» — app/05, П-140; ответы Т79 — twine2/05, 34): карточка
// «Назначение и влияние» (game.taskBoss, game.influence — как bossCard редактора приложения); список — группами по
// главам с заголовками, порядок внутри главы — как в ЗДН (Т79-5 б); «Копировать» — копия следом, новый id,
// «Кто» и «после» — как у исходного (Т79-7 а).
// Терминал-11 (Т81-1…6 — twine2/05, 36; «Поля для Twine» — app/05, П-142…П-144): карточка «Назначение и влияние»
// свёрнута в строку, карточка «Особые задания» (game.ideo) — тоже; «Найти» по названию и тексту; «×2» и «мастер» в
// подписи; «!» у задания с ошибкой и текст над формой; сменило главу — в конец новой.
// Терминал-12 (Т85-24 в, 25 б; app/05, П-146): карточка «Сроки» — «не позже» по умолчанию для главы (game.taskMins; в пакет —
// openMin заданий без своего срока); список «Чьё» — задания персонажа и общие; «Благодарность» — за выбранное задание.

import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {Story, useStoriesContext} from '../../store/stories';
import {engineVersionIn, withEngine} from '../../util/signaly/signaly-appearance';
import {
	AppGame,
	appBlockColor,
	appBlockTag,
	appSettingsColor,
	appSettingsName,
	appSettingsTag,
	codesPassageOf,
	readSettings,
	settingsPassageOf,
	storyToGame,
	writeSettings
} from '../../util/signaly/signaly-app';
import {
	copyTask,
	dayProblems,
	infCfg,
	influenceKeys,
	moveToChapterEnd,
	newTask,
	normIdeo,
	normTask,
	defaultFileMins,
	defaultTaskMins,
	fileMinsOf,
	normTaskMins,
	oldIdeoRewards,
	taskFound,
	taskLabel,
	taskOfPerson,
	taskProblems,
	withoutTask,
	withoutTaskActions,
	taskMinsOf,
	withTaskMins
} from '../../util/signaly/signaly-app-tasks';
import {appRefs, newSettings} from '../../util/signaly/signaly-app-model';
import {readCodes} from '../../util/signaly/signaly-codes';
import {signalyEngineVersion} from '../../util/signaly/signaly-engine';
import {freeSpot} from '../../util/signaly/signaly-keys';
import {IconArrowDown, IconArrowUp} from '@tabler/icons';
import {IconButton} from '../../components/control/icon-button';
import {ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {AppRefsContext, NumField} from '../signaly-app/signaly-app-fields';
import {saveStoryWithUpgrade} from '../signaly-upgrade';
import {IdeoForm} from './signaly-ideo-form';
import {TaskForm} from './signaly-task-form';
import '../signaly-appearance/signaly-appearance.css';
import '../signaly-check/signaly-check.css';
import '../signaly-kinds/signaly-kinds.css';
import '../signaly-keys/signaly-keys.css';
import '../signaly-sounds/signaly-sounds.css';
import '../signaly-app/signaly-app.css';

export interface SignalyTasksWindowProps {
	onClose: () => void;
	story: Story;
}

const chapterOf = (t: AppGame) => Math.max(1, parseInt(t.chapter, 10) || 1);

/** Номера заданий в порядке показа: по главам, внутри главы — как в пакете (Т79-5 б). */
export const taskOrder = (tasks: AppGame[]) => tasks.map((t, i) => i).sort((a, b) => chapterOf(tasks[a]) - chapterOf(tasks[b]) || a - b);

/** Соседнее задание той же главы (вверх −1, вниз +1) — номер в пакете или −1. */
export function taskNeighbor(tasks: AppGame[], i: number, d: number): number {
	const order = taskOrder(tasks);
	const k = order.indexOf(i) + d;

	return k >= 0 && k < order.length && tasks[order[k]] && chapterOf(tasks[order[k]]) === chapterOf(tasks[i]) ? order[k] : -1;
}

const fromText = (text: string | undefined): AppGame[] => {
	const list = text ? readSettings(text).game.tasks : [];

	return (Array.isArray(list) ? list : []).filter(x => x && typeof x === 'object').map(x => normTask(x));
};

export const SignalyTasksWindow: React.FC<SignalyTasksWindowProps> = ({onClose, story}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.tasksWindow.${key}`, options);
	const {dispatch, stories} = useStoriesContext();
	const settingsPassage = settingsPassageOf(story.passages);
	const codesPassage = codesPassageOf(story.passages);
	const [tasks, setTasks] = React.useState<AppGame[]>(() => fromText(settingsPassage?.text));
	// Назначающий и числа влияния (П-140): undefined — в истории не было и не трогали (не писать).
	const gameOf = (text: string | undefined): AppGame => (text ? readSettings(text).game : {});
	const [boss, setBoss] = React.useState<{taskBoss?: string; influence?: AppGame; ideo?: AppGame; taskMins?: AppGame; fileMins?: AppGame}>(() => {
		const g = gameOf(settingsPassage?.text);

		return {taskBoss: g.taskBoss, influence: g.influence, ideo: g.ideo && normIdeo(g.ideo), taskMins: g.taskMins, fileMins: g.fileMins};
	});
	// Т81-1 а, Т81-3 а: карточки свёрнуты, «Найти» — пустое.
	const [open, setOpen] = React.useState<{boss?: boolean; ideo?: boolean; mins?: boolean}>({});
	const [query, setQuery] = React.useState('');
	const [person, setPerson] = React.useState('');
	const [dirty, setDirty] = React.useState(false);
	const [sel, setSel] = React.useState(0);
	const i = Math.min(sel, tasks.length - 1);
	const x = tasks[i];
	const refs = React.useMemo(
		() =>
			appRefs(story.passages, readCodes(codesPassage?.text ?? ''), {
				...(settingsPassage ? readSettings(settingsPassage.text).game : {}),
				tasks
			}),
		[story.passages, codesPassage, settingsPassage, tasks]
	);

	// Историю поменяли не формы (загрузка пакета, окно «Приложение») — окно берёт новое.
	React.useEffect(() => {
		if (!dirty) {
			const g = gameOf(settingsPassage?.text);

			setTasks(fromText(settingsPassage?.text));
			setBoss({taskBoss: g.taskBoss, influence: g.influence, ideo: g.ideo && normIdeo(g.ideo), taskMins: g.taskMins, fileMins: g.fileMins});
		}
	}, [settingsPassage?.text]); // eslint-disable-line

	// Персонажи — из таблицы «Коды», главы — из «Приложения» (appRefs).
	const accounts = refs.accounts;
	const chapterName = (n: number) => {
		const name = refs.chapters.find(c => c.n === n)?.name ?? '';

		// Имя по умолчанию «Глава N» — не повторять рядом с заголовком.
		return name === `Глава ${n}` ? '' : name;
	};
	const inf = infCfg(boss);
	const setBossPart = (patch: {taskBoss?: string; influence?: AppGame; ideo?: AppGame; taskMins?: AppGame; fileMins?: AppGame}) => {
		setBoss({...boss, ...patch});
		setDirty(true);
	};

	const put = (next: AppGame[]) => {
		// Удалённое задание: ссылки на него в «после» и в действиях наград других заданий — убрать (как редактор приложения).
		const gone = tasks.filter(t => !next.some(n => n.id === t.id)).map(t => String(t.id));

		setTasks(gone.reduce((list, id) => withoutTask(list, id), next));
		if (gone.length && boss.ideo) {
			// …и в наградах особых заданий
			const clean = (actions: unknown) => gone.reduce((list, id) => withoutTaskActions(list, id), withoutTaskActions(actions, ''));

			setBoss({...boss, ideo: {...boss.ideo, rest: clean(boss.ideo.rest), first: boss.ideo.first.map((r: AppGame) => ({...r, actions: clean(r.actions)}))}});
		}
		setDirty(true);
	};

	// Т81-5 а: ошибки заданий — как «Проверка истории» (taskProblems, dayProblems), но по тому, что в окне (и не сохранено).
	const storyGame = React.useMemo(() => storyToGame(story.passages).game, [story.passages]);
	const {problems, defs} = React.useMemo(() => {
		const out: Record<string, Array<{level: 'error' | 'warn'; text: string}>> = {};
		const game = withTaskMins({...storyGame, tasks, taskBoss: boss.taskBoss, ideo: boss.ideo, taskMins: boss.taskMins, fileMins: boss.fileMins});
		const add = (level: 'error' | 'warn') => (text: string, id?: string) => {
			if (id) {
				(out[id] = out[id] ?? []).push({level, text});
			}
		};

		taskProblems(game, add('error'), add('warn'));
		dayProblems(game, (text, ref) => add('error')(text, ref?.task), (text, ref) => add('warn')(text, ref?.task));
		// Т87-1 б: у задания в цепочке срок — свой, позже срока главы
		return {problems: out, defs: Object.fromEntries((game.tasks as AppGame[]).map(t => [String(t.id), Number(t.openDef) || 0]))};
	}, [storyGame, tasks, boss.taskBoss, boss.ideo, boss.taskMins, boss.fileMins]);
	const broken = (g: AppGame) => (problems[g.id] ?? []).some(p => p.level === 'error');

	function save() {
		if (engineVersionIn(story.script) < signalyEngineVersion) {
			saveStoryWithUpgrade(dispatch, stories, story, {script: withEngine(story.script)});
		}

		const current = settingsPassageOf(story.passages);
		const game = current ? readSettings(current.text).game : newSettings(story.name);
		const text = writeSettings({
			...game,
			tasks,
			...(boss.taskBoss !== undefined ? {taskBoss: String(boss.taskBoss)} : {}),
			...(boss.influence !== undefined ? {influence: infCfg(boss)} : {}),
			...(boss.ideo !== undefined ? {ideo: normIdeo(boss.ideo)} : {}),
			...(boss.taskMins !== undefined ? {taskMins: normTaskMins(boss.taskMins)} : {}),
			...(boss.fileMins !== undefined ? {fileMins: normTaskMins(boss.fileMins)} : {})
		});

		if (current) {
			dispatch({type: 'updatePassage', storyId: story.id, passageId: current.id, props: {text}});
		} else {
			dispatch({
				type: 'createPassage',
				storyId: story.id,
				props: {
					name: story.passages.some(p => p.name === appSettingsName) ? `${appSettingsName} (пакет)` : appSettingsName,
					story: story.id,
					tags: [appSettingsTag],
					text,
					...freeSpot(story.passages)
				}
			});
			dispatch({
				type: 'updateStory',
				storyId: story.id,
				props: {
					tagColors: {
						...story.tagColors,
						[appBlockTag]: story.tagColors[appBlockTag] ?? appBlockColor,
						[appSettingsTag]: story.tagColors[appSettingsTag] ?? appSettingsColor
					}
				}
			});
		}
		setDirty(false);
	}

	function close() {
		if (!dirty || window.confirm(t('signaly.appearance.confirmClose'))) {
			onClose();
		}
	}

	React.useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				close();
			}
		};

		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});

	// Т81-4 а: «×2» — назначить нескольким, «мастер» — только мастер и правила.
	const label = (g: AppGame) =>
		`${taskLabel(g)} · ${l(`modeShort.${g.mode}`)}${g.mode === 'one' && g.picks > 1 ? ` ×${g.picks}` : ''}${g.mode === 'one' && g.asgBy === 'master' ? ` · ${l('masterShort')}` : ''}${Array.isArray(g.after) && g.after.length ? ` · ${l('afterShort', {n: g.after.length})}` : ''}`;

	const shown = taskOrder(tasks).filter(k => taskFound(tasks[k], query) && taskOfPerson(tasks[k], person));
	// Т87-2 а, 3 б: пока не меняли — сроки по умолчанию.
	const mins = taskMinsOf(boss);
	const fileMins = fileMinsOf(boss);
	const minsShort = (m: Record<string, number>) => (Object.keys(m).length ? Object.keys(m).map(n => l('minsShort', {n, min: m[n]})).join(', ') : l('minsNone'));
	const minChapters = [...new Set([...refs.chapters.map(c => c.n), ...tasks.map(chapterOf)])].filter(n => n >= 1).sort((a, b) => a - b);
	const ideo = normIdeo(boss.ideo);
	const thanksTask = tasks.find(g => g.id === ideo.thanks.task);

	return (
		<div aria-label={l('title')} aria-modal="true" className="signaly-appearance-window signaly-check-window signaly-app-window signaly-tasks-window" role="dialog">
			<header className="signaly-appearance-header">
				<h2>
					{l('title')} — {story.name}
				</h2>
				<span className="signaly-appearance-status">{dirty ? t('signaly.appearance.unsaved') : t('signaly.appearance.saved')}</span>
				<button className="signaly-button primary" disabled={!dirty} onClick={save} type="button">
					{t('signaly.appearance.save')}
				</button>
				<button className="signaly-button" onClick={close} type="button">
					{t('common.close')}
				</button>
			</header>
			<div className="signaly-app-main">
				<p className="signaly-field-hint">{l('intro')}</p>
				<AppRefsContext.Provider value={refs}>
					<button aria-expanded={!!open.boss} className="signaly-button signaly-tasks-fold" onClick={() => setOpen({...open, boss: !open.boss})} type="button">
						{`${open.boss ? '▾' : '▸'} ${l('bossLine', {
							name: boss.taskBoss ? String(accounts.find(a => String(a.id) === boss.taskBoss)?.name || l('bossGone')) : l('bossNobody'),
							n: inf.wait
						})}`}
					</button>
					{open.boss && (
					<fieldset className="signaly-block-row signaly-tasks-boss">
						<legend>{l('boss')}</legend>
						<ChoiceField
							hint={l('bossHint')}
							label={l('taskBoss')}
							onChange={taskBoss => setBossPart({taskBoss})}
							options={[
								{label: l('bossNone'), value: ''},
								...accounts.map(a => ({label: String(a.name || '?'), value: String(a.id)})),
								...(boss.taskBoss && !accounts.some(a => String(a.id) === boss.taskBoss) ? [{label: l('bossGone'), value: String(boss.taskBoss)}] : [])
							]}
							value={String(boss.taskBoss ?? '')}
						/>
						<div className="signaly-tasks-inf">
							{influenceKeys.map(key => (
								<NumField
									hint={l(`infHint.${key}`)}
									key={key}
									label={l(`inf.${key}`)}
									max={key === 'share' ? 100 : undefined}
									min={key === 'top' ? 1 : 0}
									onChange={v => setBossPart({influence: {...inf, [key]: v}})}
									value={inf[key]}
								/>
							))}
						</div>
						<p className="signaly-field-hint">{l('infNote')}</p>
					</fieldset>
					)}
					<button aria-expanded={!!open.ideo} className="signaly-button signaly-tasks-fold" onClick={() => setOpen({...open, ideo: !open.ideo})} type="button">
						{`${open.ideo ? '▾' : '▸'} ${l('ideoLine', {
							n: tasks.filter(g => g.ideo).length,
							thanks: !ideo.thanks.on
								? l('ideoThanksOff')
								: ideo.thanks.task
								? l('ideoThanksTask', {name: thanksTask ? thanksTask.title : l('taskGone')})
								: l('ideoThanksOn', {n: ideo.thanks.chapter})
						})}${oldIdeoRewards(boss.ideo) ? ` · ${l('ideoOldShort')}` : ''}`}
					</button>
					{open.ideo && <IdeoForm ideo={ideo} onChange={next => setBossPart({ideo: next})} tasks={tasks} />}
					<button aria-expanded={!!open.mins} className="signaly-button signaly-tasks-fold" onClick={() => setOpen({...open, mins: !open.mins})} type="button">
						{`${open.mins ? '▾' : '▸'} ${l('minsLine', {
							files: minsShort(fileMins),
							list: minsShort(mins)
						})}`}
					</button>
					{open.mins && (
						<fieldset className="signaly-block-row signaly-tasks-mins">
							<legend>{l('mins')}</legend>
							<p className="signaly-field-hint">{l('minsHint')}</p>
							{minChapters.map(n => (
								<NumField
									key={n}
									label={l('minsChapter', {n})}
									min={0}
									onChange={v => setBossPart({taskMins: normTaskMins({...mins, [n]: v})})}
									value={mins[String(n)] ?? 0}
								/>
							))}
							<p className="signaly-field-hint">{l('fileMinsHint')}</p>
							{minChapters.map(n => (
								<NumField
									key={n}
									label={l('fileMinsChapter', {n})}
									min={0}
									onChange={v => setBossPart({fileMins: normTaskMins({...fileMins, [n]: v})})}
									value={fileMins[String(n)] ?? 0}
								/>
							))}
							<button className="signaly-button" onClick={() => setBossPart({taskMins: {...defaultTaskMins}, fileMins: {...defaultFileMins}})} type="button">
								{l('minsDefault')}
							</button>
						</fieldset>
					)}
					<div className="signaly-phone-split">
						<div className="signaly-phone-list">
							<ChoiceField
								label={l('whose')}
								onChange={setPerson}
								options={[{label: l('whoseAll'), value: ''}, ...accounts.map(a => ({label: String(a.name || '?'), value: String(a.id)}))]}
								value={person}
							/>
							<TextField label={l('find')} onChange={setQuery} value={query} />
							<div className="signaly-kinds-list signaly-tasks-list">
								{shown.map((k, n, order) => {
									const g = tasks[k];
									const ch = chapterOf(g);
									const head = n === 0 || chapterOf(tasks[order[n - 1]]) !== ch;

									return (
										<React.Fragment key={k}>
											{head && (
												<div className="signaly-tasks-group" role="heading" aria-level={3}>
													{chapterName(ch) ? `${l('chapterHead', {n: ch})} — ${chapterName(ch)}` : l('chapterHead', {n: ch})}
												</div>
											)}
											<button aria-pressed={k === i} className="signaly-kinds-item" onClick={() => setSel(k)} type="button">
												{broken(g) && (
													<span className="signaly-tasks-bad" title={problems[g.id].filter(p => p.level === 'error').map(p => p.text).join('\n')}>
														!{' '}
													</span>
												)}
												{label(g)}
											</button>
										</React.Fragment>
									);
								})}
							</div>
							<div className="signaly-sound-actions">
								<button
									className="signaly-button"
									onClick={() => {
										// Новое — в главе выбранного (как ui.taskCh редактора приложения), в конец пакета.
										put([...tasks, newTask(x ? chapterOf(x) : 1)]);
										setQuery('');
										setPerson('');
										setSel(tasks.length);
									}}
									type="button"
								>
									{l('add')}
								</button>
								<button
									className="signaly-button"
									disabled={!x}
									onClick={() => {
										// Т79-7 а: копия — следом за исходным.
										put([...tasks.slice(0, i + 1), copyTask(x), ...tasks.slice(i + 1)]);
										setQuery('');
										setPerson('');
										setSel(i + 1);
									}}
									type="button"
								>
									{l('copy')}
								</button>
								{[-1, 1].map(d => (
									<IconButton
										disabled={!x || taskNeighbor(tasks, i, d) < 0}
										icon={d < 0 ? <IconArrowUp /> : <IconArrowDown />}
										iconOnly
										key={d}
										label={t(d < 0 ? 'signaly.logic.up' : 'signaly.logic.down')}
										onClick={() => {
											// Вверх и вниз — внутри своей главы (меняются местами в пакете).
											const j = taskNeighbor(tasks, i, d);
											const next = tasks.slice();

											[next[i], next[j]] = [next[j], next[i]];
											setTasks(next);
											setDirty(true);
											setSel(j);
										}}
									/>
								))}
								<button
									className="signaly-button"
									disabled={!x}
									onClick={() => {
										if (window.confirm(l('confirmDelete', {name: x.title || x.id}))) {
											const order = taskOrder(tasks).filter(k => k !== i);
											const prev = order.filter(k => taskOrder(tasks).indexOf(k) < taskOrder(tasks).indexOf(i)).pop() ?? order[0] ?? 0;

											put(tasks.filter((_, k) => k !== i));
											setSel(prev > i ? prev - 1 : prev);
										}
									}}
									type="button"
								>
									{t('signaly.codes.delete')}
								</button>
							</div>
							{tasks.length === 0 && <div className="signaly-field-hint">{l('none')}</div>}
							{tasks.length > 0 && shown.length === 0 && <div className="signaly-field-hint">{l('notFound')}</div>}
						</div>
						{x && (
							<div className="signaly-phone-form">
								<TaskForm
									key={String(x.id)}
									chapterMin={defs[String(x.id)]}
									problems={problems[x.id]}
									set={patch => {
										const next = tasks.map((g, k) => (k === i ? {...g, ...patch} : g));

										if (patch.chapter !== undefined && patch.chapter !== chapterOf(x)) {
											// Т81-2 б: сменило главу — в конец новой.
											const m = moveToChapterEnd(next, i, patch.chapter);

											put(m.tasks);
											setSel(m.index);
										} else {
											put(next);
										}
									}}
									tasks={tasks}
									x={x}
								/>
							</div>
						)}
					</div>
				</AppRefsContext.Provider>
			</div>
		</div>
	);
};
