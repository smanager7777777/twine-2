// «Twine СИГНАЛЫ 2», Терминал-04 (Т56-7 а, Т59-8 а; П39 приложения — П-121, П-123): конструктор иконок меню 9×9;
// Терминал-05 (Т60-4 б, Т60-5 б): своя вкладка «Меню» окна «Приложение» и инструменты — «Очистить», «Инвертировать»,
// «Сдвинуть» (по кругу) и «Скопировать иконку…»; без SSTV (Т60-У19). game.menuIcons[ключ] — строки из 0 и 1; ключ — вкладка нижнего меню
// (dok, zdn, svz, inv, kod) или раздел вкладки (data, notes, scan, apps, photo, spy, hack). Иконка, равная
// иконке приложения по умолчанию, в пакет не пишется.
// Сверка-2: разделы файлов ДОК (П70; s1, news, agit, video, s5…s10 — под своими названиями), паяльник и вещество.
// Терминал-13 (К4-а; app/05, П-133): предметы ИНВ — look, use, spec, photo, apps (общая у приборов), tab, cfg и app-<id> прибора.

import * as React from 'react';
import {AppGame} from '../../util/signaly/signaly-app';
import {ChoiceField} from '../signaly-appearance/signaly-appearance-fields';
import {
	appIconKey,
	clearMenuIcon,
	defaultIcon,
	copyMenuIcon,
	iconRowsOk,
	invertMenuIcon,
	menuIconDocs,
	menuIconItems,
	menuIconOf,
	menuIconSections,
	menuIconTabs,
	shiftMenuIcon,
	toggleMenuIcon,
	withMenuIcon
} from '../../util/signaly/signaly-app-model';
import {docSecNames, docSecOrder} from '../../util/signaly/signaly-app-story';
import {usePhoneL} from './signaly-app-fields';

const docKeys = docSecOrder.map(n => menuIconDocs[n - 1]);
const allIconKeys = [...menuIconTabs, ...menuIconSections, ...docKeys, ...menuIconItems];
/** Название раздела ДОК — своё из «Сюжетных файлов» или по умолчанию; у остальных — из строк интерфейса. */
const iconName = (game: AppGame, k: string, l: (key: string) => string) =>
	menuIconDocs.includes(k) ? docSecNames(game.story)[menuIconDocs.indexOf(k)] : l(`general.iconName.${k}`);
const shifts: Array<[string, number, number, string]> = [
	['up', -1, 0, '↑'],
	['down', 1, 0, '↓'],
	['left', 0, -1, '←'],
	['right', 0, 1, '→']
];

const IconGrid: React.FC<{game: AppGame; name: string; k: string; setGame: (game: AppGame) => void}> = ({game, k, name, setGame}) => {
	const l = usePhoneL();
	const rows = menuIconOf(game, k);
	const own = !!iconRowsOk(game.menuIcons?.[k]) && rows.join() !== defaultIcon(game, k).join();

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
			<div className="signaly-app-icon-tools">
				<button className="signaly-small-button" onClick={() => setGame(clearMenuIcon(game, k))} type="button">
					{l('general.iconClear')}
				</button>
				<button className="signaly-small-button" onClick={() => setGame(invertMenuIcon(game, k))} type="button">
					{l('general.iconInvert')}
				</button>
				{shifts.map(([dir, dr, dc, mark]) => (
					<button
						aria-label={l(`general.iconShift.${dir}`)}
						className="signaly-small-button"
						key={dir}
						onClick={() => setGame(shiftMenuIcon(game, k, dr, dc))}
						title={l(`general.iconShift.${dir}`)}
						type="button"
					>
						{mark}
					</button>
				))}
			</div>
			<ChoiceField
				label={l('general.iconCopy')}
				onChange={from => from && setGame(copyMenuIcon(game, k, from))}
				options={[{label: l('general.iconCopyPick'), value: ''}, ...allIconKeys.filter(x => x !== k).map(x => ({label: iconName(game, x, l), value: x}))]}
				value=""
			/>
			<button className="signaly-small-button" disabled={!own} onClick={() => setGame(withMenuIcon(game, k, undefined))} type="button">
				{l('general.iconReset')}
			</button>
		</fieldset>
	);
};

/** Вкладка «Меню» окна «Приложение» (Т60-4 б): иконки; позже — вид меню и разделов по умолчанию. */
export const MenuIconFields: React.FC<{game: AppGame; setGame: (game: AppGame) => void}> = ({game, setGame}) => {
	const l = usePhoneL();
	const devices = (Array.isArray(game.apps) ? game.apps : []) as AppGame[];
	const group = (title: string, keys: string[], nameOf = (k: string) => iconName(game, k, l)) => (
		<>
			<h5 className="signaly-block-subtitle">{title}</h5>
			<div className="signaly-app-icons">
				{keys.map(k => (
					<IconGrid game={game} k={k} key={k} name={nameOf(k)} setGame={setGame} />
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
			{group(l('general.iconsDocs'), docKeys)}
			{group(l('general.iconsItems'), menuIconItems)}
			{devices.length > 0 &&
				group(
					l('general.iconsDevices'),
					devices.map(a => appIconKey(a.id)),
					k => l('general.iconDevice', {name: devices.find(a => appIconKey(a.id) === k)?.name || k})
				)}
		</>
	);
};
