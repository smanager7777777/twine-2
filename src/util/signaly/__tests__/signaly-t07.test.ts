// «Twine СИГНАЛЫ 2», Терминал-07: (1) поля П45 приложения (app/05, П-131) — «объявление цикла» (cycle) и «редакция того
// же» (revOf) у блока и события, «РАСКРЫТИЕ» — revealMin, revealTitle, revealHint (game.story); (2) отметка публикации
// сюжетного файла (06, 833) — pub: '' «ОпубМож» (по умолчанию), 'now' «ОпубСраз», 'no' — снята; «М» — всегда «ОпубМож»;
// (3) блок экрана «Раскрытие» <<sg-published>> (К11; движок 38) — форма и запись в текст. Проверка в игре — published-play.

import {execFileSync} from 'child_process';
import {existsSync, readFileSync} from 'fs';
import {join} from 'path';
import {TextDecoder, TextEncoder} from 'util';
import {AppGame, appBlockTag, appSettingsName, appSettingsTag, gameToStory, readSgpack, diffGames, storyToGame, StoryPassage} from '../signaly-app';
import {appProblems} from '../signaly-app-check';
import {readBlockHead, writeBlockHead} from '../signaly-app-model';
import {headMore, normStoryBlock, normStorySettings, revOfOptions, storyPub, withHeadMore} from '../signaly-app-story';
import {codesPassageName, codesTag} from '../signaly-codes';
import {signalyEngineBlock, signalyEngineVersion} from '../signaly-engine';
import {blockMacros, findBlocks, newBlock, writeBlock} from '../signaly-screen-blocks';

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

describe('отметка публикации сюжетного файла (06, 833)', () => {
	it('по умолчанию — «ОпубМож» (pub пусто); «ОпубСраз» и снятая — как записаны; мусор — по умолчанию', () => {
		expect(storyPub({story: true})).toBe('');
		expect(storyPub({story: true, pub: 'now'})).toBe('now');
		expect(storyPub({story: true, pub: 'no'})).toBe('no');
		expect(storyPub({story: true, pub: 'да'})).toBe('');
		expect(normStoryBlock({story: true, pub: 'no'}).pub).toBe('no');
	});

	it('файл «М» (есть пара) — всегда «ОпубМож» (833 (3), 831)', () => {
		expect(storyPub({story: true, mOf: 'b1', pub: 'no'})).toBe('');
		expect(storyPub({story: true, mOf: 'b1', pub: 'now'})).toBe('');
	});

	it('пишется в слово more первой строки; «ОпубМож» — поля нет', () => {
		const head = readBlockHead('<<app-block "s1" who "3" more \'{"story":true}\'>>\nТекст')!;
		const now = writeBlockHead('<<app-block "s1">>\nТекст', withHeadMore(head, {pub: 'now'}));

		expect(headMore(readBlockHead(now)!)).toEqual({story: true, pub: 'now'});
		expect(headMore(withHeadMore(readBlockHead(now)!, {pub: undefined}))).toEqual({story: true});
	});
});

describe('«объявление цикла» и «редакция того же» (Т67-3 а, Т67-4 б; П-131)', () => {
	it('у блока: cycle и revOf в слове more; по умолчанию — false и пусто', () => {
		const head = readBlockHead('<<app-block "n2">>\nНовость')!;
		const text = writeBlockHead('<<app-block "n2">>\nНовость', withHeadMore(head, {cycle: true, revOf: 'n1'}));
		const s = normStoryBlock(headMore(readBlockHead(text)!));

		expect(s.cycle).toBe(true);
		expect(s.revOf).toBe('n1');
		expect(normStoryBlock({}).cycle).toBe(false);
		expect(normStoryBlock({}).revOf).toBe('');
	});

	it('кандидаты «редакции того же» — другие блоки и события, без себя', () => {
		const opts = revOfOptions(
			[
				{id: 'n1', name: 'Новости/Первая'},
				{id: 'n2', name: 'Новости/Вторая'}
			],
			[{id: 'e1', name: 'Событие'}, {id: 'n2'}, {name: 'без id'}],
			'n2'
		);

		expect(opts).toEqual([
			{id: 'n1', label: 'Новости/Первая', kind: 'block'},
			{id: 'e1', label: 'Событие', kind: 'event'}
		]);
	});

	it('пакет: поля блока и события — туда и обратно; без них — пакет как был (sameGame)', () => {
		const blocks = (pack.game.blocks as AppGame[]).slice();
		const notices = (Array.isArray(pack.game.notices) ? pack.game.notices : []).slice();

		blocks[0] = {...blocks[0], cycle: true};
		blocks[1] = {...blocks[1], revOf: String(blocks[0].id)};
		notices.push({id: 'ev-t07', name: 'Новость', title: 'Т', text: 'текст', to: [], chapter: 0, minutes: 0, cycle: true, revOf: String(blocks[0].id)});

		const game: AppGame = {...pack.game, blocks, notices};
		const built = storyToGame(passagesOf(game), []).game;

		expect(built.blocks[0].cycle).toBe(true);
		expect(built.blocks[1].revOf).toBe(String(blocks[0].id));
		expect(built.notices.find((n: AppGame) => n.id === 'ev-t07')).toMatchObject({cycle: true, revOf: String(blocks[0].id)});
		// Отличия «туда и обратно» без новых полей — только номера персонажей и общие переменные (как в signaly-app.test).
		expect(diffGames(storyToGame(passagesOf(pack.game), []).game, pack.game).filter(d => /Блок|Уведомл|Общие настройки/.test(d.section))).toEqual([]);
	});

	it('«Проверка»: редакция на себя или на то, чего нет, — ошибка (как SG.problems build-122)', () => {
		const blocks = (pack.game.blocks as AppGame[]).slice();
		const id = String(blocks[0].id);

		blocks[0] = {...blocks[0], revOf: id};
		blocks[1] = {...blocks[1], revOf: 'нет-такого'};

		const notices = [{id: 'e1', name: 'Е', revOf: 'e1'}, {id: 'e2', name: 'Ж', revOf: id}];
		const texts = appProblems({...pack.game, blocks, notices}).map(p => p.text);

		expect(texts).toContain(`Блок «${blocks[0].title || '(без названия)'}»: «редакция того же» — нет блока или события ${id}`);
		expect(texts).toContain(`Блок «${blocks[1].title || '(без названия)'}»: «редакция того же» — нет блока или события нет-такого`);
		expect(texts).toContain('Уведомление «Е»: «редакция того же» — нет блока или события e1');
		expect(texts.some(t => t.startsWith('Уведомление «Ж»'))).toBe(false);
	});

	it('«Проверка»: «ОпубСраз» у сюжетного файла без «кому» — предупреждение', () => {
		const blocks = [{id: 'f1', title: 'Ф', story: true, pub: 'now', who: [], start: true}, {id: 'f2', title: 'Г', story: true, pub: 'now', who: ['a1'], start: true}];
		const p = appProblems({...pack.game, blocks}).filter(x => /ОпубСраз/.test(x.text));

		expect(p.map(x => x.text)).toEqual(['Сюжетный файл «Ф»: «ОпубСраз» у файла для всех — на терминале его опубликует первый, кто прочтёт']);
		expect(p[0].level).toBe('warn');
	});
});

describe('«РАСКРЫТИЕ» — общие настройки (П45)', () => {
	it('по умолчанию — как DEFAULT_STORY приложения: 15 мин, «СИСТЕМА», нейтральный текст', () => {
		const s = normStorySettings({});

		expect(s.revealMin).toBe(15);
		expect(s.revealTitle).toBe('СИСТЕМА');
		expect(s.revealHint).toBe('Файлы можно опубликовать: Настройки → Раскрытие.');
	});

	it('свои значения; минуты — 0…1440; пустой текст — без подсказки (остаётся пустым)', () => {
		const s = normStorySettings({revealMin: 99999, revealTitle: 'ЗАГОЛОВОК', revealHint: ''});

		expect(s.revealMin).toBe(1440);
		expect(s.revealTitle).toBe('ЗАГОЛОВОК');
		expect(s.revealHint).toBe('');
	});

	it('в пакет — как записаны', () => {
		const game: AppGame = {...pack.game, story: {...(pack.game.story ?? {}), revealMin: 5, revealTitle: 'А', revealHint: 'Б'}};
		const built = storyToGame(passagesOf(game), []).game;

		expect(built.story).toMatchObject({revealMin: 5, revealTitle: 'А', revealHint: 'Б'});
	});
});

describe('блок экрана «Раскрытие» (К11; движок 38)', () => {
	it('свой макрос sg-published (sg-reveal занят раскрытием текста)', () => {
		expect(blockMacros.published).toBe('sg-published');
		expect(signalyEngineBlock().match(/Macro\.add\('sg-published'/g)).toHaveLength(1);
		expect(signalyEngineBlock().match(/Macro\.add\('sg-reveal'/g)).toHaveLength(1);
		expect(signalyEngineVersion).toBe(38);
	});

	it('новый блок — по персонажам с заголовками, один столбец', () => {
		expect(writeBlock(newBlock('published'))).toBe('<<sg-published columns 1 headings>>');
	});

	it('находится в тексте, поля читаются и пишутся обратно; эффект <<sg-reveal>> блоком не считается', () => {
		const text =
			'Раздел\n<<sg-published who "2, 5" audio "$x is true" lock "ЗАКРЫТО" empty "ПУСТО" form button kind "amber" columns 2 headings>>\n' +
			'<<sg-reveal "sg-reveal1" "[ОТКРЫТЬ]">>текст<</sg-reveal>>';
		const found = findBlocks(text);

		expect(found).toHaveLength(1);
		expect(found[0].type).toBe('published');
		expect(found[0].values).toEqual({who: '2, 5', audio: '$x is true', lock: 'ЗАКРЫТО', empty: 'ПУСТО', form: 'button', kind: 'amber', columns: 2, headings: true});
		expect(findBlocks(writeBlock(found[0]))[0].values).toEqual(found[0].values);
	});
});
