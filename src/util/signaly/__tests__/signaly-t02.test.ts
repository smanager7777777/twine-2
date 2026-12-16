// «Twine СИГНАЛЫ», Терминал-02 (блок К2 плана claude/21): сюжетные файлы приложения в формах Twine.
// Образец — test-net-pack signaly-app после П33 (build-111), game.json после SG.normalize (сюжетные файлы
// «Журнал смены 1/2/2М», «Памятка экипажа»); app-t02.problems.json — строки SG.problems приложения по
// сюжетным файлам для образца и для варианта app-t02-bad.json.

import {readFileSync} from 'fs';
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
	StoryPassage,
	writeSettings
} from '../signaly-app';
import {appProblems} from '../signaly-app-check';
import {appRefs, readBlockHead, writeBlockHead} from '../signaly-app-model';
import {
	headMore,
	looksLikeM,
	mPairOf,
	normStoryBlock,
	normStorySettings,
	remindVoices,
	storyDefaults,
	storyToggle,
	withHeadMore,
	withRemindVoices
} from '../signaly-app-story';
import {codesPassageName, codesTag, readCodes} from '../signaly-codes';

Object.assign(globalThis, {TextEncoder, TextDecoder}); // jsdom без них

const fixture = (name: string) => readFileSync(join(__dirname, 'fixtures', name));
const pack = readSgpack(new Uint8Array(fixture('app-test-net-pack-p33.sgpack')));
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const storyKeys = ['story', 'audio', 'flash', 'readSec', 'readDelay', 'readActions', 'mOf'];
const storyPart = (b: AppGame) => Object.fromEntries(storyKeys.map(k => [k, b[k]]));
/** Терминал-03 (Т49-5 б): при загрузке пакета у сюжетного файла задержка 60 с становится 15 с. */
const delay15 = (b: AppGame) => (b.story && Number(b.readDelay) === 60 ? {...b, readDelay: 15} : b);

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

/** Пассаж блока по id. */
const blockPassage = (passages: StoryPassage[], id: string) => passages.find(p => p.tags.includes(appBlockTag) && readBlockHead(p.text)?.id === id)!;
/** Правка формы: лишние поля блока (как StoryFileFields). */
const edit = (passages: StoryPassage[], id: string, patch: AppGame) =>
	passages.map(p => {
		if (p !== blockPassage(passages, id)) {
			return p;
		}

		const head = readBlockHead(p.text)!;

		return {...p, text: writeBlockHead(p.text, withHeadMore(head, patch))};
	});

describe('образец build-111: сюжетные файлы', () => {
	it('в образце — сюжетные файлы с записью, вспышкой, действиями после «Прочтено» и общие настройки', () => {
		const st = pack.game.blocks.filter((b: AppGame) => b.story);

		expect(st.map((b: AppGame) => b.id)).toEqual(['bst1', 'bst2', 'bst2m', 'bdos']);
		expect(st.find((b: AppGame) => b.audio)).toBeDefined();
		expect(st.find((b: AppGame) => b.flash)).toBeDefined();
		expect(st.find((b: AppGame) => b.readActions.length)).toBeDefined();
		expect(Object.keys(pack.game.story).sort()).toEqual(
			['quietMin', 'readLabel', 'remind1', 'remind1Text', 'remind2', 'remind2Mp3', 'remind2Text', 'remindTitle', 'videoFolder'].sort()
		);
	});

	it('normStoryBlock и normStorySettings не меняют поля приложения', () => {
		pack.game.blocks.forEach((b: AppGame) => expect(storyPart(normStoryBlock(copy(b)))).toEqual(storyPart(b)));
		const n = normStorySettings(copy(pack.game.story));

		Object.keys(pack.game.story).forEach(k => expect([k, n[k]]).toEqual([k, pack.game.story[k]]));
		expect(n.remindEvery).toBe(15);
		expect(n.remind2More).toEqual([]);
		expect(n.remind2Pick).toBe('seq');
	});
});

describe('история: туда и обратно', () => {
	const {passages, result} = apply([], pack.game, Object.keys(pack.files));
	const built = storyToGame(passages, result.files.map(f => f.path)).game;

	it('поля сюжетного файла проходят через историю без потерь (слово more первой строки)', () => {
		pack.game.blocks.forEach((b: AppGame) => {
			const got = built.blocks.find((x: AppGame) => x.id === b.id);

			expect([b.id, storyPart({...normStoryBlock({}), ...got})]).toEqual([b.id, storyPart(delay15(b))]);
		});
		const line = blockPassage(passages, 'bst1').text.split('\n', 1)[0];

		expect(line).toMatch(/ more '\{/);
		expect(line).not.toMatch(/<<.*<<|\[\[/);
	});

	it('общие настройки — в <<app-general>>, обратно — те же', () => {
		const s = readSettings(passages.find(p => p.name === appSettingsName)!.text).game.story;

		expect(s).toEqual(pack.game.story);
	});

	it('«Опубликовать пакет» и «Загрузить» не видят отличий в блоках и общих настройках', () => {
		const nums: AppGame = {...pack.game, blocks: pack.game.blocks.map(delay15), accounts: pack.game.accounts.map((a: AppGame) => ({...a, num: built.accounts.find((b: AppGame) => b.id === a.id).num}))};
		const diff = diffGames(built, nums);

		expect(diff.filter(d => ['Блоки', 'Общие настройки', 'Общие переменные'].includes(d.section))).toEqual([]);
	});

	it('переменные $storyOpened и $storyRead — в списках «когда» (есть сюжетный файл)', () => {
		const refs = appRefs(passages, readCodes(passages.find(p => p.name === codesPassageName)!.text));
		const names = refs.shared.map(v => v.name);

		expect(names.filter(n => n === 'storyOpened' || n === 'storyRead')).toEqual(['storyOpened', 'storyRead']);
		// Без StoryInit (пакет приложения уже несёт их в game.shared) — добавляются по сюжетному файлу; без него — нет.
		const noInit = passages.filter(p => p.name !== 'StoryInit');
		const plain = noInit.map(p => (p.tags.includes(appBlockTag) ? {...p, text: p.text.replace(/"story":true/g, '"story":false')} : p));

		expect(appRefs(noInit, readCodes('')).shared.map(v => v.name)).toEqual(['storyOpened', 'storyRead']);
		expect(appRefs(plain, readCodes('')).shared).toEqual([]);
	});
});

describe('формы Twine: поля сюжетного файла', () => {
	const {passages} = apply([], pack.game, Object.keys(pack.files));

	it('«Сюжетный файл» включается со временем 2 мин и задержкой 15 с; выключение убирает только галочку', () => {
		expect(storyToggle({}, true)).toEqual({story: true, readSec: 120, readDelay: 15});
		expect(storyToggle({readSec: 30, readDelay: 5}, true)).toEqual({story: true, readSec: 30, readDelay: 5});
		expect(storyToggle({readSec: 30}, false)).toEqual({story: undefined});
		// Несюжетный блок из пакета приложения несёт readDelay 60 (SG.normalize) — при включении становится 15.
		const b1 = pack.game.blocks.find((x: AppGame) => x.id === 'b1');

		expect(storyToggle(b1, true)).toEqual({story: true, readSec: 120, readDelay: 15});
		expect(storyToggle({story: true, readDelay: 60}, true).readDelay).toBe(60);
		const ps = edit(passages, 'b1', storyToggle(headMore(readBlockHead(blockPassage(passages, 'b1').text)!), true));
		const b = storyToGame(ps).game.blocks.find((x: AppGame) => x.id === 'b1');

		expect(storyPart(b)).toEqual({...storyPart(b1), story: true, readDelay: 15});
		const fresh = storyToGame([{name: 'Новый', tags: [appBlockTag], text: writeBlockHead('<<app-block "n1">>', withHeadMore(readBlockHead('<<app-block "n1">>')!, storyToggle({}, true)))}]);

		expect(storyPart(fresh.game.blocks[0])).toEqual({...storyPart({}), story: true, readSec: 120, readDelay: 15});
	});

	it('правка полей пишет их в пакет, undefined — убирает, пусто — без слова more', () => {
		const ps = edit(passages, 'bst2m', {mOf: 'bst2', expectMin: 42, readDelay: 15});
		const b = storyToGame(ps).game.blocks.find((x: AppGame) => x.id === 'bst2m');

		expect([b.mOf, b.expectMin, b.readDelay, b.readSec, b.story]).toEqual(['bst2', 42, 15, 30, true]);
		const head = readBlockHead(blockPassage(ps, 'bst2m').text)!;
		const off = withHeadMore(head, {mOf: undefined, expectMin: undefined});

		expect(headMore(off)).not.toHaveProperty('mOf');
		expect(headMore(off)).not.toHaveProperty('expectMin');
		const bare = withHeadMore(off, Object.fromEntries(Object.keys(headMore(off)).map(k => [k, undefined])));

		expect(bare.rest).not.toContain('more');
		expect(headMore(bare)).toEqual({});
	});

	it('прочие слова первой строки (title, folder) не теряются', () => {
		const head = {...readBlockHead('<<app-block "x1" title "Т" folder "Папка">>')!};
		const out = withHeadMore(head, {story: true});

		expect(out.rest.slice(0, 4)).toEqual(['title', '"Т"', 'folder', '"Папка"']);
		expect(headMore(out)).toEqual({story: true});
	});
});

describe('общие настройки: напоминания и записи', () => {
	it('записи: первая — remind2Mp3 (понимает build-111), остальные — remind2More', () => {
		const s = withRemindVoices({}, ['a.mp3', ' ', 'b.mp3', 'c.mp3']);

		expect(s).toEqual({remind2Mp3: 'a.mp3', remind2More: ['b.mp3', 'c.mp3']});
		expect(remindVoices(s)).toEqual(['a.mp3', 'b.mp3', 'c.mp3']);
		expect(withRemindVoices(s, [])).toEqual({remind2Mp3: '', remind2More: []});
	});

	it('пределы как у SG.normalize; новые поля — со значениями по умолчанию', () => {
		const n = normStorySettings({remind1: -5, remind2: 99999, quietMin: 500, remindEvery: 'x', remind2Pick: 'what'});

		expect([n.remind1, n.remind2, n.quietMin, n.remindEvery, n.remind2Pick]).toEqual([0, 1440, 120, 15, 'seq']);
		expect(normStorySettings(undefined)).toEqual(storyDefaults);
	});

	it('настройки пишутся в пассаж «Приложение» и читаются обратно', () => {
		const story = {...pack.game.story, quietMin: 7, remindEvery: 15, remind2More: ['b.mp3'], remind2Pick: 'random'};
		const back = readSettings(writeSettings({...pack.game, story})).game;

		expect(back.story).toEqual(story);
	});
});

describe('проверка истории — как SG.problems редактора (сюжетные файлы)', () => {
	const expected: {pack: string[]; bad: string[]} = JSON.parse(fixture('app-t02.problems.json').toString('utf8'));
	const bad: AppGame = JSON.parse(fixture('app-t02-bad.json').toString('utf8'));
	const files = new Set(Object.keys(pack.files).map(f => f.replace(/^media\//, '')));
	const keep = (t: string) =>
		/^(error|warn): (Файл «|Сюжетный файл «|Блок «[^»]*»: запись, вспышка|Сюжетные файлы, голосовое)/.test(t) && !/название кончается/.test(t);
	const lines = (g: AppGame) => appProblems(g, files).map(p => `${p.level}: ${p.text}`).filter(keep);

	it('образец — без замечаний по сюжетным файлам', () => {
		expect(lines(pack.game)).toEqual(expected.pack);
	});

	it('ошибки и предупреждения — те же строки и порядок', () => {
		const g = copy(pack.game);

		g.blocks = [...g.blocks, ...bad.blocks];
		g.story = {...g.story, ...bad.story};
		expect(lines(g)).toEqual(expected.bad);
	});

	it('пара «М» — только по полю: «…М» без пары — подсказка и «закрыт»; с полем — пара', () => {
		const g = copy(pack.game);
		const m = g.blocks.find((b: AppGame) => b.id === 'bst2m');
		// Терминал-08: общая строка «без «Имени на экранах»» (860) перечисляет файлы — она не о паре.
		const of = (x: AppGame) =>
			appProblems(x, files)
				.map(p => p.text)
				.filter(t => t.includes('Журнал смены 2М') && !t.startsWith('Сюжетные файлы без «Имени на экранах»'));

		expect(looksLikeM(m.title)).toBe(true);
		expect(mPairOf(g.blocks, m)).toBeUndefined();
		expect(of(g).some(t => t.includes('название кончается'))).toBe(true);
		expect(of(g).some(t => t.includes('закрыт'))).toBe(true);
		m.mOf = 'bst2';
		expect(mPairOf(g.blocks, m)!.id).toBe('bst2');
		expect(of(g)).toEqual([]);
	});

	it('записи напоминания из remind2More — тоже проверяются', () => {
		const g = copy(pack.game);

		g.story = {...g.story, remind2Mp3: 'ev.mp3', remind2More: ['ev.mp3', 'nope2.mp3']};
		// Повторы не считаются (как storyVoices приложения): nope2.mp3 — вторая запись.
		expect(lines(g)).toEqual(['error: Сюжетные файлы, голосовое напоминание (запись 2): нет файла nope2.mp3']);
	});
});

describe('К0-б: свои звуки, порог «в руках», видео в событии', () => {
	it('проходят через пассаж «Приложение»; значения по умолчанию — не отличие', () => {
		const g = {
			...pack.game,
			soundSet: [{id: 's1', ev: 'win', file: 'win.mp3', chapter: 2, who: ['aT']}],
			handsThr: 0.2,
			notices: pack.game.notices.map((n: AppGame, i: number) => (i === 0 ? {...n, video: 'ev.mp4'} : n))
		};
		const back = readSettings(writeSettings(g)).game;

		expect([back.soundSet, back.handsThr, back.notices[0].video]).toEqual([g.soundSet, 0.2, 'ev.mp4']);
		const g0 = {...copy(pack.game), soundSet: [], handsThr: 0.08, sounds: true, notices: pack.game.notices.map((n: AppGame) => ({...n, video: ''}))};
		const bare: AppGame = copy(g0);

		delete bare.soundSet;
		delete bare.handsThr;
		delete bare.sounds;
		bare.notices.forEach((n: AppGame) => delete n.video);
		expect(diffGames(bare, g0)).toEqual([]);
		expect(diffGames(g, pack.game).map(d => d.section)).toEqual(expect.arrayContaining(['Общие настройки', 'Уведомления']));
	});
});
