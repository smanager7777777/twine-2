// «Twine СИГНАЛЫ 2», экспресс Т19 (К9, К8; «Поля для Twine» — app/05, П-153…П-155): вещества и дозы, шкафчик, ящики, зависимости, фильтр
// цензуры и особые задания голосом. Своя реализация формата (normRes, normCabinet, normBox, normDep, normCensor, censorFind,
// normPerf, problems приложения): те же поля и умолчания. Списки слов и фразы — только в данных истории.

import type {AppGame} from './signaly-app';
import {normCode, uid, voiceNorm} from './signaly-app-model';
import {normLine} from './signaly-app-spyhack';
import {each} from './signaly-problem-at';

const obj = (x: unknown): AppGame => (x && typeof x === 'object' ? (x as AppGame) : {});
const arr = (x: unknown): AppGame[] => (Array.isArray(x) ? x : []);
const texts = (x: AppGame, keys: string[]) => Object.fromEntries(keys.map(k => [k, String(x[k] || '')]));
const flags = (x: AppGame, keys: string[]) => Object.fromEntries(keys.map(k => [k, !!x[k]]));
/** Число не меньше нуля; пусто — d. */
const num = (v: unknown, d: number) => (v === undefined || v === null || v === '' ? d : Math.max(0, Number(v) || 0));
const int = (v: unknown) => parseInt(String(v), 10) || 0;

/* ----- вещества, шкафчик, ящики (П-153) ----- */

export function normRes(raw: unknown): AppGame {
	const r = obj(raw);

	return {
		...r,
		id: r.id || uid('rs'),
		name: String(r.name || 'Вещество'),
		...texts(r, ['var', 'desc', 'voice', 'takeText', 'denyText']),
		takeActions: arr(r.takeActions),
		...flags(r, ['keep', 'any']),
		calmMin: num(r.calmMin, 0),
		denyCh: Math.max(0, int(r.denyCh)),
		denyMin: num(r.denyMin, 2)
	};
}

export function normCabinet(raw: unknown): AppGame {
	const c = obj(raw);

	return {...c, on: !!c.on, name: String(c.name || 'Шкафчик'), ...texts(c, ['code', 'res', 'var', 'medic', 'text', 'stealGame']), breakActions: arr(c.breakActions)};
}

export function normBox(raw: unknown): AppGame {
	const b = obj(raw);

	return {...b, id: b.id || uid('bx'), name: String(b.name || 'Ящик'), ...texts(b, ['code', 'text', 'res', 'var'])};
}

/* ----- зависимости (П-154) ----- */

/** «90, 60» или [90, 60] → числа больше нуля. */
export function depNums(v: unknown, def: number[]): number[] {
	const list = (Array.isArray(v) ? v : String(v ?? '').split(/[,;\s]+/)).map(Number).filter(x => x > 0);

	return list.length ? list : [...def];
}

export const depGap = [90, 60];
export const depSteps = [10, 5, 5, 5, 5, 2];

export function normDep(raw: unknown): AppGame {
	const d = obj(raw);
	const lateFrom = num(d.lateFrom, 20);

	return {
		...d,
		id: d.id || uid('dp'),
		name: String(d.name || 'Тяга'),
		acc: String(d.acc || ''),
		res: arr(d.res).map(String),
		...flags(d, ['any', 'say', 'soft', 'vib', 'cam', 'still']),
		fromCh: Math.max(1, int(d.fromCh) || 1),
		fromMin: num(d.fromMin, 120),
		gap: depNums(d.gap, depGap),
		steps: depNums(d.steps, depSteps),
		...texts(d, ['lines1', 'lines2', 'lines3', 'stillLines', 'fadeLines', 'says', 'sayTo', 'sayHint', 'glitch2', 'glitch3', 'whisper', 'stopSheet', 'lateText', 'lateText2']),
		voices: arr(d.voices).filter(Boolean),
		max: Math.max(0, int(d.max)),
		calmRead: num(d.calmRead, 0),
		sub: num(d.sub, 0),
		lateCh: d.lateCh === undefined || d.lateCh === null || d.lateCh === '' ? 3 : Math.max(0, int(d.lateCh)),
		lateFrom,
		lateTo: Math.max(lateFrom, d.lateTo === undefined || d.lateTo === null || d.lateTo === '' ? 80 : Number(d.lateTo) || 0)
	};
}

/** Фразы: строка — фраза, «текст | подпись кнопки». */
export function depLines(text: unknown): Array<{text: string; btn: string}> {
	return String(text || '')
		.split('\n')
		.map(s => {
			const i = s.lastIndexOf('|');

			return {text: (i < 0 ? s : s.slice(0, i)).trim(), btn: i < 0 ? '' : s.slice(i + 1).trim()};
		})
		.filter(x => x.text);
}

/* ----- фильтр цензуры (П-155) ----- */

export const censorTexts = ['pairs', 'keys', 'neg', 'notNeg', 'curse', 'except', 'curseText', 'alertWord', 'alertText'];

export function normCensor(raw: unknown): AppGame {
	const c = obj(raw);

	return {...c, on: !!c.on, free: !!c.free, fromCh: Math.max(1, int(c.fromCh) || 1), ...texts(c, censorTexts)};
}

const wordsOf = (s: unknown) => voiceNorm(String(s ?? '')).split(' ').filter(Boolean);
const wordList = (s: unknown) =>
	String(s || '')
		.split(/[,;\n]+/)
		.map(x => x.trim())
		.filter(Boolean);
const answersOf = (s: unknown) =>
	String(s || '')
		.split('·')
		.map(x => x.trim())
		.filter(Boolean);
const censorRows = (s: unknown) =>
	String(s || '')
		.split('\n')
		.filter(line => line.includes('|'))
		.map(line => ({t: line.slice(0, line.indexOf('|')).trim(), a: answersOf(line.slice(line.indexOf('|') + 1))}))
		.filter(x => x.t && x.a.length);

/** С какого слова начинается каждая встреча фразы part в словах w. */
const places = (w: string[], part: string[]) => (part.length ? w.map((_, i) => i).filter(i => part.every((x, k) => w[i + k] === x)) : []);

export interface CensorHit {
	/** Что сработало. */
	hit: string;
	answers: string[];
	why: 'pair' | 'key' | 'curse';
}

/** Сработает ли фильтр на сказанное: фраза подряд → слово, которое срабатывает само → ключевое рядом с негативным (через одно). */
export function censorFind(raw: AppGame, text: string): CensorHit | undefined {
	const c = normCensor(raw);
	const w = wordsOf(text);
	const cut = (a: number, b: number) => w.slice(a, b).join(' ').replace(/\[unk\]/g, '…');

	for (const r of censorRows(c.pairs)) {
		const part = wordsOf(r.t);
		const at = places(w, part)[0];

		if (at !== undefined) {
			return {hit: cut(at, at + part.length), answers: r.a, why: 'pair'};
		}
	}

	const except = wordList(c.except).map(voiceNorm);
	const curse = wordList(c.curse).map(x => ({p: voiceNorm(x), start: x.startsWith('*'), end: x.endsWith('*')})).filter(x => x.p);
	const own = answersOf(c.curseText);
	const bad = own.length
		? w.find(x => !except.includes(x) && curse.some(k => (k.start && k.end ? x.includes(k.p) : k.end ? x.startsWith(k.p) : k.start ? x.endsWith(k.p) : x === k.p)))
		: undefined;

	if (bad !== undefined) {
		return {hit: bad, answers: own, why: 'curse'};
	}

	const negative = [
		...wordList(c.notNeg).flatMap(x => places(w, wordsOf(x)).map(i => [i, i + wordsOf(x).length])),
		...wordList(c.neg).flatMap(x => places(w, wordsOf(x)).filter(i => w[i - 1] !== 'не').map(i => [i, i + wordsOf(x).length]))
	];

	for (const r of censorRows(c.keys)) {
		for (const key of wordList(r.t).map(wordsOf)) {
			for (const from of places(w, key)) {
				const to = from + key.length;
				const near = negative.find(([a, b]) => {
					const gap = a >= to ? a - to : from >= b ? from - b : -1;

					return gap === 0 || gap === 1;
				});

				if (near) {
					return {hit: cut(Math.min(near[0], from), Math.max(near[1], to)), answers: r.a, why: 'key'};
				}
			}
		}
	}
	return undefined;
}

/* ----- особые задания (П-155) и осмотр (П-154) ----- */

// visit — «побывать в отсеке» (П66): вид сохраняется, форма — отсек.
// letter — письмо: набрать или надиктовать (П72).
export const taskPerfs = ['', 'speech', 'anthem', 'debate', 'route', 'slogan', 'dark', 'visit', 'letter'];

/** Письмо: число в пределах; пусто или не число — d (numOr приложения). */
const within = (v: unknown, d: number, hi: number) => {
	const n = v === '' || v === null || v === undefined ? NaN : Number(v);

	return isFinite(n) ? Math.max(0, Math.min(hi, n)) : d;
};

export function normPerf(t: AppGame): AppGame {
	return {
		perf: taskPerfs.includes(t.perf) ? t.perf : '',
		...texts(t, ['perfText', 'perfText2', 'perfSys', 'examApp']),
		perfTail: Math.max(1, int(t.perfTail) || 5),
		perfMin: Math.max(0.1, Number(t.perfMin) || 2),
		perfStrict: Math.max(0, Math.min(100, int(t.perfStrict))),
		// Экспресс Т27 (П-170): минут на письмо, знаков (0 — без предела)
		letterMin: within(t.letterMin, 5, 120),
		letterMax: Math.round(within(t.letterMax, 600, 5000)),
		examWho: arr(t.examWho)
	};
}

export const textRows = (s: unknown) =>
	String(s || '')
		.split('\n')
		.map(x => x.trim())
		.filter(Boolean);

/** Сколько процентов слов засчитывает сказанное (game.voice.strict). */
export const voiceStrict = (game: AppGame) => Math.max(30, Math.min(100, Math.round(Number(obj(game.voice).strict)) || 70));

/* ----- «Проверка» — как problems приложения ----- */

export function needProblems(game: AppGame, err: (text: string, where: string) => void, warn: (text: string, where: string) => void) {
	const shared = arr(game.shared);
	const variable = (name: unknown) => shared.find(v => v.name === String(name || '').replace(/^\$/, ''));
	const has = (list: unknown, id: unknown) => arr(list).some(x => String(x.id) === String(id));
	const s = 'settings';

	// Экспресс Т21 (П-157): горячая линия.
	if (obj(game.line).on) {
		const line = normLine(game.line);

		if (!line.code) {
			err('Горячая линия: нет номера.', s);
		} else if (arr(game.codes).some(c => normCode(c.code) === normCode(line.code))) {
			err('Горячая линия: номер совпадает с другим кодом.', s);
		}
		if (!textRows(line.triggers).length && !(line.useCensor && obj(game.censor).on)) {
			err('Горячая линия: нет ни одного повода — дозвониться нельзя.', s);
		}
	}
	if (obj(game.censor).on) {
		const c = normCensor(game.censor);
		const lists = censorRows(c.pairs).length + censorRows(c.keys).length + wordList(c.neg).length + wordList(c.notNeg).length;

		if (!lists && !c.curse) {
			warn('Фильтр: включён, но списки пусты.', s);
		}
		[...censorRows(c.pairs), ...censorRows(c.keys), {a: answersOf(c.curseText)}].forEach(r =>
			r.a.forEach(x => {
				const f = censorFind(c, x);

				if (f) {
					err(`Фильтр: ответ «${x}» сам срабатывает («${f.hit}») — будет по кругу.`, s);
				}
			})
		);
		if (c.curse && !answersOf(c.curseText).length) {
			warn('Фильтр: у грубых слов нет ответа — они не срабатывают.', s);
		}
	}
	each('tasks', arr(game.tasks), raw => {
		const t = {...raw, ...normPerf(raw)} as AppGame;
		const nm = `Задание «${raw.title || '?'}»`;

		if (!t.perf) {
			return;
		}
		if (t.perf === 'visit') {
			if (!has(game.rooms, t.perfSys)) {
				err(`${nm}: не выбран отсек.`, 'tasks');
			}
			return;
		}
		if (t.perf === 'letter') {
			if (raw.mode !== 'each' && arr(raw.who).length !== 1) {
				warn(`${nm} (письмо): не «каждому своё» — письмо отправит только один.`, 'tasks');
			}
			return;
		}
		if (!textRows(t.perfText).length) {
			err(`${nm}: нет текста, который надо произнести.`, 'tasks');
		}
		if (t.perf === 'debate' && !textRows(t.perfText2).length) {
			err(`${nm}: нет фраз второго участника.`, 'tasks');
		}
		if (t.perf === 'route' && !textRows(t.perfSys).length) {
			warn(`${nm}: нет списка систем.`, 'tasks');
		}
		// П75, Т29: «незаметно от других телефонов» — фраза и должна быть запретной
		if (obj(game.censor).on && t.perf !== 'dark') {
			[...textRows(t.perfText), ...textRows(t.perfText2)].forEach(x => {
				const f = censorFind(game.censor, x);

				if (f) {
					warn(`${nm}: в тексте есть то, на что срабатывает фильтр у стоящих рядом: «${f.hit}».`, 'tasks');
				}
			});
		}
	});
	each('deps', arr(game.deps), raw => {
		const d = normDep(raw);
		const nm = `Зависимость «${d.name}»`;

		if (!has(game.accounts, d.acc)) {
			err(`${nm}: не выбран персонаж.`, s);
		}
		if (!d.say && !d.any && !d.res.length) {
			err(`${nm}: нечем снять — выберите вещество или «высказаться».`, s);
		}
		d.res.forEach((id: string) => !has(game.res, id) && err(`${nm}: вещество не найдено (удалено?).`, s));
		if (!depLines(d.lines1).length) {
			warn(`${nm}: нет ни одной фразы.`, s);
		}
		if (d.say && !depLines(d.says).length) {
			warn(`${nm}: нет фраз «что высказать».`, s);
		}
		[d.glitch2, d.glitch3].forEach(g => g && !has(game.glitches, g) && err(`${nm}: сбой не найден (удалён?).`, s));
	});
	each('res', arr(game.res), r => {
		if (!variable(r.var)?.personal) {
			err(`Вещество «${r.name || '?'}»: «сколько у персонажа» — нужна личная переменная${r.var ? ` («${r.var}» — не личная)` : ''}.`, s);
		}
	});
	if (obj(game.cabinet).on) {
		const c = normCabinet(game.cabinet);
		const v = variable(c.var);

		if (!c.code) {
			warn('Шкафчик: нет QR.', s);
		}
		if (!has(game.res, c.res)) {
			err('Шкафчик: не выбрано вещество.', s);
		}
		if (!v || v.personal) {
			err('Шкафчик: «сколько внутри» — нужна общая (не личная) переменная.', s);
		}
		if (!has(game.accounts, c.medic)) {
			err('Шкафчик: не выбран медик — выдать никто не сможет.', s);
		}
	}
	each('boxes', arr(game.boxes), b => !b.code && warn(`Ящик «${b.name || '?'}»: нет QR.`, s));
}

/** Звуки зависимостей — «Проверка» смотрит, есть ли файлы. */
export const needFiles = (game: AppGame): Array<{file: string; what: string}> =>
	arr(game.deps).flatMap(raw => {
		const d = normDep(raw);

		return [d.whisper, ...d.voices].filter(Boolean).map(file => ({file: String(file), what: `Зависимость «${d.name}»`}));
	});
