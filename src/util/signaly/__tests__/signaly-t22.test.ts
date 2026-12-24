// Экспресс Т22 (К12; app/05, П-158…П-160): сцены — пакет туда и обратно, «Проверка», QR; блок «Синтез», слова строки событий. Проверка
// в игре — scenes-play, test-terminal-play.
import {AppGame, diffGames, gameToStory, StoryPassage, storyToGame} from '../signaly-app';
import {storyAppProblems} from '../signaly-app-check';
import {defaultTexts} from '../signaly-app-model';
import {qrList} from '../signaly-app-qr';
import {normBag, normDuel, normPsy, normRest, normTheft, normTrip} from '../signaly-app-scenes';
import {readCodes} from '../signaly-codes';
import {signalyEngineBlock} from '../signaly-engine';
import {renameScreen} from '../signaly-rename';
import {findBlocks, newBlock, writeBlock} from '../signaly-screen-blocks';
import {defaultPhones, readTicker, writePhones, writeTicker} from '../signaly-ticker';

const passagesOf = (pack: AppGame) => {
	const story = gameToStory([], pack, []);

	return [
		{name: 'Приложение', tags: ['app-settings'], text: story.settingsText},
		{name: 'Коды', tags: ['sg-codes'], text: story.codesText}
	] as unknown as StoryPassage[];
};
const pack = (x: AppGame): AppGame => ({
	version: 1, masterCode: '99999999', accounts: [{id: 'a1', name: 'Один', num: '1', login: '1'}], chapters: [{id: 'c1', name: 'Первая'}], apps: [], codes: [], blocks: [], ...x
});
const full = pack({
	duel: {on: true, lives: 3, doseLeft: -1},
	theft: {on: true, boss: 'a1', blockMin: [5]},
	bags: [{id: 'b1', name: 'Б', code: '11', items: [{id: 'i1', text: 'н'}]}],
	trips: [{id: 't1', name: 'Э', code: '12', points: [{id: 'p1', title: 'Т', code: '13'}]}],
	rest: {on: true, code: '14', music: [{id: 'm1', code: '15', title: 'М'}]},
	psy: [{id: 'y1', title: 'П', by: 'a1', steps: [{q: '?', a: [{short: 'а'}, {short: 'б'}]}]}]
});

it('умолчания', () => {
	expect(normDuel({})).toMatchObject({on: false, scene: true, pickSec: 5, lives: 2, fallMin: 13, doseLeft: 5});
	expect(normDuel({doseLeft: -9}).doseLeft).toBe(-1);
	expect(normTheft({})).toMatchObject({detectMin: [1, 3], usedMin: [10, 15], moreMin: 3, shameCh: 2, except: {}});
	expect(normBag({id: 'b'})).toMatchObject({name: 'Багаж', ch: 1, n: 4, items: []});
	expect(normTrip({points: [{}]}).points[0]).toMatchObject({need: 1, opt: false, who: []});
	expect(normRest({})).toMatchObject({min: 10, perCh: 2, gapMin: 60, music: []});
	expect(normPsy({steps: [{}]}).steps[0].a).toHaveLength(2);
	['restPick', 'blkTitle', 'tripWrong', 'duelFire', 'synthGive', 'sceneScan', 'sceneScanHint', 'restMate'].forEach(k => expect(defaultTexts[k]).toBeTruthy());
});

it('пакет туда и обратно; умолчания приложения — не отличие; QR сцен — в списке', () => {
	const passages = passagesOf(full);
	const back = storyToGame(passages).game;

	expect(diffGames(full, back, {}, {})).toEqual([]);
	['duel', 'theft', 'bags', 'trips', 'rest', 'psy'].forEach(k => expect(back[k]).toEqual(full[k]));
	expect(diffGames(pack({}), pack({duel: normDuel({}), theft: normTheft({}), rest: normRest({}), bags: [], trips: [], psy: []}), {}, {})).toEqual([]);
	expect(qrList(back, readCodes(passages[1].text)).filter(x => x.group === 'scenes').map(x => x.code)).toEqual(['11', '12', '13', '14', '15']);
});

it('«Проверка» — как у приложения; файлы сцен — есть ли', () => {
	const say = (x: AppGame, files?: string[]) => storyAppProblems(passagesOf(pack(x)), files).map(p => p.text).join('\n');

	expect(say(full)).not.toMatch(/Рекреация|Тест «|Кражи|Багаж|Экспедиция/);
	// В3 (П-169): сцене после выстрела нужны сведения и хранилище-синтезатор
	expect(say(full)).toMatch(/не выбран блок сведений[^]*некуда отдавать дозы/);

	const scene = pack({duel: {on: true, fallInfo: 'b'}, blocks: [{id: 'b', title: 'С'}], res: [{id: 'r', name: 'Р', var: 'r'}], boxes: [{id: 'x', name: 'Х', code: '99', var: 'v', res: 'r'}]});
	const block = gameToStory([], scene, []).blocks[0];

	expect(storyAppProblems([...passagesOf(scene), {name: block.name, tags: ['app-block'], text: block.text} as unknown as StoryPassage]).map(p => p.text).join()).not.toMatch(/Потасовка:/);
	expect(say({duel: {on: true, scene: false}})).not.toMatch(/Потасовка:/);
	expect(say({rest: {on: true}, theft: {on: true}, bags: [{name: 'Б'}], trips: [{name: 'Э'}], psy: [{title: 'П', steps: [{}]}]})).toMatch(
		/Рекреация: нужны QR[\s\S]*не выбран ведущий[\s\S]*вопрос 1[\s\S]*не выбран капитан[\s\S]*Багаж «Б»: нет QR[\s\S]*нет QR входа[\s\S]*нет обязательных точек/
	);
	expect(say({duel: {on: true, fallAudio: 'з.mp3'}}, [])).toContain('нет файла з.mp3');
	expect(say({duel: {on: true, fallBy: {a1: 'своя.mp3'}}}, [])).toContain('нет файла своя.mp3');
});

it('блок «Синтез» и слова сцен — туда и обратно', () => {
	const text = '<<sg-synth title "С" box "Q" extra 7 exit "Экран" always>>';
	const phones = {...defaultPhones, shame: 'СЛОВО', shameSec: 30, shameOn: false, sceneMusic: 'a.mp3', sceneVolume: 70};
	const base = '/* */\n<<sg-ticker "Start">>';

	expect(writeBlock(findBlocks(text)[0])).toBe(text);
	expect(findBlocks(writeBlock(newBlock('synth')))[0].type).toBe('synth');
	expect(renameScreen(text, 'Экран', 'Другой')).toContain('exit "Другой"');
	expect(writePhones(defaultPhones)).toBe('');
	expect(readTicker(writeTicker(base, {...readTicker(base, 'Start'), phones}), 'Start').phones).toEqual(phones);
	["Macro.add('sg-synth'", "'scenemusic'", "'noshame'"].forEach(x => expect(signalyEngineBlock()).toContain(x));
});
