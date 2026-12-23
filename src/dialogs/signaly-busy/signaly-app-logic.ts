// «Twine СИГНАЛЫ 2», экспресс Т24: логика приложения (public/signaly-app/logic.js — из того же плеера, что предпросмотр телефона).
// Подключается один раз, когда открыли «Карту занятости»; тегом script — работает и в программе (file://), и в браузере.

import type {AppLogic} from '../../util/signaly/signaly-app-run';

let loading: Promise<AppLogic> | undefined;

export function loadAppLogic(): Promise<AppLogic> {
	const ready = () => (window as unknown as {SG?: AppLogic}).SG;

	if (ready()?.centerRules) {
		return Promise.resolve(ready()!);
	}
	loading =
		loading ??
		new Promise<AppLogic>((resolve, reject) => {
			const script = document.createElement('script');
			const fail = () => {
				loading = undefined;
				script.remove();
				reject(new Error('signaly-app/logic.js'));
			};

			script.src = 'signaly-app/logic.js';
			script.onload = () => (ready()?.centerRules ? resolve(ready()!) : fail());
			script.onerror = fail;
			document.head.appendChild(script);
		});
	return loading;
}
