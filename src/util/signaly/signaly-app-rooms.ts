// «Twine СИГНАЛЫ 2», экспресс Т18 (К4-б…К4-г, К5; «Поля для Twine» — app/05, П-150…П-152): предметы ИНВ (описание, голосовая
// команда, передача, цена), отсеки корабля и их статусы, коды отсеков, ловушки, красные листы, запрос персонажу. Своя реализация
// формата (normItem, normRoom, roomStatus, problems приложения): те же поля и умолчания.

import type {AppGame, StoryPassage} from './signaly-app';
import {baseTools, normCode, parseObject, uid, voiceNorm} from './signaly-app-model';
import {CodeTable, readCodes} from './signaly-codes';
import {each} from './signaly-problem-at';

export const roomStatuses = ['unknown', 'locked', 'open', 'better', 'truth'];
/** Открыт ли: 0, 1 — закрыт. Незнакомое слово — как «открыт». */
export const roomRank = (st: unknown) => {
	const i = roomStatuses.indexOf(String(st));

	return i < 0 ? 2 : i;
};

const arr = (x: unknown): AppGame[] => (Array.isArray(x) ? x : []);
const obj = (x: unknown): AppGame => (x && typeof x === 'object' && !Array.isArray(x) ? (x as AppGame) : {});

/** Отсек со всеми полями. */
export function normRoom(raw: unknown): AppGame {
	const r = obj(raw);

	return {
		...r,
		id: r.id || uid('rm'),
		name: String(r.name || 'Отсек'),
		code: String(r.code || ''),
		status: roomStatuses.includes(r.status) ? r.status : 'open',
		byCh: obj(r.byCh),
		unknownText: String(r.unknownText || ''),
		lockedText: String(r.lockedText || ''),
		text: String(r.text || ''),
		owner: String(r.owner || ''),
		note: String(r.note || ''),
		breakActions: arr(r.breakActions)
	};
}

/** Статус отсека в начале главы, пока его не меняли в игре. */
export function roomStart(room: AppGame, chapter: number): string {
	const by = obj(room.byCh);
	const best = Object.keys(by).reduce((max, k) => (by[k] && Number(k) > max && Number(k) <= chapter ? Number(k) : max), 0);

	return String(best ? by[best] : room.status || 'open');
}

/** Прибор (предмет ИНВ) — новые поля. */
export function normItem(a: AppGame): AppGame {
	const price = obj(a.price);
	const key = !!a.key;

	return {
		...a,
		desc: String(a.desc || ''),
		voice: String(a.voice || '').trim(),
		gone: !!a.gone,
		key,
		give: !!a.give && !key,
		price: {var: String(price.var || ''), n: Math.max(1, Math.round(Number(price.n)) || 1)}
	};
}

/** Описания и голосовые команды трёх основных предметов — game.tools. */
export function toolsOf(game: AppGame): Record<string, {desc: string; voice: string}> {
	const all = obj(game.tools);

	return Object.fromEntries(baseTools.map(t => [t.id, {desc: String(obj(all[t.id]).desc || ''), voice: String(obj(all[t.id]).voice || '').trim()}]));
}

/** Поля кода: название QR, «рано», отсек, красный лист, ловушка — умолчания (в пакете их может не быть). */
export const codeRoomDefaults: AppGame = {
	qrName: '',
	earlyText: '',
	room: '',
	roomSt: '',
	sheet: 0,
	trap: false,
	trapText: '',
	trapActions: [],
	trapAny: false,
	trapWho: []
};

/** «Проверка» отсеков и предметов — как problems приложения. */
export function roomProblems(game: AppGame, err: (text: string, where: string) => void, warn: (text: string, where: string) => void) {
	const rooms = arr(game.rooms);
	const codes = arr(game.codes);
	const accounts = arr(game.accounts);
	const personal = (name: unknown) => arr(game.shared).some(v => v.personal && v.name === String(name || '').replace(/^\$/, ''));
	const opens = JSON.stringify([game.codes, game.rules, game.tasks, game.games]).includes('"type":"room"');
	const taken = new Map<string, string>();

	each('rooms', rooms, r => {
		const nm = `Отсек «${r.name || '?'}»`;
		const c = normCode(r.code);

		if (!c) {
			warn(`${nm}: нет QR — открыть и осмотреть его можно только на терминале.`, 'settings');
		} else if (taken.has(c)) {
			err(`${nm}: тот же QR, что у отсека «${taken.get(c)}».`, 'settings');
		} else {
			taken.set(c, String(r.name));
			if (codes.some(k => normCode(k.code) === c && k.room !== r.id)) {
				warn(`${nm}: его QR есть и у кода без этого отсека — код сработает при любом статусе.`, 'codes');
			}
		}
		if (r.owner && !accounts.some(a => String(a.id) === String(r.owner))) {
			err(`${nm}: хозяин — удалённый персонаж.`, 'settings');
		}
		if (roomRank(r.status) < 2 && !Object.keys(obj(r.byCh)).length && !opens) {
			warn(`${nm}: закрыт с начала, а открыть его нечем (действие «Отсек», статус по главе) — только с пульта или терминала.`, 'settings');
		}
	});
	each('codes', codes, k => {
		if (k.room && !rooms.some(r => r.id === k.room)) {
			err(`Код «${k.code || '?'}»: отсек удалён.`, 'codes');
		}
		if (k.trap && !arr(k.trapActions).length && !k.trapText) {
			warn(`Код «${k.code || '?'}»: ловушка без текста и действий.`, 'codes');
		}
	});
	each('apps', arr(game.apps), raw => {
		const a = normItem(raw);
		const nm = `Предмет «${a.name || '?'}»`;

		if (a.give && a.price.var && !personal(a.price.var)) {
			err(`${nm}: цена — «${a.price.var}» не личная переменная.`, 'settings');
		}
		if (a.gone && !(a.uses > 0)) {
			warn(`${nm}: «пропадает, когда израсходован», а число раз не задано — не пропадёт.`, 'settings');
		}
		if (a.voice && !voiceNorm(a.voice)) {
			warn(`${nm}: голосовую команду «${a.voice}» нельзя сказать (нет слов).`, 'settings');
		}
	});

	// Две команды одного персонажа — одними словами: предмет откроется не тот.
	const tools = toolsOf(game);

	each('accounts', accounts, ac => {
		const seen = new Map<string, string>();

		[
			...baseTools.map(t => ({name: t.name, voice: tools[t.id].voice})),
			...arr(game.apps)
				.filter(a => !arr(a.who).length || arr(a.who).map(String).includes(String(ac.id)))
				.map(a => ({name: String(a.name), voice: String(a.voice || '')}))
		].forEach(x => {
			const said = voiceNorm(x.voice);

			if (said && seen.has(said)) {
				warn(`Персонаж «${ac.name || '?'}»: у предметов «${seen.get(said)}» и «${x.name}» одна голосовая команда.`, 'settings');
			}
			if (said) {
				seen.set(said, x.name);
			}
		});
	});
}

/** Коды — красные листы истории (sheet: N): для «Кучи и находки» — новое название после чтения листа. Название — заметка кода (чей лист), потом подпись QR. */
export function storySheets(passages: StoryPassage[], table?: CodeTable): Array<{id: string; name: string}> {
	const codes = (table ?? readCodes(passages.find(p => p.tags.includes('sg-codes'))?.text ?? '')).codes;

	return codes.flatMap(e => {
		const d = e.where === 'phone' || e.where === 'both' ? parseObject(e.phone) : undefined;

		return d && Number(d.sheet) > 0 && d.id ? [{id: String(d.id), name: [String(d.note || d.qrName || e.label || '').trim(), e.code].filter(Boolean).join(' — ')}] : [];
	});
}
