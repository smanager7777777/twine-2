// «Twine СИГНАЛЫ», Терминал-06 (06, 829; ответы Т64-1 а, Т64-2 — `app/05` П-128; `twine2/05`, 24): радио на телефоне.
//
// Всё, что может попасть на шкалу радио терминала, — в пакет телефона (game.radio): виды радио с эфиром (белый шум,
// сколько помех выпадает, сообщение строки), передачи раздела «Эфир» окна «Музыка» и помехи раздела «Помехи».
// Условия передач и помех считает терминал: по сети он передаёт уровень ремонта радио и весь пул доступного
// (ключ состояния центра «radio», движок — radioReport). Частот в пакете нет: телефон расставляет точки сам.
//
// Аудио радио телефона — только mp3 (П-128): у источника не mp3 берётся файл с тем же именем и «.mp3»
// (на терминале по-прежнему звучит исходный, например flac); нет — записи нет в пакете, предупреждение «добавьте mp3».
//
// Терминал-11 (06, 931): записи сюжетных файлов, выданных до игры (глава 0), в эфир не идут — ни в пакет, ни на шкалу терминала.
//
// Контракт (П43 приложения читает то же):
//   game.radio = {views: [{name, level, type, noise, noiseVolume, noiseRanges, jamsMin, jamsMax, incoming}],
//                 tx: [{id, name, file, gain, width, text, only?}], jams: [{id, view, name, file, gain, width}]}
//   id передачи — «Папка/Трек», помехи — «jam:Вид/Трек» (как id трека в движке); file — путь в media/ пакета
//   («audio/x.mp3»); level вида — его место среди видов с эфиром по порядку окна «Радио» (1, 2, 3…).

import {readMusic, syncJamFolders, MusicFolder, MusicTrack} from './signaly-music';
import {readRadios, RadioView} from './signaly-radio';
import {preFileOf} from './signaly-app-story';

/* eslint-disable @typescript-eslint/no-explicit-any */
type AppGame = Record<string, any>;

interface Passage {
	name: string;
	tags: string[];
	text: string;
}

export interface PhoneRadio {
	/** game.radio; undefined — радио с эфиром нет. */
	radio?: AppGame;
	/** Файлы пакета: имя в media/ пакета → путь в папке игры. */
	files: Array<{name: string; path: string}>;
	/** Источник не mp3, а mp3 рядом нет (только если известен список файлов папки игры). */
	noMp3: Array<{src: string; want: string; what: string}>;
	/** Терминал-11 (06, 931): передачи и помехи — записи файлов, выданных до игры: в эфир не попадают (ни терминал, ни телефоны). */
	preAir: Array<{what: string; title: string}>;
}

/** Путь mp3 для телефона: mp3 — как есть; иначе — то же имя с «.mp3». */
export const phoneMp3 = (src: string) => (/\.mp3$/i.test(src) ? src : src.replace(/\.[^./]*$/, '') + '.mp3');

/** Виды радио всех пассажей sg-radio — как движок: порядок первого появления имени, позднее описание важнее. */
export function storyRadioViews(passages: Passage[]): RadioView[] {
	const order: string[] = [];
	const byName = new Map<string, RadioView>();

	passages
		.filter(p => p.tags.includes('sg-radio'))
		.forEach(p =>
			readRadios(p.text).forEach(v => {
				if (!byName.has(v.name)) {
					order.push(v.name);
				}
				byName.set(v.name, v);
			})
		);
	return order.map(n => byName.get(n)!);
}

/** Папки каталога всех пассажей sg-music (как движок: одно дерево). */
function storyMusicFolders(passages: Passage[]): MusicFolder[] {
	const texts = passages.filter(p => p.tags.includes('sg-music')).map(p => p.text);

	return texts.length ? readMusic(texts.join('\n')).folders : [];
}

/**
 * game.radio из истории. gameFiles — файлы папки игры («media/audio/x.mp3»; список окна «Проверка» или
 * signalyListMedia): есть — у источника не mp3 проверяется, лежит ли рядом mp3; нет — считается, что лежит.
 */
export function phoneRadio(passages: Passage[], gameFiles?: string[], pre: Record<string, string> = {}): PhoneRadio {
	const views = storyRadioViews(passages);
	const air = views.filter(v => v.type !== 'broken');
	const out: PhoneRadio = {files: [], noMp3: [], preAir: []};

	if (!air.length) {
		return out;
	}

	const have = gameFiles ? new Set(gameFiles) : undefined;
	const files = new Map<string, string>();
	// Файл для телефона: имя в пакете без «media/» (как файлы блоков вне media/app/).
	const fileOf = (src: string, what: string) => {
		const s = src.trim();

		if (!s) {
			return '';
		}

		const want = phoneMp3(s);

		// Нет mp3 у источника не mp3 — предупреждение, записи нет; нет самого mp3 — как у других файлов («Проверка»: нет файла).
		if (have && !have.has(want) && !/\.mp3$/i.test(s)) {
			out.noMp3.push({src: s, want, what});
			return '';
		}

		const name = want.replace(/^media\//, '');

		files.set(name, want);
		return name;
	};
	const synced = syncJamFolders({settings: {volume: 30, spin: 0.8, auto: true}, folders: storyMusicFolders(passages)}, views).catalog.folders;
	const byName = new Map(synced.filter(f => f.section !== 'jam').map(f => [f.name, f]));
	const track = (t: MusicTrack) => ({gain: t.gain, width: t.width});
	// 06, 931: запись файла, выданного до игры, — не в эфире.
	const isPre = (src: string, what: string) => {
		const title = preFileOf(pre, src);

		if (title) {
			out.preAir.push({what, title});
		}
		return !!title;
	};
	const tx: AppGame[] = [];
	const jams: AppGame[] = [];

	synced
		.filter(f => f.section === 'air')
		.forEach(f =>
			f.tracks.forEach(t => {
				if (isPre(t.src, `передача «${f.name}/${t.name}»`)) {
					return;
				}

				const file = fileOf(t.src, `передача «${f.name}/${t.name}»`);

				if (!file) {
					return;
				}

				const home = t.to ? byName.get(t.to) : undefined;
				const x: AppGame = {id: `${f.name}/${t.name}`, name: t.name, file, ...track(t), text: t.text};

				if (!home || home.section !== 'radio') {
					x.only = true;
				}
				tx.push(x);
			})
		);
	synced
		.filter(f => f.section === 'jam' && air.some(v => v.name === f.name))
		.forEach(f =>
			f.tracks.forEach(t => {
				if (isPre(t.src, `помеха «${f.name}/${t.name}»`)) {
					return;
				}

				const file = fileOf(t.src, `помеха «${f.name}/${t.name}»`);

				if (file) {
					jams.push({id: `jam:${f.name}/${t.name}`, view: f.name, name: t.name, file, ...track(t)});
				}
			})
		);
	out.radio = {
		views: air.map((v, i) => ({
			name: v.name,
			level: i + 1,
			type: v.type,
			noise: fileOf(v.noise, `белый шум вида «${v.name}»`),
			noiseVolume: v.noiseVolume,
			noiseRanges: v.noiseRanges,
			jamsMin: v.jamsMin,
			jamsMax: v.jamsMax,
			incoming: v.incoming
		})),
		tx,
		jams
	};
	out.files = [...files].map(([name, path]) => ({name, path}));
	return out;
}

/** Текст предупреждения «добавьте mp3» (П-128). */
export const noMp3Text = (x: {src: string; want: string; what: string}) =>
	`Радио телефона: ${x.what} — только «${x.src}», добавьте mp3 «${x.want}» (в радио телефона — только mp3)`;

/** Текст ошибки «запись файла, выданного до игры» (06, 931; «Проверка»). */
export const preAirText = (x: {what: string; title: string}) =>
	`Радио: ${x.what} — запись файла «${x.title}», выданного до игры: в эфир (терминала и телефонов) она не попадёт. Уберите её из «Эфира» и «Помех».`;
