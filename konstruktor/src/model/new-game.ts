// Конструктор СИГНАЛЫ (КН-12): «Новая игра» — файл истории, который уже играется: начало, главный экран, запертая дверь и то, что
// за ней; одна глава, два персонажа, файл, задание и код. Дальше автор добавляет своё. Готовых игр программа не знает: всё, что
// видят игроки, лежит в файле и правится.

import {appearanceBlock, defaultAppearance, withEngine} from '../../../src/util/signaly/signaly-appearance';
import {appBlockTag, AppGame, appSettingsName, appSettingsTag, jsonText, writeSettings} from '../../../src/util/signaly/signaly-app';
import {badgeCode, blockHeadLine, newAccount, newSettings, randomDigits, uid} from '../../../src/util/signaly/signaly-app-model';
import {newTask} from '../../../src/util/signaly/signaly-app-tasks';
import {codesPassageName, codesTag, defaultTexts, newEntry, newPerson, Person, writeCodes} from '../../../src/util/signaly/signaly-codes';
import {framedLook, kindsBlock, newKind, textLook} from '../../../src/util/signaly/signaly-kinds';
import {variablesBlock} from '../../../src/util/signaly/signaly-variables';
import {safeText} from '../live-dom';
import {baseCss, frameCss} from './base-styles';
import {chaptersName, chaptersTag, writeChapters} from './chapters';
import {OutPassage, writePassage} from './story-file';

export const newGameNames = {door: 'Дверь', event: 'Дверь открыли', files: 'Файлы для всех', home: 'Главный экран', inside: 'За дверью', start: 'Начало'};
/** Разделы файлов на телефоне и на терминале: у телефонов без своих названий они — от другой игры. */
const sections = ['Документы', 'Новости', 'Плакаты', 'Видео', 'Архив', 'Записи', 'Письма', 'Найденное', 'Разное', 'Объявления'];

const uuid = () =>
	'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'
		.replace(/[xy]/g, c => (c === 'x' ? Math.floor(Math.random() * 16) : 8 + Math.floor(Math.random() * 4)).toString(16))
		.toUpperCase();

export interface NewGame {
	ifid: string;
	text: string;
}

/** Стили новой игры: общее оформление, кнопки, рамки. */
export function newGameCss(): string {
	const kinds = [{...newKind('', 'Обычный', '#00cc00'), link: textLook('#8dffb0', '#ffffff')}, newKind('amber', 'Янтарный', '#ffbf00'), {...newKind('red', 'Красный', '#ff5a4a'), button: framedLook('#ff5a4a', '#2a0000')}];

	return [appearanceBlock({...defaultAppearance, startText: 'Нажмите, чтобы начать'}), kindsBlock({kinds, places: []}), frameCss + baseCss].join('\n\n');
}

export function newGame(title: string): NewGame {
	const n = newGameNames;
	const ifid = uuid();
	const name = title.replace(/\s+/g, ' ').trim() || 'Новая игра';
	const used = new Set<string>();
	const people: Person[] = [];
	const settings = newSettings(name);

	used.add(String(settings.masterCode));
	for (let i = 0; i < 2; i++) {
		const person = newPerson(people);
		const account: AppGame = {...newAccount(used), name: `Персонаж ${person.id}`, modules: ['chat', 'notes', 'photo']};

		used.add(String(account.login)).add(badgeCode(account));
		people.push({...person, phone: jsonText(account), variable: ''});
	}

	const code = randomDigits(4, used);
	const open = 'door-open';
	const [chapter] = settings.chapters;
	const task = {...newTask(1), doneEvent: open, mode: 'team', text: 'Код двери — в «Памятке»: первый значок внизу → «Документы». Введите его на терминале: «Главный экран» → «Дверь».', title: 'Открыть дверь'};
	const app = writeSettings({
		...settings,
		chapters: [{...chapter, code: randomDigits(5, used)}],
		chat: {master: 'Мастер'},
		fileMins: {},
		story: {docSecNames: sections},
		taskMins: {},
		tasks: [task],
		texts: {blkBoth: 'ОБРАТИТЕСЬ К МАСТЕРУ ИЛИ К ВЛАДЕЛЬЦУ', blkText: 'ОБРАТИТЕСЬ К МАСТЕРУ', cascNo: 'Это чинит другой персонаж.', restBusy: 'Он отдыхает. Дать задание?'},
		// Первая сборка поставит 1.
		version: 0
	});
	const codes = writeCodes('', {
		codes: [
			{
				...newEntry(),
				actions: [{a: open, b: '', op: 'event', to: '', type: 'net'}],
				code,
				// И сразу на экран: без сети (терминал открыли просто посмотреть) своё событие не вернётся.
				goto: n.inside,
				label: 'Дверь',
				phone: jsonText({actions: [{name: open, type: 'event'}], answer: 'Замок щёлкнул.', id: uid('k')}),
				where: 'both'
			}
		],
		people,
		texts: defaultTexts
	});
	const at = (x: number, y: number) => ({height: 100, left: x, top: y, width: 100});
	const back = `<div class="t-foot">[[◄ НАЗАД|${n.home}]]</div>`;
	const passages: OutPassage[] = [
		{...at(0, 0), name: 'StoryInit', tags: [], text: variablesBlock([])},
		{...at(0, 125), name: appSettingsName, tags: [appSettingsTag], text: app},
		{...at(0, 250), name: codesPassageName, tags: [codesTag], text: codes},
		{...at(0, 375), name: chaptersName, tags: [chaptersTag], text: writeChapters([{items: [n.start, n.home, n.files, n.door, n.inside, n.event], name: String(chapter.name)}])},
		{...at(200, 0), name: n.start, tags: ['t-black'], text: `<div class="t-mid">${safeText(name)}\n\n<<link "НАЧАТЬ ИГРУ">><<sg-net chapter 1>><<goto "${n.home}">><</link>></div>`},
		{
			...at(325, 0),
			name: n.home,
			tags: [],
			text: `<div class="t-head">ГЛАВНЫЙ ЭКРАН</div><<sg-systems title "КУДА ПОЙТИ" columns 2>>\n<<sg-system "Дверь" goto "${n.door}">>\n<<sg-system "Файлы для всех" goto "${n.files}">>\n<</sg-systems>>`
		},
		{
			...at(325, 125),
			name: n.files,
			tags: [],
			text: `<div class="t-head">ФАЙЛЫ ДЛЯ ВСЕХ</div><<sg-bridge title "РАЗДЕЛЫ" columns 2 empty "Здесь пока пусто">>\n${back}`
		},
		{
			...at(450, 0),
			name: n.door,
			tags: [],
			text: `<div class="t-head">ДВЕРЬ</div><div class="t-box">Дверь закрыта. Введите код.\n\n<<sg-code table button "ОТКРЫТЬ" digits clear>>\n<<sg-wrong title "Ошибка">>Неверный код\n<</sg-code>></div>${back}`
		},
		{
			...at(575, 0),
			name: n.inside,
			tags: ['t-blue'],
			text: `<div class="t-head">ЗА ДВЕРЬЮ</div><div class="t-box">Дверь открыта — вы справились.\n\nЭто конец примера. Поменяйте слова, добавьте экраны, персонажей и задания: дальше — ваша игра.</div>${back}`
		},
		{...at(700, 0), name: n.event, tags: ['sg-event'], text: `<<sg-event setup.phone("event", "${open}") gt 0>>\n<<goto "${n.inside}">>`},
		{
			...at(200, 250),
			name: `${sections[0]}/Памятка`,
			tags: [appBlockTag],
			text: `${blockHeadLine({chapter: 1, garble: 0, id: uid('b'), rest: [], share: false, start: true, who: []})}\n**Для всех.**\n\nЗа дверью — то, что вы ищете. Код двери: **${code}**.\n\nВведите его на терминале: «Главный экран» → «Дверь».`
		}
	];
	const data = {format: 'SugarCube', 'format-version': '2.37.3', ifid, start: n.start, 'tag-colors': {'app-block': 'blue', 'app-settings': 'purple', 'sg-event': 'green'}, zoom: 1};

	return {
		ifid,
		text: [
			`:: StoryTitle\n${name}\n\n\n`,
			`:: StoryData\n${JSON.stringify(data, null, 2)}\n\n\n`,
			`:: StoryScript [script]\n${withEngine('').trim()}\n\n\n`,
			`:: StoryStylesheet [stylesheet]\n${newGameCss()}\n\n\n`,
			...passages.map(writePassage)
		].join('')
	};
}
