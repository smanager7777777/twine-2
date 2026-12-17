// «Twine СИГНАЛЫ 2»: окно «Задания» (Терминал-09, блок К6 плана claude/21, часть К6-а — терминальная; Т74-22 а —
// новое окно «Задания»). Список заданий раздела ЗДН (порядок — как в пакете, Т78-6 а) и форма по «Полям для Twine»
// (app/05, П-138). Хранение — пассаж «Приложение», строки <<app-task>>{…} (signaly-app.ts, appLists). Ничего не
// пишется в историю до «Сохранить». Выполнить или открыть задание — действие «Задание» у кода, правила, мини-игры.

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
import {newTask, normTask, taskLabel, withoutTask} from '../../util/signaly/signaly-app-tasks';
import {appRefs, newSettings} from '../../util/signaly/signaly-app-model';
import {readCodes} from '../../util/signaly/signaly-codes';
import {signalyEngineVersion} from '../../util/signaly/signaly-engine';
import {freeSpot} from '../../util/signaly/signaly-keys';
import {AppRefsContext, ItemList} from '../signaly-app/signaly-app-fields';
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
			setTasks(fromText(settingsPassage?.text));
		}
	}, [settingsPassage?.text]); // eslint-disable-line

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
		const text = writeSettings({...game, tasks});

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
					<div className="signaly-phone-split">
						<div className="signaly-phone-list">
							<ItemList
								addLabel={l('add')}
								confirmDelete={g => l('confirmDelete', {name: g.title || g.id})}
								items={tasks}
								label={g => label(g)}
								onAdd={() => {
									// Новое — в главе выбранного (как ui.taskCh редактора приложения).
									put([...tasks, newTask(x ? Number(x.chapter) || 1 : 1)]);
									setSel(tasks.length);
								}}
								onChange={put}
								onSelect={setSel}
								selected={i}
							/>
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
