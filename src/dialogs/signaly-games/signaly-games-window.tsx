// «Twine СИГНАЛЫ»: окно «Мини-игры» (Терминал-01, блок К0 плана claude/21; Т25-2 А — собирать в Twine,
// окно «Мини-игры»; главный редактор — Twine, Т44-1 а). Список игр и форма: виды П25 (два выбора
// голосом, ползунок, код под таймером, провода), камера на QR П29 (загрузка, вдвоём и больше,
// «держать камеру на QR»), развилки П30. Хранение — пассаж «Приложение», строки <<app-game>>{…}
// (signaly-app.ts, appLists). Ничего не пишется в историю до «Сохранить». Запуск игры — действие
// «Мини-игра» у кода, правила, кнопки кода или исхода.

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
import {newGame, normGame} from '../../util/signaly/signaly-app-games';
import {appRefs, newSettings} from '../../util/signaly/signaly-app-model';
import {readCodes} from '../../util/signaly/signaly-codes';
import {signalyEngineVersion} from '../../util/signaly/signaly-engine';
import {freeSpot} from '../../util/signaly/signaly-keys';
import {AppRefsContext, ItemList, usePhoneL} from '../signaly-app/signaly-app-fields';
import {saveStoryWithUpgrade} from '../signaly-upgrade';
import {GameForm} from './signaly-game-form';
import '../signaly-appearance/signaly-appearance.css';
import '../signaly-check/signaly-check.css';
import '../signaly-kinds/signaly-kinds.css';
import '../signaly-keys/signaly-keys.css';
import '../signaly-sounds/signaly-sounds.css';
import '../signaly-app/signaly-app.css';

export interface SignalyGamesWindowProps {
	onClose: () => void;
	story: Story;
	/** Конструктор (КН-07): открыть сразу эту игру (id). */
	game?: string;
}

const fromText = (text: string | undefined): AppGame[] => {
	const list = text ? readSettings(text).game.games : [];

	return (Array.isArray(list) ? list : []).filter(x => x && typeof x === 'object').map(x => normGame(x));
};

export const SignalyGamesWindow: React.FC<SignalyGamesWindowProps> = ({game, onClose, story}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.gamesWindow.${key}`, options);
	const pl = usePhoneL();
	const {dispatch, stories} = useStoriesContext();
	const settingsPassage = settingsPassageOf(story.passages);
	const codesPassage = codesPassageOf(story.passages);
	const [games, setGames] = React.useState<AppGame[]>(() => fromText(settingsPassage?.text));
	const [dirty, setDirty] = React.useState(false);
	const box = React.useRef<HTMLDivElement>(null);

	React.useEffect(() => {
		if (game) {
			box.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView?.({block: 'center'});
		}
	}, [game]);

	const [sel, setSel] = React.useState(() => Math.max(0, games.findIndex(g => String(g.id) === game)));
	const i = Math.min(sel, games.length - 1);
	const x = games[i];
	const refs = React.useMemo(
		() =>
			appRefs(story.passages, readCodes(codesPassage?.text ?? ''), {
				...(settingsPassage ? readSettings(settingsPassage.text).game : {}),
				games
			}),
		[story.passages, codesPassage, settingsPassage, games]
	);

	// Историю поменяли не формы (загрузка пакета, окно «Приложение») — окно берёт новое.
	React.useEffect(() => {
		if (!dirty) {
			setGames(fromText(settingsPassage?.text));
		}
	}, [settingsPassage?.text]); // eslint-disable-line

	const put = (next: AppGame[]) => {
		setGames(next);
		setDirty(true);
	};

	function save() {
		if (engineVersionIn(story.script) < signalyEngineVersion) {
			saveStoryWithUpgrade(dispatch, stories, story, {script: withEngine(story.script)});
		}

		const current = settingsPassageOf(story.passages);
		const game = current ? readSettings(current.text).game : newSettings(story.name);
		const text = writeSettings({...game, games});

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
		`${g.name || g.id} · ${pl(`games.kinds.${g.kind}`)}${Array.isArray(g.forks) && g.forks.length ? ` · ${l('forksShort', {n: g.forks.length})}` : ''}`;

	return (
		<div aria-label={l('title')} aria-modal="true" className="signaly-appearance-window signaly-check-window signaly-app-window signaly-games-window" role="dialog">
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
					<div className="signaly-phone-split" ref={box}>
						<div className="signaly-phone-list">
							<ItemList
								addLabel={l('add')}
								confirmDelete={g => l('confirmDelete', {name: g.name || g.id})}
								items={games}
								label={g => label(g)}
								onAdd={() => {
									put([...games, newGame()]);
									setSel(games.length);
								}}
								onChange={put}
								onSelect={setSel}
								selected={i}
							/>
							{games.length === 0 && <div className="signaly-field-hint">{l('none')}</div>}
						</div>
						{x && (
							<div className="signaly-phone-form">
								<GameForm key={String(x.id)} set={patch => put(games.map((g, k) => (k === i ? {...g, ...patch} : g)))} x={x} />
							</div>
						)}
					</div>
				</AppRefsContext.Provider>
			</div>
		</div>
	);
};
