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
	breakGap: 5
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
	beepN: 3
};

export const waveDefaults: AppGame = {channels: 6, real: 3, trap: 1, holdSec: 3, tol: 2.5, trapSec: 6, trapGlitch: '', sound: true, music: []};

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
		beepN: Math.round(n(x.beepN, 3, 0, 20))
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
		music: (Array.isArray(x.music) ? x.music : []).filter((m: unknown) => typeof m === 'string' && m)
	};
}

/** Есть ли у кого-то из персонажей программа (функция приложения). */
export const hasModule = (game: AppGame, module: string) =>
	(Array.isArray(game.accounts) ? game.accounts : []).some((a: AppGame) => Array.isArray(a.modules) && a.modules.includes(module));
