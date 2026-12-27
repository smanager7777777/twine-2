// Конструктор СИГНАЛЫ (КН-09): окно «Оформление» — цвета, шрифты и рамки терминала без кода: общее оформление, виды кнопок,
// виды экранов, рамки и тексты. Рядом — настоящий экран с выбранным; правка видна сразу. Всё лежит в стилях истории.

import * as React from 'react';
import {AppearanceForm, AppearanceSection} from '../../src/dialogs/signaly-appearance/signaly-appearance-form';
import {CheckField, ChoiceField, ColorField, RangeField, TextField} from '../../src/dialogs/signaly-appearance/signaly-appearance-fields';
import {SignalyAppearancePreview} from '../../src/dialogs/signaly-appearance/signaly-appearance-preview';
import {FirstWaysTab} from '../../src/dialogs/signaly-appearance/signaly-first-tab';
import {ScreenViewsTab, TextStylesTab} from '../../src/dialogs/signaly-appearance/signaly-screens-tabs';
import {KindForm, KindTarget} from '../../src/dialogs/signaly-kinds/signaly-kinds-form';
import {useLists} from '../../src/dialogs/passage-edit/signaly-block-panel';
import {passageDefaults, Story, updatePassage, updateStory, useStoriesContext} from '../../src/store/stories';
import {appearanceMarkers, hasAppearance, prepareStory, readAppearance, SignalyAppearance, systemFonts, withAppearance} from '../../src/util/signaly/signaly-appearance';
import {firstTag, firstValue, newFirstWay, tagsWithWay} from '../../src/util/signaly/signaly-first';
import {cloneLook, demoPassageText, demoStatesCss, prepareKinds, readKinds, SignalyKinds, slugify, uniqueName, withKinds} from '../../src/util/signaly/signaly-kinds';
import {folderToFileUrl} from '../../src/util/signaly/signaly-preview';
import {copyNamed, newScreenView, newTextStyle, screenTag, tagsWithView, textStyleClass} from '../../src/util/signaly/signaly-screens';
import {emptySounds, readSounds, SignalySounds, withSounds} from '../../src/util/signaly/signaly-sounds';
import {CardPage, Fact, Group, Shell, UseList} from './library';
import {ServiceProps, useHandle} from './library-service';
import {LiveScreen} from './live-screen';
import {choiceFor} from './model/annotate';
import {homeOf} from './model/home';
import {parseParts, Part, partAt} from './model/parts';
import {isEvent, isScreen} from './model/story-file';
import {addBox, addStyle, canAdd, dropStyle, fontWords, removeBox, renameBox, ruleView, setStyle, StyleField, StyleItem, styleItems} from './model/styles';
import type {Use} from './model/uses';
import {useStylesDraft} from './use-draft';

/** Разделы общего оформления: какие вместе и как показать образец. */
const sections: Array<{about: string; id: string; only: AppearanceSection[]; sample?: 'dialog' | 'start' | 'tip'; title: string}> = [
	{about: 'весь терминал', id: 'screen', only: ['screen'], title: 'Цвет букв, фон, шрифт'},
	{about: 'размер, рамка, свечение', id: 'window', only: ['window'], title: 'Окно терминала'},
	{about: 'мерцание, шум, тени по краям', id: 'crt', only: ['flicker', 'crt'], title: 'Старый экран'},
	{about: 'цвета и рамка', id: 'dialogs', only: ['dialogs'], sample: 'dialog', title: 'Окна-сообщения'},
	{about: 'где игроки пишут', id: 'inputs', only: ['inputs'], title: 'Поля ввода'},
	{about: 'при наведении', id: 'tips', only: ['tips'], sample: 'tip', title: 'Подсказки'},
	{about: 'печать букв, искажения', id: 'text', only: ['text'], title: 'Эффекты текста'},
	{about: 'первый щелчок, звук, защита', id: 'start', only: ['start', 'protect'], sample: 'start', title: 'Запуск и защита'},
	{about: 'кнопка «Назад» у статей', id: 'articles', only: ['articles'], title: 'Статьи'},
	{about: 'под рукой у всех настроек', id: 'colors', only: ['colors'], title: 'Сохранённые цвета'}
];

/** Адрес первой рамки с этим классом. */
export function pathOfClass(parts: Part[], cls: string, base = ''): string | undefined {
	for (const [i, part] of parts.entries()) {
		const path = `${base}${i}`;

		if (part.type === 'box' && (part.cls ?? '').split(/\s+/).includes(cls)) {
			return path;
		}
		for (const slot of part.slots ?? []) {
			const found = pathOfClass(slot.parts, cls, `${path}.${slot.key || '_'}.`);

			if (found) {
				return found;
			}
		}
	}
	return undefined;
}

const demoId = 'kk-kinds';

export const LooksLibrary: React.FC<ServiceProps> = p => {
	const {folder, handle, id, onOpen, onPick, story} = p;
	const {dispatch, stories} = useStoriesContext();
	const draft = useStylesDraft(story);
	const css = draft.value;
	const [search, setSearch] = React.useState('');
	const [target, setTarget] = React.useState<KindTarget>('link');
	const {media} = useLists(story);
	const q = search.trim().toLowerCase();
	const texts = React.useMemo(() => story.passages.filter(x => isScreen(x)).map(x => x.text), [story.passages]);

	useHandle(handle, [draft]);

	// Историю без блока оформления (совсем новую) программа сначала готовит — как окно Twine.
	const ready = React.useMemo(() => {
		if (hasAppearance(css)) {
			return {appearance: readAppearance(css)!, stylesheet: css};
		}

		const made = prepareStory(story.script, css);

		return {appearance: made.appearance, stylesheet: made.stylesheet};
	}, [css, story.script]);
	const {appearance} = ready;
	const setLook = (patch: Partial<SignalyAppearance>) => draft.set(withAppearance(ready.stylesheet, {...appearance, ...patch}));
	const saveColor = (color: string) => !appearance.savedColors.includes(color) && setLook({savedColors: [...appearance.savedColors, color]});
	const kinds = React.useMemo(() => readKinds(css) ?? prepareKinds(withAppearance(ready.stylesheet, appearance), texts).kinds, [appearance, css, ready, texts]);
	const setKinds = (next: SignalyKinds) => draft.set(withKinds(hasAppearance(css) ? css : withAppearance(ready.stylesheet, appearance), next, appearanceMarkers));
	const sounds = React.useMemo(() => readSounds(story.script) ?? emptySounds, [story.script]);
	const setSounds = (next: SignalySounds) => {
		draft.flush();
		dispatch(updateStory(stories, story, {script: withSounds(story.script, next)}));
	};
	const items = React.useMemo(() => styleItems(css, texts), [css, texts]);

	const [prefix, key] = id?.includes(':') ? [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)] : ['', ''];
	const section = prefix === 'a' ? sections.find(s => s.id === key) : undefined;
	const kind = prefix === 'k' ? kinds.kinds.find(k => k.cls === key) : undefined;
	const vi = prefix === 'v' ? appearance.screens.findIndex(v => v.id === key) : -1;
	const ti = prefix === 't' ? appearance.textStyles.findIndex(s => s.id === key) : -1;
	const wi = prefix === 'w' ? appearance.firstWays.findIndex(w => w.id === key) : -1;
	const item = prefix === 's' ? items.find(x => x.id === key) : undefined;
	const view = appearance.screens[vi];
	const style = appearance.textStyles[ti];
	const way = appearance.firstWays[wi];

	const screens = React.useMemo(() => story.passages.filter(x => isScreen(x) && !isEvent(x)), [story.passages]);
	/** Экраны, где это стоит. */
	const users = React.useMemo(() => {
		const byTag = (tag: string) => screens.filter(x => x.tags.includes(tag));
		const byClass = (cls: string) => screens.filter(x => pathOfClass(parseParts(x.text), cls) !== undefined || new RegExp(`class="(?:[^"]*\\s)?${cls.replace(/[-.]/g, '\\$&')}(?=[\\s"])`).test(x.text));

		return item?.tag ? byTag(item.tag) : item?.cls ? byClass(item.cls) : view ? byTag(screenTag(view)) : way ? byTag(firstTag(way)) : style ? byClass(textStyleClass(style)) : kind?.cls ? byClass(kind.cls) : [];
	}, [item?.cls, item?.tag, kind?.cls, screens, style, view, way]);
	const uses = users.map((x): Use => ({how: '', place: {at: Math.max(0, x.text.indexOf(item?.cls ?? kind?.cls ?? '\u0000')), kind: 'screen', name: x.name}, title: x.name, what: 'Экран'}));
	const usedBy = (n: number) => `${n} экран${n % 10 === 1 && n % 100 !== 11 ? '' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'а' : 'ов'}`;

	/* ----- Список ----- */

	const matches = (title: string) => !q || title.toLowerCase().includes(q);
	const rowsOf = (group: StyleItem['group']) => items.filter(x => x.group === group && matches(x.title)).map(x => ({id: `s:${x.id}`, title: x.title}));
	const newName = (base: string, taken: string[]) => {
		let n = 2;

		if (!taken.includes(base)) {
			return base;
		}
		while (taken.includes(`${base} ${n}`)) {
			n++;
		}
		return `${base} ${n}`;
	};
	const addView = () => {
		const made = newScreenView(appearance.screens, 'Новый вид');

		setLook({screens: [...appearance.screens, made]});
		onPick(`v:${made.id}`);
	};
	const addStyleOfText = () => {
		const made = newTextStyle(appearance.textStyles, 'Новый вид текста');

		setLook({textStyles: [...appearance.textStyles, made]});
		onPick(`t:${made.id}`);
	};
	const addWay = () => {
		const made = newFirstWay(appearance.firstWays, 'Новое появление');

		setLook({firstWays: [...appearance.firstWays, made]});
		onPick(`w:${made.id}`);
	};
	const addKind = () => {
		const base = kind ?? kinds.kinds[0];
		const name = newName('Новый вид', kinds.kinds.map(k => k.name));
		const cls = uniqueName(slugify(name), kinds.kinds.map(k => k.cls));

		setKinds({...kinds, kinds: [...kinds.kinds, {buttonAsLink: base.buttonAsLink, button: cloneLook(base.button), cls, link: cloneLook(base.link), name}]});
		onPick(`k:${cls}`);
	};
	const newBox = () => {
		const made = addBox(css, newName('Новая рамка', items.map(x => x.title)));

		draft.set(made.css);
		onPick(`s:.${made.cls}`);
	};
	const groups: Group[] = [
		{key: 'a', plain: true, rows: sections.filter(s => matches(`${s.title} ${s.about}`)).map(s => ({id: `a:${s.id}`, note: s.about, title: s.title})), title: 'Весь терминал'},
		{addLabel: 'Новый вид кнопок и ссылок', key: 'k', onAdd: addKind, rows: kinds.kinds.filter(k => matches(k.name)).map(k => ({id: `k:${k.cls}`, note: k.cls ? undefined : 'все, у которых вид не выбран', title: k.name})), title: 'Кнопки и ссылки'},
		{
			addLabel: 'Новый вид экрана',
			key: 'v',
			onAdd: addView,
			rows: [...rowsOf('screens'), ...appearance.screens.filter(v => matches(v.name)).map(v => ({id: `v:${v.id}`, title: v.name}))],
			title: 'Виды экранов'
		},
		{addLabel: 'Новый вид рамки', key: 'boxes', onAdd: newBox, rows: rowsOf('boxes'), title: 'Рамки и тексты на экранах'},
		{addLabel: 'Новый вид текста', key: 't', onAdd: addStyleOfText, rows: appearance.textStyles.filter(s => matches(s.name)).map(s => ({id: `t:${s.id}`, title: s.name})), title: 'Виды текста'},
		{addLabel: 'Новое появление', key: 'w', onAdd: addWay, rows: appearance.firstWays.filter(w => matches(w.name)).map(w => ({id: `w:${w.id}`, title: w.name})), title: 'Как экран появляется впервые'},
		{key: 'game', rows: rowsOf('game'), title: 'Места игры'},
		{folded: true, key: 'old', rows: rowsOf('old'), title: 'Служебное и не встречается на экранах'}
	];

	/* ----- Справа ----- */

	const dropTag = (tag: string) => screens.filter(x => x.tags.includes(tag)).forEach(x => dispatch(updatePassage(story, x, {tags: tag.startsWith('sg-scr') ? tagsWithView(x.tags, undefined) : tagsWithWay(x.tags, undefined)})));
	const removable: {copy?: () => void; name: string; remove: () => void} | undefined = view
		? {
				copy: () => {
					const made = copyNamed(appearance.screens, view, ' — копия');

					setLook({screens: [...appearance.screens, made]});
					onPick(`v:${made.id}`);
				},
				name: view.name,
				remove: () => {
					dropTag(screenTag(view));
					setLook({screens: appearance.screens.filter(v => v !== view)});
				}
		  }
		: style
		? {
				copy: () => {
					const made = copyNamed(appearance.textStyles, style, ' — копия');

					setLook({textStyles: [...appearance.textStyles, made]});
					onPick(`t:${made.id}`);
				},
				name: style.name,
				remove: () => setLook({textStyles: appearance.textStyles.filter(s => s !== style)})
		  }
		: way
		? {
				name: way.name,
				remove: () => {
					dropTag(firstTag(way));
					setLook({firstWays: appearance.firstWays.filter(w => w !== way)});
				}
		  }
		: item?.own
		? {name: item.title, remove: () => draft.set(removeBox(css, item.cls!))}
		: undefined;
	const removeKind = () => {
		if (window.confirm(`Удалить вид «${kind!.name}»?${uses.length ? ` Он стоит на ${usedBy(uses.length)} — кнопки там станут обычными.` : ''} Вернуть можно кнопкой ↶.`)) {
			setKinds({...kinds, kinds: kinds.kinds.filter(k => k !== kind)});
			onPick('k:');
		}
	};
	const shared = {bare: true, fonts: media.fonts, onSaveColor: saveColor, onSelect: () => undefined, savedColors: appearance.savedColors, used: () => users.length};
	const form = () => {
		if (section) {
			return <AppearanceForm appearance={appearance} fonts={media.fonts} onSampleDialog={() => setDemo(demo + 1)} onSampleTip={() => setDemo(demo + 1)} only={section.only} set={setLook} sounds={media.audio} stylesheet={css} />;
		}
		if (kind) {
			const links = items.find(x => x.id === 'links');

			return (
				<>
				{target === 'link' && links && (
					<p className="kk-empty">
						Цвет обычной ссылки на экранах у всех видов один — он сильнее вида и задан в «Местах игры».{' '}
						<button className="kk-link" onClick={() => onPick('s:links')} type="button">
							Поменять там
						</button>
					</p>
				)}
				<KindForm
					folder={folder}
					kind={kind}
					onKind={patch => setKinds({...kinds, kinds: kinds.kinds.map(k => (k === kind ? {...k, ...patch} : k))})}
					onRemove={removeKind}
					onSaveColor={saveColor}
					onSounds={setSounds}
					onTarget={setTarget}
					savedColors={appearance.savedColors}
					sounds={sounds}
					target={target}
					used={uses.length}
				/>
				</>
			);
		}
		if (view) {
			return <ScreenViewsTab {...shared} onChange={next => setLook({screens: next})} selected={vi} views={appearance.screens} />;
		}
		if (style) {
			return <TextStylesTab {...shared} onChange={next => setLook({textStyles: next})} selected={ti} styles={appearance.textStyles} />;
		}
		if (way) {
			return <FirstWaysTab bare onChange={next => setLook({firstWays: next})} onSaveColor={saveColor} onSelect={() => undefined} savedColors={appearance.savedColors} selected={wi} sounds={media.audio} used={() => users.length} ways={appearance.firstWays} />;
		}
		return item ? <StyleForm css={css} fonts={systemFonts} item={item} key={item.id} onCss={draft.set} onSaveColor={saveColor} savedColors={appearance.savedColors} /> : null;
	};

	/* ----- Образец ----- */

	const [demo, setDemo] = React.useState(0);
	const [sampleName, setSampleName] = React.useState<Record<string, string>>({});
	const home = screens.find(x => x.name === homeOf(story)) ?? screens[0];
	const chosen = screens.find(x => x.name === sampleName[id ?? '']) ?? users[0] ?? home;
	/** Заготовку ещё нигде не поставили — показать её на главном экране. */
	const sample = React.useMemo(() => {
		if (!chosen) {
			return undefined;
		}
		if (view && !chosen.tags.includes(screenTag(view))) {
			return {...chosen, tags: tagsWithView(chosen.tags, view)};
		}
		if (item?.tag && !chosen.tags.includes(item.tag)) {
			return {...chosen, tags: [...chosen.tags, item.tag]};
		}

		const cls = style ? textStyleClass(style) : item?.cls;

		return cls && !users.includes(chosen) ? {...chosen, text: `<div class="${cls}">Образец: так это выглядит на экране</div>${chosen.text}`} : chosen;
	}, [chosen, item?.cls, item?.tag, style, users, view]);
	const parts = React.useMemo(() => parseParts(sample?.text ?? ''), [sample?.text]);
	const cls = style ? textStyleClass(style) : item?.cls ?? kind?.cls;
	const path = React.useMemo(() => (cls ? pathOfClass(parts, cls) : undefined), [cls, parts]);
	const choice = React.useMemo(() => (path === undefined ? {} : choiceFor(path)), [path]);
	const shown = React.useMemo(() => ({...story, stylesheet: css}), [css, story]);
	const demoText = kind ? demoPassageText(kinds, {active: 'Нажата', button: 'Кнопка', hover: 'Мышь на ней', link: 'Ссылка', normal: 'Обычно'}) : '';
	const demoStory = React.useMemo(
		(): Story => (kind ? {...story, passages: [...story.passages, {...passageDefaults(), id: demoId, name: 'Образцы кнопок', story: story.id, text: demoText}], stylesheet: `${css}\n${demoStatesCss(kinds)}`} : shown),
		[css, demoText, kind, kinds, shown, story]
	);
	const baseUrl = folder ? folderToFileUrl(folder) : undefined;
	const title = section?.title ?? kind?.name ?? view?.name ?? style?.name ?? way?.name ?? item?.title;
	const play = !!kind || !!way || !!section?.sample;
	const known = section || kind || view || style || way || item;

	const pickInSample = (at: string | undefined) => {
		// Щелчок по рамке образца — её стиль.
		for (let up = at; up; up = up.split('.').slice(0, -2).join('.')) {
			const found = partAt(parts, up);
			const own = found?.type === 'box' && (found.cls ?? '').split(/\s+/).find(c => items.some(x => x.cls === c));

			if (own) {
				onPick(`s:.${own}`);
				return;
			}
			if (!up.includes('.')) {
				return;
			}
		}
	};

	return (
		<Shell
			center={
				<CardPage note={known && !section ? (kind ? 'Вид кнопок и ссылок' : view || item?.tag ? 'Вид экрана' : way ? 'Появление' : style ? 'Вид текста' : 'Стиль') : undefined} testId="look-card" title={title ?? 'Оформление'}>
					{!known && <p className="kk-empty">Цвета, шрифты и рамки терминала. Выберите слева, что поменять, — или щёлкните рамку на образце. Всё видно сразу, вернуть можно кнопкой ↶.</p>}
					{!kind && (
						<div className="kk-row">
							<label className="kk-check">
								Образец:{' '}
								<select aria-label="Экран для образца" className="kk-input" onChange={e => setSampleName({...sampleName, [id ?? '']: e.target.value})} value={chosen?.name ?? ''}>
									{users.length > 0 && (
										<optgroup label="Где это стоит">
											{users.map(x => (
												<option key={x.id}>{x.name}</option>
											))}
										</optgroup>
									)}
									<optgroup label="Остальные экраны">
										{screens
											.filter(x => !users.includes(x))
											.map(x => (
												<option key={x.id}>{x.name}</option>
											))}
									</optgroup>
								</select>
							</label>
							{(section?.sample === 'dialog' || section?.sample === 'tip' || way) && (
								<button className="kk-button" onClick={() => setDemo(demo + 1)} type="button">
									{way ? 'Показать появление' : section!.sample === 'tip' ? 'Показать или убрать подсказку' : 'Показать окно'}
								</button>
							)}
						</div>
					)}
					<div className="kk-sample" data-testid="look-sample">
						{play || !sample ? (
							<SignalyAppearancePreview
								baseUrl={baseUrl}
								firstDemo={way ? demo : 0}
								firstWay={way && firstValue(way)}
								key={kind ? 'kinds' : section?.sample ?? 'way'}
								mode={section?.sample === 'start' ? 'start' : 'passage'}
								passageId={kind ? demoId : section?.sample === 'start' ? undefined : chosen?.id}
								refresh={kind ? demoText.length : 0}
								sampleDialog={section?.sample === 'dialog' ? demo : 0}
								sounds={kind ? sounds : undefined}
								story={demoStory}
								tipDemo={section?.sample === 'tip' ? demo : 0}
							/>
						) : (
							<LiveScreen
								baseUrl={baseUrl}
								choice={choice}
								onDrop={() => undefined}
								onEdit={() => undefined}
								onLabel={() => undefined}
								onPick={pickInSample}
								onProperties={() => undefined}
								parts={parts}
								passage={sample}
								readOnly
								selected={path}
								story={shown}
								whole={section?.id === 'window' || section?.id === 'crt'}
							/>
						)}
					</div>
					{known && !section && (
						<>
							{(view || way || item?.tag) && (
								<dl className="kk-facts kk-wide">
									<Fact label="Как поставить">{`откройте экран, и справа — «${way ? 'Как появляется впервые' : 'Цвет экрана'}»`}</Fact>
								</dl>
							)}
							{(style || item?.own) && (
								<dl className="kk-facts kk-wide">
									<Fact label="Как поставить">добавьте на экран деталь «Рамка» и выберите у неё этот вид</Fact>
								</dl>
							)}
							{item?.group !== 'game' && kind?.cls !== '' && <UseList empty="Пока ни на одном экране." onOpen={onOpen} title="Где используется" uses={uses} />}
						</>
					)}
				</CardPage>
			}
			current={known ? id : undefined}
			empty="Ничего не нашлось."
			form={form()}
			groups={groups}
			onPick={onPick}
			onSearch={setSearch}
			open={!!q}
			placeholder="Найти: рамка, цвет, кнопка…"
			search={search}
			searchLabel="Найти в оформлении"
			tools={
				(users.length > 0 || removable) && (
					<>
						{users.length > 0 && (
							<button className="kk-button kk-main" onClick={() => p.onTry(chosen!.name)} type="button">
								▶ Попробовать
							</button>
						)}
						{removable?.copy && (
							<button className="kk-button" onClick={removable.copy} type="button">
								Копия
							</button>
						)}
						{removable && (
							<button
								className="kk-button"
								onClick={() => {
									if (window.confirm(`Удалить «${removable.name}»?${uses.length ? ` Стоит на ${usedBy(uses.length)}: там станет обычным.` : ''} Вернуть можно кнопкой ↶.`)) {
										removable.remove();
										onPick('');
									}
								}}
								type="button"
							>
								Удалить
							</button>
						)}
					</>
				)
			}
		/>
	);
};

/* ----- Рамка или место игры: настройки каждой части ----- */

const StyleForm: React.FC<{css: string; fonts: string[]; item: StyleItem; onCss: (css: string) => void; onSaveColor: (color: string) => void; savedColors: string[]}> = ({css, fonts, item, onCss, onSaveColor, savedColors}) => {
	const [name, setName] = React.useState(item.title);

	return (
		<>
			{item.own && (
				<TextField
					label="Название"
					onChange={text => {
						setName(text);
						if (text.trim()) {
							onCss(renameBox(css, item.cls!, text));
						}
					}}
					value={name}
				/>
			)}
			{item.group === 'old' && <p className="kk-empty">На экранах игры этого нет: осталось от первой версии или служебное. Править можно, но в игре ничего не изменится.</p>}
			{item.parts.map((part, i) => {
				const {fields, has, inner} = ruleView(css, part.rule, fonts);
				const more = canAdd(has);
				const set = (f: StyleField, value: string) => onCss(setStyle(css, part.key, f.at, value));

				return (
					<section aria-label={part.title || item.title} className="kk-style" key={`${part.key} ${i}`}>
						{(part.title || item.parts.length > 1) && <h3>{part.title || 'Сама рамка'}</h3>}
						{!fields.length && <p className="kk-empty">{inner ? 'Здесь только устройство: как стоят части.' : 'Настроек пока нет.'}</p>}
						{fields.map((f, k) => (
							<div className="kk-style-field" key={f.id}>
								<Field field={f} onSaveColor={onSaveColor} savedColors={savedColors} set={value => set(f, value)} />
								{fields[k - 1]?.at !== f.at && (
									<button aria-label={`Убрать: ${f.label}`} className="kk-x" onClick={() => onCss(dropStyle(css, part.key, f.at))} title="Убрать настройку: станет как у всего терминала" type="button">
										×
									</button>
								)}
							</div>
						))}
						{more.length > 0 && (
							<ChoiceField
								label="Добавить настройку"
								onChange={property => {
									const found = more.find(x => x[0] === property);

									if (found) {
										onCss(addStyle(css, part.key, found[0], found[1]));
									}
								}}
								options={[{label: 'выберите…', value: ''}, ...more.map(([value, , label]) => ({label, value}))]}
								value=""
							/>
						)}
					</section>
				);
			})}
		</>
	);
};

const Field: React.FC<{field: StyleField; onSaveColor: (color: string) => void; savedColors: string[]; set: (value: string) => void}> = ({field: f, onSaveColor, savedColors, set}) => {
	switch (f.kind) {
		case 'range':
			return <RangeField label={f.label} max={f.max} min={f.min} onChange={v => set(f.write(v))} step={f.step} unit={f.unit} value={f.value} />;
		case 'choice':
			return <ChoiceField label={f.label} onChange={v => set(f.write(v))} options={[...(f.options.some(([v]) => v === f.value) ? [] : [{label: fontWords(f.value), value: f.value}]), ...f.options.map(([value, label]) => ({label, value}))]} value={f.value} />;
		case 'check':
			return <CheckField label={f.label} onChange={v => set(f.write(v))} value={f.value} />;
		default:
			return (
				<>
					{f.none !== undefined && <CheckField label={`${f.label}: ${f.none}`} onChange={v => set(f.write(v ? '' : '#00cc00'))} value={!f.value} />}
					{f.value !== '' && <ColorField label={f.label} onChange={v => set(f.write(v))} onSaveColor={onSaveColor} savedColors={savedColors} value={f.value} />}
				</>
			);
	}
};

