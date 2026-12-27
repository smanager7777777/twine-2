// Конструктор СИГНАЛЫ (КН-08): окно «Файлы» — слева папки и поиск, в середине файл как на телефоне: слова правят прямо
// там, картинки и звук — плашками; справа — настройки, та же форма, что в Twine.

import * as React from 'react';
import {createPortal} from 'react-dom';
import {AppBlockForm, useAppFiles} from '../../src/dialogs/passage-edit/signaly-app-block-form';
import {TextField} from '../../src/dialogs/signaly-appearance/signaly-appearance-fields';
import {Passage, Story, useStoriesContext} from '../../src/store/stories';
import {appBlockColor, appBlockTag, appMediaDir} from '../../src/util/signaly/signaly-app';
import {addBlockMedia, blockEntries, BlockEntry, BlockHead, blockMedia, newBlockIn, PassageChange, readBlockHead, renameBlock, renameFolder, writeBlockHead} from '../../src/util/signaly/signaly-app-model';
import type {AppGame} from '../../src/util/signaly/signaly-app';
import {headMore, normStoryBlock} from '../../src/util/signaly/signaly-app-story';
import {freeSpot} from '../../src/util/signaly/signaly-keys';
import {folderToFileUrl} from '../../src/util/signaly/signaly-preview';
import {CardPage, Fact, Group, Phrases, Pick, Shell, Tools, UseList} from './library';
import type {LibraryHandle, RecordsProps} from './library-view';
import {fileWhen, PhoneNames} from './model/phone-phrases';
import {Place, UseIndex, usesOf} from './model/uses';
import {PhoneField} from './phone-field';
import {usePassageDraft} from './use-draft';

type Entry = BlockEntry<Passage>;

/** Поле, которое пишет по Enter или когда из него ушли: от названия зависят списки всей игры. */
const LateField: React.FC<{hint?: string; label: string; list?: string[]; onDone: (value: string) => void; value: string}> = ({hint, label, list, onDone, value}) => {
	const [text, setText] = React.useState(value);

	React.useEffect(() => setText(value), [value]);
	return (
		<div onBlur={() => text !== value && onDone(text)} onKeyDown={e => e.key === 'Enter' && text !== value && onDone(text)}>
			<TextField hint={hint} label={label} list={list?.map(x => ({label: '', value: x}))} onChange={setText} value={text} />
		</div>
	);
};

const isImage = (f: string) => /\.(png|jpe?g|gif|webp|svg)$/i.test(f);
const isAudio = (f: string) => /\.(mp3|wav|ogg|m4a|aac)$/i.test(f);

/** Файл: середина и правая колонка. Свой черновик на каждый файл. */
const FileEditor: React.FC<{
	baseUrl?: string;
	entry: Entry;
	folders: string[];
	game: AppGame;
	handle: React.MutableRefObject<LibraryHandle | undefined>;
	ix: UseIndex;
	names: PhoneNames;
	onCopy: (text: string) => void;
	onOpen: (place: Place) => void;
	onRemove: () => void;
	onRename: (title: string, folder: string) => void;
	onTry: () => void;
	/** Места в правой колонке: список слева остаётся как был, когда выбирают другой файл. */
	right: HTMLElement | null;
	tools: HTMLElement | null;
	story: Story;
}> = ({baseUrl, entry, folders, game, handle, ix, names, onCopy, onOpen, onRemove, onRename, onTry, right, story, tools}) => {
	const {passage} = entry;
	const draft = usePassageDraft(story, passage);
	const {files} = useAppFiles(story);
	const line = React.useRef<number>();
	const form = React.useRef<HTMLDivElement>(null);
	const text = draft.value;
	const nl = text.indexOf('\n');
	const body = nl < 0 ? '' : text.slice(nl + 1);
	const head = readBlockHead(text)!;
	const more = normStoryBlock(headMore(head));
	const block = (Array.isArray(ix.game.blocks) ? ix.game.blocks : []).find((b: AppGame) => String(b.id) === entry.id);
	const chapter = Math.max(1, head.chapter);
	const theme = (Array.isArray(game.chapters) ? game.chapters : [])[chapter - 1]?.theme ?? {};
	const uses = usesOf(ix, {id: entry.id, kind: 'file'});
	// «М» открывается сам — вместе со своей парой: на него самого ничто не ссылается.
	const pair = more.mOf ? usesOf(ix, {id: more.mOf, kind: 'file'}).filter(u => /^открывает его/.test(u.how)) : [];
	const byHand = uses.filter(u => /^открывает его|входящая/.test(u.how));
	const opens = [...byHand, ...pair.filter(u => !byHand.some(x => x.title === u.title && x.what === u.what)).map(u => ({...u, how: 'открывает пару — и этот файл вместе с ней'}))];
	const setText = (next: string) => next !== text && draft.set(next);

	handle.current = {cancel: draft.cancel, flush: draft.flush};
	React.useEffect(() => () => void (handle.current = undefined), [handle]);

	const plates = React.useCallback(
		(raw: string) => {
			const box = document.createDocumentFragment();
			const [m] = blockMedia(`\n${raw}`);
			const face = document.createElement('span');

			if (m?.type === 'image' && m.file && baseUrl) {
				const img = document.createElement('img');

				img.alt = '';
				img.draggable = false;
				// Файла в папке игры нет — остаётся одно название.
				img.onerror = () => img.remove();
				img.src = baseUrl + (appMediaDir + m.file).split('/').map(encodeURIComponent).join('/');
				box.appendChild(img);
			}
			face.textContent = !m ? 'Вставка' : `${m.type === 'image' ? '🖼 Картинка' : '♪ Звук'}: ${m.file || 'файл не выбран'}${m.caption ? ` — «${m.caption}»` : ''}`;
			box.appendChild(face);
			return box;
		},
		[baseUrl]
	);
	const insert = (type: 'audio' | 'image', file: string) =>
		setText(addBlockMedia(text, {caption: '', file, type}, line.current === undefined ? undefined : {ch: 1, line: Math.min(line.current + 1, text.split('\n').length - 1)}));
	const color = (key: string, own: string) => String(theme[key] || own);
	const who = head.who.map(num => story && names.people([(ix.game.accounts ?? []).find((a: AppGame) => String(a.num) === num)?.id ?? num])).join(', ');

	const card = (
		<CardPage note={['Файл', entry.folder && `папка «${entry.folder}»`].filter(Boolean).join(', ')} testId="file-card" title={entry.title || 'Без названия'}>
			<div className="kk-card-cols kk-file-cols">
				<div
					className="kk-file-phone"
					data-testid="file-phone"
					style={
						{
							'--ph-accent': color('accent', '#a8ffbf'),
							'--ph-bg': color('bg', '#030803'),
							'--ph-dim': color('dim', '#1d8a3a'),
							'--ph-panel': color('panel', '#071407'),
							'--ph-text': color('text', '#33ff66')
						} as React.CSSProperties
					}
				>
					<div className="kk-file-bar">{entry.folder.split('/').join(' / ') || 'ФАЙЛЫ'}</div>
					<h2>{entry.title}</h2>
					{more.flash && <div className="kk-plate kk-solid">▶ Вспышка перед чтением: {more.flash}</div>}
					{more.audio && <div className="kk-plate kk-solid">♪ Запись: {more.audio}</div>}
					<PhoneField
						full
						label="Текст файла"
						onChange={next => setText(`${text.split('\n', 1)[0]}\n${next}`)}
						onLine={n => (line.current = n)}
						onPlate={n => {
							const row = form.current?.querySelectorAll<HTMLElement>('fieldset.signaly-block-row')[n];

							row?.scrollIntoView({block: 'center'});
							row?.querySelector<HTMLElement>('select')?.focus({preventScroll: true});
						}}
						plates={plates}
						tools={
							<select
								aria-label="Вставить картинку или звук"
								className="kk-insert"
								onChange={e => {
									const [type, file] = e.target.value.split('|');

									type && insert(type as 'audio' | 'image', file ?? '');
								}}
								value=""
							>
								<option value="">+ картинка, звук</option>
								<option value="image|">Картинка — файл выберу потом</option>
								<option value="audio|">Звук — файл выберу потом</option>
								{files.filter(isImage).length > 0 && (
									<optgroup label="Картинки из папки игры">
										{files.filter(isImage).map(f => (
											<option key={f} value={`image|${f}`}>
												{f}
											</option>
										))}
									</optgroup>
								)}
								{files.filter(isAudio).length > 0 && (
									<optgroup label="Звуки из папки игры">
										{files.filter(isAudio).map(f => (
											<option key={f} value={`audio|${f}`}>
												{f}
											</option>
										))}
									</optgroup>
								)}
							</select>
						}
						value={body}
					/>
					{more.story && <div className="kk-file-read">ПРОЧТЕНО{more.readSec ? ` — через ${more.readSec} с` : ''}</div>}
				</div>
				<dl className="kk-facts">
					<Fact label="Кому">{who || 'всем'}</Fact>
					<Fact label="Появляется">
						{more.mOf && !head.start && head.chapter !== 0 ? `с главы ${head.chapter} — вместе со своей парой` : fileWhen({chapter: head.chapter, start: head.start})}
						{more.story && more.openMin ? `; не позже ${more.openMin}-й минуты` : ''}
						{!opens.length && !head.start && head.chapter !== 0 && !more.openMin && !more.mOf && <p className="kk-notice">Пока его ничто не открывает: ни код, ни правило, ни задание.</p>}
					</Fact>
					{(head.hidden || head.garble > 0 || head.share) && (
						<Fact label="Особое">
							{[head.hidden ? 'скрыт: в списке не виден' : '', head.garble ? `искажён до главы ${head.garble}` : '', head.share ? 'можно передать другому' : ''].filter(Boolean).join('; ')}
						</Fact>
					)}
					{more.mOf && (
						<Fact label="Пара">
							вариант «М» файла {names.files([more.mOf])}
						</Fact>
					)}
					{more.story && (
						<Fact label="Когда прочтён">
							{more.readActions.length ? <Phrases items={more.readActions.map((a: AppGame) => names.action(a, true))} /> : 'только отметка'}
							{more.readActions.length > 0 && more.readDelay > 0 && <p>через {more.readDelay} с</p>}
						</Fact>
					)}
				</dl>
			</div>
			<UseList onOpen={onOpen} title="Чем открывают" uses={opens} />
			<UseList empty={opens.length ? undefined : 'На этот файл ничто не ссылается.'} onOpen={onOpen} title="Где используется" uses={uses.filter(u => !byHand.includes(u))} />
			{[...new Set((more.readActions as AppGame[]).filter(a => a.type === 'event' && a.name).map(a => String(a.name)))].map(name => (
				<UseList key={name} onOpen={onOpen} title={`Что следует за событием ${names.event(name)}`} uses={usesOf(ix, {kind: 'event', name}).filter(u => !u.sends)} />
			))}
		</CardPage>
	);
	const settings = (
		<div ref={form}>
			<LateField hint="Его видят игроки." label="Название файла" onDone={v => onRename(v, entry.folder)} value={entry.title} />
			<LateField hint="Раздел, в котором файл лежит на телефоне. Новое имя — новая папка; «А/Б» — папка в папке." label="Папка" list={folders} onDone={v => onRename(entry.title, v)} value={entry.folder} />
			<AppBlockForm
				cursor={() => (line.current === undefined ? undefined : {ch: 1, line: line.current + 1})}
				onRemove={onRemove}
				onTag={() => undefined}
				onText={setText}
				passage={passage}
				story={story}
				tagged
				text={text}
			/>
		</div>
	);
	const buttons = (
		<Tools onCopy={() => onCopy(text)} onRemove={onRemove} onTry={onTry}>
			{!block && <span className="kk-notice">В игру не попал</span>}
		</Tools>
	);

	return (
		<>
			{card}
			{right && createPortal(settings, right)}
			{tools && createPortal(buttons, tools)}
		</>
	);
};

export const FilesLibrary: React.FC<RecordsProps & {folder?: string; handle: React.MutableRefObject<LibraryHandle | undefined>}> = p => {
	const {folder: gameFolder, game, handle, id, ix, names, onOpen, onPick, onTry, refs, story} = p;
	const {dispatch} = useStoriesContext();
	const [search, setSearch] = React.useState('');
	const [person, setPerson] = React.useState('');
	const [chapter, setChapter] = React.useState('');
	const [right, setRight] = React.useState<HTMLDivElement | null>(null);
	const [tools, setTools] = React.useState<HTMLDivElement | null>(null);
	const q = search.trim().toLowerCase();
	const all = React.useMemo(() => blockEntries(story.passages) as Entry[], [story.passages]);
	const heads = React.useMemo(() => new Map<string, BlockHead>(all.map(b => [b.passage.id, readBlockHead(b.passage.text)!])), [all]);
	const folders = [...new Set(all.map(b => b.folder))].sort((a, b) => a.localeCompare(b, 'ru'));
	const entry = all.find(b => b.id === id);
	const dir = id?.startsWith('#папка:') ? id.slice(7) : undefined;
	const num = refs.accounts.find(a => a.id === person)?.num ?? '';
	const nameOf = (n: string) => refs.accounts.find(a => a.num === n)?.name || `№ ${n}`;

	const update = (changes: PassageChange[]) => {
		// Сначала временные имена: два файла могут поменяться названиями.
		changes.length > 1 && changes.filter(c => c.name).forEach(c => dispatch({passageId: c.id, props: {name: `${c.name} ~${c.id}`}, storyId: story.id, type: 'updatePassage'}));
		changes.forEach(c => dispatch({passageId: c.id, props: {...(c.name ? {name: c.name} : {}), ...(c.text === undefined ? {} : {text: c.text})}, storyId: story.id, type: 'updatePassage'}));
	};
	const create = (folder: string, title: string, body?: string) => {
		const made = newBlockIn(story.passages, folder, title);
		const fresh = readBlockHead(made.text)!;
		const source = body === undefined ? undefined : readBlockHead(body);
		const text =
			body === undefined
				? writeBlockHead(made.text, {...fresh, chapter: chapter === '' ? 1 : Number(chapter), who: num ? [num] : []})
				: writeBlockHead(body, {...source!, id: fresh.id, rest: [...source!.rest.filter((w, i, x) => !['title', 'folder'].includes(w) && !['title', 'folder'].includes(x[i - 1])), ...fresh.rest]});

		dispatch({props: {name: made.name, story: story.id, tags: [appBlockTag], text, ...freeSpot(story.passages)}, storyId: story.id, type: 'createPassage'});
		if (!story.tagColors[appBlockTag]) {
			dispatch({props: {tagColors: {...story.tagColors, [appBlockTag]: appBlockColor}}, storyId: story.id, type: 'updateStory'});
		}
		setSearch('');
		onPick(made.id);
	};
	const remove = () => {
		const uses = usesOf(ix, {id: entry!.id, kind: 'file'}).length;

		if (window.confirm(`Удалить файл «${entry!.title}»?${uses ? ` Мест, где он упоминается: ${uses} — там останется пусто.` : ''} Вернуть можно кнопкой ↶.`)) {
			const same = all.filter(b => b.folder === entry!.folder).sort((a, b) => a.title.localeCompare(b.title, 'ru'));
			const at = same.indexOf(entry!);

			dispatch({passageId: entry!.passage.id, storyId: story.id, type: 'deletePassage'});
			onPick((same[at + 1] ?? same[at - 1])?.id ?? '');
		}
	};
	const rename = (passageId: string, title: string, folder: string) => {
		const change = renameBlock(story.passages, passageId, title, folder);

		change && update([change]);
	};
	const latest = React.useRef(rename);

	latest.current = rename;

	const shown = all.filter(b => {
		const h = heads.get(b.passage.id)!;

		return (
			(!person || h.who.includes(num)) &&
			(chapter === '' || h.chapter === Number(chapter)) &&
			(!q || b.title.toLowerCase().includes(q) || b.passage.text.slice(b.passage.text.indexOf('\n') + 1).toLowerCase().includes(q))
		);
	});
	const groups: Group[] = folders.map(f => ({
		addLabel: `Новый файл в папке «${f || 'без папки'}»`,
		editLabel: `Настройки папки «${f}»`,
		folded: folders.length > 1,
		key: f,
		onAdd: () => create(f, 'Новый файл'),
		onEdit: f ? () => onPick(`#папка:${f}`) : undefined,
		rows: shown
			.filter(b => b.folder === f)
			.sort((a, b) => a.title.localeCompare(b.title, 'ru'))
			.map(b => {
				const h = heads.get(b.passage.id)!;

				return {id: b.id, note: [h.who.map(nameOf).join(', ') || 'все', h.chapter ? `глава ${h.chapter}` : 'до игры', h.hidden ? 'скрыт' : ''].filter(Boolean).join(' · '), title: b.title || 'Без названия'};
			}),
		title: f || 'Без папки'
	}));
	const shell = (center: React.ReactNode, form: React.ReactNode, tools?: React.ReactNode) => (
		<Shell
			add={{label: 'Файл', run: () => create(entry?.folder ?? dir ?? folders[0] ?? 'Документы', 'Новый файл')}}
			center={center}
			current={entry?.id}
			empty={all.length ? 'Ничего не нашлось.' : 'Файлов пока нет.'}
			filters={
				<>
					<Pick all="Все персонажи" label="Чьи файлы" onChange={setPerson} options={refs.accounts.map(a => [a.id, a.name || a.num])} value={person} />
					<Pick all="Все главы" label="Глава файлов" onChange={setChapter} options={[['0', 'До игры'], ...refs.chapters.map((c): [string, string] => [String(c.n), `Глава ${c.n}`])]} value={chapter} />
				</>
			}
			form={form}
			groups={groups}
			onPick={onPick}
			onSearch={setSearch}
			open={!!q || !!person || chapter !== ''}
			placeholder="Найти файл или слово в нём"
			search={search}
			searchLabel="Найти файл"
			tools={tools}
		/>
	);

	if (entry) {
		return shell(
			<FileEditor
				baseUrl={gameFolder ? folderToFileUrl(gameFolder) : undefined}
				entry={entry}
				folders={folders.filter(Boolean)}
				game={game}
				handle={handle}
				ix={ix}
				key={entry.passage.id}
				names={names}
				onCopy={text => create(entry.folder, `${entry.title} — копия`, text)}
				onOpen={onOpen}
				onRemove={remove}
				onRename={(title, folder) => {
					handle.current?.flush();
					// Название — после текста: недописанное уже в истории.
					setTimeout(() => latest.current(entry.passage.id, title, folder), 0);
				}}
				onTry={() => onTry(entry.id)}
				right={right}
				story={story}
				tools={tools}
			/>,
			<div ref={setRight} />,
			<div className="kk-contents" ref={setTools} />
		);
	}
	if (dir !== undefined) {
		const count = all.filter(b => b.folder === dir || b.folder.startsWith(`${dir}/`)).length;

		return shell(
			<CardPage note={`Папка, файлов — ${count}`} title={dir}>
				<p className="kk-empty">Папка — раздел, в котором игроки видят эти файлы на телефоне. Новое название — справа.</p>
			</CardPage>,
			<LateField
				hint="Переименуются все её файлы. Название как у другой папки — файлы переедут в неё."
				label="Название папки"
				onDone={v => {
					const to = v.split('/').map(x => x.trim()).filter(Boolean).join('/');

					if (to) {
						update(renameFolder(story.passages, dir, to));
						onPick(`#папка:${to}`);
					}
				}}
				value={dir}
			/>
		);
	}
	return shell(
		<CardPage title="Файлы">
			<p className="kk-empty">Выберите файл слева: в середине он будет таким, как на телефоне, и слова правятся прямо там.</p>
		</CardPage>,
		null
	);
};
