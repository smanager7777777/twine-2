// Сверка-2: списки и умолчания Twine — те же, что у приложения (public/signaly-app/logic.js, код плеера предпросмотра).
import {readFileSync} from 'fs';
import {join} from 'path';
import * as vm from 'vm';
import {actionTypes, defaultTexts, menuIconDefaults, menuIconDocs, menuIconItems, menuIconSections, menuIconTabs} from '../signaly-app-model';
import {AppLogic, runDefaults, screenEvents, slowOf} from '../signaly-app-run';
import {docSecDefaults, docSecOrder} from '../signaly-app-story';

let SG: AppLogic;

beforeAll(() => {
	const box: Record<string, unknown> = {console, setTimeout, Date, Math, JSON};

	box.window = box;
	vm.runInNewContext(readFileSync(join(__dirname, '../../../../public/signaly-app/logic.js'), 'utf8'), box);
	SG = box.SG as AppLogic;
});

const plain = (x: unknown) => JSON.parse(JSON.stringify(x));

it('надписи и виды действий', () => {
	expect(plain(SG.DEFAULT_TEXTS)).toEqual(defaultTexts);
	expect(Object.keys(SG.ACTIONS).filter(k => !actionTypes.includes(k as never))).toEqual([]);
});

it('иконки: рисунки те же, в конструкторе — все, что телефон рисует', () => {
	const app = plain({...SG.MENU_ICONS, ...SG.SEC_ICONS});

	Object.keys(menuIconDefaults).forEach(k => expect([k, menuIconDefaults[k]]).toEqual([k, app[k]]));
	// tasks, chat, code рисуются иконками вкладок; «СКАНЕРА» и SSTV в меню телефона нет (Т69-2 а, Т60-У19)
	expect(Object.keys(app).filter(k => ![...menuIconTabs, ...menuIconSections, ...menuIconDocs, ...menuIconItems].includes(k)).sort()).toEqual(['chat', 'code', 'scan', 'sstv', 'tasks']);
});

it('разделы файлов ДОК: ключи, названия, порядок', () => {
	expect(plain(SG.DOC_TABS)).toEqual(menuIconDocs);
	expect(plain(SG.DOC_NAMES)).toEqual(docSecDefaults);
	expect(plain(SG.DOC_ORDER)).toEqual(docSecOrder);
});

it('события экранов терминала: в кавычках у обычных экранов; пакет телефонов и скрипты — нет', () => {
	const seen = screenEvents([
		{tags: ['t-red'], text: '<<link "Начать">><<sg-net event "гонг">><</link>> <<sg-cascade text "' + 'д'.repeat(200) + '" failevent "провал" winevent \'победа\'>>'},
		{tags: ['app-block'], text: '{"event":"из-пакета"}'},
		{tags: ['script'], text: 'x = "код"'}
	]);

	expect(['гонг', 'провал', 'победа', 'из-пакета', 'код'].map(x => seen.has(x))).toEqual([true, true, true, false, false]);
});

it('«Во сколько раз задания дольше» — из истории; нет или меньше 1 — как у окна', () => {
	expect([{termSlow: 1.6}, {}, {termSlow: 0}, {termSlow: 'x'}, {termSlow: 99}].map(slowOf)).toEqual([1.6, runDefaults.slow, runDefaults.slow, runDefaults.slow, 10]);
	expect(SG.normalize({termSlow: 1.6, termPlan: [{ch: 1, min: 3, event: 'гонг'}]})).toMatchObject({termSlow: 1.6, termPlan: [{ch: 1, min: 3, event: 'гонг'}]});
});
