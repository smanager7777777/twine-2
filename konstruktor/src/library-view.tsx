// Конструктор СИГНАЛЫ (КН-07, КН-08): библиотеки игры вместо экранов — «Файлы», «Задания», «Персонажи»… Здесь их общие данные:
// черновики («Приложение» и «Коды»), названия, ошибки, «где используется» — и создание одного из другого.

import * as React from 'react';
import {AppRefsContext} from '../../src/dialogs/signaly-app/signaly-app-fields';
import {PhoneWordsContext} from '../../src/dialogs/signaly-app/signaly-phone-words';
import {taskProblemMap} from '../../src/dialogs/signaly-tasks/signaly-tasks-cards';
import {Story} from '../../src/store/stories';
import type {AppGame} from '../../src/util/signaly/signaly-app';
import {jsonText} from '../../src/util/signaly/signaly-app';
import {AppRefs, appRefs, newPhoneCode} from '../../src/util/signaly/signaly-app-model';
import {CodeTable, newEntry, TableCode} from '../../src/util/signaly/signaly-codes';
import {useDict} from './dict';
import {OpenView} from './library';
import {AnnounceLibrary} from './library-announce';
import {ChaptersLibrary, NeedsLibrary, PsyLibrary} from './library-chapters';
import {codeKey, CodesLibrary, freeCode} from './library-codes';
import {EventsLibrary} from './library-events';
import {FilesLibrary} from './library-files';
import {ItemsLibrary, RoomsLibrary} from './library-items';
import {LooksLibrary} from './library-looks';
import {MusicLibrary, RadioLibrary} from './library-music';
import {NewsLibrary} from './library-news';
import {NoticesLibrary} from './library-notices';
import {PeopleLibrary} from './library-people';
import {GamesLibrary, RulesLibrary} from './library-rules';
import type {ServiceProps} from './library-service';
import {TasksLibrary} from './library-tasks';
import {PhoneNames, phoneNames, taskChapter} from './model/phone-phrases';
import {Place, RecordKind, ServiceKind, UseIndex} from './model/uses';
import {useCodesDraft, useSettingsDraft} from './use-draft';

export interface LibraryHandle {
	/** Недописанное — выбросить (отмена); false — нечего. */
	cancel: () => boolean;
	flush: () => void;
}

/** Что нужно окнам записей телефона: файлам, персонажам, предметам, отсекам, правилам, мини-играм. */
export interface RecordsProps {
	/** «Приложение» — с недописанным. */
	game: AppGame;
	id?: string;
	ix: UseIndex;
	names: PhoneNames;
	onGame: (game: AppGame) => void;
	onOpen: (place: Place) => void;
	onPick: (id: string) => void;
	onTable: (table: CodeTable) => void;
	onTry: (id: string) => void;
	refs: AppRefs;
	story: Story;
	table: CodeTable;
}

/** Чью пробу запускают; screen — просто открыть этот экран. */
export type TryKind = RecordKind | ServiceKind | 'code' | 'event' | 'screen' | 'task';

/** Окно → чью пробу запускает его «Попробовать». */
const trials: Partial<Record<OpenView['kind'], RecordKind>> = {files: 'file', games: 'game', items: 'item', people: 'person', rooms: 'room', rules: 'rule'};

export const Library: React.FC<{
	/** Папка игры: картинки файлов. */
	folder?: string;
	handle: React.MutableRefObject<LibraryHandle | undefined>;
	ix: UseIndex;
	onOpen: (place: Place) => void;
	onTry: (kind: TryKind, id: string) => void;
	onView: (view: OpenView) => void;
	story: Story;
	view: OpenView;
}> = ({folder, handle, ix, onOpen, onTry, onView, story, view}) => {
	const dict = useDict();
	const settings = useSettingsDraft(story);
	const codes = useCodesDraft(story);
	/** Текст открытого файла — у него свой черновик. */
	const file = React.useRef<LibraryHandle>();
	const flush = () => {
		file.current?.flush();
		settings.flush();
		codes.flush();
	};

	handle.current = {
		cancel: () => [file.current?.cancel() ?? false, settings.cancel(), codes.cancel()].some(Boolean),
		flush
	};
	React.useEffect(() => () => void (handle.current = undefined), [handle]);

	// Списки и ошибки — по записанному: на каждую букву они не пересчитываются.
	const refs = React.useMemo(() => appRefs(story.passages, codes.value, settings.value), [story.passages]); // eslint-disable-line
	const checked = React.useMemo(() => taskProblemMap(ix.game), [ix]);
	const self = view.kind === 'tasks' ? 'тому, чьё это задание' : view.kind === 'files' ? 'тому, кто прочитал' : view.kind === 'games' ? 'тому, кто играл' : view.kind === 'rooms' ? 'тому, кто проник' : 'тому, кто отсканировал';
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

	const records: RecordsProps = {
		game: settings.value,
		id: view.id,
		ix,
		names,
		onGame: settings.set,
		onOpen: place => later(() => onOpen(place)),
		onPick: pick,
		onTable: codes.set,
		onTry: id => later(() => onTry(trials[view.kind]!, id)),
		refs,
		story,
		table: codes.value
	};

	const services = (kind: ServiceKind | 'screen'): ServiceProps => ({
		folder,
		game: settings.value,
		handle: file,
		id: view.id,
		ix,
		names,
		onOpen: records.onOpen,
		onPick: pick,
		onTry: id => later(() => onTry(kind, id)),
		story
	});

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
							onPrint={() => onView({kind: 'print'})}
							onOpen={place => later(() => onOpen(place))}
							onPick={pick}
							onTable={codes.set}
							onTry={id => later(() => onTry('code', id))}
							refs={refs}
							story={story}
							table={codes.value}
						/>
					)}
					{view.kind === 'files' && <FilesLibrary {...records} folder={folder} handle={file} />}
					{view.kind === 'people' && <PeopleLibrary {...records} />}
					{view.kind === 'items' && <ItemsLibrary {...records} />}
					{view.kind === 'rooms' && <RoomsLibrary {...records} />}
					{view.kind === 'rules' && <RulesLibrary {...records} />}
					{view.kind === 'games' && <GamesLibrary {...records} />}
					{view.kind === 'notices' && <NoticesLibrary {...records} folder={folder} onCode={(label, data) => addCode({label}, {...data, chapter: 1})} onTryKind={(kind, id) => later(() => onTry(kind, id))} />}
					{view.kind === 'chapters' && <ChaptersLibrary {...records} onRun={() => later(() => onView({kind: 'run'}))} onTryKind={(kind, id) => later(() => onTry(kind, id))} />}
					{view.kind === 'needs' && <NeedsLibrary {...records} onTryKind={(kind, id) => later(() => onTry(kind, id))} />}
					{view.kind === 'psy' && <PsyLibrary {...records} onTryKind={(kind, id) => later(() => onTry(kind, id))} />}
					{view.kind === 'music' && <MusicLibrary {...services('music')} />}
					{view.kind === 'radio' && <RadioLibrary {...services('radio')} />}
					{view.kind === 'announce' && <AnnounceLibrary {...services('announce')} />}
					{view.kind === 'news' && <NewsLibrary {...services('news')} />}
					{view.kind === 'looks' && <LooksLibrary {...services('screen')} />}
					{view.kind === 'events' && <EventsLibrary id={view.id} ix={ix} onOpen={onOpen} onPick={pick} onTry={id => onTry('event', id)} />}
				</div>
			</PhoneWordsContext.Provider>
		</AppRefsContext.Provider>
	);
};
