// Конструктор СИГНАЛЫ (КН-07): библиотеки игры вместо экранов — «Задания», «Коды», «События». Здесь их общие данные:
// черновики («Приложение» и «Коды»), названия, ошибки, «где используется» — и создание одного из другого.

import * as React from 'react';
import {AppRefsContext} from '../../src/dialogs/signaly-app/signaly-app-fields';
import {PhoneWordsContext} from '../../src/dialogs/signaly-app/signaly-phone-words';
import {taskProblemMap} from '../../src/dialogs/signaly-tasks/signaly-tasks-cards';
import {Story} from '../../src/store/stories';
import type {AppGame} from '../../src/util/signaly/signaly-app';
import {jsonText} from '../../src/util/signaly/signaly-app';
import {appRefs, newPhoneCode} from '../../src/util/signaly/signaly-app-model';
import {newEntry, TableCode} from '../../src/util/signaly/signaly-codes';
import {useDict} from './dict';
import {OpenView} from './library';
import {codeKey, CodesLibrary, freeCode} from './library-codes';
import {EventsLibrary} from './library-events';
import {TasksLibrary} from './library-tasks';
import {phoneNames, taskChapter} from './model/phone-phrases';
import {Place, UseIndex} from './model/uses';
import {useCodesDraft, useSettingsDraft} from './use-draft';

export interface LibraryHandle {
	/** Недописанное — выбросить (отмена); false — нечего. */
	cancel: () => boolean;
	flush: () => void;
}

export const Library: React.FC<{
	handle: React.MutableRefObject<LibraryHandle | undefined>;
	ix: UseIndex;
	onOpen: (place: Place) => void;
	onTry: (kind: 'code' | 'event' | 'task', id: string) => void;
	onView: (view: OpenView) => void;
	story: Story;
	view: OpenView;
}> = ({handle, ix, onOpen, onTry, onView, story, view}) => {
	const dict = useDict();
	const settings = useSettingsDraft(story);
	const codes = useCodesDraft(story);
	const flush = () => {
		settings.flush();
		codes.flush();
	};

	handle.current = {
		cancel: () => [settings.cancel(), codes.cancel()].some(Boolean),
		flush
	};
	React.useEffect(() => () => void (handle.current = undefined), [handle]);

	// Списки и ошибки — по записанному: на каждую букву они не пересчитываются.
	const refs = React.useMemo(() => appRefs(story.passages, codes.value, settings.value), [story.passages]); // eslint-disable-line
	const checked = React.useMemo(() => taskProblemMap(ix.game), [ix]);
	const self = view.kind === 'tasks' ? 'тому, чьё это задание' : 'тому, кто отсканировал';
	const names = React.useMemo(() => phoneNames(ix.game, dict, self), [dict, ix, self]);
	const pick = (id: string) => onView({id, kind: view.kind});
	const addCode = (more: Partial<TableCode>, phone: AppGame) => {
		const table = codes.value;
		const made: TableCode = {...newEntry(), code: freeCode(table), label: 'Новый код', where: 'phone', ...more, phone: jsonText({...newPhoneCode(), ...phone})};

		codes.set({...table, codes: [...table.codes, made]});
		codes.flush();
		onView({id: codeKey(made, table.codes.length), kind: 'codes'});
	};
	/** Проба и чужие окна читают историю — сначала записать начатое. */
	const later = (act: () => void) => {
		flush();
		setTimeout(act, 60);
	};

	return (
		<AppRefsContext.Provider value={refs}>
			<PhoneWordsContext.Provider value={names}>
				<div className="kk-body">
					{view.kind === 'tasks' && (
						<TasksLibrary
							defs={checked.defs}
							game={settings.value}
							id={view.id}
							ix={ix}
							names={names}
							onCode={(task, op) => {
								settings.flush();
								addCode(
									{label: `${op === 'open' ? 'Открывает' : 'Выполняет'}: ${task.title}`},
									{actions: [{op, task: task.id, type: 'task'}], answer: '', chapter: taskChapter(task), who: op === 'done' ? task.who : []}
								);
							}}
							onGame={settings.set}
							onOpen={place => later(() => onOpen(place))}
							onPick={pick}
							onTry={id => later(() => onTry('task', id))}
							problems={checked.problems}
							refs={refs}
						/>
					)}
					{view.kind === 'codes' && (
						<CodesLibrary
							id={view.id}
							ix={ix}
							names={names}
							onAdd={() => addCode({}, {chapter: 1})}
							onOpen={place => later(() => onOpen(place))}
							onPick={pick}
							onTable={codes.set}
							onTry={id => later(() => onTry('code', id))}
							refs={refs}
							story={story}
							table={codes.value}
						/>
					)}
					{view.kind === 'events' && <EventsLibrary id={view.id} ix={ix} onOpen={onOpen} onPick={pick} onTry={id => onTry('event', id)} />}
				</div>
			</PhoneWordsContext.Provider>
		</AppRefsContext.Provider>
	);
};
