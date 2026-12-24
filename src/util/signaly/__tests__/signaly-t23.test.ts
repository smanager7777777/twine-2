// Экспресс Т23 (К13; app/05, П-161): объявления терминала туда и обратно; речь с телефонов, сирена, голосование окном — пакет. Проверка в
// игре — announce-play, test-terminal-play.
import {announceProblems, newAnnounce, readAnnounces, writeAnnounce, writeAnnounces} from '../signaly-announce';
import {AppGame, diffGames, gameToStory, StoryPassage, storyToGame} from '../signaly-app';
import {storyAppProblems} from '../signaly-app-check';
import {normSpeech, sirenSecOf} from '../signaly-app-scenes';
import {signalyEngineBlock} from '../signaly-engine';
import {renameScreen} from '../signaly-rename';

it('объявление: все поля туда и обратно, умолчания не пишутся, незнакомое слово остаётся', () => {
	const full = {...newAnnounce('Имя'), start: 'chapter' as const, chapter: 3, minutes: 20, delay: 10, text: 'а "б"\\nв', audio: 'a.mp3', volume: 70, view: 'line' as const, music: 'pause' as const, silence: 5, done: 'д', timer: 180, timerat: 60, timertext: 'Т', timerend: 'К', timerevent: 'е', timergoto: 'Экран'};

	expect(readAnnounces(writeAnnounce(full))).toEqual([full]);
	expect(readAnnounces(writeAnnounce({...full, text: 'а\\nб \'в\' "г"'}))[0].text).toBe('а\\nб \'в\' "г"');
	expect(writeAnnounce({...newAnnounce('Имя'), event: 'e'})).toBe('<<sg-announce "Имя" event "e">>');
	expect(writeAnnounce({...newAnnounce('Имя'), start: 'manual'})).toBe('<<sg-announce "Имя" manual>>');
	expect(writeAnnounce(readAnnounces('<<sg-announce "И" event "e" новое>>')[0])).toContain('новое');
});

it('условие из одной переменной — в кавычках: движок проверяет его каждый раз', () => {
	const line = writeAnnounce({...newAnnounce('И'), start: 'when', when: '$open'});

	expect(line).toBe('<<sg-announce "И" when "$open">>');
	expect(readAnnounces(line)[0]).toMatchObject({start: 'when', when: '$open'});
});

it('экран: чужой текст не трогается, порядок — как в списке; экран таймера переименовывается', () => {
	const text = '/* моё */\n<<sg-announce "А" event "a">>\n<<sg-announce "Б" event "b" timer 60 timergoto "Конец">>';
	const [a, b] = readAnnounces(text);

	expect(writeAnnounces(text, [b, a])).toBe('/* моё */\n<<sg-announce "Б" event "b" timer 60 timergoto "Конец">>\n<<sg-announce "А" event "a">>');
	expect(writeAnnounces('', [a])).toMatch(/^\/\* СИГНАЛЫ[\s\S]*<<sg-announce "А" event "a">>$/);
	expect(renameScreen(text, 'Конец', 'Финал')).toContain('timergoto "Финал"');
	["Macro.add('sg-announce'", "Macro.add('sg-say'"].forEach(m => expect(signalyEngineBlock()).toContain(m));
});

it('что мешает: без названия, одинаковые, без начала, пустые', () => {
	const x = newAnnounce('А');

	expect(announceProblems([x, {...x, event: 'e', text: 'т'}, newAnnounce(' ')])).toEqual({emptyName: true, duplicates: ['А'], noStart: ['А', ' '], silent: ['А', ' '], noLine: []});
});

it('речь с телефонов, сирена, голосование: пакет туда и обратно; умолчания — не отличие; файлы проверяются', () => {
	const pack = (x: AppGame): AppGame => ({version: 1, masterCode: '99999999', accounts: [{id: 'a1', name: 'Один', num: '1', login: '1'}], chapters: [{id: 'c1', name: 'Первая'}], apps: [], codes: [], blocks: [], ...x});
	const passagesOf = (x: AppGame) => {
		const story = gameToStory([], x, []);

		return [
			{name: 'Приложение', tags: ['app-settings'], text: story.settingsText},
			{name: 'Коды', tags: ['sg-codes'], text: story.codesText}
		] as unknown as StoryPassage[];
	};
	const full = pack({speeches: [{id: 's1', name: 'Р', files: ['a.mp3'], sec: 4}], alarms: [{id: 'r1', name: 'А', sirenSec: 0}], votes: [{id: 'v1', name: 'Г', options: ['а', 'б'], win: true}]});
	const back = storyToGame(passagesOf(full)).game;

	expect(diffGames(full, back, {}, {})).toEqual([]);
	expect(back.speeches).toEqual(full.speeches);
	expect(normSpeech({id: 's'})).toEqual({id: 's', name: 'Речь', files: [], sec: 5, spread: 2});
	expect([sirenSecOf({}), sirenSecOf({sirenSec: 0}), sirenSecOf({sirenSec: '3'})]).toEqual([10, 0, 3]);
	expect(diffGames(pack({alarms: [{id: 'r'}], votes: [{id: 'v'}]}), pack({speeches: [], alarms: [{id: 'r', sirenSec: 10}], votes: [{id: 'v', win: false, quiet: false}]}), {}, {})).toEqual([]);
	expect(storyAppProblems(passagesOf(full), []).map(p => p.text).join('\n')).toContain('Речь «Р»: нет файла a.mp3');
});
