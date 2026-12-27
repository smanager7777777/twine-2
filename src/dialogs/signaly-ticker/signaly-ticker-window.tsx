// «Twine СИГНАЛЫ»: окно «Строка событий» (шаг 4.1). Вкладки «Сообщения»,
// «Строка», «Цикл»; справа — предпросмотр главного экрана настоящим SugarCube.
// Настройки хранятся в пассаже «Строка событий» с тегом sg-ticker
// (signaly-ticker.ts). Ничего не записывается в историю до «Сохранить».

import {IconArrowDown, IconArrowUp} from '@tabler/icons';
import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {IconButton} from '../../components/control/icon-button';
import {Story, updatePassage, useStoriesContext} from '../../store/stories';
import {useGameFolder} from '../../store/use-game-folder';
import {defaultAppearance, engineVersionIn, readAppearance, withAppearance, withEngine} from '../../util/signaly/signaly-appearance';
import {signalyEngineVersion} from '../../util/signaly/signaly-engine';
import {freeSpot} from '../../util/signaly/signaly-keys';
import {folderToFileUrl} from '../../util/signaly/signaly-preview';
import {
	copyNews,
	News,
	newNews,
	readTicker,
	TickerData,
	tickerPassageName,
	tickerProblems,
	tickerTag,
	writeTicker
} from '../../util/signaly/signaly-ticker';
import {SignalyAppearancePreview} from '../signaly-appearance/signaly-appearance-preview';
import {saveStoryWithUpgrade} from '../signaly-upgrade';
import {CycleForm, NewsForm, TickerLineForm, TickerPhonesForm} from './signaly-ticker-forms';
import '../signaly-appearance/signaly-appearance.css';
import '../signaly-kinds/signaly-kinds.css';
import '../signaly-sounds/signaly-sounds.css';
import '../passage-edit/signaly-format-toolbar.css';
import './signaly-ticker.css';

export interface SignalyTickerWindowProps {
	onClose: () => void;
	story: Story;
}

type Tab = 'news' | 'line' | 'cycle' | 'phones';

function move<T>(list: T[], from: number, to: number) {
	const next = list.slice();

	next.splice(to, 0, next.splice(from, 1)[0]);
	return next;
}

export const SignalyTickerWindow: React.FC<SignalyTickerWindowProps> = props => {
	const {onClose, story} = props;
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.ticker.${key}`, options);
	const {dispatch, stories} = useStoriesContext();
	const {gameFolder} = useGameFolder();
	const passage =
		story.passages.find(p => p.tags.includes(tickerTag)) ?? story.passages.find(p => p.name === tickerPassageName);
	const startScreen = story.passages.find(p => p.id === story.startPassage)?.name ?? '';
	const [data, setData] = React.useState<TickerData>(() => readTicker(passage?.text ?? '', startScreen));
	const [tab, setTab] = React.useState<Tab>('news');
	const [selected, setSelected] = React.useState(0);
	const [saved, setSaved] = React.useState(!!passage);
	const [refresh, setRefresh] = React.useState(0);
	const [demo, setDemo] = React.useState(0);
	const [thanksDemo, setThanksDemo] = React.useState(0);
	const [colors, setColors] = React.useState(() => (readAppearance(story.stylesheet) ?? defaultAppearance).savedColors);
	const row = data.news[selected];
	const folder = gameFolder(story.id);

	function change(next: Partial<TickerData>) {
		setData({...data, ...next});
		setSaved(false);
	}

	const setRow = (patch: Partial<News>) =>
		change({news: data.news.map((n, i) => (i === selected ? {...n, ...patch} : n))});
	const setLine = (patch: Partial<TickerData['line']>) => change({line: {...data.line, ...patch}});
	const setPhones = (patch: Partial<TickerData['phones']>) => change({phones: {...data.phones, ...patch}});
	const setCycle = (patch: Partial<TickerData['cycle']>) => change({cycle: {...data.cycle, ...patch}});

	const found = tickerProblems(data);
	const problems = [
		...(found.emptyName ? [l('problems.emptyName')] : []),
		...(found.duplicateNames.length ? [l('problems.duplicateNames', {names: found.duplicateNames.join(', ')})] : []),
		...(found.badCycle ? [l('problems.badCycle')] : []),
		...(found.duplicateProgress.length ? [l('problems.duplicateProgress', {values: found.duplicateProgress.join(', ')})] : []),
		...(data.line.screen ? [] : [l('problems.noScreen')])
	];

	/* ----- Предпросмотр: история с несохранёнными настройками ----- */

	const previewText = writeTicker(passage?.text ?? '', data);
	const previewStory = React.useMemo(() => {
		const others = story.passages.filter(p => p !== passage);
		const base = passage ?? story.passages[0];

		return {
			...story,
			script: engineVersionIn(story.script) < signalyEngineVersion ? withEngine(story.script) : story.script,
			passages: [
				...others,
				{...base, id: passage?.id ?? 'signaly-ticker', name: passage?.name ?? tickerPassageName, tags: [tickerTag], text: previewText}
			]
		};
	}, [passage, previewText, story]);
	const screenId = story.passages.find(p => p.name === data.line.screen)?.id;

	React.useEffect(() => {
		const timer = setTimeout(() => setRefresh(n => n + 1), 500);

		return () => clearTimeout(timer);
	}, [previewText]);

	/* ----- Сохранить ----- */

	function save() {
		const text = writeTicker(passage?.text ?? '', data);
		const appearance = readAppearance(story.stylesheet);
		const script = engineVersionIn(story.script) < signalyEngineVersion ? withEngine(story.script) : story.script;
		const stylesheet =
			appearance && colors !== appearance.savedColors
				? withAppearance(story.stylesheet, {...appearance, savedColors: colors})
				: story.stylesheet;

		if (script !== story.script || stylesheet !== story.stylesheet) {
			saveStoryWithUpgrade(dispatch, stories, story, {script, stylesheet});
		}
		if (passage) {
			const tags = passage.tags.includes(tickerTag) ? passage.tags : [...passage.tags, tickerTag];

			if (text !== passage.text || tags !== passage.tags) {
				dispatch(updatePassage(story, passage, {text, tags}));
			}
		} else {
			dispatch({
				type: 'createPassage',
				storyId: story.id,
				props: {name: tickerPassageName, story: story.id, tags: [tickerTag], text, ...freeSpot(story.passages)}
			});
		}
		setSaved(true);
	}

	function close() {
		if (saved || window.confirm(t('signaly.appearance.confirmClose'))) {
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

	/* ----- Список сообщений ----- */

	function add() {
		change({news: [...data.news, newNews(data.news)]});
		setSelected(data.news.length);
	}

	function copy() {
		const next = data.news.slice();

		next.splice(selected + 1, 0, copyNews(data.news, row));
		change({news: next});
		setSelected(selected + 1);
	}

	function remove() {
		if (row && window.confirm(l('confirmDelete', {name: row.name}))) {
			change({news: data.news.filter((_, i) => i !== selected)});
			setSelected(Math.max(0, selected - 1));
		}
	}

	function shift(by: number) {
		change({news: move(data.news, selected, selected + by)});
		setSelected(selected + by);
	}

	function sort(by: 'name' | 'priority') {
		const list = data.news.slice().sort((a, b) =>
			by === 'name' ? a.name.localeCompare(b.name, 'ru') : b.priority - a.priority
		);

		change({news: list});
		setSelected(row ? list.indexOf(row) : 0);
	}

	function newsTab() {
		return (
			<>
				<div className="signaly-kinds-list">
					{data.news.map((n, i) => (
						<button
							aria-pressed={i === selected}
							className="signaly-kinds-item"
							key={i}
							onClick={() => setSelected(i)}
							type="button"
						>
							{n.name || l('news.noName')}
							{n.general && <span className="signaly-sound-file">{l('news.generalMark')}</span>}
						</button>
					))}
				</div>
				<div className="signaly-sound-actions">
					<button className="signaly-button" onClick={add} type="button">
						{l('news.add')}
					</button>
					<button className="signaly-button" disabled={!row} onClick={copy} type="button">
						{l('news.copy')}
					</button>
					<button className="signaly-button" disabled={!row} onClick={remove} type="button">
						{l('news.delete')}
					</button>
					<IconButton disabled={selected < 1} icon={<IconArrowUp />} iconOnly label={l('up')} onClick={() => shift(-1)} />
					<IconButton
						disabled={selected >= data.news.length - 1}
						icon={<IconArrowDown />}
						iconOnly
						label={l('down')}
						onClick={() => shift(1)}
					/>
				</div>
				<div className="signaly-sound-actions">
					<button className="signaly-button" disabled={data.news.length < 2} onClick={() => sort('name')} type="button">
						{l('news.sortName')}
					</button>
					<button className="signaly-button" disabled={data.news.length < 2} onClick={() => sort('priority')} type="button">
						{l('news.sortPriority')}
					</button>
				</div>
				{row ? (
					<NewsForm
						onSaveColor={color => {
							setColors([...colors, color]);
							setSaved(false);
						}}
						row={row}
						savedColors={colors}
						set={setRow}
						story={story}
					/>
				) : (
					<p className="signaly-field-hint">{l('news.empty')}</p>
				)}
			</>
		);
	}

	return (
		<div
			aria-label={l('title')}
			aria-modal="true"
			className="signaly-appearance-window signaly-ticker-window"
			role="dialog"
		>
			<header className="signaly-appearance-header">
				<h2>
					{l('title')} — {story.name}
				</h2>
				<span className="signaly-appearance-status">
					{saved ? t('signaly.appearance.saved') : t('signaly.appearance.unsaved')}
				</span>
				<button className="signaly-button primary" disabled={saved || problems.length > 0} onClick={save} type="button">
					{t('signaly.appearance.save')}
				</button>
				<button className="signaly-button" onClick={close} type="button">
					{t('common.close')}
				</button>
			</header>
			<div className="signaly-appearance-body">
				<div className="signaly-appearance-settings">
					<div className="signaly-tabs" role="tablist">
						{(['news', 'line', 'cycle', 'phones'] as const).map(name => (
							<button
								aria-selected={tab === name}
								className="signaly-tab"
								key={name}
								onClick={() => setTab(name)}
								role="tab"
								type="button"
							>
								{l(`tabs.${name}`)}
							</button>
						))}
					</div>
					<p className="signaly-field-hint">{l(`intro.${tab}`)}</p>
					{problems.map(p => (
						<div className="signaly-notice" key={p}>
							{p}
						</div>
					))}
					{tab === 'news' && newsTab()}
					{tab === 'line' && <TickerLineForm line={data.line} set={setLine} story={story} />}
					{tab === 'cycle' && <CycleForm cycle={data.cycle} set={setCycle} story={story} />}
					{tab === 'phones' && <TickerPhonesForm onDemo={() => setThanksDemo(thanksDemo + 1)} phones={data.phones} set={setPhones} story={story} />}
				</div>
				<div className="signaly-ticker-preview">
					<div className="signaly-ticker-preview-bar">
						<button
							className="signaly-button"
							disabled={!data.cycle.variable || data.cycle.rows.length === 0}
							onClick={() => setDemo(demo + 1)}
							type="button"
						>
							{l('demo')}
						</button>
						<span className="signaly-field-hint">{l('demoHint')}</span>
					</div>
					<SignalyAppearancePreview
						baseUrl={folder ? folderToFileUrl(folder) : undefined}
						cycleDemo={demo}
						thanksDemo={thanksDemo}
						mode="passage"
						passageId={screenId}
						refresh={refresh}
						story={previewStory}
					/>
				</div>
			</div>
		</div>
	);
};
