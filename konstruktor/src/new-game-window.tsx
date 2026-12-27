// Конструктор СИГНАЛЫ (КН-12): «Новая игра» — название и папка. Программа сама заводит папку игры (файл истории и media) и
// сразу открывает игру: она уже играется.

import * as React from 'react';
import {setPref, usePrefsContext} from '../../src/store/prefs';
import {bridge} from './bridge';
import {newGame} from './model/new-game';

export const NewGameWindow: React.FC<{onClose: () => void; onOpen: (path: string) => Promise<void>}> = ({onClose, onOpen}) => {
	const {dispatch, prefs} = usePrefsContext();
	const [name, setName] = React.useState('Новая игра');
	const [parent, setParent] = React.useState('');
	const [busy, setBusy] = React.useState(false);
	const [error, setError] = React.useState('');
	const clean = name.replace(/\s+/g, ' ').trim();

	React.useEffect(() => {
		bridge().gamesFolder().then(setParent);
	}, []);

	const make = async () => {
		setBusy(true);
		setError('');
		try {
			const game = newGame(clean);
			const made = await bridge().newGame(parent, clean, game.text);

			// Папка игры уже известна: выбирать её отдельно не нужно.
			dispatch(setPref('gameFolders', {...(prefs.gameFolders ?? {}), [game.ifid]: made.folder}));
			await onOpen(made.path);
			onClose();
		} catch (e) {
			setBusy(false);
			setError(`Не получилось: ${(e as Error).message.replace(/^Error invoking remote method '[^']*': (Error: )?/, '')}`);
		}
	};

	return (
		<div className="kk-shade" onMouseDown={e => e.target === e.currentTarget && !busy && onClose()}>
			<form
				aria-label="Новая игра"
				className="kk-ask kk-new-game"
				onKeyDown={e => e.key === 'Escape' && !busy && onClose()}
				onSubmit={e => {
					e.preventDefault();
					if (clean && parent && !busy) {
						make();
					}
				}}
				role="dialog"
			>
				<h2>Новая игра</h2>
				<label>
					Как она называется
					<input autoFocus className="kk-input" maxLength={80} onChange={e => setName(e.target.value)} onFocus={e => e.target.select()} value={name} />
				</label>
				<div className="kk-new-place">
					<b>Где хранить</b>
					<span title={parent}>{parent}</span>
					<button className="kk-link" onClick={() => bridge().chooseFolder(parent).then(f => f && setParent(f))} type="button">
						Другая папка…
					</button>
				</div>
				<p className="kk-empty">Там появится папка игры: файл истории и места для картинок, звуков и видео. Внутри — маленькая готовая игра: главный экран, дверь с кодом, два персонажа, файл и задание. Её можно сразу запустить, а потом менять.</p>
				{error && <p className="kk-notice">{error}</p>}
				<div className="kk-row">
					<button className="kk-button kk-main" disabled={!clean || !parent || busy} type="submit">
						{busy ? 'Создаю…' : 'Создать'}
					</button>
					<button className="kk-button" disabled={busy} onClick={onClose} type="button">
						Отмена
					</button>
				</div>
			</form>
		</div>
	);
};
