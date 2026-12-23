// Экспресс Т16 (К7; app/05, П-148, П-149): поля хода главы, имена, прибор до главы, авторежим — пакет туда и обратно; «Проверка»;
// «С телефонов» → «Ход главы». Проверка в игре — day-play.
import {AppGame, diffGames, gameToStory, StoryPassage, storyToGame} from '../signaly-app';
import {storyAppProblems} from '../signaly-app-check';
import {awayOf, normFlow, normInter} from '../signaly-app-flow';
import {defaultTexts} from '../signaly-app-model';
import {infCfg, normTask, taskOps} from '../signaly-app-tasks';
import {signalyEngineBlock} from '../signaly-engine';
import {renameScreen} from '../signaly-rename';
import {defaultPhones, readTicker, writePhones, writeTicker} from '../signaly-ticker';

const passagesOf = (pack: AppGame) => {
	const story = gameToStory([], pack, []);

	return [
		{name: 'Приложение', tags: ['app-settings'], text: story.settingsText},
		{name: 'Коды', tags: ['sg-codes'], text: story.codesText}
	] as unknown as StoryPassage[];
};
const pack = (x: AppGame): AppGame => ({version: 1, masterCode: '99999999', accounts: [{id: 'a1', name: 'Один', num: '1', login: '1'}], chapters: [{id: 'c1', name: 'Первая'}, {id: 'c2', name: 'Вторая', code: '22222'}], codes: [], blocks: [], ...x});

it('умолчания: пауза — у всех, кроме последней; стирать переписку — со второй; интерлюдия — чёрная, 10 и 25 минут', () => {
	expect([0, 1, 2].map(i => normFlow({}, i, 3)).map(f => [f.pause, f.wipe])).toEqual([[true, false], [true, true], [false, true]]);
	expect(normFlow({limit: '240', pause: false, wipe: 0}, 0, 3)).toMatchObject({limit: 240, pause: false, wipe: false, screen: '', reboot: false});
	expect(normInter(undefined)).toEqual({on: false, title: '', sub: '', screen: 'black', topics: [], who: {}, btnMin: 10, autoMin: 25, dark: true});
	expect(normInter({btnMin: 0, autoMin: 0, dark: false, topics: ['а', ' ', 'б'], who: {a1: ['в', '']}})).toMatchObject({btnMin: 0, autoMin: 0, dark: false, topics: ['а', 'б'], who: {a1: ['в']}});
	expect(awayOf({})).toEqual({ask: 15, self: 20});
	expect(awayOf({away: {ask: 0, self: '5'}})).toEqual({ask: 0, self: 5});
	expect(infCfg({}).rest).toBe(10);
	expect(taskOps).toContain('drop');
	['dayForced', 'taskOrderSys', 'pauseLine', 'interBtn', 'extraHelp'].forEach(k => expect(defaultTexts[k]).toBeTruthy());
});

it('пакет туда и обратно: поля хода главы, имена, прибор «до главы», награда на двоих', () => {
	const full = pack({
		accounts: [{id: 'a1', name: 'Один', num: '1', login: '1', names: {2: 'Иной'}}],
		chapters: [
			{id: 'c1', name: 'Первая', limit: 240, endTitle: 'К', endText: 'т', inter: {on: true, topics: ['тема'], who: {a1: ['своя']}}},
			{id: 'c2', name: 'Вторая', code: '22222', screen: 'red', sub: 'с', reboot: true, wipe: false}
		],
		apps: [{id: 'p1', name: 'Д', till: 1}],
		away: {ask: 5, self: 0},
		tasks: [normTask({id: 't', who: ['a1'], actions: [{type: 'task', task: 't', op: 'drop', accs: ['a1']}, {type: 'term', name: 'x', cmp: 'min', cmpVar: 'x'}]})]
	});
	const back = storyToGame(passagesOf(full)).game;

	expect(diffGames(full, back, {}, {})).toEqual([]);
	expect(back.accounts[0].names).toEqual({2: 'Иной'});
	expect(back.chapters[0].inter).toEqual(full.chapters[0].inter);
	expect(back.tasks[0].actions).toEqual(full.tasks[0].actions);
	// старый пакет без полей и новый с умолчаниями — не отличие
	expect(diffGames(pack({}), pack({chapters: [normFlow({id: 'c1', name: 'Первая'}, 0, 2), normFlow({id: 'c2', name: 'Вторая', code: '22222'}, 1, 2)], away: {ask: 15, self: 20}}), {}, {})).toEqual([]);
});

it('«Проверка»: срок позже предела, интерлюдия без паузы и тем, награда на двоих без личной переменной', () => {
	const say = (x: AppGame) => storyAppProblems(passagesOf(pack(x))).map(p => p.text).join('\n');
	const inter = (y: AppGame, z: AppGame = {}) => ({chapters: [{id: 'c1', name: 'Первая', inter: {on: true, topics: ['т'], ...y}, ...z}, {id: 'c2', name: 'Вторая', code: '22222'}]});

	expect(say({chapters: [{id: 'c1', name: 'Первая', limit: 60}, {id: 'c2', code: '22222'}], tasks: [normTask({id: 't', title: 'Т', openMin: 90})]})).toContain('после предела главы (60 мин)');
	expect(say(inter({}, {pause: false}))).toContain('паузы после дня нет');
	expect(say(inter({btnMin: 30}))).toContain('раньше, чем появится кнопка (30 мин)');
	expect(say(inter({topics: []}))).toContain('ни одной темы');
	expect(say(inter({}))).not.toContain('интерлюдия');
	expect(say({tasks: [normTask({id: 't', title: 'Т', who: ['a1'], actions: [{type: 'term', name: 'x', cmp: 'max', cmpVar: ''}]})]})).toContain('нужна личная переменная');
});

it('«С телефонов» → «Ход главы»: слова пишутся, читаются и известны движку; экран после интерлюдии переименовывается', () => {
	const text = '/* */\n<<sg-ticker "Start">>';
	const phones = {...defaultPhones, dayOn: false, interImg: 'media/img/sea.jpg', dayMusic: 'media/audio/q.mp3', dayVolume: 20, chapSound: 'media/audio/c.mp3', chapVolume: 50, chapSec: 9, after1: 'Утро', after2: 'Вечер'};
	const args = /Macro\.add\('sg-phones'[\s\S]*?\);/.exec(signalyEngineBlock())![0];

	expect(writePhones(defaultPhones)).toBe('');
	expect(readTicker(writeTicker(text, {...readTicker(text, 'Start'), phones}), 'Start').phones).toEqual(phones);
	['interimg', 'daymusic', 'dayvolume', 'chapsound', 'chapvolume', 'chapsec', 'after1', 'after2', 'noday'].forEach(w => expect(args).toContain(`'${w}'`));
	expect(renameScreen(writePhones(phones), 'Утро', 'Рассвет')).toContain('after1 "Рассвет"');
});
