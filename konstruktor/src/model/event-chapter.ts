// Конструктор СИГНАЛЫ (КН-09): в какой главе случается событие — по тем, кто его присылает: код, задание, правило, экран.

import type {Announce} from '../../../src/util/signaly/signaly-announce';
import type {AppGame} from '../../../src/util/signaly/signaly-app';
import {chaptersOf} from './chapters';
import {ruleChapter, taskChapter} from './phone-phrases';
import {normName} from './phone-side';
import {chapterIn, eventsOf} from './services';
import {UseIndex, usesOf} from './uses';

const cache = new WeakMap<UseIndex, Map<string, number>>();
const list = (v: unknown): AppGame[] => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);

const screens = new WeakMap<UseIndex, Map<string, number>>();

/** Глава экрана — по разделу слева: «Глава 2 — …»; пролог — первая; иначе 0. */
function screenChapter(ix: UseIndex, name: string) {
	let known = screens.get(ix);

	if (!known) {
		known = new Map(
			chaptersOf(ix.everything as Parameters<typeof chaptersOf>[0]).flatMap(c => c.items.map((item): [string, number] => [item, Number(/глава\s*(\d+)/i.exec(c.name)?.[1]) || (/пролог/i.test(c.name) ? 1 : 0)]))
		);
		screens.set(ix, known);
	}
	return known.get(name) ?? 0;
}

/** 0 — неизвестно: его присылает мастер, само приложение или правило любой главы. */
export function eventChapter(ix: UseIndex, event: string, deep = 0): number {
	const known = cache.get(ix) ?? new Map<string, number>();
	const key = normName(event);

	cache.set(ix, known);
	if (known.has(key)) {
		return known.get(key)!;
	}
	// Правила бывают кольцом: пока считаем — неизвестно.
	known.set(key, 0);

	const {game} = ix;
	const found = usesOf(ix, {kind: 'event', name: event})
		.filter(u => u.sends)
		.map(u => {
			const id = 'id' in u.place ? u.place.id : '';

			switch (u.place.kind) {
				case 'code':
					return Number(list(game.codes).find(c => String(c.id) === id)?.chapter) || 0;
				case 'task': {
					const task = list(game.tasks).find(t => String(t.id) === id);

					return task ? taskChapter(task) : 0;
				}
				case 'file':
					return Number(list(game.blocks).find(b => String(b.id) === id)?.chapter) || 0;
				case 'rule': {
					const rule = list(game.rules).find(r => String(r.id) === id);

					return rule ? ruleChapter(rule) || Number(/глава (\d)/i.exec(String(rule.name ?? ''))?.[1]) || (rule.event && deep < 4 ? eventChapter(ix, String(rule.event), deep + 1) : 0) : 0;
				}
				case 'game': {
					const g = list(game.games).find(x => String(x.id) === id);

					return Number(/глава (\d)/i.exec(String(g?.name ?? ''))?.[1]) || 0;
				}
				case 'screen':
					return screenChapter(ix, u.place.name);
				default:
					return 0;
			}
		})
		.filter(Boolean);
	const chapter = found.length ? Math.min(...found) : 0;

	known.set(key, chapter);
	return chapter;
}

/** Глава условия: названа прямо — она, иначе самое позднее из его событий. */
export const exprChapter = (ix: UseIndex, expr: string): number => chapterIn(expr) ?? Math.max(0, ...eventsOf(expr).map(e => eventChapter(ix, e)));

/** Объявление: чего ждёт и в какой главе звучит. */
export const announceEvents = (a: Announce): string[] => (a.start === 'event' ? [a.event].filter(Boolean) : a.start === 'when' ? eventsOf(a.when) : []);
export const announceChapter = (ix: UseIndex, a: Announce): number => (a.start === 'chapter' ? a.chapter : a.start === 'event' ? eventChapter(ix, a.event) : a.start === 'when' ? exprChapter(ix, a.when) : 0);
