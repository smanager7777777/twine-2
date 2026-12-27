// Конструктор СИГНАЛЫ (КН-09): общее у окон «Музыка», «Радио», «Объявления», «Строка событий» — что им нужно, названия без
// повторов, соседи в своей группе, «кто вызывает» у событий из условия.

import * as React from 'react';
import type {AppGame} from '../../src/util/signaly/signaly-app';
import {Story} from '../../src/store/stories';
import {useDict} from './dict';
import {UseList} from './library';
import {appSends} from './library-events';
import type {LibraryHandle} from './library-view';
import {parseCond} from './model/cond';
import {condPhrase} from './model/names';
import type {PhoneNames} from './model/phone-phrases';
import {normName} from './model/phone-side';
import {eventsOf} from './model/services';
import {Place, UseIndex, usesOf} from './model/uses';
import type {Draft} from './use-draft';

export interface ServiceProps {
	/** Папка игры: звуки. */
	folder?: string;
	game: AppGame;
	handle: React.MutableRefObject<LibraryHandle | undefined>;
	id?: string;
	ix: UseIndex;
	names: PhoneNames;
	onOpen: (place: Place) => void;
	onPick: (id: string) => void;
	onTry: (id: string) => void;
	story: Story;
}

/** Ключ строки «общие настройки»: у записей такого имени не бывает. */
export const settingsKey = '#settings';

/** Недописанное окна — общей отмене и записи. */
export function useHandle(handle: React.MutableRefObject<LibraryHandle | undefined>, drafts: Array<Pick<Draft<unknown>, 'cancel' | 'flush'>>) {
	handle.current = {
		cancel: () => drafts.map(d => d.cancel()).some(Boolean),
		flush: () => drafts.forEach(d => d.flush())
	};
	React.useEffect(() => () => void (handle.current = undefined), [handle]);
}

/**
 * Название записи — её имя для остальной игры: пустое или занятое не записывается, а остаётся в поле с пояснением.
 * at — которая из names; put — записать хорошее имя.
 */
export function useSafeName(names: string[], at: number, put: (name: string) => void) {
	const [wrong, setWrong] = React.useState<{at: number; text: string}>();
	const shown = wrong?.at === at ? wrong.text : undefined;

	return {
		note: shown === undefined ? '' : shown.trim() ? `«${shown.trim()}» уже есть — выберите другое название, пока осталось прежнее.` : 'Без названия нельзя — пока осталось прежнее.',
		set(text: string) {
			const clean = text.trim();

			if (!clean || names.some((n, i) => i !== at && n.trim() === clean)) {
				setWrong({at, text});
			} else {
				setWrong(undefined);
				put(text);
			}
		},
		shown: shown ?? names[at] ?? ''
	};
}

/** Ровно одно имя сменилось — запись переименовали: прежнее и новое. */
export function renamedOne(was: string[], now: string[]): [string, string] | undefined {
	const diff = was.length === now.length ? was.map((x, i) => i).filter(i => was[i] !== now[i]) : [];

	return diff.length === 1 && !now.includes(was[diff[0]]) && !was.includes(now[diff[0]]) ? [was[diff[0]], now[diff[0]]] : undefined;
}

/** Сосед выше (-1) или ниже (1) в своей группе; -1 — нет. */
export function nearIn<T>(list: T[], at: number, group: (x: T) => unknown, d: -1 | 1): number {
	for (let k = at + d; at >= 0 && k >= 0 && k < list.length; k += d) {
		if (group(list[k]) === group(list[at])) {
			return k;
		}
	}
	return -1;
}

export function swapped<T>(list: T[], a: number, b: number): T[] {
	const next = list.slice();

	[next[a], next[b]] = [next[b], next[a]];
	return next;
}

/** Условие — словами; пусто — «всегда». */
export function useCondWords() {
	const dict = useDict();

	return (expr: string, none = 'всегда') => (expr.trim() ? condPhrase(parseCond(expr), dict).replace(/^./, c => c.toLowerCase()) : none);
}

/** То же — коротко, для списка слева: событие названием, остальное — «по условию». */
export const shortWhen = (expr: string, names: PhoneNames): string => {
	const events = eventsOf(expr);

	return !expr.trim() ? '' : events.length ? `после ${events.slice(0, 2).map(e => names.event(e)).join(' и ')}` : 'по условию';
};

/** Кто присылает события, которых ждёт запись. */
export const Causes: React.FC<{events: string[]; ix: UseIndex; names: PhoneNames; onOpen: (place: Place) => void; skip?: Place}> = ({events, ix, names, onOpen, skip}) => (
	<>
		{events.map(name => (
			<div key={name}>
				<UseList
					empty={lostEvents(ix, `setup.phone("event", ${JSON.stringify(name)})`).length ? 'Никто: ни экран, ни код, ни правило его не присылают.' : 'Присылает само приложение на телефоне.'}
					onOpen={onOpen}
					title={`Кто присылает ${names.event(name)}`}
					uses={usesOf(ix, {kind: 'event', name}).filter(u => u.sends && !(skip && 'id' in u.place && 'id' in skip && u.place.kind === skip.kind && u.place.id === skip.id))}
				/>
				<button className="kk-link" onClick={() => onOpen({id: name, kind: 'event'})} type="button">
					Открыть событие
				</button>
			</div>
		))}
	</>
);

const appEvents = new WeakMap<UseIndex, Set<string>>();

/** События условия, которых никто не присылает (и само приложение тоже). */
export function lostEvents(ix: UseIndex, expr: string): string[] {
	const own = appEvents.get(ix) ?? appSends(ix.game);

	appEvents.set(ix, own);
	return eventsOf(expr).filter(name => name && !own.has(normName(name)) && !usesOf(ix, {kind: 'event', name}).some(u => u.sends));
}
