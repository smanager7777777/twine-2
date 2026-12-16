// «Twine СИГНАЛЫ 2», Терминал-08: (1) раздел и имя сюжетного файла (06, 860 — меняет 838): docSec — один из девяти
// разделов (пусто — по умолчанию), showName — имя на экранах, порядок — по дате в мире игры; (2) «Проверка»; (3) движок 39 —
// блок «Раскрытие» по разделам (sec), то же правило раздела и даты, искажённый файл планшета (836) не виден до главы N.
// Проверка в игре — published-play, test-terminal-play.

import {execFileSync} from 'child_process';
import {existsSync, readFileSync} from 'fs';
import {join} from 'path';
import {TextDecoder, TextEncoder} from 'util';
import {AppGame, appBlockTag, appSettingsName, appSettingsTag, gameToStory, readSgpack, storyToGame, StoryPassage} from '../signaly-app';
import {appProblems} from '../signaly-app-check';
import {defaultDocSec, docSecOf, docSections, normStoryBlock, storyDocSec, worldDays} from '../signaly-app-story';
import {codesPassageName, codesTag} from '../signaly-codes';
import {signalyEngineBlock, signalyEngineVersion} from '../signaly-engine';
import {findBlocks, writeBlock} from '../signaly-screen-blocks';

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

// Функции движка (строка String.raw) — тем же JavaScript, что в игре.
function engineFn(name: string) {
	const src = signalyEngineBlock();
	const at = src.indexOf(`\tfunction ${name}(`);
	const end = src.indexOf('\n\t}\n', at);

	expect(at).toBeGreaterThan(0);
	// eslint-disable-next-line @typescript-eslint/no-implied-eval
	return new Function(`var revealSections = ${JSON.stringify(docSections)};\n${src.slice(at, end + 3)}\nreturn ${name};`)();
}

describe('раздел сюжетного файла (06, 860)', () => {
	it('девять разделов — по порядку 860', () => {
		expect(docSections).toEqual(['Земуслуги', 'Новости', 'Плакаты', 'Видео', 'Архив', 'Записи экипажа', 'Световолновая связь', 'Найденное', 'Мусоросжигатель']);
	});

	it('своё поле — без учёта регистра; не из девяти — пусто', () => {
		expect(docSecOf({docSec: 'архив'})).toBe('Архив');
		expect(docSecOf({docSec: ' Найденное '})).toBe('Найденное');
		expect(docSecOf({docSec: 'Агитация'})).toBe('');
		expect(docSecOf({})).toBe('');
	});

	it('по умолчанию: «объявление цикла» — Новости, «М» — Записи экипажа, код с «Б» — Световолновая связь, иначе — Архив', () => {
		expect(defaultDocSec({cycle: true}, '1-1-0010')).toBe('Новости');
		expect(defaultDocSec({mOf: 'x'}, 'Мысли')).toBe('Записи экипажа');
		expect(defaultDocSec({}, '2-1-1000М')).toBe('Записи экипажа');
		expect(defaultDocSec({}, '2-2-Б009')).toBe('Световолновая связь');
		expect(defaultDocSec({}, '1-1-0010')).toBe('Архив');
		expect(storyDocSec({docSec: 'Плакаты'}, '4-1-2000')).toBe('Плакаты');
	});

	it('поля в форме: docSec — из девяти или пусто, showName — строка без краёв', () => {
		expect(normStoryBlock({story: true, docSec: 'новости', showName: '  −1 год. Письмо '})).toMatchObject({docSec: 'Новости', showName: '−1 год. Письмо'});
		expect(normStoryBlock({story: true})).toMatchObject({docSec: '', showName: ''});
	});
});

describe('дата в мире игры — порядок в разделе (860; `27`, 5б)', () => {
	it('из начала имени: − до вылета, + после; годы, месяцы, недели, дни', () => {
		expect(worldDays('−1 год 1 месяц. Техописание', '')).toBe(-395);
		expect(worldDays('+7 лет. Газета', '')).toBe(7 * 365);
		expect(worldDays('−3 недели. Воспоминание', '')).toBe(-21);
		expect(worldDays('+1 день. Письмо', '')).toBe(1);
		expect(worldDays('-2 года. Плакат', '')).toBe(-730);
		expect(worldDays('+11 лет. Новости', '')).toBe(11 * 365);
	});

	it('без даты в имени — по коду без «Б» (годы, месяцы, недели, дни); с «Б» или без кода — нет (null)', () => {
		expect(worldDays('', '1-1-0010')).toBe(-7);
		expect(worldDays('', '3-1-1020М')).toBe(-379);
		expect(worldDays('Найденная запись', '2-2-Б001М')).toBeNull();
		expect(worldDays('', 'Журнал смены 1')).toBeNull();
	});

	it('движок считает так же (revealDays, revealSecOf)', () => {
		const days = engineFn('revealDays');
		const sec = engineFn('revealSecOf');

		[['−1 год 1 месяц. А', ''], ['+7 лет. Б', ''], ['', '1-1-0010'], ['', '3-1-1020М'], ['Найденная', '2-2-Б001М'], ['', 'Журнал']].forEach(([n, t]) =>
			expect(days(n, t)).toBe(worldDays(n, t))
		);
		[
			[{cycle: true}, '1-1-0010'],
			[{mOf: 'x'}, 'А'],
			[{}, '2-1-1000М'],
			[{}, '2-2-Б009'],
			[{}, '1-1-0010'],
			[{docSec: 'плакаты'}, '4-1-2000'],
			[{docSec: 'Агитация'}, '4-1-2000']
		].forEach(([more, title]) => expect(sec({more, title})).toBe(storyDocSec(more as AppGame, title as string)));
	});
});

describe('«Проверка» (Терминал-08)', () => {
	it('раздел не из девяти — предупреждение у файла', () => {
		const blocks = [{id: 'f1', title: 'Ф', story: true, docSec: 'Агитация', showName: 'Ф', who: ['a1'], start: true}];
		const p = appProblems({...pack.game, blocks}).filter(x => /раздела/.test(x.text));

		expect(p.map(x => x.text)).toEqual([`Сюжетный файл «Ф»: раздела «Агитация» нет (${docSections.join(', ')}) — файл будет в разделе по умолчанию`]);
		expect(p[0].level).toBe('warn');
	});

	it('публикуемые файлы без «Имени на экранах» — одной строкой с числом; снятые («Нельзя опубликовать») не считаются', () => {
		const blocks = [
			{id: 'f1', title: '1-1-0010', story: true, who: ['a1'], start: true},
			{id: 'f2', title: '1-1-0020', story: true, who: ['a1'], start: true, showName: '−2 недели. Письмо'},
			{id: 'f3', title: '1-1-0030', story: true, who: ['a1'], start: true, pub: 'no'},
			{id: 'f4', title: '1-1-0030М', story: true, who: ['a1'], start: true, pub: 'no', mOf: 'f3'}
		];
		const p = appProblems({...pack.game, blocks}).filter(x => /Имени на экранах/.test(x.text));

		expect(p.map(x => x.text)).toEqual(['Сюжетные файлы без «Имени на экранах»: 2 («1-1-0010», «1-1-0030М») — на терминале и у других они под названием блока (860: имя без номера персонажа)']);
	});

	it('в пакет — как записаны (телефон читает те же поля при переделке ДОК, К3)', () => {
		const id = pack.game.blocks.find((b: AppGame) => b.story)?.id;
		const game: AppGame = {...pack.game, blocks: pack.game.blocks.map((b: AppGame) => (b.id === id ? {...b, docSec: 'Найденное', showName: '+1 год. Запись'} : b))};
		const built = storyToGame(passagesOf(game), []).game;

		expect(built.blocks.find((b: AppGame) => b.id === id)).toMatchObject({docSec: 'Найденное', showName: '+1 год. Запись'});
	});
});

describe('блок «Раскрытие» — движок 39', () => {
	it('версия 39; sg-published — один раз; разделы движка — те же девять', () => {
		expect(signalyEngineVersion).toBe(39);
		expect(signalyEngineBlock().match(/Macro\.add\('sg-published'/g)).toHaveLength(1);
		expect(signalyEngineBlock()).toContain(`var revealSections = ${JSON.stringify(docSections).replace(/","/g, "', '").replace('["', "['").replace('"]', "']")};`);
	});

	it('sec читается и пишется обратно; старое who не теряется', () => {
		const text = '<<sg-published sec "Новости, Архив" who "2" audio "$x is true" columns 2 headings>>';
		const found = findBlocks(text);

		expect(found[0].values).toEqual({sec: 'Новости, Архив', who: '2', audio: '$x is true', columns: 2, headings: true});
		expect(findBlocks(writeBlock(found[0]))[0].values).toEqual(found[0].values);
	});

	it('836: искажённый файл — не в списке, пока глава центра меньше N (как SG.tabletOf телефона)', () => {
		const src = signalyEngineBlock();

		expect(src).toContain("rec.garble = Math.max(0, Math.round(Number(revVal(w.shift()))) || 0);");
		expect(src).toContain('return !(r.garble && chapter < r.garble);');
	});
});
