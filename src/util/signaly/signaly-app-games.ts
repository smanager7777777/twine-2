// «Twine СИГНАЛЫ»: мини-игры, кнопки у кода и виды перехвата в формах Twine (Терминал-01, блок К0
// плана claude/21; решения app/05 П-91 (конструктор П25), П-104…П-107; главный редактор — Twine, Т44-1 а).
//
// Формат — как game.json приложения (signaly-app, src/common/logic.js): те же поля, значения по
// умолчанию и пределы, что пишет редактор приложения в Chrome после «Сохранить» (SG.normalize).
// Своя реализация: проверка signaly-t01.test.ts сверяет её с пакетом test-net-pack редактора П31.

import type {AppGame} from './signaly-app';

/* eslint-disable @typescript-eslint/no-explicit-any */

function uid(prefix: string) {
	return prefix + Math.random().toString(36).slice(2, 8);
}

/** Виды мини-игр (П25, П29; Экспресс Т27: quiz — П72, qrall — П73). */
export const gameKinds = ['voice2', 'quiz', 'slider', 'code', 'wires', 'circle', 'qr', 'qr2', 'qrall'];
/** Мини-игры на двоих и больше: участники, у каждого свой QR (SG.gameCo). */
export const gameCo = (x: AppGame | undefined) => !!x && (x.kind === 'qr2' || x.kind === 'qrall');
/** Повтор игры. */
export const gameRepeats = ['any', 'once', 'pause'];
/** Виды перехвата (П28, П-104). */
export const spyKindKeys = ['text', 'sound', 'video'];
/** Предел «за N минут» у условия «когда» (WIN_MAX приложения). */
export const winMax = 720;

const str = (v: unknown) => String(v == null ? '' : v);
const arr = (v: unknown): any[] => (Array.isArray(v) ? v : []);

/** Целое в пределах [lo, hi]; не число или меньше lo — d. */
function int(v: unknown, d: number, lo: number, hi: number) {
	const x = Number(v);

	return isFinite(x) && x >= lo ? Math.min(hi, Math.round(x)) : d;
}

/** Число (и дробное) в пределах; пусто или не число — d. */
function dec(v: unknown, d: number, lo: number, hi: number) {
	const n = v === '' || v === null || v === undefined ? NaN : Number(v);

	return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
}

/** Условия «когда» (общие переменные). */
export function normWhen(list: unknown): AppGame[] {
	return arr(list)
		.filter(w => w && w.var)
		.map(w => ({
			var: String(w.var).replace(/^\$/, ''),
			op: w.op || '>=',
			value: w.value == null ? '' : String(w.value),
			win: Math.max(0, Math.min(winMax, Number(w.win) || 0)),
			acc: typeof w.acc === 'string' ? w.acc : ''
		}));
}

/* ----- мини-игры (П25 — конструктор, П29 — камера на QR, П30 — развилки) ----- */

export function gameQr(x: AppGame | undefined) {
	return !!x && (x.kind === 'qr' || gameCo(x) || !!x.qrHold);
}

export function normBranch(input: AppGame | undefined): AppGame {
	const b: AppGame = {
		name: '',
		hint: '',
		voice: '',
		value: '',
		who: [],
		chapter: 1,
		when: [],
		otherText: '',
		okText: '',
		okActions: [],
		failText: '',
		failActions: [],
		...(input ?? {})
	};

	b.id = b.id || uid('br');
	['name', 'hint', 'voice', 'value', 'otherText', 'okText', 'failText'].forEach(k => (b[k] = str(b[k])));
	b.who = arr(b.who);
	b.chapter = Math.max(1, Number(b.chapter) || 1);
	b.when = normWhen(b.when);
	b.okActions = arr(b.okActions);
	b.failActions = arr(b.failActions);
	return b;
}

export function normFork(input: AppGame | undefined): AppGame {
	const f: AppGame = {after: 99, title: '', text: '', sec: 0, by: 'lead', watchText: '', var: '', branches: [], ...(input ?? {})};

	f.id = f.id || uid('fk');
	f.after = Math.max(1, Math.round(Number(f.after) || 99));
	f.sec = Math.max(0, Math.min(3600, Math.round(Number(f.sec) || 0)));
	f.by = f.by === 'each' ? 'each' : 'lead';
	['title', 'text', 'watchText'].forEach(k => (f[k] = String(f[k] || '')));
	f.var = String(f.var || '')
		.replace(/^\$/, '')
		.trim();
	f.branches = arr(f.branches).map(normBranch);
	return f;
}

export function normGame(input: AppGame | undefined): AppGame {
	const x: AppGame = {
		kind: 'voice2',
		name: 'Мини-игра',
		title: '',
		pairs: [],
		stages: 3,
		random: true,
		stageSec: 20,
		totalSec: 0,
		maxErr: 3,
		buttonsAfter: 0,
		repeat: 'any',
		pauseMin: 5,
		okActions: [],
		errActions: [],
		failActions: [],
		okText: '',
		failText: '',
		...(input ?? {})
	};
	const qrBy: AppGame = {};

	x.id = x.id || uid('mg');
	if (!gameKinds.includes(x.kind)) {
		x.kind = 'voice2';
	}
	// ползунок
	x.speed = int(x.speed, 25, 1, 200);
	x.band = int(x.band, 20, 4, 80);
	x.holdSec = int(x.holdSec, 5, 1, 120);
	x.silent = int(x.silent, 10, 0, 100);
	// код под таймером
	x.digits = int(x.digits, 4, 1, 12);
	x.showSec = int(x.showSec, 3, 1, 30);
	x.grow = int(x.grow, 1, 0, 4);
	// провода
	x.wires = int(x.wires, 5, 2, 8);
	x.cuts = Math.min(x.wires, int(x.cuts, 3, 1, 8));
	x.partners = arr(x.partners);
	x.failFrom = x.failFrom === 'stage' ? 'stage' : 'zero';
	// круг (Экспресс Т25; П69): у других видов этих полей нет — приложение допишет само
	if (x.kind === 'circle') {
		x.zone = dec(x.zone, 90, 10, 300);
		x.zoneCut = dec(x.zoneCut, 30, 0, 90);
		x.zoneUp = dec(x.zoneUp, 30, 0, 200);
		x.turnSec = dec(x.turnSec, 2, 0.5, 20);
		x.ease = x.ease !== false;
	}
	// камера на QR
	x.qrHold = !!x.qrHold;
	x.qrEvery = int(x.qrEvery, 2, 1, 30);
	x.qrLost = int(x.qrLost, 10, 2, 600);
	x.qrLostMax = int(x.qrLostMax, 30, 0, 3600);
	x.joinSec = int(x.joinSec, 60, 5, 600);
	x.qrList = arr(x.qrList)
		.map(q => str(q).trim())
		.filter(Boolean);
	if (x.qrBy && typeof x.qrBy === 'object') {
		Object.keys(x.qrBy).forEach(k => {
			const v = str(x.qrBy[k]).trim();

			if (v) {
				qrBy[k] = v;
			}
		});
	}
	x.qrBy = qrBy;
	x.coopOpts = int(x.coopOpts, 2, 2, 4);
	x.qrTime = x.qrTime === 'run' ? 'run' : 'stop';
	// камеры вместе (Экспресс Т27; П73): цвет группы; у других видов поля нет — приложение допишет само
	x.crewColor = /^#[0-9a-f]{6}$/i.test(String(x.crewColor || '')) ? x.crewColor : '';
	if (x.kind !== 'qrall' && !x.crewColor) {
		delete x.crewColor;
	}
	// развилки и наблюдение
	x.watch = !!x.watch;
	x.forks = arr(x.forks).map(normFork);
	x.name = String(x.name || 'Мини-игра');
	x.title = String(x.title || '');
	// no2, no3 — ещё неверные ответы вида «вопрос и четыре варианта» (П72)
	x.pairs = arr(x.pairs).map(p => ({
		q: String(p?.q || ''),
		ok: String(p?.ok || ''),
		no: String(p?.no || ''),
		...(x.kind === 'quiz' || p?.no2 || p?.no3 ? {no2: String(p?.no2 || ''), no3: String(p?.no3 || '')} : {})
	}));
	x.stages = int(x.stages, 3, 1, 50);
	x.random = x.random !== false;
	x.stageSec = int(x.stageSec, 20, 0, 3600);
	x.totalSec = int(x.totalSec, 0, 0, 36000);
	x.maxErr = int(x.maxErr, 3, x.kind === 'circle' ? 0 : 1, 50);
	x.buttonsAfter = int(x.buttonsAfter, 0, 0, 3600);
	if (!gameRepeats.includes(x.repeat)) {
		x.repeat = 'any';
	}
	x.pauseMin = int(x.pauseMin, 5, 0, 1440);
	['okActions', 'errActions', 'failActions'].forEach(k => (x[k] = arr(x[k])));
	x.okText = String(x.okText || '');
	x.failText = String(x.failText || '');
	return x;
}

/** «+ Добавить» окна «Мини-игры» — как у редактора приложения. */
export const newGame = () => normGame({name: 'Два выбора', title: 'ВЫБЕРИТЕ ВЕРНОЕ', pairs: [{q: '', ok: '', no: ''}]});
export const newFork = () => normFork({after: 99, branches: [{name: 'ИСХОД 1'}, {name: 'ИСХОД 2'}]});
export const newBranch = () => normBranch({});

/* ----- кнопки у кода (П31, П-107) ----- */

export function normBtnStep(input: AppGame | undefined): AppGame {
	const x: AppGame = {
		who: [],
		chapter: 1,
		when: [],
		afterMin: 0,
		game: '',
		level: 1,
		text: '',
		opens: [],
		actions: [],
		doneText: '',
		notify: '',
		...(input ?? {})
	};

	x.id = x.id || uid('bs');
	x.who = arr(x.who);
	x.chapter = Math.max(1, Number(x.chapter) || 1);
	x.when = normWhen(x.when);
	x.afterMin = Math.max(0, Math.min(1440, Math.round((Number(x.afterMin) || 0) * 100) / 100));
	x.game = String(x.game || '');
	x.level = Math.max(1, Math.min(3, Number(x.level) || 1));
	['text', 'doneText', 'notify'].forEach(k => (x[k] = str(x[k])));
	x.opens = arr(x.opens);
	x.actions = arr(x.actions);
	return x;
}

export function normBtn(input: AppGame | undefined): AppGame {
	const b: AppGame = {label: '', steps: [], ...(input ?? {})};

	b.id = b.id || uid('bt');
	b.label = String(b.label || '');
	b.steps = arr(b.steps).map(normBtnStep);
	if (!b.steps.length) {
		b.steps.push(normBtnStep({}));
	}
	return b;
}

export const newBtn = () => normBtn({});
export const newBtnStep = () => normBtnStep({});

/* ----- виды перехвата у персонажа (П28, П-104) ----- */

/**
 * Виды перехвата шпиона: с какой главы (0 — закрыт). Нет в персонаже — как у старого пакета:
 * из общих настроек шпионажа (что слышит шпион, видео — у videoWho), как SG.normSpyKinds.
 */
export function spyKindsOf(account: AppGame, spy: AppGame | undefined): Record<string, number> {
	const sp: AppGame = spy && typeof spy === 'object' ? spy : {};
	const k = account.spyKinds;
	const base: AppGame =
		k && typeof k === 'object'
			? k
			: {
					text: sp.sound !== 'sound' ? 1 : 0,
					sound: sp.sound !== 'text' ? 1 : 0,
					video: sp.video && (!sp.videoWho || sp.videoWho === account.id) ? 1 : 0
			  };
	const out: Record<string, number> = {};

	spyKindKeys.forEach(key => {
		const v = Math.round(Number(base[key]) || 0);

		out[key] = v > 0 ? Math.min(99, v) : 0;
	});
	return out;
}

/** Ещё коды прослушки цели (своё сочетание видов): пустые коды не пишутся (как normSpyKinds). */
export function normSpyCodes(list: unknown): AppGame[] {
	return arr(list)
		.filter(c => c && str(c.code).trim())
		.map(c => ({code: str(c.code).trim(), text: !!c.text, sound: !!c.sound, video: !!c.video, comment: String(c.comment || '')}));
}
