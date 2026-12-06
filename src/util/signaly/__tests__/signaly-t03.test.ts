// «Twine СИГНАЛЫ», Терминал-03: поля П35 (текст повтора, записи голосового напоминания у главы), остаток К0-б
// (общие настройки шпионажа, взлома и шкалы «ловля волны» и их проверка), мелкие ответы Т49-2…Т49-5.
// Пакет — test-net-pack.sgpack из последнего релиза signaly-app (ответ Ф-13 б; signaly/tools/app-pack.mjs):
// проверки по нему не зависят от его содержания — только «туда и обратно без потерь». Строки проверки
// сверены с SG.problems приложения build-113 скриптом вне репозитория (twine2/00, раздел 5).

import {execFileSync} from 'child_process';
import {existsSync, readFileSync} from 'fs';
import {join} from 'path';
import {TextDecoder, TextEncoder} from 'util';
import {
	AppGame,
	appBlockTag,
	appSettingsName,
	appSettingsTag,
	diffGames,
	gameToStory,
	readSettings,
	readSgpack,
	storyToGame,
	StoryPassage
} from '../signaly-app';
import {appProblems} from '../signaly-app-check';
import {appRefs, readBlockHead, storyDelayFixes} from '../signaly-app-model';
import {hackDefaults, normHack, normSpy, normWave, spyDefaults} from '../signaly-app-spyhack';
import {
	chapterPick,
	chapterVoices,
	headMore,
	mTwin,
	normStorySettings,
	remindVoices,
	spreadVoices,
	storyToggle
} from '../signaly-app-story';
import {codesPassageName, codesTag, readCodes} from '../signaly-codes';

Object.assign(globalThis, {TextEncoder, TextDecoder}); // jsdom без них

const root = join(__dirname, '../../../..');
const packFile = join(root, 'signaly/tests/.app-pack/test-net-pack.sgpack');

if (!existsSync(packFile)) {
	execFileSync('node', [join(root, 'signaly/tools/app-pack.mjs')], {stdio: 'inherit'});
}

const pack = readSgpack(new Uint8Array(readFileSync(packFile)));
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x));

function apply(passages: StoryPassage[], game: AppGame, files: string[]) {
	const r = gameToStory(passages, game, files);
	let out = passages.filter(p => !r.removeBlocks.includes(p.name));
	const put = (name: string, tags: string[], text: string) => {
		const at = out.findIndex(p => p.name === name);

		out = at === -1 ? [...out, {name, tags, text}] : out.map((p, i) => (i === at ? {...p, text} : p));
	};

	put(appSettingsName, [appSettingsTag], r.settingsText);
	put(codesPassageName, [codesTag], r.codesText);
	r.blocks.forEach(b => put(b.name, [appBlockTag], b.text));
	if (r.initText !== undefined) {
		put('StoryInit', [], r.initText);
	}
	return {passages: out, result: r};
}

/** Небольшая игра: у одного персонажа «Перехват» и «Взлом», две главы. */
function tiny(): AppGame {
	return {
		chapters: [{id: 'c1', name: 'Глава 1'}, {id: 'c2', name: 'Глава 2', code: '55555'}],
		accounts: [
			{id: 'a1', name: 'Шпион', login: '111', modules: ['chat', 'spy', 'hack'], spyKinds: {text: 1, sound: 0, video: 0}},
			{id: 'a2', name: 'Цель', login: '222', modules: ['chat']}
		],
		codes: [{id: 'k1', code: '7777', actions: []}],
		blocks: [],
		rules: []
	};
}

const lines = (g: AppGame, files?: Set<string>) => appProblems(g, files).map(p => `${p.level}: ${p.text}`);

describe('пакет приложения из последнего релиза', () => {
	it('в пакете — поля П35 и общие настройки шпионажа, взлома и шкалы', () => {
		expect(typeof pack.game.story.remindEveryText).toBe('string');
		expect(pack.game.chapters.some((c: AppGame) => chapterVoices(c).length > 0)).toBe(true);
		['spy', 'hack', 'wave'].forEach(k => expect([k, typeof pack.game[k]]).toEqual([k, 'object']));
	});

	it('туда и обратно: текст повтора, записи глав, шпионаж, взлом и шкала — без отличий', () => {
		const {passages, result} = apply([], pack.game, Object.keys(pack.files));
		const built = storyToGame(passages, result.files.map(f => f.path)).game;
		const nums: AppGame = {
			...pack.game,
			accounts: pack.game.accounts.map((a: AppGame) => ({...a, num: built.accounts.find((b: AppGame) => b.id === a.id).num}))
		};

		expect(diffGames(built, nums).filter(d => ['Общие настройки', 'Главы'].includes(d.section))).toEqual([]);
		expect(built.story.remindEveryText).toBe(pack.game.story.remindEveryText);
		pack.game.chapters.forEach((c: AppGame, i: number) => {
			expect([i, chapterVoices(built.chapters[i]), chapterPick(built.chapters[i])]).toEqual([i, chapterVoices(c), chapterPick(c)]);
		});
		expect(normSpy(built.spy)).toEqual(normSpy(pack.game.spy));
		expect(normHack(built.hack)).toEqual(normHack(pack.game.hack));
		expect(normWave(built.wave)).toEqual(normWave(pack.game.wave));
	});

	it('нормализация не меняет уже заданные значения пакета', () => {
		(['spy', 'hack', 'wave'] as const).forEach(k => {
			const raw = pack.game[k];
			const n = {spy: normSpy, hack: normHack, wave: normWave}[k](copy(raw));

			Object.keys(raw)
				.filter(f => typeof raw[f] !== 'object')
				.forEach(f => expect([k, f, n[f]]).toEqual([k, f, raw[f]]));
		});
	});
});

describe('сюжетные файлы: текст повтора и записи голосового напоминания у главы', () => {
	it('текст повтора — пустой по умолчанию, пишется как есть', () => {
		expect(normStorySettings({}).remindEveryText).toBe('');
		expect(normStorySettings({remindEveryText: 'Файл ждёт'}).remindEveryText).toBe('Файл ждёт');

		const g = tiny();

		g.story = {remindEveryText: 'Файл ждёт'};

		const {passages} = apply([], g, []);

		expect(readSettings(passages.find(p => p.name === appSettingsName)!.text).game.story.remindEveryText).toBe('Файл ждёт');
	});

	it('записи главы: без пустых и повторов, первая — remind2Mp3; порядок — «как у игры» по умолчанию', () => {
		expect(chapterVoices({remind2Mp3: ' a.mp3 ', remind2More: ['b.mp3', 'a.mp3', '', 'b.mp3']})).toEqual(['a.mp3', 'b.mp3']);
		expect(chapterVoices({})).toEqual([]);
		expect(chapterPick({})).toBe('');
		expect(chapterPick({remind2Pick: 'random'})).toBe('random');
		expect(chapterPick({remind2Pick: 'x'})).toBe('');
		expect(remindVoices({remind2Mp3: 'a.mp3', remind2More: ['a.mp3', 'b.mp3']})).toEqual(['a.mp3', 'b.mp3']);
	});

	it('«Раздать главам»: главы без своих записей получают общие, общие очищаются, свои не трогаются', () => {
		const g = tiny();

		g.story = {remind2Mp3: 'x.mp3', remind2More: ['y.mp3'], remind2Pick: 'random'};
		g.chapters[1] = {...g.chapters[1], remind2Mp3: 'own.mp3'};

		const s = spreadVoices(g);

		expect(chapterVoices(s.chapters[0])).toEqual(['x.mp3', 'y.mp3']);
		expect(chapterVoices(s.chapters[1])).toEqual(['own.mp3']);
		expect(remindVoices(s.story)).toEqual([]);
		expect(s.story.remind2Pick).toBe('random');
	});

	it('проверка: нет файла записи главы — ошибка; общие записи — подсказка', () => {
		const g = tiny();

		g.chapters[1] = {...g.chapters[1], remind2Mp3: 'ok.mp3', remind2More: ['nope.mp3']};
		expect(lines(g, new Set(['ok.mp3'])).filter(t => t.includes('голосовое'))).toEqual([
			'error: Глава «Глава 2», голосовое напоминание (запись 2): нет файла nope.mp3'
		]);
		g.story = {remind2Mp3: 'ok.mp3'};
		expect(lines(g, new Set(['ok.mp3'])).filter(t => t.includes('общие записи'))).toEqual([
			'warn: Сюжетные файлы: общие записи голосового напоминания — голос звучит только из записей главы; «Раздать главам» во вкладке «Сюжетные файлы»'
		]);
	});
});

describe('шпионаж, взлом, шкала: значения по умолчанию и пределы (как SG.normalize)', () => {
	it('пустые настройки — значения по умолчанию приложения', () => {
		const sp = normSpy(undefined);

		Object.keys(spyDefaults)
			.filter(k => k !== 'glitch')
			.forEach(k => expect([k, sp[k]]).toEqual([k, spyDefaults[k]]));
		// Старый пакет без списка глитчей: «глитч» включён — буквы → 0 и 1.
		expect(sp.fx).toEqual([{kind: 'bits', power: 1, grow: 5, glitch: ''}]);
		Object.keys(hackDefaults).forEach(k => expect([k, normHack(undefined)[k]]).toEqual([k, hackDefaults[k]]));
		expect(normWave(undefined)).toMatchObject({channels: 6, real: 3, trap: 1, holdSec: 3, tol: 2.5, trapSec: 6, sound: true, music: []});
	});

	it('пределы и связки: failB ≥ failA, «до» ≥ «от», ловушки — не больше свободных каналов', () => {
		const sp = normSpy({failA: 100, failB: 5, sliderHoldMin: 20, sliderHoldMax: 3, bitsOnMin: 0.1, sliderZero: 'x', fx: [{kind: 'zzz'}, {kind: 'vibe', power: 500}]});

		expect([sp.failB, sp.sliderHoldMax, sp.bitsOnMin, sp.sliderZero]).toEqual([100, 20, 2, 'cut']);
		expect(sp.fx).toEqual([{kind: 'vibe', power: 100, grow: 5, glitch: ''}]);
		expect(normHack({dv: 3, from: 50, to: 1, strip: 0, look: 'q', result: 'q'})).toMatchObject({to: 50, strip: 2, look: 'noise', result: 'blockbeep'});
		expect(normWave({channels: 30, real: 50, trap: 9})).toMatchObject({channels: 20, real: 20, trap: 0});
	});

	it('старый пакет: прежние значения по умолчанию взлома — новыми; «по коду» у шпионажа до dv 2 — «ловля волны»', () => {
		expect(normHack({power: 30, powerGrow: 10, from: 5, to: 20, bitsGrow: 5, maxMin: 3})).toMatchObject({power: 5, powerGrow: 8, from: 30, to: 90, bitsGrow: 3, maxMin: 5});
		expect(normHack({dv: 3, maxMin: 3}).maxMin).toBe(3);
		expect(normSpy({mode: 'code'}).mode).toBe('wave');
		expect(normSpy({mode: 'code', dv: 2}).mode).toBe('code');
	});

	it('проверка — те же строки, что SG.problems приложения', () => {
		const g = tiny();

		expect(lines(g).filter(t => /Шпионаж|Взлом|Шкала/.test(t))).toEqual([]);
		g.spy = {breakCode: '', breakShakes: 0, checkCode: '', checkSettings: false, mode: 'code', dv: 2};
		g.hack = {shakes: 0, defendCode: ''};
		g.wave = {real: 0, music: ['m.mp3']};
		expect(lines(g, new Set()).filter(t => /Шпионаж|Взлом|Шкала/.test(t))).toEqual([
			'warn: Взлом: жертва не может защититься (нет ни встряхиваний, ни кода)',
			'error: Взлом: на шкале нет настоящих каналов',
			'warn: Шпионаж: режим «по коду», но ни у одного персонажа нет кода прослушки — слушать некого',
			'warn: Шпионаж: жертва не может прервать прослушку (нет ни кода, ни встряхиваний)',
			'warn: Шпионаж: жертве негде проверить линию (нет кода и строки в настройках)',
			'warn: Шкала «ловля волны»: файла «m.mp3» нет в «Медиа».'
		]);
	});

	it('коды проверки линии, прерывания и защиты — в общей проверке повторов', () => {
		const g = tiny();

		g.hack = {defendCode: '7777'};
		g.spy = {breakCode: 'щит', checkCode: 'ЩИТ'};
		expect(lines(g).filter(t => t.includes('повторяется'))).toEqual([
			'error: Код «7777» повторяется: код «7777» и защита от взлома',
			'error: Код «щит» повторяется: проверка линии (шпионаж) и прервать прослушку (шпионаж)'
		]);
	});
});

describe('ответы Т49-2…Т49-5', () => {
	const block = (id: string, title: string, more: AppGame = {}, who: string[] = []) => ({id, title, who, items: [], ...more});

	it('Т49-3 б: подсказка о «…М» без пары — только если есть одноимённый файл без «М»', () => {
		const g = tiny();

		g.blocks = [block('b1', 'Отчёт 7М', {story: true, start: true}), block('b2', 'Записка М', {story: true, start: true}), block('b3', 'Записка', {start: true})];
		expect(mTwin(g.blocks, g.blocks[0])).toBeUndefined();
		expect(mTwin(g.blocks, g.blocks[1])!.id).toBe('b3');
		expect(lines(g).filter(t => t.includes('кончается на «М»'))).toEqual([
			'warn: Сюжетный файл «Записка М»: название кончается на «М», а поле «Пара для „М“» пусто — файл выдаётся сам по себе, не как пара'
		]);
	});

	it('Т49-2 б: в списке блоков формы — сюжетный ли блок, «кому» и название', () => {
		const g = tiny();

		g.blocks = [block('b1', 'Отчёт', {story: true}, ['a1']), block('b2', 'План')];

		const {passages} = apply([], g, []);
		const table = readCodes(passages.find(p => p.name === codesPassageName)!.text);
		const refs = appRefs(passages, table);

		expect(refs.blocks.map(b => [b.id, b.title, b.story, b.who])).toEqual([
			// «кому» в пассаже — номера сотрудников (как head.who в форме блока).
			['b1', 'Отчёт', true, ['1']],
			['b2', 'План', false, []]
		]);
	});

	it('Т49-4 б: «Сюжетный файл» включается — поля сюжетного файла (галочку «Можно передать» снимает форма)', () => {
		expect(storyToggle({}, true)).toEqual({story: true, readSec: 120, readDelay: 15});
	});

	it('Т49-5 б: при загрузке пакета и кнопкой — задержка 60 с у сюжетных файлов становится 15 с', () => {
		const g = tiny();

		g.blocks = [block('b1', 'Отчёт', {story: true, readDelay: 60}), block('b2', 'План', {readDelay: 60}), block('b3', 'Сводка', {story: true, readDelay: 30})];

		const {passages} = apply([], g, []);
		const delay = (id: string) => {
			const p = passages.find(x => x.tags.includes(appBlockTag) && readBlockHead(x.text)?.id === id)!;

			return headMore(readBlockHead(p.text)!).readDelay;
		};

		expect([delay('b1'), delay('b2'), delay('b3')]).toEqual([15, 60, 30]);

		const old = passages.map((p, i) => ({...p, id: `p${i}`, text: p.text.replace('"readDelay":15', '"readDelay":60')}));
		const fixes = storyDelayFixes(old);

		expect(fixes.length).toBe(1);
		expect(headMore(readBlockHead(fixes[0].text)!).readDelay).toBe(15);
		expect(fixes[0].text.split('\n').slice(1)).toEqual(old.find(p => p.id === fixes[0].id)!.text.split('\n').slice(1));
	});
});
