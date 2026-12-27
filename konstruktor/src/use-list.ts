// Конструктор СИГНАЛЫ (КН-08): предметы, отсеки, правила, мини-игры — списки внутри «Приложения» с одними и теми же
// правками: добавить, поменять, скопировать, переставить внутри своей группы, удалить.

import type {AppGame} from '../../src/util/signaly/signaly-app';
import {uid} from '../../src/util/signaly/signaly-app-model';

export const listIn = (game: AppGame, key: string): AppGame[] => (Array.isArray(game[key]) ? game[key] : []).filter((x: unknown) => x && typeof x === 'object');

export interface ListEdit {
	at: number;
	list: AppGame[];
	x?: AppGame;
	add: (made: AppGame) => void;
	copy: () => void;
	down?: () => void;
	remove: () => void;
	set: (patch: AppGame) => void;
	up?: () => void;
}

export function listEdit(o: {
	game: AppGame;
	/** Записи одной группы: выше и ниже — внутри неё. */
	group: (x: AppGame) => unknown;
	id?: string;
	key: 'alarms' | 'apps' | 'boxes' | 'deps' | 'games' | 'glitches' | 'notices' | 'psy' | 'res' | 'rooms' | 'rules';
	onGame: (game: AppGame) => void;
	onPick: (id: string) => void;
	prefix: string;
	/** Что ещё поменять в «Приложении» вместе с удалением. */
	without?: (game: AppGame, x: AppGame) => AppGame;
	/** «предмет», «отсек»: вопрос перед удалением. */
	what: string;
	uses: number;
}): ListEdit {
	const {game, group, id, key, onGame, onPick, prefix, uses, what, without} = o;
	const list = listIn(game, key);
	const at = list.findIndex(x => String(x.id) === id);
	const x = at < 0 ? undefined : list[at];
	const put = (next: AppGame[]) => onGame({...game, [key]: next});
	const near = (d: number) => {
		for (let k = at + d; x && k >= 0 && k < list.length; k += d) {
			if (group(list[k]) === group(x)) {
				return k;
			}
		}
		return -1;
	};
	const swap = (k: number) => () => {
		const next = list.slice();

		[next[at], next[k]] = [next[k], next[at]];
		put(next);
	};

	return {
		add(made) {
			put([...list, made]);
			onPick(String(made.id));
		},
		at,
		copy() {
			const made = {...JSON.parse(JSON.stringify(x)), id: uid(prefix), ...(key === 'psy' ? {title: `${x!.title || 'Без названия'} — копия`} : {name: `${x!.name || 'Без названия'} — копия`})};

			put([...list.slice(0, at + 1), made, ...list.slice(at + 1)]);
			onPick(String(made.id));
		},
		down: near(1) < 0 ? undefined : swap(near(1)),
		list,
		remove() {
			const next = near(1) >= 0 ? near(1) : near(-1);
			const left = uses ? ` На него ссылаются ещё в ${uses} мест${uses % 10 === 1 && uses % 100 !== 11 ? 'е' : 'ах'} — там останется пусто.` : '';

			if (window.confirm(`Удалить ${what} «${x!.name || x!.title || 'без названия'}»?${left} Вернуть можно кнопкой ↶.`)) {
				const rest = {...game, [key]: list.filter((_, k) => k !== at)};

				onGame(without ? without(rest, x!) : rest);
				onPick(next >= 0 ? String(list[next].id) : '');
			}
		},
		set: patch => put(list.map((y, k) => (k === at ? {...y, ...patch} : y))),
		up: near(-1) < 0 ? undefined : swap(near(-1)),
		x
	};
}
