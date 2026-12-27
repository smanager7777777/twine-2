// Конструктор СИГНАЛЫ: рабочее окно — слева главы и экраны, в центре живой экран, справа настройки детали.

import * as React from 'react';
import {SignalyAppButton} from '../../src/dialogs/signaly-app';
import {PhoneRichContext, PhoneWordsContext} from '../../src/dialogs/signaly-app/signaly-phone-words';
import {SignalyBusyButton} from '../../src/dialogs/signaly-busy';
import {SignalyKeysButton} from '../../src/dialogs/signaly-keys';
import {SignalySoundsButton} from '../../src/dialogs/signaly-sounds';
import {SignalyVariablesButton} from '../../src/dialogs/signaly-variables';
import {CheckField, ChoiceField} from '../../src/dialogs/signaly-appearance/signaly-appearance-fields';
import {useDialogsContext} from '../../src/dialogs';
import {Story, updatePassage, useStoriesContext} from '../../src/store/stories';
import {useGameFolder} from '../../src/store/use-game-folder';
import {writeLink} from '../../src/util/signaly/signaly-actions';
import {appBlockTag, storyToGame} from '../../src/util/signaly/signaly-app';
import {readBlockHead} from '../../src/util/signaly/signaly-app-model';
import {readAppearance} from '../../src/util/signaly/signaly-appearance';
import {firstTag, tagsWithWay} from '../../src/util/signaly/signaly-first';
import {folderToFileUrl} from '../../src/util/signaly/signaly-preview';
import {screenTag} from '../../src/util/signaly/signaly-screens';
import {AskName} from './ask-name';
import {bridge} from './bridge';
import {BuildView} from './build-view';
import {Catalog} from './catalog';
import {CheckView} from './check-view';
import {CatalogItem} from './catalog-items';
import {DictContext, makeDict} from './dict';
import {PartTree, ScreenList, slotOf} from './left-column';
import {OpenView, PageKind} from './library';
import {PassageEvents} from './library-events';
import {FindView} from './find-view';
import {helpFor, HelpId} from './help-pages';
import {HelpView} from './help-view';
import {Library, LibraryHandle, TryKind} from './library-view';
import {LiveScreen} from './live-screen';
import {annotate, choiceFor} from './model/annotate';
import {Chapter, chaptersName, chaptersOf, chaptersTag, writeChapters} from './model/chapters';
import {homeOf} from './model/home';
import {duplicatePart, Edited, insertPart, movePart, pathAt, removePart, replacePart, stepPart} from './model/edit';
import {boxTitle, nameBoxes, partName} from './model/names';
import {codeBits, linkOf, partAt, parseParts} from './model/parts';
import {phoneNames} from './model/phone-phrases';
import {emptySetup, setupFor} from './model/satisfy';
import {isEvent, isScreen} from './model/story-file';
import {codeTrial, eventStart, recordTrial, serviceTrial, taskTrial} from './model/try-start';
import {missingFor, OwnPart, packPart, Placed, placedPassages, placePart} from './model/own-parts';
import {Sample} from './model/samples';
import {ownBoxes} from './model/styles';
import {makeUses, partOf, Place, UseIndex} from './model/uses';
import {NewGameWindow} from './new-game-window';
import {NewScreen} from './new-screen';
import {PhoneRich} from './phone-field';
import {PrintView} from './print-view';
import {OutPlace, ownTabs, PlaceWindow} from './places';
import {EventBoard, Properties, useFormLists} from './properties';
import {Project, useProject} from './project';
import {RunView} from './run-view';
import {TakeView} from './take-view';
import {eventTrial, Trial, TryPanel} from './try-panel';
import {useOwnParts} from './use-own-parts';

/* ----- Пока ничего не открыто ----- */

const Welcome: React.FC<{onNew: () => void; project: Project}> = ({onNew, project}) => {
	const [recent, setRecent] = React.useState<string[]>([]);
	const [help, setHelp] = React.useState<HelpId>();
	const command = React.useRef<(what: string) => void>(() => undefined);

	command.current = what => (what === 'new' ? onNew() : what === 'open' ? void project.open() : what === 'help' ? setHelp(help ?? 'new') : undefined);
	React.useEffect(() => {
		const key = (e: KeyboardEvent) => e.key === 'F1' && command.current('help');

		bridge().recent().then(setRecent);
		// Меню «Файл» работает и здесь: пока игра не открыта, больше некому его слушать.
		bridge().onMenu(what => command.current(what));
		window.addEventListener('keydown', key);
		return () => window.removeEventListener('keydown', key);
	}, []);

	if (help) {
		return (
			<div className="kk-app">
				<div className="kk-body">
					<HelpView id={help} onBack={() => setHelp(undefined)} onPick={setHelp} />
				</div>
			</div>
		);
	}

	return (
		<div className="kk-welcome">
			<h1>Конструктор СИГНАЛЫ</h1>
			<p>Здесь собирают игру: экраны терминала и телефоны игроков — из готовых деталей, без кода.</p>
			<div className="kk-row">
				<button className="kk-button kk-main" onClick={onNew} type="button">
					Новая игра…
				</button>
				<button className="kk-button kk-main" onClick={() => project.open()} type="button">
					Открыть историю…
				</button>
				<button className="kk-button" onClick={() => setHelp('new')} type="button">
					Как начать
				</button>
			</div>
			<p className="kk-empty">История — файл .twee, его же открывает «Twine СИГНАЛЫ 2». Правки записываются в него сразу, прежний вид остаётся в папке копий.</p>
			{recent.length > 0 && (
				<>
					<h2>Недавние</h2>
					{recent.map(path => (
						<button className="kk-recent" key={path} onClick={() => project.open(path)} title={path} type="button">
							<b>{path.split(/[\\/]/).pop()}</b> <span>{path}</span>
						</button>
					))}
				</>
			)}
			{project.error && <p className="kk-notice">{project.error}</p>}
			<p className="kk-empty">Пробная версия {process.env.VITE_APP_VERSION}</p>
		</div>
	);
};

/* ----- Настройки экрана целиком ----- */

const ScreenProps: React.FC<{
	chapters: Chapter[];
	onChapter: (name: string) => void;
	onCopy: () => void;
	onDelete: () => void;
	onRename: () => void;
	onSelect: (path: string) => void;
	onStart: () => void;
	onTags: (tags: string[]) => void;
	onOpen: (place: Place) => void;
	passage: Story['passages'][number];
	story: Story;
	uses: UseIndex;
}> = ({chapters, onChapter, onCopy, onDelete, onOpen, onRename, onSelect, onStart, onTags, passage, story, uses}) => {
	const appearance = readAppearance(story.stylesheet);
	const looks = [
		...[['t-black', 'Чёрный'], ['t-red', 'Красный'], ['t-blue', 'Синий'], ['t-void', 'Пустой: чёрный, без рамки']].filter(([tag]) => story.stylesheet.includes(`data-tags~="${tag}"`)),
		...(appearance?.screens ?? []).map(v => [screenTag(v), v.name])
	];
	const ways = appearance?.firstWays ?? [];
	const look = passage.tags.find(t => looks.some(l => l[0] === t)) ?? '';
	const bits = codeBits(passage.text);
	const from = story.passages.filter(p => p.id !== passage.id && isScreen(p) && [`|${passage.name}]`, `[[${passage.name}]`, `"${passage.name}"`].some(s => p.text.includes(s))).map(p => p.name);

	return (
		<div className="kk-props" data-testid="screen-properties">
			<div className="kk-row">
				<button className="kk-button" onClick={onRename} type="button">
					Переименовать
				</button>
				<button className="kk-button" onClick={onCopy} type="button">
					Сделать копию
				</button>
				<button className="kk-button" onClick={onDelete} type="button">
					Удалить
				</button>
			</div>
			<ChoiceField label="Глава" onChange={onChapter} options={chapters.map(c => ({label: c.name, value: c.name}))} value={chapters.find(c => c.items.includes(passage.name))?.name ?? ''} />
			{!isEvent(passage) && looks.length > 0 && (
				<ChoiceField
					label="Цвет экрана"
					onChange={tag => onTags([...(tag ? [tag] : []), ...passage.tags.filter(t => !looks.some(l => l[0] === t))])}
					options={[{label: 'Обычный', value: ''}, ...looks.map(([value, label]) => ({label, value}))]}
					value={look}
				/>
			)}
			{!isEvent(passage) && ways.length > 0 && (
				<ChoiceField
					label="Как появляется впервые"
					onChange={tag => onTags(tagsWithWay(passage.tags, ways.find(w => firstTag(w) === tag)))}
					options={[{label: 'Сразу', value: ''}, ...ways.map(w => ({label: w.name, value: firstTag(w)}))]}
					value={ways.map(firstTag).find(tag => passage.tags.includes(tag)) ?? ''}
				/>
			)}
			{!isEvent(passage) &&
				([
					['sg-solo', 'Этот экран нельзя перебивать', 'Для событий и объявлений с условием «экран можно перебить»: они подождут, пока игроки отсюда не уйдут.'],
					['sg-stay', 'Не уходить отсюда на главный экран самому', 'Если настроен возврат («Строка событий»), терминал сам уходит на главный экран, когда к нему долго не подходят.']
				] as const).map(([tag, label, hint]) => (
					<CheckField hint={hint} key={tag} label={label} onChange={on => onTags(on ? [...passage.tags, tag] : passage.tags.filter(t => t !== tag))} value={passage.tags.includes(tag)} />
				))}
			{!isEvent(passage) &&
				(story.startPassage === passage.id ? (
					<p className="kk-empty">С этого экрана начинается игра.</p>
				) : (
					<button className="kk-link" onClick={onStart} type="button">
						Начинать игру с этого экрана
					</button>
				))}
			<div className="signaly-field">
				<span className="signaly-field-label">Осталось кодом: {bits.length || 'ничего'}</span>
				{bits.map((bit, i) => (
					<button className="kk-inner" key={i} onClick={() => onSelect(bit.path)} type="button">
						{bit.kind} <span>{bit.code.replace(/\s+/g, ' ').slice(0, 70)}</span>
					</button>
				))}
			</div>
			<div className="signaly-field">
				<span className="signaly-field-label">Сюда ведут</span>
				<p className="signaly-field-hint">{from.length ? from.join(', ') : 'Пока ни один экран.'}</p>
			</div>
			{!isEvent(passage) && <PassageEvents ix={uses} onOpen={onOpen} passage={passage} />}
		</div>
	);
};

/* ----- Рабочее окно ----- */

type Ask = {label: string; start: string; taken: string[]; done: (name: string) => void};

export const Workspace: React.FC = () => {
	const {dispatch, stories} = useStoriesContext();
	const project = useProject(stories, dispatch);
	const [making, setMaking] = React.useState(false);
	/** Только что созданная игра: подсказать, с чего начать. */
	const [born, setBorn] = React.useState('');
	const onNew = () => setMaking(true);

	return (
		<>
			{project.story ? <Editor born={born === project.path} key={project.story.id} onNew={onNew} project={project} story={project.story} /> : <Welcome onNew={onNew} project={project} />}
			{making && (
				<NewGameWindow
					onClose={() => setMaking(false)}
					onOpen={async path => {
						setBorn(path);
						await project.open(path);
					}}
				/>
			)}
		</>
	);
};

const Editor: React.FC<{born: boolean; onNew: () => void; project: Project; story: Story}> = ({born, onNew, project, story}) => {
	const {dispatch} = useStoriesContext();
	const {chooseGameFolder, gameFolder} = useGameFolder();
	const chapters = React.useMemo(() => chaptersOf(story.passages), [story.passages]);
	const [name, setName] = React.useState(() => (born && story.passages.find(p => p.id === story.startPassage)?.name) || (chapters[0]?.items[0] ?? ''));
	const passage = story.passages.find(p => p.name === name) ?? story.passages.find(isScreen);
	const [selected, setSelected] = React.useState<string>();
	const [branches, setBranches] = React.useState<Record<string, string>>({});
	const [adding, setAdding] = React.useState<string>();
	const [ask, setAsk] = React.useState<Ask>();
	const [trying, setTrying] = React.useState<Trial>();
	const [windows, setWindows] = React.useState(false);
	const [whole, setWhole] = React.useState(false);
	const [view, setView] = React.useState<OpenView>({kind: 'screens'});
	const [place, setPlace] = React.useState<OutPlace>();
	const library = React.useRef<LibraryHandle>();
	/** Где были в каждой библиотеке: вернулись — на то же место. */
	const last = React.useRef<Record<string, string | undefined>>({});
	/** Откуда открыли справку: «Вернуться». */
	const before = React.useRef<OpenView>();
	const props = React.useRef<HTMLDivElement>(null);
	const folder = gameFolder(story.id);
	const page = (['build', 'check', 'find', 'help', 'print', 'run', 'take'] as PageKind[]).includes(view.kind as PageKind);
	/** Что сделала программа сама — строкой вверху, пока не прочитано. */
	const [taken, setTaken] = React.useState('');
	/** Подсказка новой игры. */
	const [hello, setHello] = React.useState(born);
	/** В какую главу встанет новый экран: выбирают образец. */
	const [screenFor, setScreenFor] = React.useState<string>();
	const own = useOwnParts();
	const text = passage?.text ?? '';
	const parts = React.useMemo(() => parseParts(text), [text]);
	const part = selected === undefined ? undefined : partAt(parts, selected);

	// Формы справа берут из истории только списки; текст этого экрана им не нужен —
	// поэтому на каждую букву они не пересчитываются.
	const formStory = React.useRef(story);

	if (formStory.current !== story) {
		const old = formStory.current;
		const rest = (s: Story) => s.passages.filter(p => p.id !== passage?.id);
		const a = rest(old);
		const b = rest(story);

		if (a.length !== b.length || a.some((p, i) => p !== b[i]) || old.script !== story.script || old.stylesheet !== story.stylesheet) {
			formStory.current = story;
		}
	}

	// Названия своих рамок — до того, как их покажут списки.
	React.useMemo(() => nameBoxes(ownBoxes(story.stylesheet)), [story.stylesheet]);

	const lists = useFormLists(formStory.current);
	const dict = React.useMemo(() => makeDict(formStory.current), [formStory.current]); // eslint-disable-line
	// «Где используется»: на экранах правка этого экрана списков не меняет, в библиотеках — всё свежее.
	const indexed = view.kind === 'screens' ? formStory.current : story;
	const uses = React.useMemo(() => usesIndex(indexed), [indexed.passages]); // eslint-disable-line
	const words = React.useMemo(() => phoneNames(uses.game, dict), [dict, uses]);
	const code = React.useMemo(() => {
		const out: Record<string, number> = {};

		story.passages.filter(isScreen).forEach(p => (out[p.name] = countCode(p.text)));
		return out;
	}, [story.passages]);
	const codeTotal = Object.values(code).filter(n => n > 0).length;
	const choice = React.useMemo(() => ({...branches, ...(selected === undefined ? {} : choiceFor(selected))}), [branches, selected]);
	const shown = React.useMemo(() => annotate(text, choice).shown, [choice, text]);

	/* ----- Правки ----- */

	const setText = (next: string) => passage && next !== text && dispatch(updatePassage(story, passage, {text: next}));
	const apply = (edited: Edited) => {
		setText(edited.text);

		const path = pathAt(edited.text, edited.at);

		setBranches(old => ({...old, ...(path === undefined ? {} : choiceFor(path))}));
		setSelected(path);
	};
	/** Правка из формы: деталь остаётся выбранной, даже если разделилась. */
	const edit = (edited: Edited) => {
		setText(edited.text);
		if (selected !== undefined && !partAt(parseParts(edited.text), selected)) {
			setSelected(pathAt(edited.text, edited.at));
		}
	};
	const select = (path: string | undefined) => {
		if (path !== undefined) {
			setBranches(old => ({...old, ...choiceFor(path)}));
		}
		setSelected(path);
	};
	const show = (next: OpenView) => {
		if (next.kind === 'help' && view.kind !== 'help') {
			before.current = view;
		}
		last.current[view.kind] = view.id;
		setView(next.kind === 'screens' || next.id !== undefined ? next : {...next, id: last.current[next.kind]});
	};
	const open = (next: string) => {
		setName(next);
		setSelected(undefined);
		setBranches({});
	};
	const saveChapters = (next: Chapter[]) => {
		const own = story.passages.find(p => p.tags.includes(chaptersTag));
		const body = writeChapters(next);

		if (own) {
			dispatch(updatePassage(story, own, {text: body}));
		} else {
			dispatch({props: {height: 100, left: 0, name: chaptersName, story: story.id, tags: [chaptersTag], text: body, top: 375, width: 100}, storyId: story.id, type: 'createPassage'});
		}
	};
	const freeName = (base: string) => {
		const taken = new Set(story.passages.map(p => p.name));
		let n = 2;

		if (!taken.has(base)) {
			return base;
		}
		while (taken.has(`${base} ${n}`)) {
			n++;
		}
		return `${base} ${n}`;
	};
	/** Что поставилось, что завелось само и чего ещё нет — одной строкой вверху. */
	const tell = (title: string, placed: ReturnType<typeof placePart>) => {
		const missing = missingFor(story, placed.text);

		setTaken(
			[title, placed.added.length && `Вместе с ней заведено: ${placed.added.join(', ')}.`, missing.length && `В этой игре нет: ${missing.join('; ')}.`].filter(Boolean).join(' ')
		);
	};
	/** Новый экран по образцу: недостающие рамки и величины заводятся вместе с ним, одной отменой. */
	const createFrom = (sample: Sample, screen: string, chapter: string) => {
		const made = sample.make({home: homeOf(story), people: people()});
		// Заголовок пустого экрана — сразу его название.
		const placed = placePart(story, sample.id === 'empty' ? {...made, text: made.text.replace('ЗАГОЛОВОК', screen.toUpperCase())} : made, sample.tags);

		if (placed.stylesheet !== story.stylesheet || placed.init !== undefined) {
			dispatch({props: {passages: placedPassages(story, placed), stylesheet: placed.stylesheet}, storyId: story.id, type: 'updateStory'});
		}
		create(screen, chapter, placed.text, sample.tags);
		open(screen);
	};
	const people = () => (Array.isArray(uses.game.accounts) ? uses.game.accounts : []).map((a: {name?: string}) => String(a.name ?? '').trim()).filter(Boolean);
	const create = (screen: string, chapter: string | undefined, body: string, tags: string[] = [], after?: string) => {
		const bottom = Math.max(0, ...story.passages.map(p => p.top)) + 125;

		dispatch({props: {height: 100, left: 200, name: screen, story: story.id, tags, text: body, top: bottom, width: 100}, storyId: story.id, type: 'createPassage'});
		if (chapter) {
			saveChapters(
				chapters.map(c => {
					if (c.name !== chapter) {
						return c;
					}

					const at = after ? c.items.indexOf(after) + 1 : c.items.length;

					return {...c, items: [...c.items.slice(0, at || c.items.length), screen, ...c.items.slice(at || c.items.length)]};
				})
			);
		}
	};
	/** Деталь каталога или своя: рамки, виды и величины, которых в игре нет, заводятся вместе с ней. */
	const put = (item: Placed, title = '') => {
		const slot = adding ?? '';
		const inside = selected !== undefined && slotOf(parts, selected) === slot && !selected.startsWith(`${slot}.`) ? undefined : selected;
		// Рядом с выбранной деталью — сразу после неё, иначе в конец зоны.
		const index = inside !== undefined && inside.split('.').slice(0, -1).join('.') === slot ? Number(inside.split('.').pop()) : undefined;
		let next = index === undefined ? undefined : index + 1;
		const list = slot ? undefined : parts;

		while (next !== undefined && (list ?? listOf(parts, slot))[next]?.type === 'gap') {
			next++;
		}
		if (next !== undefined && !(list ?? listOf(parts, slot))[next]) {
			next = undefined;
		}
		if (next === undefined && index === undefined && !/^<div class="t-foot"/.test(item.text)) {
			// В конец — но над «Низом экрана»: под кнопкой «НАЗАД» деталь не ищут.
			const foot = (list ?? listOf(parts, slot)).findIndex(p => p.type === 'box' && p.cls === 't-foot');

			next = foot < 0 ? undefined : foot;
		}

		const placed = placePart(story, item);
		const edited = insertPart(text, slot, next, placed.text);

		if (passage && (placed.stylesheet !== story.stylesheet || placed.init !== undefined)) {
			dispatch({props: {passages: placedPassages(story, placed, {id: passage.id, text: edited.text}), stylesheet: placed.stylesheet}, storyId: story.id, type: 'updateStory'});
			select(pathAt(edited.text, edited.at));
		} else {
			apply(edited);
		}
		if (title) {
			tell(`Поставлено: «${title}».`, placed);
		}
		setAdding(undefined);
	};
	const add = (item: CatalogItem) => put({text: item.make({people: people()})});
	/** «Сохранить как свою»: снимок с экрана без рамки выбора, потом — как назвать. */
	const keep = async () => {
		if (!part || selected === undefined) {
			return;
		}

		const kept = text.slice(part.from, part.to);
		const art = await photo(selected);

		setAsk({
			done: name =>
				void own.add({...packPart(story, kept, name), art, from: story.name}).then(
					saved => setTaken(`Сохранено в свои детали: «${saved}». Она — в каталоге, первой: «Добавить деталь».`),
					e => setTaken(`Не сохранилось: ${(e as Error).message}`)
				),
			label: 'Как назвать деталь?',
			start: partName(part),
			taken: own.list.map(p => p.name)
		});
	};
	const run = (from?: string) => {
		if (!passage) {
			return;
		}

		const chapter = chapters.find(c => c.items.includes(passage.name));
		const base = {chapter: chapter?.name, part: from === undefined ? '' : partName(partAt(parts, from)!), story};

		if (isEvent(passage)) {
			// Событие пробуют целиком: терминал — на экране, где его ждут (или на главном), потом оно случается.
			const screens = story.passages.filter(p => isScreen(p) && !isEvent(p));
			const homes = [homeOf(story), ...screens.filter(p => chapter?.items.includes(p.name)).map(p => p.name)];

			setTrying({...base, text, ...eventTrial(story, {name: passage.name, text}, homes)});
			return;
		}

		const part = from === undefined ? undefined : partAt(parts, from);
		// Экран целиком ждёт и того, чего ждут события «когда открыт этот экран».
		const around = story.passages
			.filter(p => isEvent(p) && p.text.includes(`passage() is ${JSON.stringify(passage.name)}`))
			.map(p => p.text.split('\n')[0])
			.join('\n');

		setTrying({
			...base,
			screen: passage.name,
			setup: from === undefined ? emptySetup() : setupFor(parts, from, text),
			text: part ? text.slice(part.from, part.to) : `${text}\n${around}`
		});
	};
	/** Щелчок в «Где используется»: открыть это место. */
	const openPlace = (to: Place) => {
		switch (to.kind) {
			case 'screen': {
				const target = story.passages.find(p => p.name === to.name);

				if (target) {
					const path = partOf(target.text, to.at);

					show({kind: 'screens'});
					setName(target.name);
					setBranches(path === undefined ? {} : choiceFor(path));
					setSelected(path);
				}
				return;
			}
			case 'code':
				return show({id: to.id, kind: 'codes'});
			case 'event':
				return show({id: to.id, kind: 'events'});
			case 'task':
				return show({id: to.id, kind: 'tasks'});
			case 'person': {
				const num = uses.game.accounts?.find((a: {id?: string}) => String(a.id) === to.id)?.num;

				return show({id: String(num ?? to.id), kind: 'people'});
			}
			case 'file':
				return show({id: to.id, kind: 'files'});
			case 'game':
				return show({id: to.id, kind: 'games'});
			case 'item':
				return show({id: to.id, kind: 'items'});
			case 'room':
				return show({id: to.id, kind: 'rooms'});
			case 'rule':
				return show({id: to.id, kind: 'rules'});
			case 'chapter':
				return show({id: to.id, kind: 'chapters'});
			case 'box':
			case 'dep':
			case 'res':
				return show({id: to.id, kind: 'needs'});
			case 'psy':
				return show({id: to.id, kind: 'psy'});
			case 'alarm':
			case 'glitch':
			case 'notice':
				return show({id: to.id, kind: 'notices'});
			case 'announce':
			case 'music':
			case 'news':
			case 'radio':
				return show({id: to.id, kind: to.kind});
			case 'window':
				return to.name === 'looks' ? show({kind: 'looks'}) : setPlace(to);
			default:
				setPlace(to);
		}
	};
	/** Проба задания, QR-кода или события: терминал и телефон — сразу там, где это работает. */
	const runStart = (kind: TryKind, id: string) => {
		if (kind === 'screen') {
			setTrying({chapter: chapters.find(c => c.items.includes(id))?.name, part: '', screen: id, setup: emptySetup(), story, text: story.passages.find(p => p.name === id)?.text ?? ''});
			return;
		}
		const home = homeOf(story);

		if (kind === 'chapter') {
			setTrying({fresh: true, part: `глава ${id} с начала`, screen: home, setup: {...emptySetup(), chapter: Number(id) || 1}, story, text: ''});
			return;
		}

		const service = kind === 'announce' || kind === 'music' || kind === 'news' || kind === 'radio' ? serviceTrial(uses, kind, id, home, story) : undefined;
		const record = service ?? (kind === 'task' || kind === 'code' || kind === 'event' || kind === 'announce' || kind === 'music' || kind === 'news' || kind === 'radio' ? undefined : recordTrial(uses, kind, id, home));
		const made = record ?? (kind === 'task' ? taskTrial(uses, id, home) : kind === 'code' ? codeTrial(uses, id, home) : kind === 'event' ? eventStart(uses, id, home) : undefined);

		if (made) {
			const part = record
				? record.title
				: kind === 'task'
					? `задание «${made.start.task!.title}»`
					: kind === 'code'
					? `код «${made.start.ways[0]?.title || made.start.say || id}»`
					: `событие «${id}»`;

			setTrying({...made, part, story, terminal: record?.terminal, text: ''});
		}
	};
	const fresh = React.useRef({openPlace, runStart});

	fresh.current = {openPlace, runStart};

	// Файл из окна «Приложение» Twine открыл бы своим редактором — здесь его окно своё.
	const dialogs = useDialogsContext();

	React.useEffect(() => {
		const asked = dialogs.dialogs.findIndex(d => Array.isArray(d.props?.passageIds));

		if (asked >= 0) {
			const wanted = story.passages.find(p => p.id === dialogs.dialogs[asked].props?.passageIds[0]);

			dialogs.dispatch({index: asked, type: 'removeDialog'});
			if (wanted?.tags.includes(appBlockTag)) {
				fresh.current.openPlace({id: readBlockHead(wanted.text)?.id ?? '', kind: 'file'});
			} else if (wanted && isScreen(wanted)) {
				fresh.current.openPlace({at: 0, kind: 'screen', name: wanted.name});
			}
		}
	}, [dialogs, story.passages]);

	const focusProps = () => (props.current?.querySelector('textarea, input, select') as HTMLElement | null)?.focus();

	/* ----- Клавиши и меню ----- */

	const command = (what: string) => {
		if (what === 'undo' && library.current?.cancel()) {
			return undefined;
		}
		if (what === 'help' && view.kind === 'help') {
			return undefined;
		}
		library.current?.flush();
		if (view.kind !== 'screens' && ['copy', 'delete', 'down', 'up'].includes(what)) {
			// Клавиши деталей: в библиотеках выбранная деталь не видна.
			return undefined;
		}
		switch (what) {
			case 'new':
				return onNew();
			case 'open':
				return project.open();
			case 'save':
				return project.saveNow();
			case 'save-as':
				return project.saveAs();
			case 'copies':
				return bridge().showCopies(project.path);
			case 'help':
				// Справка — о том окне, из которого спросили.
				return show({id: windows ? 'whole' : helpFor(view.kind), kind: 'help'});
			case 'build':
			case 'check':
			case 'find':
			case 'print':
			case 'run':
			case 'take':
				return show({kind: what});
			case 'undo':
				return project.undo?.();
			case 'redo':
				return project.redo?.();
			case 'delete':
				return selected !== undefined && apply(removePart(text, selected));
			case 'copy':
				return selected !== undefined && apply(duplicatePart(text, selected));
			case 'up':
			case 'down':
				return selected !== undefined && apply(stepPart(text, selected, what === 'up' ? -1 : 1));
		}
	};
	const latest = React.useRef(command);

	latest.current = command;
	React.useEffect(() => {
		const key = (e: KeyboardEvent) => {
			const field = (e.target as HTMLElement)?.closest?.('input, textarea, select, [contenteditable]');
			const ctrl = e.ctrlKey || e.metaKey;

			if (ctrl && e.code === 'KeyZ') {
				e.preventDefault();
				latest.current(e.shiftKey ? 'redo' : 'undo');
			} else if (e.key === 'F1') {
				e.preventDefault();
				latest.current('help');
			} else if (ctrl && e.code === 'KeyY') {
				e.preventDefault();
				latest.current('redo');
			} else if (!field && e.key === 'Delete') {
				latest.current('delete');
			} else if (!field && ctrl && e.code === 'KeyD') {
				e.preventDefault();
				latest.current('copy');
			} else if (!field && e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
				e.preventDefault();
				latest.current(e.key === 'ArrowUp' ? 'up' : 'down');
			}
		};

		window.addEventListener('keydown', key);
		bridge().onMenu(what => latest.current(what));
		return () => window.removeEventListener('keydown', key);
	}, []);

	if (!passage) {
		return <p className="kk-empty">В этой истории нет ни одного экрана.</p>;
	}

	const event = isEvent(passage);
	// Путь к детали: от экрана внутрь, каждая ступень нажимается.
	const crumbs: Array<{label: string; path: string | undefined}> = [{label: event ? 'Событие' : 'Экран', path: undefined}];

	(selected?.split('.') ?? []).forEach((step, i, all) => {
		if (i % 2 === 0) {
			const path = all.slice(0, i + 1).join('.');
			const p = partAt(parts, path);

			if (p) {
				crumbs.push({label: p.type === 'box' ? boxTitle(p.cls ?? '') : partName(p), path});
			}
		}
	});

	const status = {conflict: 'файл поменяла другая программа', error: 'не записалось', saved: project.savedAt ? `записано в ${project.savedAt.toLocaleTimeString('ru', {hour: '2-digit', minute: '2-digit'})}` : 'открыто', waiting: 'записываю…'}[project.state];

	return (
		<DictContext.Provider value={dict}>
			<PhoneRichContext.Provider value={PhoneRich}>
			<div className="kk-app">
				<header className="kk-top">
					<button className="kk-button" onClick={() => project.open()} type="button">
						Открыть…
					</button>
					<div className="kk-file" title={project.path}>
						<b>{story.name}</b>
						<span className={`kk-status kk-${project.state}`} data-testid="status">
							{status}
						</span>
					</div>
					<button aria-label="Отменить" className="kk-button" disabled={!project.undo} onClick={() => command('undo')} title="Отменить (Ctrl+Z)" type="button">
						↶
					</button>
					<button aria-label="Вернуть" className="kk-button" disabled={!project.redo} onClick={project.redo} title="Вернуть (Ctrl+Shift+Z)" type="button">
						↷
					</button>
					<span className="kk-grow" />
					{codeTotal > 0 && (
						<span className="kk-where kk-codes" title="Экраны и события, где что-то ещё правится только кодом">
							Кодом: {codeTotal} из {Object.keys(code).length}
						</span>
					)}
					<button className="kk-button kk-folder" onClick={() => chooseGameFolder(story.id)} title={folder ?? 'Папка с картинками, звуками и видео'} type="button">
						{folder ? `Папка игры: ${folder.split(/[\\/]/).pop()}` : 'Выбрать папку игры'}
					</button>
					<button aria-current={view.kind === 'take'} className="kk-button" onClick={() => command('take')} title="Сравнить с файлом, который прислал агент, и взять из него новое" type="button">
						Взять новое…
					</button>
					<span className="kk-jobs">
					<button aria-current={view.kind === 'find'} className="kk-button" onClick={() => command('find')} title="По всей игре: экраны, файлы, задания, коды… (Ctrl+F)" type="button">
						Найти…
					</button>
					<button aria-current={view.kind === 'check'} className="kk-button" onClick={() => command('check')} title="Все ошибки и недоделки игры — со ссылками" type="button">
						Проверка
					</button>
					<button aria-current={view.kind === 'run'} className="kk-button" onClick={() => command('run')} title="Программа сама проходит главу и показывает, где остановилось" type="button">
						Прогнать главу
					</button>
					<button aria-current={view.kind === 'build'} className="kk-button" onClick={() => command('build')} title="Терминал и пакет для телефонов (Ctrl+B)" type="button">
						Собрать игру
					</button>
					</span>
					<button aria-expanded={windows} className="kk-button" onClick={() => setWindows(!windows)} type="button">
						Вся игра {windows ? '▴' : '▾'}
					</button>
					<button aria-label="Справка" className="kk-button kk-help-button" onClick={() => command('help')} title="Справка по этому окну (F1)" type="button">
						?
					</button>
					{view.kind === 'screens' && (
						<button className="kk-button kk-main" onClick={() => run()} type="button">
							▶ Попробовать {event ? 'событие' : 'экран'}
						</button>
					)}
				</header>
				<nav aria-label="Что править" className="kk-views">
					{views.map(([kind, label]) => (
						<button aria-current={view.kind === kind} key={kind} onClick={() => (setWindows(false), show({kind}))} type="button">
							{label}
						</button>
					))}
				</nav>
				{windows && (
					<nav aria-label="Окна всей игры" className="kk-windows">
						<div>
							<h3>Логика</h3>
							<SignalyVariablesButton story={story} />
							<SignalyKeysButton story={story} />
						</div>
						<div>
							<h3>Телефоны</h3>
							<SignalyAppButton story={story} without={ownTabs} />
							<SignalyBusyButton story={story} />
						</div>
						<div>
							<h3>Звук</h3>
							<SignalySoundsButton story={story} />
						</div>
					</nav>
				)}
				{project.note && <div className="kk-banner">{project.note}</div>}
				{hello && !project.undo && view.kind === 'screens' && (
					<div className="kk-banner" data-testid="hello">
						Игра создана и уже играется. Нажмите «▶ Попробовать экран»: слева терминал, справа телефон первого персонажа.{' '}
						<button className="kk-link" onClick={() => show({id: 'new', kind: 'help'})} type="button">
							Что дальше
						</button>{' '}
						<button className="kk-link" onClick={() => setHello(false)} type="button">
							Понятно
						</button>
					</div>
				)}
				{taken && view.kind === 'screens' && (
					<div className="kk-banner" data-testid="taken">
						{taken}{' '}
						<button className="kk-link" onClick={() => setTaken('')} type="button">
							Понятно
						</button>
					</div>
				)}
				{project.state === 'conflict' && (
					<div className="kk-banner kk-warn">
						Файл изменился снаружи: его записала другая программа. Что оставить?{' '}
						<button className="kk-button" onClick={() => project.resolve(true)} type="button">
							Моё — то, что на экране
						</button>{' '}
						<button className="kk-button" onClick={() => project.resolve(false)} type="button">
							То, что в файле
						</button>{' '}
						Второе останется в папке копий.
					</div>
				)}
				{project.error && <div className="kk-banner kk-warn">{project.error}</div>}
				{page && (
					<div className="kk-body">
						{view.kind === 'build' && <BuildView flush={() => library.current?.flush()} ix={uses} onOpen={openPlace} onPrint={() => show({kind: 'print'})} project={project} />}
						{view.kind === 'check' && <CheckView home={folder} ix={uses} onBuild={() => show({kind: 'build'})} onOpen={openPlace} onRun={() => show({kind: 'run'})} project={project} story={story} />}
						{view.kind === 'help' && <HelpView id={(view.id as HelpId) ?? 'start'} onBack={before.current ? () => show(before.current!) : undefined} onPick={id => show({id, kind: 'help'})} onWindow={id => show({kind: id as OpenView['kind']})} />}
						{view.kind === 'find' && <FindView ix={uses} onOpen={openPlace} story={story} />}
						{view.kind === 'run' && <RunView baseUrl={folder ? folderToFileUrl(folder) : undefined} folder={folder} ix={uses} onOpen={openPlace} story={story} />}
						{view.kind === 'print' && <PrintView project={project} story={story} />}
						{view.kind === 'take' && (
							<TakeView
								baseUrl={folder ? folderToFileUrl(folder) : undefined}
								onDone={text => {
									setTaken(text);
									show({kind: 'screens'});
								}}
								project={project}
							/>
						)}
					</div>
				)}
				{view.kind !== 'screens' && !page && (
					<Library
						folder={folder}
						handle={library}
						ix={uses}
						onOpen={to => fresh.current.openPlace(to)}
						onTry={(kind, id) => fresh.current.runStart(kind, id)}
						onView={show}
						story={story}
						view={view}
					/>
				)}
				<div className="kk-body" hidden={view.kind !== 'screens'}>
					<aside className="kk-left">
						<ScreenList
							chapters={chapters}
							code={code}
							current={passage.name}
							onAdd={(chapter, isNewEvent) =>
								isNewEvent
									? setAsk({
											done: screen => {
												create(screen, chapter, '<<sg-event setup.phone("event", "") gt 0>>\n<<sg-event-do>><</sg-event-do>>', ['sg-event']);
												open(screen);
											},
											label: 'Как назвать событие?',
											start: freeName('Новое событие'),
											taken: story.passages.map(p => p.name)
									  })
									: setScreenFor(chapter)
							}
							onAddChapter={() => setAsk({done: c => saveChapters([...chapters, {items: [], name: c}]), label: 'Как назвать главу?', start: 'Новая глава', taken: chapters.map(c => c.name)})}
							onMove={(screen, chapter, before) =>
								saveChapters(
									chapters.map(c => {
										const items = c.items.filter(n => n !== screen);

										if (c.name !== chapter) {
											return {...c, items};
										}

										const at = before ? items.indexOf(before) : -1;

										return {...c, items: at < 0 ? [...items, screen] : [...items.slice(0, at), screen, ...items.slice(at)]};
									})
								)
							}
							onOpen={open}
							onRenameChapter={old =>
								setAsk({done: next => saveChapters(chapters.map(c => (c.name === old ? {...c, name: next} : c))), label: 'Название главы', start: old, taken: chapters.map(c => c.name)})
							}
							passages={story.passages}
						/>
						<PartTree onAdd={setAdding} onDrop={(from, to, side) => apply(movePart(text, from, to, side))} onSelect={select} parts={parts} selected={selected} shown={shown} text={text} />
					</aside>
					<main className="kk-center">
						<div className="kk-title">
							<h1>{passage.name}</h1>
							{!event && (
								<>
									<span className="kk-where">Щелчок — выбрать, двойной — править текст на месте; картинку — тянуть, размер — за уголок</span>
									<label className="kk-check">
										<input checked={whole} onChange={e => setWhole(e.target.checked)} type="checkbox" /> весь экран
									</label>
								</>
							)}
						</div>
						{event ? (
							<EventBoard lists={lists} onText={setText} parts={parts} passage={passage}>
								<PassageEvents ix={uses} onOpen={openPlace} passage={passage} />
							</EventBoard>
						) : (
							<LiveScreen
								baseUrl={folder ? folderToFileUrl(folder) : undefined}
								choice={choice}
								onDrop={(from, to, side) => apply(movePart(text, from, to, side))}
								onEdit={(path, raw) => edit(replacePart(text, path, raw))}
								onLabel={(path, label) => {
									const item = partAt(parts, path);
									const link = item && linkOf(text, item);

									if (item && link && label) {
										edit(replacePart(text, path, writeLink({...link, label})));
									}
								}}
								onPick={select}
								onProperties={() => setTimeout(focusProps, 60)}
								parts={parts}
								passage={passage}
								selected={selected}
								story={story}
								whole={whole}
							/>
						)}
					</main>
					<aside className="kk-right" ref={props}>
						<nav aria-label="Где деталь" className="kk-crumbs">
							{crumbs.map((c, i) => (
								<button aria-current={i === crumbs.length - 1} key={i} onClick={() => select(c.path)} type="button">
									{c.label}
								</button>
							))}
						</nav>
						{part && selected !== undefined ? (
							<>
								<div className="kk-tools">
									<button className="kk-button kk-main" onClick={() => run(selected)} type="button">
										▶ Попробовать
									</button>
									<button aria-label="Выше" className="kk-button" onClick={() => command('up')} title="Выше (Alt+↑)" type="button">
										↑
									</button>
									<button aria-label="Ниже" className="kk-button" onClick={() => command('down')} title="Ниже (Alt+↓)" type="button">
										↓
									</button>
									<button className="kk-button" onClick={() => command('copy')} title="Копия рядом (Ctrl+D)" type="button">
										Копия
									</button>
									<button className="kk-button" onClick={() => command('delete')} title="Убрать (Delete)" type="button">
										Убрать
									</button>
									<button className="kk-button" onClick={() => void keep()} title="Запомнить эту деталь со всем, что внутри: она появится в каталоге — и в других играх на этом компьютере" type="button">
										Сохранить как свою
									</button>
								</div>
								<div className="kk-scroll">
									<Properties
										key={`${passage.id} ${selected}`}
										lists={lists}
										onCreateScreens={names => names.forEach(n => create(n, chapters.find(c => c.items.includes(passage.name))?.name, ''))}
										onEdit={edit}
										onSelect={select}
										onShowBranch={(path, key) => setBranches(old => ({...old, [path]: key}))}
										parts={parts}
										passage={passage}
										path={selected}
										shown={shown}
										story={formStory.current}
									/>
								</div>
							</>
						) : (
							<div className="kk-scroll">
								<ScreenProps
									chapters={chapters}
									onChapter={chapter =>
										saveChapters(
											chapters.map(c => ({...c, items: [...c.items.filter(n => n !== passage.name), ...(c.name === chapter ? [passage.name] : [])]}))
										)
									}
									onCopy={() => {
										const copy = freeName(`${passage.name} — копия`);

										create(copy, chapters.find(c => c.items.includes(passage.name))?.name, passage.text, passage.tags, passage.name);
										open(copy);
									}}
									onDelete={() => {
										if (window.confirm(`Удалить «${passage.name}»? Вернуть можно кнопкой ↶ или из папки копий.`)) {
											const list = chapters.find(c => c.items.includes(passage.name))?.items ?? [];
											const near = list[list.indexOf(passage.name) + 1] ?? list[list.indexOf(passage.name) - 1] ?? '';

											dispatch({passageId: passage.id, storyId: story.id, type: 'deletePassage'});
											open(near);
										}
									}}
									onOpen={openPlace}
									onRename={() =>
										setAsk({
											done: next => {
												// Ссылки [[…]] обновляет хранилище Twine, переходы в командах — здесь.
												const old = passage.name;

												saveChapters(chapters.map(c => ({...c, items: c.items.map(n => (n === old ? next : n))})));
												dispatch(updatePassage(story, passage, {name: next}, {dontUpdateOthers: false}));
												setName(next);
											},
											label: 'Название экрана',
											start: passage.name,
											taken: story.passages.map(p => p.name)
										})
									}
									onSelect={select}
									onStart={() => dispatch({props: {startPassage: passage.id}, storyId: story.id, type: 'updateStory'})}
									onTags={tags => dispatch(updatePassage(story, passage, {tags}))}
									passage={passage}
									story={story}
									uses={uses}
								/>
							</div>
						)}
					</aside>
				</div>
				{adding !== undefined && (
					<Catalog onClose={() => setAdding(undefined)} onOwn={(p: OwnPart) => put(p, p.name)} onPick={add} own={own} where={adding ? `в «${ownerName(parts, adding)}»` : 'на экран'} />
				)}
				{screenFor !== undefined && (
					<NewScreen
						chapter={screenFor}
						onClose={() => setScreenFor(undefined)}
						onDone={(sample, screen) => {
							createFrom(sample, screen, screenFor);
							setScreenFor(undefined);
						}}
						taken={story.passages.map(p => p.name)}
					/>
				)}
				{ask && (
					<AskName
						{...ask}
						onClose={() => setAsk(undefined)}
						onDone={value => {
							setAsk(undefined);
							ask.done(value);
						}}
					/>
				)}
				{place && (
					<PhoneWordsContext.Provider value={words}>
						<PlaceWindow onClose={() => setPlace(undefined)} place={place} story={story} />
					</PhoneWordsContext.Provider>
				)}
				{trying && <TryPanel {...trying} baseUrl={folder ? folderToFileUrl(folder) : undefined} folder={folder} onClose={() => setTrying(undefined)} onHelp={() => {
					setTrying(undefined);
					show({id: 'try', kind: 'help'});
				}} />}
			</div>
			</PhoneRichContext.Provider>
		</DictContext.Provider>
	);
};

const frames = () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));

/** Где на окне стоит то, что в детали видно: слова, кнопки, картинки — без пустого места вокруг. */
function content(frame: HTMLIFrameElement, path: string): DOMRect | undefined {
	const doc = frame.contentDocument;
	const el = doc?.querySelector(`[data-kk="${path}"]`);

	if (!doc || !el) {
		return undefined;
	}

	const rects: DOMRect[] = [...el.querySelectorAll('img, video, canvas, svg, button, input')].map(x => x.getBoundingClientRect());
	const words = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);

	while (words.nextNode()) {
		const range = doc.createRange();

		range.selectNodeContents(words.currentNode);
		if (words.currentNode.textContent!.trim()) {
			rects.push(range.getBoundingClientRect());
		}
	}

	const seen = rects.filter(r => r.width > 1 && r.height > 1);

	if (!seen.length) {
		return undefined;
	}

	const at = frame.getBoundingClientRect();
	const k = at.width / frame.offsetWidth;
	const side = (pick: (...n: number[]) => number, key: 'bottom' | 'left' | 'right' | 'top') => pick(...seen.map(r => r[key])) * k;
	const left = side(Math.min, 'left');
	const top = side(Math.min, 'top');

	return new DOMRect(at.left + left, at.top + top, side(Math.max, 'right') - left, side(Math.max, 'bottom') - top);
}

/** Снимок выбранной детали с живого экрана — без рамки выбора; детали на экране не видно — ничего. */
async function photo(path: string): Promise<string | undefined> {
	const box = document.querySelector('.kk-body:not([hidden]) .kk-live-screen');
	const mark = box?.querySelector('.kk-selected')?.getBoundingClientRect();
	const area = box?.getBoundingClientRect();
	const frame = box?.querySelector('iframe');

	if (!mark || !area || !frame) {
		return undefined;
	}

	// Рамка выбора — на три точки шире детали. Внутри — от первых слов, и не слишком длинно: иначе на карточке ничего не прочесть.
	const inner = content(frame, path) ?? mark;
	const x = Math.max(area.left, mark.left + 3, inner.left - 14);
	const y = Math.max(area.top, mark.top + 3, inner.top - 14);
	const bottom = Math.min(area.bottom, mark.bottom - 3, inner.bottom + 14);
	const right = Math.min(area.right, mark.right - 3, inner.right + 14, x + Math.max(260, (bottom - y) * 1.6));

	document.body.classList.add('kk-shot');
	try {
		await frames();
		return await bridge().capture({height: bottom - y, width: right - x, x, y});
	} catch {
		return undefined;
	} finally {
		document.body.classList.remove('kk-shot');
	}
}

/** Окна вверху: экраны терминала, всё, что есть в телефонах, звук, строка и вид терминала. */
const views: Array<[OpenView['kind'], string]> = [
	['screens', 'Экраны'],
	['chapters', 'Главы'],
	['files', 'Файлы'],
	['tasks', 'Задания'],
	['people', 'Персонажи'],
	['items', 'Предметы'],
	['rooms', 'Отсеки'],
	['codes', 'Коды'],
	['games', 'Мини-игры'],
	['needs', 'Вещества'],
	['psy', 'Психотесты'],
	['rules', 'Правила'],
	['notices', 'Уведомления'],
	['events', 'События'],
	['music', 'Музыка'],
	['radio', 'Радио'],
	['announce', 'Объявления'],
	['news', 'Строка событий'],
	['looks', 'Оформление']
];

const usesIndex = (story: Story) => {
	try {
		return makeUses(storyToGame(story.passages).game, story.passages);
	} catch (e) {
		console.warn('«Где используется» не собрано', e);
		return makeUses({}, story.passages);
	}
};

const codeCache = new Map<string, number>();

/** Сколько мест экрана правится только кодом; одинаковый текст второй раз не разбирается. */
function countCode(text: string) {
	let n = codeCache.get(text);

	if (n === undefined) {
		n = codeBits(text).length;
		if (codeCache.size > 2000) {
			codeCache.clear();
		}
		codeCache.set(text, n);
	}
	return n;
}

const listOf = (parts: ReturnType<typeof parseParts>, slot: string) => {
	const steps = slot.split('.');

	return partAt(parts, steps.slice(0, -1).join('.'))?.slots?.find(s => (s.key || '_') === steps[steps.length - 1])?.parts ?? [];
};

const ownerName = (parts: ReturnType<typeof parseParts>, slot: string) => {
	const owner = partAt(parts, slot.split('.').slice(0, -1).join('.'));

	return owner ? partName(owner) : 'экран';
};
