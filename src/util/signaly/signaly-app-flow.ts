// «Twine СИГНАЛЫ 2», экспресс Т16 (К7; 06, 199, 244, 687, 859, 887; «Поля для Twine» — app/05, П-149): ход главы — предел, пауза
// после конца дня, интерлюдия, экран главы, стирание переписки, «перезагрузка профиля». Своя реализация формата
// (normFlow, normInter, awayCfg приложения): те же поля и умолчания. Читают формы и сравнение пакетов.

import type {AppGame} from './signaly-app';
import {lightKey} from './signaly-app-light';

/** Цвет экрана: '' — окно, как обычно; иначе — на весь экран. */
export const screenColors = ['', 'white', 'black', 'red', 'blue'];

const texts = (x: unknown) => (Array.isArray(x) ? x : []).map(String).filter(s => s.trim());

/** Интерлюдия после главы — все поля. */
export function normInter(raw: unknown): AppGame {
	const x: AppGame = raw && typeof raw === 'object' ? (raw as AppGame) : {};
	const who: Record<string, string[]> = {};
	const mins = (v: unknown, d: number) => {
		const n = Number(v);

		return v === undefined || v === null || v === '' || !isFinite(n) || n < 0 ? d : n;
	};

	Object.keys(x.who && typeof x.who === 'object' ? x.who : {}).forEach(k => {
		if (Array.isArray(x.who[k])) {
			who[k] = texts(x.who[k]);
		}
	});
	return {
		on: !!x.on,
		title: String(x.title || ''),
		sub: String(x.sub || ''),
		screen: x.screen === undefined || x.screen === null ? 'black' : String(x.screen),
		topics: texts(x.topics),
		who,
		btnMin: mins(x.btnMin, 10),
		autoMin: mins(x.autoMin, 25),
		dark: x.dark === undefined || x.dark === null || !!x.dark
	};
}

/** Глава (i — с нуля, n — сколько глав) со всеми полями хода. */
export function normFlow(c: AppGame, i: number, n: number): AppGame {
	return {
		...c,
		limit: Math.max(0, Number(c.limit) || 0),
		pause: c.pause === undefined || c.pause === null ? i < n - 1 : !!c.pause,
		endTitle: String(c.endTitle || ''),
		endText: String(c.endText || ''),
		screen: String(c.screen || ''),
		sub: String(c.sub || ''),
		wipe: c.wipe === undefined || c.wipe === null ? i > 0 : !!c.wipe,
		reboot: !!c.reboot,
		// Экспресс С3-4 (П-181): момент света ('' — ch и номер).
		light: lightKey(c.light),
		inter: normInter(c.inter)
	};
}

/** Авторежим: через сколько минут пульт предлагает и когда включается сам (0 — нет). */
export function awayOf(game: AppGame): {ask: number; self: number} {
	const x = game.away && typeof game.away === 'object' ? game.away : {};
	const mins = (v: unknown, d: number) => {
		const n = v === '' || v === undefined || v === null ? d : Number(v);

		return isFinite(n) && n >= 0 ? n : d;
	};

	return {ask: mins(x.ask, 15), self: mins(x.self, 20)};
}
