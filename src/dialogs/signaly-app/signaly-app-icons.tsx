// «Twine СИГНАЛЫ 2», Терминал-04 (Т56-7 а, Т59-8 а; П39 приложения — П-121, П-123): конструктор иконок меню 9×9
// во вкладке «Общее» окна «Приложение». game.menuIcons[ключ] — строки из 0 и 1; ключ — вкладка нижнего меню
// (dok, zdn, svz, inv, kod) или раздел вкладки (data, notes, scan, apps, photo, sstv, spy, hack). Иконка, равная
// иконке приложения по умолчанию, в пакет не пишется.

import * as React from 'react';
import {AppGame} from '../../util/signaly/signaly-app';
import {
	iconRowsOk,
	menuIconDefaults,
	menuIconOf,
	menuIconSections,
	menuIconTabs,
	toggleMenuIcon,
	withMenuIcon
} from '../../util/signaly/signaly-app-model';
import {usePhoneL} from './signaly-app-fields';

const IconGrid: React.FC<{game: AppGame; name: string; k: string; setGame: (game: AppGame) => void}> = ({game, k, name, setGame}) => {
	const l = usePhoneL();
	const rows = menuIconOf(game, k);
	const own = !!iconRowsOk(game.menuIcons?.[k]) && rows.join() !== (menuIconDefaults[k] ?? []).join();

	return (
		<fieldset className="signaly-app-icon" data-icon={k}>
			<legend>
				{name}
				{own && <span className="signaly-sound-file"> {l('general.iconOwn')}</span>}
			</legend>
			<div className="signaly-app-icon-grid" role="group" aria-label={name} style={{gridTemplateColumns: `repeat(${rows.length}, 1fr)`}}>
				{rows.map((row, r) =>
					row.split('').map((px, c) => (
						<button
							aria-label={l('general.iconPixel', {name, r: r + 1, c: c + 1})}
							aria-pressed={px === '1'}
							className={px === '1' ? 'on' : undefined}
							key={`${r}-${c}`}
							onClick={() => setGame(toggleMenuIcon(game, k, r, c))}
							type="button"
						/>
					))
				)}
			</div>
			<button className="signaly-small-button" disabled={!own} onClick={() => setGame(withMenuIcon(game, k, undefined))} type="button">
				{l('general.iconReset')}
			</button>
		</fieldset>
	);
};

export const MenuIconFields: React.FC<{game: AppGame; setGame: (game: AppGame) => void}> = ({game, setGame}) => {
	const l = usePhoneL();
	const group = (title: string, keys: string[]) => (
		<>
			<h5 className="signaly-block-subtitle">{title}</h5>
			<div className="signaly-app-icons">
				{keys.map(k => (
					<IconGrid game={game} k={k} key={k} name={l(`general.iconName.${k}`)} setGame={setGame} />
				))}
			</div>
		</>
	);

	return (
		<>
			<h3>{l('general.icons')}</h3>
			<div className="signaly-field-hint">{l('general.iconsHint')}</div>
			{group(l('general.iconsTabs'), menuIconTabs)}
			{group(l('general.iconsSections'), menuIconSections)}
		</>
	);
};
