// «Twine СИГНАЛЫ 2», экспресс Т22 (К12; «Поля для Twine» — app/05, П-158…П-160): сцены — потасовка, кража, багаж, экспедиция, Рекреация,
// психотест. Своя реализация формата (normDuel, normTheft, normBag, normTrip, normRest, normPsy, problems приложения).

import type {AppGame} from './signaly-app';
import {uid} from './signaly-app-model';
import {depNums} from './signaly-app-needs';
import {each} from './signaly-problem-at';

const obj = (x: unknown): AppGame => (x && typeof x === 'object' ? (x as AppGame) : {});
const plain = (x: unknown): AppGame => (Array.isArray(x) ? {} : obj(x));
const arr = (x: unknown): AppGame[] => (Array.isArray(x) ? x : []);
const texts = (x: AppGame, keys: string[]) => Object.fromEntries(keys.map(k => [k, String(x[k] || '')]));
const int = (v: unknown) => parseInt(String(v), 10) || 0;
const empty = (v: unknown) => v === undefined || v === null || v === '';
/** Число не меньше lo; пусто или не число — d. */
const num = (v: unknown, d: number, lo: number) => (empty(v) || !isFinite(Number(v)) ? d : Math.max(lo, Number(v)));

const duelNums: Array<[string, number, number]> = [
	['pickSec', 5, 1],
	['restSec', 15, 1],
	['lives', 2, 1],
	['maxDraw', 10, 1],
	['minPick', 2, 1],
	['fallMin', 13, 0],
	['goneSec', 60, 0],
	['deadMin', 4, 0],
	['backSec', 60, 0],
	['doseLeft', 5, -1]
];

export function normDuel(raw: unknown): AppGame {
	const d = obj(raw);

	return {
		...d,
		on: !!d.on,
		scene: d.scene !== false,
		...Object.fromEntries(duelNums.map(([k, def, lo]) => [k, num(d[k], def, lo)])),
		...texts(d, ['cheat', 'goneImg', 'fallAudio', 'deadAudio', 'fallInfo', 'fallSynth', 'backColor']),
		// В3 (06, 245, 679): своя запись у каждого — {персонаж: файл}
		fallBy: plain(d.fallBy)
	};
}

/** Минуты по главам: «1, 3» — в главе 1 и дальше. */
export const theftMins: Array<[string, number[]]> = [
	['detectMin', [1, 3]],
	['falseMin', [3, 5]],
	['blockMin', [6, 10]],
	['usedMin', [10, 15]],
	['noiseMin', [0.5, 2]]
];

export function normTheft(raw: unknown): AppGame {
	const t = obj(raw);

	return {
		...t,
		on: !!t.on,
		...texts(t, ['boss', 'noTexts']),
		...Object.fromEntries(theftMins.map(([k, def]) => [k, depNums(t[k], def)])),
		moreMin: Number(t.moreMin) > 0 ? Number(t.moreMin) : 3,
		shameCh: Math.max(1, int(t.shameCh) || 2),
		except: plain(t.except)
	};
}

export function normBag(raw: unknown): AppGame {
	const b = obj(raw);

	return {
		...b,
		id: b.id || uid('bg'),
		name: String(b.name || 'Багаж'),
		...texts(b, ['code', 'owner', 'text']),
		ch: Math.max(1, int(b.ch) || 1),
		n: Math.max(0, empty(b.n) ? 4 : int(b.n)),
		items: arr(b.items).map(raw2 => {
			const x = obj(raw2);

			return {...x, id: x.id || uid('bi'), who: arr(x.who), ch: Math.max(1, int(x.ch) || 1), text: String(x.text || ''), actions: arr(x.actions)};
		})
	};
}

export function normTrip(raw: unknown): AppGame {
	const t = obj(raw);

	return {
		...t,
		id: t.id || uid('tr'),
		name: String(t.name || 'Экспедиция'),
		...texts(t, ['code', 'text', 'wrongText', 'line']),
		who: arr(t.who),
		startActions: arr(t.startActions),
		wrongActions: arr(t.wrongActions),
		doneActions: arr(t.doneActions),
		points: arr(t.points).map(raw2 => {
			const p = obj(raw2);

			return {...p, id: p.id || uid('tp'), ...texts(p, ['code', 'title', 'text']), who: arr(p.who), need: Math.max(1, int(p.need) || 1), opt: !!p.opt, actions: arr(p.actions)};
		})
	};
}

export function normRest(raw: unknown): AppGame {
	const r = obj(raw);

	return {
		...r,
		on: !!r.on,
		name: String(r.name || 'РЕКРЕАЦИЯ'),
		min: num(r.min, 10, 0.1),
		perCh: num(r.perCh, 2, 1),
		gapMin: num(r.gapMin, 60, 0),
		...texts(r, ['code', 'text', 'startText', 'earlyText', 'enoughText']),
		music: arr(r.music).map(raw2 => {
			const m = obj(raw2);

			return {...m, id: m.id || uid('rm'), ...texts(m, ['code', 'file', 'title'])};
		})
	};
}

export function normPsy(raw: unknown): AppGame {
	const t = obj(raw);

	return {
		...t,
		id: t.id || uid('ps'),
		title: String(t.title || 'Тест'),
		by: String(t.by || ''),
		who: arr(t.who),
		ch: Math.max(1, int(t.ch) || 1),
		flashSec: Number(t.flashSec) > 0 ? Number(t.flashSec) : 3,
		result: String(t.result || ''),
		doneActions: arr(t.doneActions),
		steps: arr(t.steps).map(raw2 => {
			const q = obj(raw2);
			const a = arr(q.a).slice(0, 2);

			return {
				...q,
				...texts(q, ['q', 'pic', 'flash']),
				a: [a[0], a[1]].map(raw3 => {
					const x = obj(raw3);

					return {...x, ...texts(x, ['short', 'long', 'par']), stop: !!x.stop};
				})
			};
		})
	};
}

/** «Проверка» сцен — как problems приложения. */
export function sceneProblems(game: AppGame, err: (text: string, where: string) => void, warn: (text: string, where: string) => void) {
	const s = 'settings';
	const person = (id: unknown) => arr(game.accounts).some(a => String(a.id) === String(id));
	const rest = normRest(game.rest);

	if (rest.on && (!rest.code || !rest.music.some((m: AppGame) => m.code))) {
		err('Рекреация: нужны QR помещения и хотя бы один QR музыки.', s);
	}
	each('psy', arr(game.psy).map(normPsy), t => {
		if (!person(t.by)) {
			err(`Тест «${t.title}»: не выбран ведущий.`, s);
		}
		t.steps.forEach((q: AppGame, i: number) => {
			if (!q.q || !q.a[0].short || !q.a[1].short) {
				err(`Тест «${t.title}», вопрос ${i + 1}: нужны фраза и два коротких ответа.`, s);
			}
		});
		if (!t.steps.length) {
			warn(`Тест «${t.title}»: нет вопросов.`, s);
		}
	});
	// В3 (П-169): сцена после выстрела
	const duel = normDuel(game.duel);

	if (duel.on && duel.scene) {
		if (!arr(game.blocks).some(b => String(b.id) === duel.fallInfo)) {
			warn('Потасовка: у сцены не выбран блок сведений — остальным нечего открыть.', s);
		}
		if (!arr(game.boxes).some(b => b.code && b.var && arr(game.res).some(r => r.id === b.res))) {
			warn('Потасовка: нет хранилища с QR, веществом и переменной — в сцене некуда отдавать дозы.', s);
		}
	}
	if (obj(game.theft).on && !person(obj(game.theft).boss)) {
		warn('Кражи: не выбран капитан — снять блок с нарушителя сможет только пульт.', s);
	}
	each('bags', arr(game.bags).map(normBag), b => !b.code && warn(`Багаж «${b.name}»: нет QR.`, s));
	each('trips', arr(game.trips).map(normTrip), t => {
		if (!t.code) {
			err(`Экспедиция «${t.name}»: нет QR входа.`, s);
		}
		if (!t.points.some((p: AppGame) => !p.opt)) {
			err(`Экспедиция «${t.name}»: нет обязательных точек — кончится сразу.`, s);
		}
		t.points.forEach((p: AppGame) => !p.code && err(`Экспедиция «${t.name}»: у точки «${p.title || '?'}» нет QR.`, s));
	});
}

/** Файлы сцен — «Проверка» смотрит, есть ли они. */
export function sceneFiles(game: AppGame): Array<{file: string; what: string}> {
	const d = normDuel(game.duel);
	const out: Array<{file: string; what: string}> = [];
	const add = (file: unknown, what: string) => file && out.push({file: String(file), what});

	if (d.on && d.scene) {
		[d.goneImg, d.fallAudio, d.deadAudio, ...Object.values(d.fallBy)].forEach(f => add(f, 'Потасовка, сцена'));
	}
	normRest(game.rest).music.forEach((m: AppGame) => add(m.file, `Рекреация, музыка «${m.title || m.code}»`));
	arr(game.speeches).map(normSpeech).forEach(x => x.files.forEach((f: unknown) => add(f, `Речь «${x.name}»`)));
	arr(game.psy).map(normPsy).forEach(t => t.steps.forEach((q: AppGame, i: number) => [q.pic, q.flash].forEach(f => add(f, `Тест «${t.title}», вопрос ${i + 1}`))));
	return out;
}

/** Экспресс Т23 (П-161; 06, 367, 884): речь по кускам — каждый с другого телефона. */
export function normSpeech(raw: unknown): AppGame {
	const x = obj(raw);

	return {
		...x,
		id: x.id || uid('sp'),
		name: String(x.name || 'Речь'),
		files: arr(x.files).filter(Boolean),
		sec: Number(x.sec) > 0 ? Number(x.sec) : 5,
		spread: empty(x.spread) ? 2 : Math.max(0, Number(x.spread) || 0)
	};
}

/** Сколько секунд сирена аварии звучит на телефоне (0 — всю аварию). */
export const sirenSecOf = (alarm: AppGame) => (empty(alarm.sirenSec) ? 10 : Math.max(0, Number(alarm.sirenSec) || 0));
