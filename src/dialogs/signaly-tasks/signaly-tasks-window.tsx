// «Twine СИГНАЛЫ 2»: окно «Задания» (Терминал-09, блок К6 плана claude/21, часть К6-а — терминальная; Т74-22 а —
// новое окно «Задания»). Список заданий раздела ЗДН (порядок — как в пакете, Т78-6 а) и форма по «Полям для Twine»
// (app/05, П-138). Хранение — пассаж «Приложение», строки <<app-task>>{…} (signaly-app.ts, appLists). Ничего не
// пишется в историю до «Сохранить». Выполнить или открыть задание — действие «Задание» у кода, правила, мини-игры.
// Терминал-10 (К6-б — терминальная; «Поля для Twine» — app/05, П-140; ответы Т79 — twine2/05, 34): карточка
// «Назначение и влияние» (game.taskBoss, game.influence — как bossCard редактора приложения); список — группами по
// главам с заголовками, порядок внутри главы — как в ЗДН (Т79-5 б); «Копировать» — копия следом, новый id,
// «Кто» и «после» — как у исходного (Т79-7 а).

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
	writeSettings
} from '../../util/signaly/signaly-app';
import {copyTask, infCfg, influenceKeys, newTask, normTask, taskLabel, withoutTask} from '../../util/signaly/signaly-app-tasks';
import {appRefs, newSettings} from '../../util/signaly/signaly-app-model';
import {readCodes} from '../../util/signaly/signaly-codes';
import {signalyEngineVersion} from '../../util/signaly/signaly-engine';
import {freeSpot} from '../../util/signaly/signaly-keys';
import {IconArrowDown, IconArrowUp} from '@tabler/icons';
import {IconButton} from '../../components/control/icon-button';
import {ChoiceField} from '../signaly-appearance/signaly-appearance-fields';
import {AppRefsContext, NumField} from '../signaly-app/signaly-app-fields';
import {saveStoryWithUpgrade} from '../signaly-upgrade';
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
	const [boss, setBoss] = React.useState<{taskBoss?: string; influence?: AppGame}>(() => {
		const g = gameOf(settingsPassage?.text);

		return {taskBoss: g.taskBoss, influence: g.influence};
	});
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
			setBoss({taskBoss: g.taskBoss, influence: g.influence});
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
	const setBossPart = (patch: {taskBoss?: string; influence?: AppGame}) => {
		setBoss({...boss, ...patch});
		setDirty(true);
	};

	const put = (next: AppGame[]) => {
		// Удалённое задание: ссылки на него в «после» и в действиях наград других заданий — убрать (как редактор приложения).
		const gone = tasks.filter(t => !next.some(n => n.id === t.id)).map(t => String(t.id));

		setTasks(gone.reduce((list, id) => withoutTask(list, id), next));
		setDirty(true);
	};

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
			...(boss.influence !== undefined ? {influence: infCfg(boss)} : {})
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

	const label = (g: AppGame) =>
		`${taskLabel(g)} · ${l(`modeShort.${g.mode}`)}${Array.isArray(g.after) && g.after.length ? ` · ${l('afterShort', {n: g.after.length})}` : ''}`;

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
					<div className="signaly-phone-split">
						<div className="signaly-phone-list">
							<div className="signaly-kinds-list signaly-tasks-list">
								{taskOrder(tasks).map((k, n, order) => {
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
						</div>
						{x && (
							<div className="signaly-phone-form">
								<TaskForm key={String(x.id)} set={patch => put(tasks.map((g, k) => (k === i ? {...g, ...patch} : g)))} tasks={tasks} x={x} />
							</div>
						)}
					</div>
				</AppRefsContext.Provider>
			</div>
		</div>
	);
};
