// «Twine СИГНАЛЫ 2», Терминал-08: (1) раздел и имя сюжетного файла (06, 860 — меняет 838): docSec — номер раздела 1…9
// (пусто — по умолчанию; названия — game.story.docSecNames), showName — имя на экранах, порядок — по дате в мире игры; (2) «Проверка»; (3) движок 39 —
// блок «Раскрытие» по разделам (sec), то же правило раздела и даты, искажённый файл планшета (836) не виден до главы N.
// Проверка в игре — published-play, test-terminal-play.

import {execFileSync} from 'child_process';
import {existsSync, readFileSync} from 'fs';
import {join} from 'path';
import {TextDecoder, TextEncoder} from 'util';
import {AppGame, appBlockTag, appSettingsName, appSettingsTag, gameToStory, readSgpack, storyToGame, StoryPassage} from '../signaly-app';
import {appProblems} from '../signaly-app-check';
import {defaultDocSec, docSecDefaults, docSecNames, docSecOf, docSecOrder, normStoryBlock, storyDocSec, worldDays} from '../signaly-app-story';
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
	return new Function(`var revealSecDefaults = ${JSON.stringify(docSecDefaults)};\n${src.slice(at, end + 3)}\nreturn ${name};`)();
}

describe('раздел сюжетного файла (06, 860)', () => {
	it('десять разделов (901), порядок на экране — «Реклама» после «Видео»; у девятого по умолчанию — нейтральное название (репозиторий открытый)', () => {
		expect(docSecDefaults).toHaveLength(10);
		expect(docSecOrder).toEqual([1, 2, 3, 4, 10, 5, 6, 7, 8, 9]);
		expect(docSecDefaults[9]).toBe('Реклама');
		expect(docSecDefaults.slice(0, 8)).toEqual(['Земуслуги', 'Новости', 'Плакаты', 'Видео', 'Архив', 'Записи экипажа', 'Световолновая связь', 'Найденное']);
		expect(docSecDefaults[8]).toBe('Раздел 9');
	});

	it('названия — свои из game.story.docSecNames, пустые — по умолчанию', () => {
		expect(docSecNames(undefined)).toEqual(docSecDefaults);
		expect(docSecNames({docSecNames: ['', ' Свои новости ', '', '', '', '', '', '', 'Девятый']})).toEqual([...docSecDefaults.slice(0, 1), 'Свои новости', ...docSecDefaults.slice(2, 8), 'Девятый', docSecDefaults[9]]);
	});

	it('своё поле — номер 1…10; иное — 0', () => {
		expect(docSecOf({docSec: 5})).toBe(5);
		expect(docSecOf({docSec: '8'})).toBe(8);
		expect(docSecOf({docSec: 11})).toBe(0);
		expect(docSecOf({docSec: 'Архив'})).toBe(0);
		expect(docSecOf({})).toBe(0);
	});

	it('по умолчанию: «объявление цикла» — 2, «М» — 6, код с «Б» — 7, иначе — 5', () => {
		expect(defaultDocSec({cycle: true}, '1-1-0010')).toBe(2);
		expect(defaultDocSec({mOf: 'x'}, 'Мысли')).toBe(6);
		expect(defaultDocSec({}, '2-1-1000М')).toBe(6);
		expect(defaultDocSec({}, '2-2-Б009')).toBe(7);
		expect(defaultDocSec({}, '1-1-0010')).toBe(5);
		expect(storyDocSec({docSec: 3}, '4-1-2000')).toBe(3);
	});

	it('поля в форме: docSec — номер или 0, showName — строка без краёв', () => {
		expect(normStoryBlock({story: true, docSec: 2, showName: '  −1 год. Письмо '})).toMatchObject({docSec: 2, showName: '−1 год. Письмо'});
		expect(normStoryBlock({story: true})).toMatchObject({docSec: 0, showName: ''});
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
			[{docSec: 3}, '4-1-2000'],
			[{docSec: 12}, '4-1-2000']
		].forEach(([more, title]) => expect(sec({more, title})).toBe(storyDocSec(more as AppGame, title as string)));
	});
});

describe('«Проверка» (Терминал-08)', () => {
	it('раздел не 1…10 — предупреждение у файла', () => {
		const blocks = [{id: 'f1', title: 'Ф', story: true, docSec: 12, showName: 'Ф', who: ['a1'], start: true}];
		const p = appProblems({...pack.game, blocks}).filter(x => /раздела/.test(x.text));

		expect(p.map(x => x.text)).toEqual(['Сюжетный файл «Ф»: раздела 12 нет (1–10) — файл будет в разделе по умолчанию']);
		expect(p[0].level).toBe('warn');
	});

	it('у раздела 9 нет своего названия, а файлы в нём есть — предупреждение; со своим — нет', () => {
		const blocks = [{id: 'f1', title: 'Ф', story: true, docSec: 9, showName: 'Ф', who: ['a1'], start: true}];
		const of = (story: AppGame) => appProblems({...pack.game, story, blocks}).filter(x => /у раздела 9/.test(x.text)).map(x => x.text);

		expect(of({})).toEqual(['Разделы файлов: у раздела 9 нет своего названия («Раздел 9») — вкладка «Сюжетные файлы»']);
		expect(of({docSecNames: ['', '', '', '', '', '', '', '', 'Свой']})).toEqual([]);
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
		const story = {...(pack.game.story ?? {}), docSecNames: ['', '', '', '', '', '', '', '', 'Свой девятый']};
		const game: AppGame = {...pack.game, story, blocks: pack.game.blocks.map((b: AppGame) => (b.id === id ? {...b, docSec: 8, showName: '+1 год. Запись'} : b))};
		const built = storyToGame(passagesOf(game), []).game;

		expect(built.blocks.find((b: AppGame) => b.id === id)).toMatchObject({docSec: 8, showName: '+1 год. Запись'});
		expect(built.story.docSecNames[8]).toBe('Свой девятый');
	});
});

describe('блок «Раскрытие» — движок 39', () => {
	it('версия 39; sg-published — один раз; разделы движка — те же девять', () => {
		expect(signalyEngineVersion).toBe(65);
		expect(signalyEngineBlock().match(/Macro\.add\('sg-published'/g)).toHaveLength(1);
		expect(signalyEngineBlock()).toContain(`var revealSecDefaults = ${JSON.stringify(docSecDefaults).replace(/","/g, "', '").replace('["', "['").replace('"]', "']")};`);
	});

	it('sec читается и пишется обратно; старое who не теряется', () => {
		const text = '<<sg-published sec "2, 5" who "2" audio "$x is true" columns 2 headings>>';
		const found = findBlocks(text);

		expect(found[0].values).toEqual({sec: '2, 5', who: '2', audio: '$x is true', columns: 2, headings: true});
		expect(findBlocks(writeBlock(found[0]))[0].values).toEqual(found[0].values);
	});

	it('836: искажённый файл — не в списке, пока глава центра меньше N (как SG.tabletOf телефона)', () => {
		const src = signalyEngineBlock();

		expect(src).toContain("rec.garble = Math.max(0, Math.round(Number(revVal(w.shift()))) || 0);");
		expect(src).toContain('return !(r.garble && chapter < r.garble);');
	});
});
