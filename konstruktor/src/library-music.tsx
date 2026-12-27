// Конструктор СИГНАЛЫ (КН-09): окна «Музыка» и «Радио» — папки с треками и виды радио; карточка словами, звук слышно на
// месте, формы те же, что в Twine. Переименовали папку, трек или радио — экраны и клавиши зовут их новым именем.

import * as React from 'react';
import {CheckField, ChoiceField, TextField} from '../../src/dialogs/signaly-appearance/signaly-appearance-fields';
import {SignalyAppearancePreview} from '../../src/dialogs/signaly-appearance/signaly-appearance-preview';
import {MusicSettingsForm, TrackForm} from '../../src/dialogs/signaly-music/signaly-music-forms';
import {RadioForm} from '../../src/dialogs/signaly-radio/signaly-radio-form';
import {useReverseCopies} from '../../src/dialogs/signaly-reverse-copies';
import {useSstvImages} from '../../src/dialogs/signaly-sstv-images';
import {Story} from '../../src/store/stories';
import {defaultAppearance, readAppearance} from '../../src/util/signaly/signaly-appearance';
import {folderDepth, folderInside, folderLeaf, folderParent, folderSections, jamWidth, MusicCatalog, MusicFolder, MusicSection, musicSections, musicTag, MusicTrack, renameJamFolder, syncJamFolders, trackDefaults, treeOrder} from '../../src/util/signaly/signaly-music';
import {folderToFileUrl} from '../../src/util/signaly/signaly-preview';
import {newRadioView, radioTag, RadioView, readRadios, renameRadioView, writeRadios} from '../../src/util/signaly/signaly-radio';
import {CardPage, Fact, Group, Pick, Shell, Tools, UseList} from './library';
import {Causes, lostEvents, renamedOne, ServiceProps, settingsKey, shortWhen, swapped, useCondWords, useHandle, useSafeName} from './library-service';
import {Listen} from './listen';
import {eventsOf, musicService, radioService, rowKeys, writeService} from './model/services';
import {usesOf} from './model/uses';
import {useServiceDraft} from './use-draft';

const sectionNames: Record<MusicSection, string> = {air: 'Эфир', ambient: 'Атмосфера', jam: 'Помехи', radio: 'Радио'};
const sectionWords: Record<MusicSection, string> = {
	air: 'передачи, которые ловят шкалой радио',
	ambient: 'фоновая музыка корабля',
	jam: 'помехи на шкале этого радио',
	radio: 'каталог радио'
};
const typeNames: Record<RadioView['type'], string> = {broken: 'сломанное: только искры и хрип', decoder: 'со шкалой, обратным ходом и декодером картинок', fixed: 'со шкалой: каталог и эфир', reverse: 'со шкалой и обратным ходом'};

const quoted = (name: string) => JSON.stringify(name);

/** Папку или трек переименовали — действия музыки зовут их новым именем. */
export function renameMusic(text: string, kind: 'folder' | 'track', was: string, now: string) {
	const swap = (from: string, to: string) => text.split(from).join(to);

	if (kind === 'track') {
		return swap(`play track ${quoted(was)}`, `play track ${quoted(now)}`);
	}
	text = swap(`play folder ${quoted(was)}`, `play folder ${quoted(now)}`);
	// Вложенные папки и треки этой папки.
	return text.replace(/play (folder|track) ("(?:\\.|[^"\\])*")/g, (all, what, name) => {
		const full = JSON.parse(name) as string;

		return full.startsWith(`${was}/`) ? `play ${what} ${quoted(now + full.slice(was.length))}` : all;
	});
}

export function musicRenames(was: MusicCatalog, now: MusicCatalog) {
	// Папку переименовывают вместе с вложенными: первая из изменившихся — она сама.
	const changed = was.folders.length === now.folders.length ? was.folders.map((f, i) => [f.name, now.folders[i].name]).filter(([a, b]) => a !== b) : [];

	if (changed.length && changed.every(([a, b]) => a === changed[0][0] || (a.startsWith(`${changed[0][0]}/`) && b === changed[0][1] + a.slice(changed[0][0].length)))) {
		return (text: string) => renameMusic(text, 'folder', changed[0][0], changed[0][1]);
	}
	if (changed.length || was.folders.length !== now.folders.length) {
		return undefined;
	}

	const at = was.folders.findIndex((f, i) => renamedOne(f.tracks.map(x => x.name), now.folders[i].tracks.map(x => x.name)));
	const one = at >= 0 && renamedOne(was.folders[at].tracks.map(x => x.name), now.folders[at].tracks.map(x => x.name));

	return one ? (text: string) => renameMusic(text, 'track', `${was.folders[at].name}/${one[0]}`, `${was.folders[at].name}/${one[1]}`) : undefined;
}

const radiosOf = (story: Story) => readRadios(story.passages.find(p => p.tags.includes(radioTag))?.text ?? '');

/** Обратные копии и картинки декодера: файлы делает программа — через пару секунд после правки. */
function useMadeFiles(story: Story, catalog: MusicCatalog, touched: boolean) {
	const copies = useReverseCopies(story);
	const sstv = useSstvImages(story);
	const files = JSON.stringify(catalog.folders.flatMap(f => f.tracks.map(t => [t.src, t.reverse])));
	const run = React.useRef(() => undefined as void);

	run.current = () => {
		const views = radiosOf(story);

		copies.run(catalog, views);
		sstv.run(catalog, views);
	};
	React.useEffect(() => {
		if (!touched) {
			return undefined;
		}

		const timer = setTimeout(() => run.current(), 2500);

		return () => clearTimeout(timer);
	}, [files, touched]);
	return [copies.status, sstv.status].filter(Boolean).join(' ');
}

export const MusicLibrary: React.FC<ServiceProps> = p => {
	const {folder: base, handle, id, ix, names, onOpen, onPick, onTry, story} = p;
	const draft = useServiceDraft(story, musicService, musicRenames);
	const views = React.useMemo(() => radiosOf(story), [story]);
	// Папки «Помех» — по видам радио: программа заводит их сама, пустыми.
	const catalog = React.useMemo(() => syncJamFolders(draft.value, views).catalog, [draft.value, views]);
	const {folders} = catalog;
	const words = useCondWords();
	const [touched, setTouched] = React.useState(false);
	const [search, setSearch] = React.useState('');
	const [only, setOnly] = React.useState('');
	const q = search.trim().toLowerCase();
	const keys = folders.map(f => rowKeys(f.tracks.map(t => t.name)).map(k => `${f.name}/${k}`));
	const fi = folders.findIndex((f, i) => f.name === id || keys[i].includes(id ?? ''));
	const folder = folders[fi];
	const ti = folder ? keys[fi].indexOf(id ?? '') : -1;
	const track = ti >= 0 && folder ? folder.tracks[ti] : undefined;
	const status = useMadeFiles(story, catalog, touched);
	const change = (next: MusicCatalog) => {
		setTouched(true);
		draft.set(next);
	};
	const put = (next: MusicFolder[]) => change({...catalog, folders: next});
	const setFolder = (patch: Partial<MusicFolder>) => put(folders.map((f, i) => (i === fi ? {...f, ...patch} : f)));
	const setTracks = (tracks: MusicTrack[]) => setFolder({tracks});
	const setTrack = (patch: Partial<MusicTrack>) => setTracks(folder.tracks.map((x, i) => (i === ti ? {...x, ...patch} : x)));
	const trackName = useSafeName(folder?.tracks.map(x => x.name) ?? [], ti, name => {
		setTrack({name});
		onPick(`${folder.name}/${name}`);
	});
	const folderName = useSafeName(folders.map(f => f.name), fi, full => {
		const old = folder.name;
		const moved = (n: string) => (n === old ? full : folderInside(n, old) ? full + n.slice(old.length) : n);

		put(folders.map(f => ({...f, name: moved(f.name), tracks: f.section === 'air' ? f.tracks.map(x => (x.to ? {...x, to: moved(x.to)} : x)) : f.tracks})));
		onPick(full);
	});

	useHandle(handle, [draft]);

	const parent = folder ? folderParent(folder.name) : '';
	const free = (taken: string[], name: string) => {
		let n = 2;

		if (!taken.includes(name)) {
			return name;
		}
		while (taken.includes(`${name} ${n}`)) {
			n++;
		}
		return `${name} ${n}`;
	};
	const addTrack = (i: number) => {
		const f = folders[i];
		const name = free(f.tracks.map(x => x.name), 'Новый трек');

		put(folders.map((x, k) => (k === i ? {...x, tracks: [...x.tracks, {...trackDefaults, ...(f.section === 'jam' ? {width: jamWidth} : {}), name, src: ''}]} : x)));
		setSearch('');
		onPick(`${f.name}/${name}`);
	};
	const addFolder = (section: MusicSection, inside = '') => {
		const name = free(folders.map(f => f.name), `${inside ? `${inside}/` : ''}Новая папка`);

		put(treeOrder([...folders, {name, section, tip: '', tracks: []}]));
		setSearch('');
		onPick(name);
	};
	const bad = (x: MusicTrack) => (!x.src ? 'Файл не выбран' : lostEvents(ix, x.when).length ? 'Событие, которого он ждёт, никто не присылает' : undefined);
	const shown = (f: MusicFolder, x: MusicTrack) => (!only || f.section === only) && (!q || `${x.name} ${x.src} ${f.name} ${x.text}`.toLowerCase().includes(q));
	const groups: Group[] = [
		{key: 'all', plain: true, rows: [{id: settingsKey, note: `громкость ${catalog.settings.volume}${catalog.settings.vote ? ', голосование включено' : ''}`, title: 'Громкость и голосование'}], title: 'Настройки'},
		...musicSections.flatMap(section =>
			folders
				.map((f, i) => ({f, i}))
				.filter(({f}) => f.section === section && (!only || section === only))
				.map(
					({f, i}): Group => ({
						addLabel: `Новый трек в «${f.name}»`,
						editLabel: `Настройки папки «${f.name}»`,
						folded: section !== 'ambient' && folders.length > 8,
						key: `${section} ${f.name}`,
						onAdd: () => addTrack(i),
						onEdit: () => onPick(f.name),
						rows: f.tracks
							.map((x, k) => ({k, x}))
							.filter(({x}) => shown(f, x))
							.map(({k, x}) => ({bad: bad(x), id: keys[i][k], note: shortWhen(x.when, names) || undefined, title: x.name || 'Без названия'})),
						title: `${sectionNames[section]} — ${f.name}`
					})
				)
		)
	];
	const section = folder?.section ?? (only as MusicSection) ?? '';
	const removeTrack = () => {
		if (window.confirm(`Удалить трек «${track!.name}»? Сам файл останется в папке игры. Вернуть можно кнопкой ↶.`)) {
			const rest = folder.tracks.filter((_, i) => i !== ti);

			setTracks(rest);
			onPick(rest.length ? `${folder.name}/${rowKeys(rest.map(x => x.name))[Math.min(ti, rest.length - 1)]}` : folder.name);
		}
	};
	const removeFolder = () => {
		const nested = folders.filter(f => folderInside(f.name, folder.name)).length;

		if (window.confirm(`Удалить папку «${folder.name}»${nested ? ` вместе с вложенными (${nested})` : ''}? Треков в ней: ${folder.tracks.length}. Вернуть можно кнопкой ↶.`)) {
			put(folders.filter(f => f !== folder && !folderInside(f.name, folder.name)));
			onPick('');
		}
	};
	const copyTrack = () => {
		const name = free(folder.tracks.map(x => x.name), `${track!.name} — копия`);

		setTracks([...folder.tracks.slice(0, ti + 1), {...track!, name}, ...folder.tracks.slice(ti + 1)]);
		onPick(`${folder.name}/${name}`);
	};
	/** Папки одного уровня меняются местами вместе с вложенными. */
	const moveFolder = (d: -1 | 1) => {
		const same = folders.filter(f => f.section === folder.section && folderParent(f.name) === parent);
		const other = same[same.indexOf(folder) + d];

		if (!other) {
			return undefined;
		}
		return () => {
			const tree = (f: MusicFolder) => folders.filter(x => x === f || folderInside(x.name, f.name));
			const [a, b] = d < 0 ? [other, folder] : [folder, other];
			const moved = [...tree(b), ...tree(a)];
			const from = folders.indexOf(a);

			put([...folders.slice(0, from).filter(x => !moved.includes(x)), ...moved, ...folders.slice(from).filter(x => !moved.includes(x))]);
		};
	};
	const radio = folder && (folder.section === 'radio' || folder.section === 'air' ? views.filter(v => v.type !== 'broken') : folder.section === 'jam' ? views.filter(v => v.name === folder.name) : []);
	const seen = (radio ?? []).flatMap(v => usesOf(ix, {kind: 'radio', name: v.name}).map(u => ({...u, how: `радио «${v.name}»`})));

	const trackCard = () => (
		<CardPage note={`${sectionNames[folder.section]}, папка «${folder.name}»`} testId="track-card" title={track!.name}>
			{status && <p className="kk-where">{status}</p>}
			<dl className="kk-facts kk-wide">
				<Fact label="Звук">
					<Listen file={track!.src} folder={base} label={track!.name} volume={track!.gain} />
				</Fact>
				<Fact label="Когда есть">{words(track!.when)}</Fact>
				{track!.pre && (
					<Fact label="Перед ним">
						<Listen file={track!.pre} folder={base} volume={track!.preVolume} />
						{` за ${track!.wait} с до начала`}
					</Fact>
				)}
				{track!.reverse && (
					<Fact label="Задом наперёд">
						<Listen file={track!.reverse} folder={base} />
					</Fact>
				)}
				{folder.section === 'air' && <Fact label="Поймали">{track!.to ? `попадает в папку «${track!.to}»` : 'в каталог не попадает'}</Fact>}
				{(folder.section === 'air' || folder.section === 'jam') && <Fact label="Слышно на шкале">{`${track!.width} МГц в каждую сторону`}</Fact>}
				{track!.gain !== 100 && <Fact label="Громкость файла">{`${track!.gain}%`}</Fact>}
			</dl>
			<Causes events={eventsOf(track!.when)} ix={ix} names={names} onOpen={onOpen} skip={{id: `${folder.name}/${track!.name}`, kind: 'music'}} />
			<UseList onOpen={onOpen} title="Где его включают" uses={usesOf(ix, {folder: folder.name, kind: 'music', track: track!.name})} />
			<UseList onOpen={onOpen} title={`Где включают папку «${folder.name}»`} uses={usesOf(ix, {folder: folder.name, kind: 'music'})} />
			<UseList empty={folder.section === 'ambient' ? undefined : 'Такого радио пока нет ни на одном экране.'} onOpen={onOpen} title="На каких экранах его слышно" uses={seen} />
		</CardPage>
	);
	const folderCard = () => (
		<CardPage note={`${sectionNames[folder.section]}: ${sectionWords[folder.section]}`} testId="folder-card" title={`Папка «${folder.name}»`}>
			<dl className="kk-facts kk-wide">
				<Fact label="Треков">{String(folder.tracks.length)}</Fact>
				{folder.section === 'radio' && <Fact label="Голосование">{folder.playlist ? 'участвует: за неё голосуют телефонами' : 'не участвует'}</Fact>}
			</dl>
			<div className="kk-playlist">
				{folder.tracks.map((x, i) => (
					<div key={keys[fi][i]}>
						<button className="kk-link" onClick={() => onPick(keys[fi][i])} type="button">
							{x.name}
						</button>
						<Listen file={x.src} folder={base} label={x.name} volume={x.gain} />
					</div>
				))}
				{!folder.tracks.length && <p className="kk-empty">Пока пусто.</p>}
				<button className="kk-button" onClick={() => addTrack(fi)} type="button">
					+ Трек
				</button>
			</div>
			<UseList onOpen={onOpen} title="Где её включают" uses={usesOf(ix, {folder: folder.name, kind: 'music'})} />
			<UseList onOpen={onOpen} title="На каких экранах её слышно" uses={seen} />
		</CardPage>
	);

	return (
		<Shell
			add={{label: 'Папка', run: () => addFolder(section === 'jam' || !section ? 'radio' : section)}}
			center={
				track ? (
					trackCard()
				) : folder ? (
					folderCard()
				) : (
					<CardPage testId="track-card" title={id === settingsKey ? 'Громкость и голосование' : 'Музыка'}>
						<p className="kk-empty">Всё, что играет терминал: фоновая музыка, каталог радио, эфир и помехи. Выберите трек слева; «✎» у папки — её настройки, «+» — новый трек.</p>
						{id === settingsKey && (
							<dl className="kk-facts kk-wide">
								<Fact label="Громкость сначала">{`${catalog.settings.volume} из 99`}</Fact>
								<Fact label="Следующий трек">{catalog.settings.auto ? 'включается сам' : 'сам не включается'}</Fact>
								<Fact label="Голосование">{catalog.settings.vote ? `плейлист кончился — телефоны выбирают из ${catalog.settings.vote}, ${catalog.settings.voteSec ?? 30} с` : 'выключено'}</Fact>
								<Fact label="За что голосуют">{folders.filter(f => f.playlist || f.section === 'ambient').map(f => f.name).join(', ') || 'не за что: ни одна папка не участвует'}</Fact>
							</dl>
						)}
					</CardPage>
				)
			}
			current={track ? id : folder ? undefined : id === settingsKey ? settingsKey : undefined}
			empty={folders.length ? 'Ничего не нашлось.' : 'Папок пока нет.'}
			filters={<Pick all="Вся музыка" label="Раздел" onChange={setOnly} options={musicSections.map((s): [string, string] => [s, sectionNames[s]])} value={only} />}
			form={
				track ? (
					<>
						{trackName.note && <p className="kk-notice">{trackName.note}</p>}
						<TrackForm catalog={catalog} section={folder.section} set={patch => (patch.name === undefined ? setTrack(patch) : trackName.set(patch.name))} story={story} track={{...track, name: trackName.shown}} />
					</>
				) : folder && folder.section === 'jam' ? (
					<p className="kk-empty">{`Помехи радио «${folder.name}». Папка — по радио: переименуйте радио, и она переименуется сама.`}</p>
				) : folder ? (
					<>
						{folderName.note && <p className="kk-notice">{folderName.note}</p>}
						<TextField label="Название папки" onChange={leaf => folderName.set(parent ? (leaf.trim() ? `${parent}/${leaf.replace(/\//g, ' ')}` : '') : leaf.replace(/\//g, ' '))} value={folderLeaf(folderName.shown)} />
						{!parent && (
							<ChoiceField
								label="Раздел"
								onChange={next => put(treeOrder(folders.map(f => (f === folder || folderInside(f.name, folder.name) ? {...f, section: next as MusicSection} : f))))}
								options={folderSections.map(s => ({label: `${sectionNames[s]} — ${sectionWords[s]}`, value: s}))}
								value={folder.section}
							/>
						)}
						{folder.section === 'ambient' && <TextField label="Подсказка у альбома" onChange={tip => setFolder({tip})} value={folder.tip} />}
						{folder.section === 'radio' && <CheckField hint="За неё можно проголосовать телефонами, когда плейлист кончится." label="Плейлист: участвует в голосовании" onChange={playlist => setFolder({playlist})} value={!!folder.playlist} />}
						{folderDepth(folder.name) < 3 && (
							<button className="kk-button" onClick={() => addFolder(folder.section, folder.name)} type="button">
								+ Папка внутри этой
							</button>
						)}
					</>
				) : id === settingsKey ? (
					<MusicSettingsForm catalog={catalog} set={patch => change({...catalog, settings: {...catalog.settings, ...patch}})} />
				) : null
			}
			groups={groups}
			onPick={onPick}
			onSearch={setSearch}
			open={!!q || !!only}
			placeholder="Найти трек, папку, файл…"
			search={search}
			searchLabel="Найти музыку"
			tools={
				track ? (
					<Tools
						down={ti < folder.tracks.length - 1 ? () => setTracks(swapped(folder.tracks, ti, ti + 1)) : undefined}
						onCopy={copyTrack}
						onRemove={removeTrack}
						onTry={() => onTry(`${folder.name}/${track.name}`)}
						up={ti > 0 ? () => setTracks(swapped(folder.tracks, ti, ti - 1)) : undefined}
					/>
				) : folder ? (
					<Tools down={moveFolder(1)} onRemove={folder.section === 'jam' ? undefined : removeFolder} onTry={() => onTry(folder.name)} up={moveFolder(-1)} />
				) : null
			}
		/>
	);
};

/* ----- Радио ----- */

export const RadioLibrary: React.FC<ServiceProps> = p => {
	const {folder: base, handle, id, ix, onOpen, onPick, onTry, story} = p;
	const draft = useServiceDraft(story, radioService, (was, now) => {
		const one = renamedOne(was.map(v => v.name), now.map(v => v.name));

		return one && ((text, tags) => (tags.includes(musicTag) ? writeService(musicService, text, musicService.read(renameJamFolder(text, one[0], one[1]))) : renameRadioView(text, one[0], one[1])));
	});
	const views = draft.value;
	const [search, setSearch] = React.useState('');
	const q = search.trim().toLowerCase();
	const keys = rowKeys(views.map(v => v.name));
	const at = keys.indexOf(id ?? '');
	const view = views[at];
	const put = draft.set;
	const set = (patch: Partial<RadioView>) => put(views.map((v, i) => (i === at ? {...v, ...patch} : v)));
	const name = useSafeName(views.map(v => v.name), at, text => {
		set({name: text});
		onPick(text);
	});

	useHandle(handle, [draft]);

	const colors = React.useMemo(() => (readAppearance(story.stylesheet) ?? defaultAppearance).savedColors, [story.stylesheet]);
	const music = React.useMemo(() => syncJamFolders(musicService.read(story.passages.find(x => x.tags.includes(musicTag))?.text ?? ''), views).catalog, [story.passages, views]);
	const jams = view && music.folders.find(f => f.section === 'jam' && f.name === view.name);
	const uses = view ? usesOf(ix, {kind: 'radio', name: view.name}) : [];
	const add = (from?: RadioView) => {
		const fresh = newRadioView(views.map(v => v.name), from ? from.name : 'Новое радио');

		put([...views, from ? {...from, extra: [...from.extra], name: fresh.name} : fresh]);
		setSearch('');
		onPick(fresh.name);
	};
	const remove = () => {
		if (window.confirm(`Удалить радио «${view.name}»?${uses.length ? ` Оно стоит ещё в ${uses.length} мест${uses.length % 10 === 1 && uses.length % 100 !== 11 ? 'е' : 'ах'} — там будет пусто.` : ''} Вернуть можно кнопкой ↶.`)) {
			const rest = views.filter((_, i) => i !== at);

			put(rest);
			onPick(rest.length ? rowKeys(rest.map(v => v.name))[Math.min(at, rest.length - 1)] : '');
		}
	};

	return (
		<Shell
			add={{label: 'Радио', run: () => add()}}
			center={
				view ? (
					<CardPage note={`Радио: ${typeNames[view.type]}`} testId="radio-card" title={view.name}>
						<RadioSample base={base} story={story} view={view} views={views} />
						<dl className="kk-facts kk-wide">
							<Fact label="На корпусе">{view.label || 'без надписи'}</Fact>
							{view.type !== 'broken' && (
								<>
									<Fact label="Шум шкалы">{view.noise ? <Listen file={view.noise} folder={base} volume={view.noiseVolume} /> : 'тишина'}</Fact>
									<Fact label="Поймать передачу">{`держать на волне ${view.catchTime} с, сообщение «${view.incoming}»`}</Fact>
									<Fact label="Помехи">
										{`на шкале сразу от ${view.jamsMin} до ${view.jamsMax}, файлов — ${jams?.tracks.length ?? 0} `}
										<button className="kk-link" onClick={() => onOpen({id: view.name, kind: 'music'})} type="button">
											Открыть их в «Музыке»
										</button>
									</Fact>
								</>
							)}
							{view.type === 'broken' && view.sparkSound && (
								<Fact label="Звук искр">
									<Listen file={view.sparkSound} folder={base} volume={view.sparkVolume} />
								</Fact>
							)}
						</dl>
						<UseList empty="Ни на одном: добавьте на экран деталь «Радио»." onOpen={onOpen} title="На каких экранах" uses={uses} />
					</CardPage>
				) : (
					<CardPage testId="radio-card" title="Радио">
						<p className="kk-empty">Виды радио: сломанное, починенное и дальше. Экран показывает то, которое выбрано у его детали «Радио». Музыка и передачи — в окне «Музыка».</p>
					</CardPage>
				)
			}
			current={view ? keys[at] : undefined}
			empty={views.length ? 'Ничего не нашлось.' : 'Радио пока нет.'}
			form={
				view && (
					<>
						{name.note && <p className="kk-notice">{name.note}</p>}
						<RadioForm
							jamCount={jams?.tracks.length ?? 0}
							savedColors={colors}
							set={patch => (patch.name === undefined ? set(patch) : name.set(patch.name))}
							story={story}
							used={uses.length}
							view={{...view, name: name.shown}}
						/>
					</>
				)
			}
			groups={[{key: 'radio', rows: views.map((v, i) => ({bad: undefined, id: keys[i], note: typeNames[v.type], title: v.name})).filter(r => !q || `${r.title} ${r.note}`.toLowerCase().includes(q)), title: 'Виды радио — от худшего к лучшему'}]}
			onPick={onPick}
			onSearch={setSearch}
			open={!!q}
			placeholder="Найти радио"
			search={search}
			searchLabel="Найти радио"
			tools={view && <Tools down={at < views.length - 1 ? () => put(swapped(views, at, at + 1)) : undefined} onCopy={() => add(view)} onRemove={remove} onTry={() => onTry(view.name)} up={at > 0 ? () => put(swapped(views, at, at - 1)) : undefined} />}
		/>
	);
};

const sampleId = 'kk-radio';

/** Живое радио крупно: в копии истории — экран с ним одним. */
const RadioSample: React.FC<{base?: string; story: Story; view: RadioView; views: RadioView[]}> = ({base, story, view, views}) => {
	const [refresh, setRefresh] = React.useState(0);
	const text = writeRadios('', views);
	const first = React.useRef(true);
	const sample = React.useMemo(
		() => ({
			...story,
			passages: [
				...story.passages.map(p => (p.tags.includes(radioTag) ? {...p, text} : p)),
				{...story.passages[0], id: sampleId, name: 'Образец радио', tags: [], text: `<<sg-radio ${quoted(view.name)}>>`}
			]
		}),
		[story, text, view.name]
	);

	React.useEffect(() => {
		if (first.current) {
			first.current = false;
			return undefined;
		}

		const timer = setTimeout(() => setRefresh(n => n + 1), 500);

		return () => clearTimeout(timer);
	}, [text, view.name]);
	return (
		<div className="kk-sample kk-sample-radio">
			<SignalyAppearancePreview baseUrl={base ? folderToFileUrl(base) : undefined} mode="passage" passageId={sampleId} refresh={refresh} story={sample} zoom=".sg-radio" />
		</div>
	);
};
