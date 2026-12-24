// «Twine СИГНАЛЫ», Терминал-03 (остаток К0-б плана claude/21; ответы Т49-1 а, Т46-37 а): общие настройки
// шпионажа (game.spy — программа «Перехват»), взлома (game.hack — «Взлом (чтение экрана)») и шкалы
// «ловля волны» (game.wave) — в формах Twine. Значения по умолчанию и пределы — как у SG.normalize
// приложения (signaly-app, П25–П28; своя реализация формата game.json, код приложения не копируется).
// В истории эти поля живут в пассаже «Приложение» (<<app-general>>), поэтому через неё проходят без потерь;
// форма показывает значения с умолчаниями, а пишет только то, что поменяли.

import type {AppGame} from './signaly-app';

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Как выбирается цель (у взлома нет «подменного»). */
export const spyModes = ['code', 'list', 'random', 'fake', 'wave'] as const;
export const hackModes = spyModes.filter(m => m !== 'fake');
/** Глитчи у жертвы прослушки. */
export const spyFxKinds = ['bits', 'typo', 'vibe', 'ripple', 'glitch'] as const;
/** Полоса у жертвы взлома. */
export const hackLooks = ['noise', 'glitch', 'tint', 'mono'] as const;
/** Итог защиты от взлома. */
export const hackResults = ['blockbeep', 'block', 'beep', 'off'] as const;
/** Ползунок упал до нуля. */
export const sliderZeros = ['cut', 'glitch', 'expose'] as const;

export const spyDefaults: AppGame = {
	name: 'ПЕРЕХВАТ',
	mode: 'wave',
	list: [],
	maxMin: 3,
	coolMin: 5,
	cutCoolMin: 1,
	heatActions: [],
	partial: true,
	sound: 'text',
	soundDelay: 2,
	video: false,
	videoCam: 'front',
	videoWho: '',
	slider: false,
	sliderSide: 'right',
	sliderSpeed: 15,
	sliderBand: 30,
	sliderSilent: 5,
	sliderZero: 'cut',
	sliderHoldMin: 5,
	sliderHoldMax: 15,
	fail: true,
	failA: 10,
	failPA: 5,
	failB: 60,
	failPB: 40,
	failEvery: 5,
	failNoise: 3,
	failCoolMin: 1,
	glitch: true,
	glitchFrom: 15,
	glitchGrow: 5,
	glitchMax: 40,
	bitsOnMin: 2,
	bitsOnMax: 8,
	checkCode: '',
	checkSettings: true,
	breakCode: '',
	breakShakes: 3,
	breakGap: 5,
	// Экспресс Т21 (П-156): подмена — в одном сеансе из N с главы.
	fakeEvery: 0,
	fakeCh: 2
};

export const hackDefaults: AppGame = {
	name: 'ВЗЛОМ',
	mode: 'wave',
	list: [],
	maxMin: 5,
	coolMin: 5,
	okActions: [],
	strip: 2,
	spyMono: true,
	look: 'noise',
	power: 5,
	powerGrow: 8,
	from: 30,
	to: 90,
	bits: true,
	bitsGrow: 3,
	bitsMax: 30,
	bitsOnMin: 2,
	bitsOnMax: 8,
	typo: false,
	shakes: 3,
	gap: 5,
	defendCode: '',
	result: 'blockbeep',
	blockMin: 1,
	beepN: 3,
	// Экспресс Т21 (П-156): когда проявится полоса у жертвы, писк, очередь прерываний, заслонка.
	stripFrom: 180,
	stripTo: 300,
	beepSec: 1,
	turn: true,
	fwSec: 20
};

export const waveDefaults: AppGame = {channels: 6, real: 3, trap: 1, holdSec: 3, tol: 2.5, trapSec: 6, trapGlitch: '', sound: true, music: [], musicCh: {}};

const obj = (x: unknown): AppGame => (x && typeof x === 'object' && !Array.isArray(x) ? (x as AppGame) : {});
/** Число в пределах; не число или меньше нижнего — значение по умолчанию (как n() у SG.normalize). */
const n = (v: unknown, d: number, lo: number, hi: number) => {
	const x = Number(v); // как +v у приложения: '' и null — 0, undefined — не число

	return isFinite(x) && x >= lo ? Math.min(hi, x) : d;
};
const pick = <T extends string>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);
const strs = (v: unknown) => (Array.isArray(v) ? v.map(String) : []);
const acts = (v: unknown) => (Array.isArray(v) ? v : []);

/** Общие настройки шпионажа со всеми полями. */
export function normSpy(raw: unknown): AppGame {
	const x: AppGame = {...spyDefaults, ...obj(raw)};
	const dv = Number(obj(raw).dv) || (raw ? 0 : 2);
	const failA = n(x.failA, 10, 0, 3600);
	const holdMin = n(x.sliderHoldMin, 5, 0, 120);
	const bitsOnMin = n(x.bitsOnMin, 2, 0.5, 120);
	const glitchGrow = n(x.glitchGrow, 5, 0, 1000);
	// Старый пакет без списка глитчей: «глитч» включён — буквы → 0 и 1 с силы 1.
	const fxRaw = Array.isArray(x.fx) ? x.fx : x.glitch !== false ? [{kind: 'bits', power: 1, grow: glitchGrow}] : [];
	const fx = fxRaw
		.filter((f: AppGame) => f && spyFxKinds.includes(f.kind))
		.map((f: AppGame) => ({kind: f.kind, power: n(f.power, 1, 0, 100), grow: n(f.grow, 5, 0, 1000), glitch: String(f.glitch || '')}));
	let mode = pick(x.mode, spyModes, 'wave');

	if (dv < 2 && mode === 'code') {
		mode = 'wave';
	}
	return {
		...x,
		name: String(x.name || 'ПЕРЕХВАТ'),
		mode,
		dv: 2,
		list: strs(x.list),
		maxMin: n(x.maxMin, 3, 0, 120),
		coolMin: n(x.coolMin, 5, 0, 120),
		cutCoolMin: n(x.cutCoolMin, 1, 0, 120),
		heatActions: acts(x.heatActions),
		partial: x.partial !== false,
		sound: pick(x.sound, ['text', 'sound', 'both'], 'text'),
		soundDelay: n(x.soundDelay, 2, 1, 60),
		video: !!x.video,
		videoCam: x.videoCam === 'back' ? 'back' : 'front',
		videoWho: typeof x.videoWho === 'string' ? x.videoWho : '',
		slider: !!x.slider,
		sliderSide: x.sliderSide === 'left' ? 'left' : 'right',
		sliderSpeed: n(x.sliderSpeed, 15, 1, 200),
		sliderBand: n(x.sliderBand, 30, 4, 80),
		sliderSilent: n(x.sliderSilent, 5, 0, 100),
		sliderZero: pick(x.sliderZero, sliderZeros, 'cut'),
		fakeEvery: Math.round(n(x.fakeEvery, 0, 0, 100)),
		fakeCh: Math.round(n(x.fakeCh, 2, 1, 20)),
		sliderHoldMin: holdMin,
		sliderHoldMax: Math.max(holdMin, n(x.sliderHoldMax, 15, 0, 120)),
		fail: x.fail !== false,
		failA,
		failPA: n(x.failPA, 5, 0, 100),
		failB: Math.max(failA, n(x.failB, 60, 0, 3600)),
		failPB: n(x.failPB, 40, 0, 100),
		failEvery: n(x.failEvery, 5, 1, 600),
		failNoise: n(x.failNoise, 3, 0, 60),
		failCoolMin: n(x.failCoolMin, 1, 0, 120),
		fx,
		glitch: fx.length > 0,
		glitchFrom: n(x.glitchFrom, 15, 0, 3600),
		glitchGrow,
		glitchMax: n(x.glitchMax, 40, 0, 100),
		bitsOnMin,
		bitsOnMax: Math.max(bitsOnMin, n(x.bitsOnMax, 8, 0.5, 120)),
		checkCode: String(x.checkCode || '').trim(),
		checkSettings: x.checkSettings !== false,
		breakCode: String(x.breakCode || '').trim(),
		breakShakes: Math.round(n(x.breakShakes, 3, 0, 10)),
		breakGap: n(x.breakGap, 5, 1, 60)
	};
}

/** Общие настройки взлома со всеми полями (dv — версия значений по умолчанию, как у приложения). */
export function normHack(raw: unknown): AppGame {
	const r = obj(raw);
	const dv = raw ? Number(r.dv) || 0 : 3;
	const x: AppGame = {...hackDefaults, ...r};

	if (raw && dv < 2) {
		// Прежние значения по умолчанию (до П27) — новыми; значения, которые меняли, не трогаются.
		if (Number(x.power) === 30) {
			x.power = 5;
		}
		if (Number(x.powerGrow) === 10) {
			x.powerGrow = 8;
		}
		if (Number(x.from) === 5 && Number(x.to) === 20) {
			x.from = 30;
			x.to = 90;
		}
		if (Number(x.bitsGrow) === 5) {
			x.bitsGrow = 3;
		}
	}
	if (dv < 3 && Number(x.maxMin) === 3) {
		x.maxMin = 5;
	}

	const from = n(x.from, 30, 0, 3600);
	const bitsOnMin = n(x.bitsOnMin, 2, 0.5, 120);

	return {
		...x,
		dv: 3,
		name: String(x.name || 'ВЗЛОМ'),
		mode: pick(x.mode, hackModes, 'wave'),
		list: strs(x.list),
		maxMin: n(x.maxMin, 5, 0, 120),
		coolMin: n(x.coolMin, 5, 0, 120),
		okActions: acts(x.okActions),
		strip: n(x.strip, 2, 1, 10),
		spyMono: x.spyMono !== false,
		look: pick(x.look, hackLooks, 'noise'),
		power: n(x.power, 5, 0, 100),
		powerGrow: n(x.powerGrow, 8, 0, 1000),
		from,
		to: Math.max(from, n(x.to, 90, 0, 3600)),
		bits: x.bits !== false,
		bitsGrow: n(x.bitsGrow, 3, 0, 1000),
		bitsMax: n(x.bitsMax, 30, 0, 100),
		typo: !!x.typo,
		bitsOnMin,
		bitsOnMax: Math.max(bitsOnMin, n(x.bitsOnMax, 8, 0.5, 120)),
		shakes: Math.round(n(x.shakes, 3, 0, 10)),
		gap: n(x.gap, 5, 1, 60),
		defendCode: String(x.defendCode || '').trim(),
		result: pick(x.result, hackResults, 'blockbeep'),
		blockMin: n(x.blockMin, 1, 0, 120),
		beepN: Math.round(n(x.beepN, 3, 0, 20)),
		stripFrom: n(x.stripFrom, 180, 0, 3600),
		stripTo: Math.max(n(x.stripFrom, 180, 0, 3600), n(x.stripTo, 300, 0, 3600)),
		beepSec: n(x.beepSec, 1, 0.5, 10),
		turn: x.turn !== false,
		fwSec: n(x.fwSec, 20, 1, 300)
	};
}

/** Шкала «ловля волны» со всеми полями. */
export function normWave(raw: unknown): AppGame {
	const x: AppGame = {...waveDefaults, ...obj(raw)};
	const channels = Math.round(n(x.channels, 6, 1, 20));
	const real = Math.round(n(x.real, 3, 0, channels));

	return {
		...x,
		channels,
		real,
		trap: Math.round(n(x.trap, 1, 0, channels - real)),
		holdSec: n(x.holdSec, 3, 0, 60),
		tol: n(x.tol, 2.5, 0.5, 20),
		trapSec: n(x.trapSec, 6, 1, 120),
		trapGlitch: String(x.trapGlitch || ''),
		sound: x.sound !== false,
		musicCh: x.musicCh && typeof x.musicCh === 'object' ? x.musicCh : {},
		music: (Array.isArray(x.music) ? x.music : []).filter((m: unknown) => typeof m === 'string' && m)
	};
}

/**
 * В2 (= SG.moduleOwners приложения): функция бывает не в списке персонажа, а выдаётся по ходу игры — действием «Функция» (код,
 * правило, задание). any — есть ли она в игре вообще; who — у кого (у «себе» — по «кому» самого кода или задания; неясно — не указан).
 */
export function moduleOwners(game: AppGame, module: string): {any: boolean; who: string[]} {
	const accounts: AppGame[] = Array.isArray(game.accounts) ? game.accounts : [];
	const who = new Set<string>();
	let any = false;
	const walk = (x: any, list: string[]): void => {
		if (!x || typeof x !== 'object') {
			return;
		}
		if (Array.isArray(x)) {
			x.forEach(y => walk(y, list));
			return;
		}
		if (x.type === 'module' && x.module === module && (x.on || 'on') === 'on') {
			const self = x.to === undefined || x.to === null || x.to === 'self';
			const to: string[] =
				Array.isArray(x.accs) && x.accs.length ? x.accs : Array.isArray(x.to) ? (x.to.length ? x.to : accounts.map(a => String(a.id))) : self ? list : [];

			any = true;
			to.forEach(id => who.add(String(id)));
			return;
		}

		const next = Array.isArray(x.who) && x.who.length ? x.who.map(String) : list;

		Object.values(x).forEach(y => walk(y, next));
	};

	accounts.forEach(a => {
		if (Array.isArray(a.modules) && a.modules.includes(module)) {
			any = true;
			who.add(String(a.id));
		}
	});
	['codes', 'rules', 'tasks', 'apps', 'games', 'votes', 'rooms', 'blocks', 'psy', 'trips', 'bags', 'res', 'chapters', 'line', 'cabinet'].forEach(k => walk(game[k], []));
	return {any, who: [...who]};
}

/** Есть ли программа в игре (у временного инструмента — обе). */
export const hasModule = (game: AppGame, module: string) => !!game.temp?.on || moduleOwners(game, module).any;

/** Экспресс Т21 (П-156; 06, 403, 513, 894): временный инструмент перехвата — game.temp. */
export function normTemp(raw: unknown): AppGame {
	const t = raw && typeof raw === 'object' ? (raw as AppGame) : {};
	const num = (v: unknown, d: number, lo: number) => (v === undefined || v === null || v === '' || !isFinite(Number(v)) ? d : Math.max(lo, Number(v)));

	return {
		...t,
		on: !!t.on,
		name: String(t.name || 'НЕИЗВЕСТНОЕ УСТРОЙСТВО'),
		ch: Math.max(1, parseInt(t.ch, 10) || 2),
		who: Array.isArray(t.who) ? t.who : [],
		kindMin: num(t.kindMin, 60, 1),
		real: Math.round(num(t.real, 5, 1)),
		noise: Math.round(num(t.noise, 1, 0)),
		except: t.except && typeof t.except === 'object' && !Array.isArray(t.except) ? t.except : {},
		noticeMin: num(t.noticeMin, 10, 0),
		noticeText: String(t.noticeText || '')
	};
}

/** Экспресс Т21 (П-157; 06, 879, 896, 914): горячая линия — game.line. */
export function normLine(raw: unknown): AppGame {
	const x = raw && typeof raw === 'object' ? (raw as AppGame) : {};

	return {
		...x,
		on: !!x.on,
		ch: Math.max(1, parseInt(x.ch, 10) || 2),
		secs: Math.max(5, Number(x.secs) || 60),
		...Object.fromEntries(['code', 'title', 'ask', 'triggers', 'okText', 'noText', 'denyText'].map(k => [k, String(x[k] || '')])),
		useCensor: x.useCensor !== false,
		denyWho: Array.isArray(x.denyWho) ? x.denyWho : [],
		okActions: Array.isArray(x.okActions) ? x.okActions : []
	};
}

/** Экспресс Т21 (П-157; 06, 432, 680, 880): чужие записи на радио телефона — game.air. */
export function normAir(raw: unknown): AppGame {
	const a = raw && typeof raw === 'object' ? (raw as AppGame) : {};

	return {...a, on: !!a.on, ch: Math.max(1, parseInt(a.ch, 10) || 2), n: Math.max(1, parseInt(a.n, 10) || 3), sec: Math.max(1, Number(a.sec) || 15)};
}
