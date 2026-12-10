// «Twine СИГНАЛЫ 2», Терминал-06: (1) отметка «шёпот» (ползунок «Тихий»; Т63-1 а, 06, 828) у своего звука, «Короткого
// сигнала», записи блока данных и записи сюжетного файла; «Образец текста» (game.textSample; Т63-2 б — app/05, П-127);
// (2) радио на телефоне (06, 829; Т64-2 — П-128): всё, что может попасть на шкалу радио, — в пакет (game.radio), только
// mp3 (есть только flac — «добавьте mp3»); движок 37 шлёт центру уровень ремонта и весь пул доступного (ключ «radio»).

import {execFileSync} from 'child_process';
import {existsSync, readFileSync} from 'fs';
import {join} from 'path';
import {TextDecoder, TextEncoder} from 'util';
import {AppGame, appBlockTag, appSettingsName, appSettingsTag, gameToStory, readSgpack, readSettings, storyToGame, StoryPassage, writeSettings} from '../signaly-app';
import {storyAppProblems} from '../signaly-app-check';
import {
	addBlockMedia,
	blockMedia,
	mediaMoreOf,
	setBlockMedia,
	soundQuiet,
	textSampleOf,
	withMediaMore,
	withSoundQuiet,
	withTextSample
} from '../signaly-app-model';
import {phoneMp3, phoneRadio, storyRadioViews} from '../signaly-app-radio';
import {headMore, withHeadMore} from '../signaly-app-story';
import {readBlockHead, writeBlockHead} from '../signaly-app-model';
import {codesPassageName, codesTag} from '../signaly-codes';
import {signalyEngineBlock, signalyEngineVersion} from '../signaly-engine';

Object.assign(globalThis, {TextEncoder, TextDecoder}); // jsdom без них

const root = join(__dirname, '../../../..');
const packFile = join(root, 'signaly/tests/.app-pack/test-net-pack.sgpack');

if (!existsSync(packFile)) {
	execFileSync('node', [join(root, 'signaly/tools/app-pack.mjs')], {stdio: 'inherit'});
}

const pack = readSgpack(new Uint8Array(readFileSync(packFile)));

function passagesOf(game: AppGame): StoryPassage[] {
	const r = gameToStory([], game, Object.keys(pack.files));

	return [
		{name: appSettingsName, tags: [appSettingsTag], text: r.settingsText},
		{name: codesPassageName, tags: [codesTag], text: r.codesText},
		...r.blocks.map(b => ({name: b.name, tags: [appBlockTag], text: b.text}))
	];
}

const radioText =
	'<<sg-radio-view "Сломанное" type broken>>\n' +
	'<<sg-radio-view "Эфир" type fixed noise "media/audio/шум.flac" noisevolume 50 noiseranges "88-95" jamsmin 2 jamsmax 3 incoming "ВХОД">>\n' +
	'<<sg-radio-view "Реверс" type reverse jam "media/audio/старая.wav|0.5|70">>\n';
const musicText =
	'<<sg-music volume 30>>\n' +
	'<<sg-folder "Дневники" section radio>>\n' +
	'<<sg-folder "Эфир" section air>>\n' +
	'<<sg-track "Перехват" "media/audio/tx.flac" to "Дневники" width 1 text "SOS">>$open is 1<</sg-track>>\n' +
	'<<sg-track "Морзе" "media/audio/mo.mp3" gain 40>><</sg-track>>\n' +
	'<<sg-folder "Эфир" section jam>>\n' +
	'<<sg-track "Треск" "media/audio/j1.mp3" width 2>><</sg-track>>\n';
const radioPassages: StoryPassage[] = [
	{name: 'Радио', tags: ['sg-radio'], text: radioText},
	{name: 'Музыка', tags: ['sg-music'], text: musicText}
];

describe('«шёпот» (Т63-1 а) и «Образец текста» (Т63-2 б)', () => {
	it('свой звук и сигнал: отмечено — quiet: true, снято — поля нет', () => {
		const x = withSoundQuiet({id: 's', ev: 'note'}, true);

		expect(x).toEqual({id: 's', ev: 'note', quiet: true});
		expect(soundQuiet(x)).toBe(true);
		expect(withSoundQuiet(x, false)).toEqual({id: 's', ev: 'note'});
		expect(soundQuiet({quiet: 'да'})).toBe(false);
	});

	it('запись блока: quiet в слове more, подпись и файл не теряются; снято — слова more нет', () => {
		const text = addBlockMedia('<<app-block "b1">>\nТекст\n', {type: 'audio', file: 'x.mp3', caption: 'Запись'});
		const m = blockMedia(text)[0];
		const on = setBlockMedia(text, m.line, withMediaMore(m, {quiet: true}));
		const m2 = blockMedia(on)[0];

		expect(on).toContain(`<<app-audio "media/app/x.mp3" "Запись" more '{"quiet":true}'>>`);
		expect(mediaMoreOf(m2)).toEqual({quiet: true});
		expect(blockMedia(setBlockMedia(on, m2.line, withMediaMore(m2, {quiet: undefined})))[0].more).toEqual([]);
	});

	it('пакет: свой звук, сигнал, запись блока и сюжетного файла с «шёпотом», textSample — туда и обратно', () => {
		const blocks = (pack.game.blocks as AppGame[]).slice();
		const story = blocks.findIndex(b => b.story);
		const withItem = blocks.findIndex(b => !b.story);

		if (story !== -1) {
			blocks[story] = {...blocks[story], audio: 'v.mp3', audioQuiet: true};
		}
		blocks[withItem] = {...blocks[withItem], items: [...(blocks[withItem].items || []), {type: 'audio', file: 'q.mp3', title: 'Шёпот', quiet: true}]};

		const game: AppGame = {
			...pack.game,
			blocks,
			textSample: 'sample.mp3',
			soundSet: [{id: 'snd1', ev: 'msg', file: 'm.mp3', chapter: 1, who: [], quiet: true}]
		};
		const built = storyToGame(passagesOf(game), []).game;

		expect(built.textSample).toBe('sample.mp3');
		expect(built.soundSet[0].quiet).toBe(true);
		expect(built.blocks[withItem].items.slice(-1)[0]).toEqual({type: 'audio', file: 'q.mp3', title: 'Шёпот', quiet: true});
		if (story !== -1) {
			expect(built.blocks[story].audioQuiet).toBe(true);
		}
	});

	it('сюжетный файл: audioQuiet — в слове more первой строки', () => {
		const head = readBlockHead('<<app-block "s1" more \'{"story":true,"audio":"v.mp3"}\'>>\nТекст')!;
		const text = writeBlockHead('<<app-block "s1">>\nТекст', withHeadMore(head, {audioQuiet: true}));

		expect(headMore(readBlockHead(text)!)).toEqual({story: true, audio: 'v.mp3', audioQuiet: true});
		expect(headMore(withHeadMore(readBlockHead(text)!, {audioQuiet: undefined}))).toEqual({story: true, audio: 'v.mp3'});
	});

	it('«Образец текста»: запись — строка, пусто — поля нет', () => {
		expect(withTextSample({}, ' a.mp3 ')).toEqual({textSample: 'a.mp3'});
		expect(withTextSample({textSample: 'a.mp3'}, '')).toEqual({});
		expect(textSampleOf({textSample: 5})).toBe('');
	});
});

describe('радио на телефоне (06, 829; П-128): game.radio в пакете', () => {
	it('виды с эфиром — по порядку окна «Радио», уровень 1, 2…; сломанное — нет', () => {
		expect(storyRadioViews(radioPassages).map(v => v.name)).toEqual(['Сломанное', 'Эфир', 'Реверс']);

		const r = phoneRadio(radioPassages).radio!;

		expect(r.views.map((v: AppGame) => [v.name, v.level, v.type])).toEqual([
			['Эфир', 1, 'fixed'],
			['Реверс', 2, 'reverse']
		]);
		expect(r.views[0]).toMatchObject({noise: 'audio/шум.mp3', noiseVolume: 50, noiseRanges: '88-95', jamsMin: 2, jamsMax: 3, incoming: 'ВХОД'});
	});

	it('передачи и помехи: id как в движке, только mp3, без условий; передача без папки радио — only', () => {
		const r = phoneRadio(radioPassages).radio!;

		expect(r.tx).toEqual([
			{id: 'Эфир/Перехват', name: 'Перехват', file: 'audio/tx.mp3', gain: 100, width: 1, text: 'SOS'},
			{id: 'Эфир/Морзе', name: 'Морзе', file: 'audio/mo.mp3', gain: 40, width: 1.5, text: '', only: true}
		]);
		expect(r.jams).toEqual([
			{id: 'jam:Эфир/Треск', view: 'Эфир', name: 'Треск', file: 'audio/j1.mp3', gain: 100, width: 2},
			{id: 'jam:Реверс/старая', view: 'Реверс', name: 'старая', file: 'audio/старая.mp3', gain: 70, width: 0.5}
		]);
		expect(JSON.stringify(r)).not.toContain('$open');
	});

	it('список файлов папки игры: есть только flac — «добавьте mp3», записи нет; mp3 рядом — берётся mp3', () => {
		const have = ['media/audio/tx.flac', 'media/audio/tx.mp3', 'media/audio/шум.flac', 'media/audio/mo.mp3', 'media/audio/j1.mp3', 'media/audio/старая.wav'];
		const r = phoneRadio(radioPassages, have);

		expect(r.radio!.tx.map((t: AppGame) => t.file)).toEqual(['audio/tx.mp3', 'audio/mo.mp3']);
		expect(r.radio!.views[0].noise).toBe('');
		expect(r.radio!.jams.map((j: AppGame) => j.id)).toEqual(['jam:Эфир/Треск']);
		expect(r.noMp3.map(x => x.want)).toEqual(['media/audio/старая.mp3', 'media/audio/шум.mp3']);
		expect(r.files).toEqual(
			expect.arrayContaining([
				{name: 'audio/tx.mp3', path: 'media/audio/tx.mp3'},
				{name: 'audio/mo.mp3', path: 'media/audio/mo.mp3'},
				{name: 'audio/j1.mp3', path: 'media/audio/j1.mp3'}
			])
		);
		expect(phoneMp3('media/a.b/x.FLAC')).toBe('media/a.b/x.mp3');
	});

	it('storyToGame: radio и файлы в пакете, предупреждения — warnings; в «Приложение» radio не пишется', () => {
		const passages = [...passagesOf(pack.game), ...radioPassages];
		const built = storyToGame(passages, [], ['media/audio/mo.mp3', 'media/audio/j1.mp3', 'media/audio/tx.flac']);

		expect(built.game.radio.tx.map((t: AppGame) => t.id)).toEqual(['Эфир/Морзе']);
		expect(built.files).toEqual(expect.arrayContaining([{name: 'audio/mo.mp3', path: 'media/audio/mo.mp3'}]));
		expect(built.warnings.length).toBe(3);
		expect(built.warnings[0]).toMatch(/добавьте mp3 «media\/audio\/tx\.mp3»/);
		expect(built.problems).toEqual([]);
		expect(writeSettings(built.game)).not.toContain('"radio"');
		expect(readSettings(writeSettings(built.game)).game.radio).toBeUndefined();
		expect(storyToGame(passagesOf(pack.game)).game.radio).toBeUndefined();
	});

	it('«Проверка»: «добавьте mp3» — предупреждение у пассажа «Музыка», только если известны файлы папки', () => {
		const passages = [...passagesOf(pack.game), ...radioPassages];
		const found = storyAppProblems(passages, undefined, ['media/audio/mo.mp3']).filter(p => /добавьте mp3/.test(p.text));

		expect(found.length).toBe(3);
		expect(found.every(p => p.level === 'warn' && p.passage === 'Музыка')).toBe(true);
		expect(storyAppProblems(passages).some(p => /добавьте mp3/.test(p.text))).toBe(false);
	});
});

describe('движок 37: уровень ремонта и пул радио для телефонов (ключ «radio»)', () => {
	it('версия и код', () => {
		const block = signalyEngineBlock();

		expect(signalyEngineVersion).toBe(37);
		expect(block).toContain("N.set('radio', v)");
		expect(block).toContain('radioMark(name)');
		expect(block).toContain('setup.signaly.radioReport = radioReport');
	});
});
