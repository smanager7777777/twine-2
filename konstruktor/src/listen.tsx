// Конструктор СИГНАЛЫ (КН-09): «▶» у звука — прослушать на месте. Звучит один; ушли с записи — замолкает.

import * as React from 'react';
import {soundUrl} from '../../src/dialogs/signaly-sounds/signaly-sound-player';

let stopNow: (() => void) | undefined;

/** Имя файла без папок. */
export const fileName = (path: string) => path.split('/').pop() ?? path;

export const Listen: React.FC<{file: string; folder?: string; label?: string; volume?: number}> = ({file, folder, label, volume = 100}) => {
	const [state, setState] = React.useState<'' | 'lost' | 'on'>('');
	const audio = React.useRef<HTMLAudioElement>();
	const stop = React.useCallback(() => {
		audio.current?.pause();
		audio.current = undefined;
		setState(old => (old === 'on' ? '' : old));
	}, []);

	React.useEffect(() => {
		setState('');
		return stop;
	}, [file, folder, stop]);

	if (!file) {
		return <span className="kk-notice">файл не выбран</span>;
	}

	const play = () => {
		stopNow?.();
		if (!folder) {
			return;
		}

		const made = new Audio(soundUrl(folder, file));

		audio.current = made;
		stopNow = stop;
		made.volume = Math.max(0, Math.min(1, volume / 100));
		made.onended = stop;
		// Пока файл искали, его уже остановили — не ошибка.
		made.onerror = () => audio.current === made && setState('lost');
		made.play().then(
			() => audio.current === made && setState('on'),
			() => audio.current === made && setState('lost')
		);
	};

	return (
		<span className="kk-listen">
			<button aria-label={`${state === 'on' ? 'Остановить' : 'Прослушать'}: ${label ?? fileName(file)}`} className="kk-button" disabled={!folder} onClick={state === 'on' ? stop : play} title={folder ? file : 'Сначала выберите папку игры — вверху'} type="button">
				{state === 'on' ? '■' : '▶'}
			</button>{' '}
			{fileName(file)}
			{state === 'lost' && <span className="kk-notice">Этого файла в папке игры нет: {file}</span>}
		</span>
	);
};
