// «Twine СИГНАЛЫ»: окно «Оформление терминала» (ответы автора к шагу 1.2:
// большое окно поверх карты — слева настройки, справа предпросмотр с настоящим
// SugarCube; сохранённые цвета — свои у каждой истории).
//
// Ничего не записывается в историю до «Сохранить». При сохранении в «Таблицу
// стилей» ставится блок оформления, в «JavaScript истории» — движок.

import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {Story, updatePassage, useStoriesContext} from '../../store/stories';
import {saveStoryWithUpgrade} from '../signaly-upgrade';
import {useGameFolder} from '../../store/use-game-folder';
import {prepareStory, SignalyAppearance, withAppearance} from '../../util/signaly/signaly-appearance';
import {classUseCount} from '../../util/signaly/signaly-kinds';
import {
	screenTag,
	screenTagPrefix,
	ScreenView,
	tagsWithView,
	textStyleClass,
	TextStyle
} from '../../util/signaly/signaly-screens';
import {folderToFileUrl} from '../../util/signaly/signaly-preview';
import {SignalyAppearancePreview, SignalyPreviewMute} from './signaly-appearance-preview';
import {ScreenViewsTab, TextStylesTab} from './signaly-screens-tabs';
import {AppearanceForm} from './signaly-appearance-form';
import {FirstWaysTab} from './signaly-first-tab';
import {firstTag, firstTagPrefix, firstValue, tagsWithWay} from '../../util/signaly/signaly-first';
import '../signaly-kinds/signaly-kinds.css';
import '../signaly-sounds/signaly-sounds.css';
import './signaly-appearance.css';

export interface SignalyAppearanceWindowProps {
	onClose: () => void;
	story: Story;
}

const startScreenValue = '__sg-start__';

type Tab = 'general' | 'screens' | 'styles' | 'first';

export const SignalyAppearanceWindow: React.FC<
	SignalyAppearanceWindowProps
> = ({onClose, story}) => {
	const {t} = useTranslation();
	const {dispatch, stories} = useStoriesContext();
	const {available, chooseGameFolder, gameFolder, listMedia} = useGameFolder();
	// Перенос настроек и движок готовятся один раз при открытии окна.
	const [prepared] = React.useState(() =>
		prepareStory(story.script, story.stylesheet)
	);
	const [appearance, setAppearance] = React.useState<SignalyAppearance>(
		prepared.appearance
	);
	// «Сохранено» — только если история уже в точности такая, какой её запишет
	// окно (после обновления программы движок и блок можно пересохранить).
	const [upToDate] = React.useState(
		() =>
			prepared.script === story.script &&
			withAppearance(prepared.stylesheet, prepared.appearance) ===
				story.stylesheet
	);
	const [saved, setSaved] = React.useState(upToDate);
	const [savedOnce, setSavedOnce] = React.useState(false);
	const [screen, setScreen] = React.useState(story.startPassage);
	const [refresh, setRefresh] = React.useState(0);
	const [sampleDialog, setSampleDialog] = React.useState(0);
	const [fonts, setFonts] = React.useState<string[]>([]);
	const [sounds, setSounds] = React.useState<string[]>([]);
	const [tab, setTab] = React.useState<Tab>('general');
	const [viewIndex, setViewIndex] = React.useState(0);
	const [styleIndex, setStyleIndex] = React.useState(0);
	const [wayIndex, setWayIndex] = React.useState(0);
	const [firstDemo, setFirstDemo] = React.useState(0);
	const [tipDemo, setTipDemo] = React.useState(0);
	const folder = gameFolder(story.id);

	React.useEffect(() => {
		listMedia(story.id, 'fonts').then(setFonts);
		listMedia(story.id, 'audio').then(setSounds);
	}, [folder, story.id]); // eslint-disable-line

	const stylesheet = withAppearance(prepared.stylesheet, appearance);
	const view: ScreenView | undefined = tab === 'screens' ? appearance.screens[viewIndex] : undefined;
	const textStyle: TextStyle | undefined = tab === 'styles' ? appearance.textStyles[styleIndex] : undefined;
	const shownId = screen === startScreenValue ? story.startPassage : screen;
	const sample = t('signaly.textStyles.sample');
	const styleClass = textStyle ? textStyleClass(textStyle) : '';
	// Вкладки видов и стилей показывают выбранную заготовку на выбранном экране:
	// в историю это не записывается.
	const previewStory = React.useMemo(
		() => ({
			...story,
			script: prepared.script,
			stylesheet,
			passages: story.passages.map(p =>
				p.id !== shownId
					? p
					: view
					? {...p, tags: tagsWithView(p.tags, view)}
					: styleClass
					? {...p, text: `<span class="${styleClass}">${sample}</span>\n\n${p.text}`}
					: p
			)
		}),
		[prepared.script, sample, shownId, story, styleClass, stylesheet, view]
	);
	const shownKey = view ? `view:${view.id}` : styleClass;
	const firstShow = React.useRef(true);

	React.useEffect(() => {
		if (firstShow.current) {
			firstShow.current = false;
			return;
		}
		setRefresh(r => r + 1);
	}, [shownKey]);

	function change<K extends keyof SignalyAppearance>(
		key: K,
		value: SignalyAppearance[K]
	) {
		setAppearance(current => ({...current, [key]: value}));
		setSaved(false);
	}

	// Выбрали вид, которым уже пользуется экран, — показать этот экран.
	function selectView(index: number) {
		const chosen = appearance.screens[index];
		const user = chosen && story.passages.find(p => p.tags.includes(screenTag(chosen)));

		setViewIndex(index);
		if (user && !story.passages.find(p => p.id === shownId)?.tags.includes(screenTag(chosen))) {
			setScreen(user.id);
		}
	}

	const passageTexts = story.passages.map(p => p.text);

	function saveColor(color: string) {
		if (!appearance.savedColors.includes(color)) {
			change('savedColors', [...appearance.savedColors, color]);
		}
	}

	function save() {
		saveStoryWithUpgrade(dispatch, stories, story, {
			script: prepared.script,
			stylesheet
		});
		// Удалённые виды экранов: экраны становятся обычными.
		story.passages.forEach(p => {
			const known = appearance.screens.find(v => p.tags.includes(screenTag(v)));

			if (!known && p.tags.some(tag => tag.startsWith(screenTagPrefix))) {
				dispatch(updatePassage(story, p, {tags: tagsWithView(p.tags, undefined)}));
			}
			// Удалённые способы появления: экраны возникают как обычно.
			if (
				p.tags.some(tag => tag.startsWith(firstTagPrefix)) &&
				!appearance.firstWays.some(w => p.tags.includes(firstTag(w)))
			) {
				dispatch(updatePassage(story, p, {tags: tagsWithWay(p.tags, undefined)}));
			}
		});
		setSaved(true);
		setSavedOnce(true);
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

	const passages = [...story.passages]
		.filter(p => !p.tags.includes('script') && !p.tags.includes('stylesheet'))
		.sort((a, b) => a.name.localeCompare(b.name, 'ru'));

	return (
		<div
			aria-label={t('signaly.appearance.title')}
			aria-modal="true"
			className="signaly-appearance-window"
			role="dialog"
		>
			<header className="signaly-appearance-header">
				<h2>
					{t('signaly.appearance.title')} — {story.name}
				</h2>
				<span className="signaly-appearance-status">
					{saved
						? t('signaly.appearance.saved')
						: t('signaly.appearance.unsaved')}
				</span>
				<button
					className="signaly-button primary"
					disabled={saved}
					onClick={save}
					type="button"
				>
					{t('signaly.appearance.save')}
				</button>
				<button className="signaly-button" onClick={close} type="button">
					{t('common.close')}
				</button>
			</header>
			<div className="signaly-appearance-body">
				<div className="signaly-appearance-settings">
					<div className="signaly-tabs" role="tablist">
						{(['general', 'screens', 'styles', 'first'] as const).map(name => (
							<button
								aria-selected={tab === name}
								className="signaly-tab"
								key={name}
								onClick={() => setTab(name)}
								role="tab"
								type="button"
							>
								{t(`signaly.appearance.tabs.${name}`)}
							</button>
						))}
					</div>
					{tab === 'screens' && (
						<ScreenViewsTab
							fonts={fonts}
							onChange={screens => change('screens', screens)}
							onSaveColor={saveColor}
							onSelect={selectView}
							savedColors={appearance.savedColors}
							selected={viewIndex}
							used={id => story.passages.filter(p => p.tags.includes(screenTag({id}))).length}
							views={appearance.screens}
						/>
					)}
					{tab === 'styles' && (
						<TextStylesTab
							fonts={fonts}
							onChange={styles => change('textStyles', styles)}
							onSaveColor={saveColor}
							onSelect={setStyleIndex}
							savedColors={appearance.savedColors}
							selected={styleIndex}
							styles={appearance.textStyles}
							used={id => classUseCount(textStyleClass({id}), passageTexts)}
						/>
					)}
					{tab === 'first' && (
						<FirstWaysTab
							onChange={ways => change('firstWays', ways)}
							onSaveColor={saveColor}
							onSelect={setWayIndex}
							savedColors={appearance.savedColors}
							selected={wayIndex}
							sounds={sounds}
							used={id => story.passages.filter(p => p.tags.includes(firstTag({id}))).length}
							ways={appearance.firstWays}
						/>
					)}
					{tab === 'general' && (
					<>
					{!upToDate && prepared.moved.length === 0 && !savedOnce && (
						<div className="signaly-notice">
							{t('signaly.appearance.updated')}
						</div>
					)}
					{prepared.moved.length > 0 && !savedOnce && (
						<div className="signaly-notice">
							{t('signaly.appearance.migrated', {
								list: prepared.moved.join(', ')
							})}
						</div>
					)}

					<AppearanceForm
						appearance={appearance}
						fonts={fonts}
						onSampleDialog={() => setSampleDialog(n => n + 1)}
						onSampleTip={() => setTipDemo(n => n + 1)}
						set={patch => {
							setAppearance(current => ({...current, ...patch}));
							setSaved(false);
						}}
						sounds={sounds}
						stylesheet={prepared.stylesheet}
					/>
					</>
					)}
				</div>

				<div className="signaly-appearance-preview">
					<div className="signaly-preview-toolbar">
						<label>
							{t('signaly.appearance.preview.screen')}{' '}
							<select onChange={e => setScreen(e.target.value)} value={tab === 'general' ? screen : shownId}>
								{tab === 'general' && (
									<option value={startScreenValue}>
										{t('signaly.appearance.preview.startScreen')}
									</option>
								)}
								{passages.map(p => (
									<option key={p.id} value={p.id}>
										{p.name}
									</option>
								))}
							</select>
						</label>
						<button
							className="signaly-button"
							onClick={() => setRefresh(r => r + 1)}
							type="button"
						>
							{t('signaly.appearance.preview.refresh')}
						</button>
						{tab === 'first' && appearance.firstWays[wayIndex] && (
							<button className="signaly-button" onClick={() => setFirstDemo(n => n + 1)} type="button">
								{t('signaly.first.show')}
							</button>
						)}
						<SignalyPreviewMute />
						<span className="signaly-field-hint">
							{t('signaly.appearance.preview.size')}
						</span>
					</div>
					{available && !folder && (
						<div className="signaly-notice">
							{t('signaly.appearance.preview.noFolder')}{' '}
							<button
								className="signaly-button"
								onClick={() => chooseGameFolder(story.id)}
								type="button"
							>
								{t('signaly.appearance.preview.chooseFolder')}
							</button>
						</div>
					)}
					<SignalyAppearancePreview
						baseUrl={folder ? folderToFileUrl(folder) : undefined}
						mode={tab === 'general' && screen === startScreenValue ? 'start' : 'passage'}
						passageId={tab === 'general' && screen === startScreenValue ? undefined : shownId}
						firstDemo={firstDemo}
						tipDemo={tipDemo}
						firstWay={appearance.firstWays[wayIndex] && firstValue(appearance.firstWays[wayIndex])}
						refresh={refresh}
						sampleDialog={sampleDialog}
						story={previewStory}
					/>
				</div>
			</div>
		</div>
	);
};
