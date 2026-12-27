// Конструктор СИГНАЛЫ (КН-11): недоделки — то, что игру не ломает, но в ней не сработает: событие никто не присылает, объявлению
// не выбрано, когда звучать, правило ничего не делает. Одни и те же слова — у «!» в списках окон, в «Проверке» и в «Собрать игру».

import type {Announce} from '../../../src/util/signaly/signaly-announce';
import type {AppGame} from '../../../src/util/signaly/signaly-app';
import {eventHints} from '../../../src/util/signaly/signaly-app-late';
import type {MusicTrack} from '../../../src/util/signaly/signaly-music';
import type {News} from '../../../src/util/signaly/signaly-ticker';
import type {BuildNote} from './build-check';
import {normName} from './phone-side';
import {announceService, eventsOf, musicService, retune, rowKeys, tickerService} from './services';
import {UseIndex, usesOf} from './uses';
import {goodName} from './wire';

const list = (x: unknown): AppGame[] => (Array.isArray(x) ? x : []);

/* ----- События ----- */

/** Имена, которые шлёт само приложение (победа, поезд, письма…): отправителя в игре у них нет, и это не ошибка. */
const ownKeys = new Set(['own', 'taskDone', 'taskOpen', 'yes', 'no']);

export function appSends(game: AppGame): Set<string> {
	return new Set(eventHints(game).filter(h => !ownKeys.has(h.key)).map(h => normName(h.name)));
}

const appEvents = new WeakMap<UseIndex, Set<string>>();

/** Событие, которого никто не присылает: ни игра, ни само приложение. */
export function isLost(ix: UseIndex, name: string): boolean {
	const own = appEvents.get(ix) ?? appSends(ix.game);

	appEvents.set(ix, own);
	return !!name && !own.has(normName(name)) && !usesOf(ix, {kind: 'event', name}).some(u => u.sends);
}

/** События условия, которых никто не присылает. */
export const lostEvents = (ix: UseIndex, expr: string): string[] => eventsOf(expr).filter(name => isLost(ix, name));

/* ----- По одной записи: чего ей не хватает ----- */

export const announceBad = (ix: UseIndex, x: Announce): string | undefined =>
	(x.start === 'event' && !x.event.trim()) || (x.start === 'when' && !x.when.trim())
		? 'Не выбрано, когда ему звучать'
		: !x.text.trim() && !x.audio && !x.speech && !x.timer
		? 'Пустое: нет ни текста, ни записи'
		: (x.start === 'event' && isLost(ix, x.event)) || (x.start === 'when' && lostEvents(ix, x.when).length)
		? 'Событие, которого оно ждёт, никто не присылает'
		: undefined;

/** inTurn — реклама стоит в своей очереди (retune ничего бы не поменял). */
export const newsBad = (ix: UseIndex, x: News, inTurn: boolean): string | undefined =>
	!x.text.trim()
		? 'Текста нет — показывать нечего'
		: !inTurn
		? 'Очередь рекламы сбита: показывается не вся'
		: lostEvents(ix, x.expr).length
		? 'Событие, которого она ждёт, никто не присылает'
		: undefined;

export const trackBad = (ix: UseIndex, x: MusicTrack): string | undefined =>
	!x.src ? 'Файл не выбран' : lostEvents(ix, x.when).length ? 'Событие, которого он ждёт, никто не присылает' : undefined;

export type NoticeRoot = 'alarms' | 'glitches' | 'notices';
const noticeOne = {alarms: 'alarm', glitches: 'glitch', notices: 'notice'} as const;

/** Сам телефон или мастер: глава и минуты у уведомления, «случайно раз в…» у сбоя. */
export const noticeItself = (k: NoticeRoot, item: AppGame) => (k === 'notices' ? Number(item.chapter) > 0 : k === 'glitches' ? Number(item.every) > 0 : false);

export const noticeBad = (ix: UseIndex, k: NoticeRoot, item: AppGame): string | undefined =>
	k === 'notices' && ![item.title, item.text, item.img, item.mp3, item.video].some(v => String(v ?? '').trim())
		? 'Пустое: показывать нечего'
		: !noticeItself(k, item) && !usesOf(ix, {id: String(item.id), kind: noticeOne[k]}).some(u => !/^(убирает|снимает|новая)/.test(u.how))
		? 'Никто не вызывает: ни код, ни правило, ни задание'
		: undefined;

export const ruleBad = (r: AppGame): string | undefined => (list(r.actions).filter(a => a && typeof a === 'object').length ? undefined : 'Правило ничего не делает: действий нет');

/* ----- Вся игра ----- */

export function unfinished(ix: UseIndex, passages: Array<{name: string; tags: string[]; text: string}>, tickerStart = ''): BuildNote[] {
	const out: BuildNote[] = [];
	const {game} = ix;
	const textOf = (tag: string) => passages.find(p => p.tags.includes(tag))?.text;
	const add = (title: string, text: string | undefined, place: BuildNote['place']) => text && out.push({place, text, title});
	const announces = textOf(announceService.tag);
	const music = textOf(musicService.tag);
	const ticker = tickerService(tickerStart);
	const news = textOf(ticker.tag);

	ix.events.filter(name => isLost(ix, name)).forEach(name => {
		const waits = usesOf(ix, {kind: 'event', name});

		add(`Событие «${name}»`, `никто не присылает${waits.length ? `, а ждут: ${waits.slice(0, 3).map(u => `${/^QR/.test(u.what) ? u.what : u.what.toLowerCase()} «${u.title}»`).join(', ')}${waits.length > 3 ? ' и другие' : ''}` : ''}`, {id: name, kind: 'event'});
	});
	list(game.rules).forEach(r => add(`Правило «${r.name || 'без названия'}»`, ruleBad(r), {id: String(r.id), kind: 'rule'}));
	(['notices', 'alarms', 'glitches'] as const).forEach(k =>
		list(game[k]).forEach(x =>
			add(`${{alarms: 'Авария', glitches: 'Сбой', notices: 'Уведомление'}[k]} «${goodName(x.name) || goodName(x.title) || 'без названия'}»`, noticeBad(ix, k, x), {id: String(x.id), kind: noticeOne[k]})
		)
	);
	if (announces !== undefined) {
		const all = announceService.read(announces).list;
		const keys = rowKeys(all.map(x => x.name));

		all.forEach((x, i) => add(`Объявление «${x.name}»`, announceBad(ix, x), {id: keys[i], kind: 'announce'}));
	}
	if (news !== undefined) {
		const all = ticker.read(news).news;
		const keys = rowKeys(all.map(x => x.name));
		const tuned = retune(all);

		all.forEach((x, i) => add(`Строка событий «${x.name}»`, newsBad(ix, x, tuned[i] === x), {id: keys[i], kind: 'news'}));
	}
	if (music !== undefined) {
		musicService.read(music).folders.forEach(f => {
			const keys = rowKeys(f.tracks.map(x => x.name)).map(k => `${f.name}/${k}`);

			f.tracks.forEach((x, i) => add(`Музыка «${x.name || 'без названия'}» из «${f.name}»`, trackBad(ix, x), {id: keys[i], kind: 'music'}));
		});
	}
	return out;
}
