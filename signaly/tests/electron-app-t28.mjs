// Проверка программы (Electron), экспресс Т28 (06, 196, 526, 692; app/05, П-172; движок 62): «Сцены» → «Камеры телефонов», каналы в форме
// «Камера», время и помощь коллеги в форме «Терминал взлома», «важное» и «не чаще раза в N минут» в окне «Объявления».
// Запуск: TWEE=<шаблон> SHOT=<снимок.png> [PACKS=<папка с test-net-pack.sgpack>]
//   xvfb-run -a -s "-screen 0 1600x1000x24" node signaly/tests/electron-app-t28.mjs <playwright>
import {execFileSync} from 'child_process';
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require(process.argv[2] || 'playwright');
const {unzipSync, zipSync, strFromU8, strToU8} = require('fflate');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'signaly-t28-'));
const game = path.join(home, 'Игра СИГНАЛЫ');
const shot = name => (process.env.SHOT || path.join(home, 'shot.png')).replace('.png', `-${name}.png`);
const results = [];
const check = (name, ok, extra = '') => {
	results.push(ok);
	console.log(`${ok ? 'OK  ' : 'FAIL'} ${name} ${ok ? '' : String(extra).slice(0, 1500)}`);
};

const packs = process.env.PACKS || 'signaly/tests/.app-pack';
const packPath = path.join(packs, 'test-net-pack.sgpack');

if (!fs.existsSync(packPath)) {
	execFileSync('node', ['signaly/tools/app-pack.mjs'], {stdio: 'inherit'});
}

// в пакете для проверок нет кода с событием терминалу — добавляем два: обычный и с событием
const files = unzipSync(fs.readFileSync(packPath));
const source = JSON.parse(strFromU8(files['game.json']));
const withCode = path.join(home, 't28.sgpack');

source.codes.push({...source.codes[0], id: 't28a', code: 'Т28А', label: 'Без события', actions: []}, {...source.codes[0], id: 't28b', code: 'Т28Б', label: 'Помощь', actions: [{type: 'event', name: 'proba-help'}]});
files['game.json'] = strToU8(JSON.stringify(source));
fs.writeFileSync(withCode, zipSync(files));
const packTasks = (source.tasks || []).length;

fs.mkdirSync(game, {recursive: true});
fs.mkdirSync(path.join(game, 'media/video'), {recursive: true});
fs.mkdirSync(path.join(game, 'media/audio'), {recursive: true});
['a', 'b'].forEach(n => fs.writeFileSync(path.join(game, `media/video/t28-${n}.webm`), 'x'));
fs.writeFileSync(path.join(game, 'media/audio/t28.wav'), 'x');
const twee = path.join(home, '27_03_2025.twee');

fs.writeFileSync(twee, fs.readFileSync(process.env.TWEE, 'utf8').replace(/\s*$/, '\n') + `
:: Т28 Камера {"position":"100,1500","size":"100,100"}
Экран

:: Т28 Взлом {"position":"200,1500","size":"100,100"}
Экран
`);

const app = await electron.launch({
	executablePath: process.env.ELECTRON_BIN || require('electron'),
	args: ['--no-sandbox', 'electron-build/main/src/electron/main-process/index.js'],
	env: {...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, '.config')}
});
const win = await app.firstWindow();

await win.waitForLoadState('domcontentloaded');
await app.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows()[0].setBounds({x: 0, y: 0, width: 1600, height: 1000}));
await app.evaluate(({dialog}, dir) => {
	dialog.showOpenDialog = async () => ({canceled: false, filePaths: [dir]});
}, game);
win.on('dialog', d => d.accept());
await win.waitForTimeout(3000);

const btn = re => win.getByRole('button', {name: re});

check('программа — «Twine СИГНАЛЫ 2» со своими настройками', (await app.evaluate(({app}) => app.getName())) === 'Twine СИГНАЛЫ 2' &&
	(await app.evaluate(({app}) => app.getPath('userData'))).endsWith('Twine СИГНАЛЫ 2'));
await btn(/^Пропустить$/).click();
await win.getByRole('tab', {name: 'Библиотека'}).click();
await btn(/^Импорт$/).click();
await win.locator('input[type=file]').setInputFiles(twee);
await win.waitForTimeout(1000);
if (await btn(/Импортировать/).count()) await btn(/Импортировать/).last().click();
await win.waitForTimeout(1000);
await win.getByText('27,03,2025').first().click();
await win.getByRole('tab', {name: 'История'}).click();
await btn(/^Редактировать$/).first().click();
await win.waitForTimeout(1500);
await win.getByRole('tab', {name: 'История'}).click();
await btn(/^Подробности$/).click();
await win.waitForTimeout(500);
await btn(/Выбрать папку игры/).click();
await win.waitForTimeout(800);
await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').first().click();

const libDir = path.join(await app.evaluate(({app}) => app.getPath('documents')), 'Twine СИГНАЛЫ 2', 'Истории');
const storyFile = () =>
	fs
		.readFileSync(path.join(libDir, fs.readdirSync(libDir).find(f => f.startsWith('27_03_2025'))), 'utf8')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
		.replace(/&amp;/g, '&');
const passageText = name => (new RegExp(`<tw-passagedata[^>]*name="${name}"[^>]*>([\\s\\S]*?)</tw-passagedata>`).exec(storyFile()) || [])[1] || '';
const general = () => JSON.parse((/<<app-general>>(.*?)<<\/app-general>>/.exec(passageText('Приложение')) || [])[1] || '{}');
const appWin = () => win.locator('.signaly-app-window').first();
const field = (label, scope = appWin()) => scope.getByLabel(label, {exact: true});
const tool = async name => {
	await win.getByRole('tab', {name: 'История'}).click();
	await win.locator('button.icon-button', {hasText: new RegExp(`^${name}$`)}).first().click();
	await win.waitForTimeout(800);
};
const save = async () => {
	await appWin().getByRole('button', {name: 'Сохранить', exact: true}).click();
	await win.waitForTimeout(2500);
};

const passageIn = (file, name) => {
	const tag = new RegExp(`<tw-passagedata[^>]*name="${name}"[^>]*>`).exec(file);

	return tag ? file.slice(tag.index + tag[0].length, file.indexOf('</tw-passagedata>', tag.index)) : '';
};
const closeDialogs = async () => {
	await win.keyboard.press('Escape');
	await win.waitForTimeout(300);
	while ((await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').count()) > 0) {
		await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').first().click({timeout: 3000}).catch(() => {});
		await win.waitForTimeout(300);
	}
};

const taskLines = () => [...passageText('Приложение').matchAll(/<<app-task>>(.*?)<<\/app-task>>/g)].map(m => JSON.parse(m[1]));


// 1. Пакет — в историю.
await tool('Приложение');
await appWin().locator('input[type=file]').setInputFiles(withCode);
await appWin().locator('.signaly-app-pending').waitFor({timeout: 15000});
await appWin().getByRole('button', {name: 'Загрузить в историю'}).click();
await win.waitForFunction(() => document.querySelector('.signaly-app-message')?.textContent.includes('Загружено'), null, {timeout: 15000});
await win.waitForTimeout(2500);
check('пакет загружен, заданий столько же', taskLines().length === packTasks, String(taskLines().length));
await closeDialogs();



// 2. «Сцены» → «Камеры телефонов».
const tab = name => appWin().getByRole('tab', {name, exact: true}).click();

await tool('Приложение');
await tab('Сцены');
await tab('Камеры телефонов');
await field('Значок на телефоне, пока камера на терминале').check();
await appWin().getByRole('group', {name: 'Чьи камеры'}).locator('input[type=checkbox]').first().check();
await win.screenshot({path: shot('tcam')});
await save();
check('камеры телефонов: значок и один персонаж', general().tcam?.on !== false && general().tcam?.mark === true && general().tcam?.who?.length === 1, JSON.stringify(general().tcam));
await closeDialogs();

// 3. Формы блоков.
const panel = () => win.locator('.signaly-block-panel');
const unfocus = () => win.evaluate(() => document.activeElement.blur());
const editorText = () => win.evaluate(() => document.querySelector('.CodeMirror').CodeMirror.getValue());
const openPassage = async name => {
	await closeDialogs();
	await win.locator('.passage-card').filter({has: win.locator('h2', {hasText: new RegExp(`^${name}$`)})}).dblclick();
	await win.waitForTimeout(1000);
};
const add = async name => {
	await win.locator('.signaly-format-toolbar').getByRole('button', {name: /Добавить блок/}).click();
	await win.locator('.menu-button-menu').getByText(name, {exact: true}).click();
	await win.waitForTimeout(1500);
};
const edit = async (label, act) => {
	await unfocus();
	await act(panel().getByLabel(label, {exact: true}));
	await win.waitForTimeout(1500);
};
const number = async (label, value) => {
	await unfocus();

	const box = panel().getByRole('textbox', {name: new RegExp(`^${label}`)});

	await box.fill(value);
	await box.press('Enter');
	await win.waitForTimeout(1500);
};

await openPassage('Т28 Камера');
await add('Камера');
check('пока каналов нет — их настроек тоже', (await panel().getByLabel('Надпись под экраном', {exact: true}).count()) === 0);
await number('Каналов с телефонов игроков', '2');
await edit('Ролик 1', x => x.selectOption('media/video/t28-a.webm'));
await edit('Ролик 2', x => x.selectOption('media/video/t28-b.webm'));
await edit('Звук переключения', x => x.selectOption('media/audio/t28.wav'));
let value = await editorText();

check('каналы — в команде', /phones 2/.test(value) && /clip1 "media\/video\/t28-a\.webm"/.test(value) && /clip2 "media\/video\/t28-b\.webm"/.test(value) && /chsound "media\/audio\/t28\.wav"/.test(value), value);
await win.screenshot({path: shot('camera')});
await edit('Ролик 1', x => x.selectOption({label: '— нет —'}));
value = await editorText();
check('убрали первый ролик — второй на его месте', /clip1 "media\/video\/t28-b\.webm"/.test(value) && !/clip2/.test(value), value);

await openPassage('Т28 Взлом');
await add('Терминал взлома');
check('без времени помощь не предлагается', (await panel().getByLabel('Помощь коллеги', {exact: true}).count()) === 0);
await edit('Взлом на время', x => x.check());
await edit('Помощь коллеги', x => x.check());

const codes = await panel().getByLabel('Код в QR', {exact: true}).locator('option').evaluateAll(l => l.map(o => o.value).filter(Boolean));

check('коды — только с событием терминалу; первый выбран сам', codes.join() === 'Т28Б' && (await panel().getByLabel('Код в QR', {exact: true}).inputValue()) === 'Т28Б', JSON.stringify(codes));
await edit('Кого звать', x => x.fill('2, 3'));
value = await editorText();
check('время и помощь — в команде', /time 90/.test(value) && /help 30/.test(value) && /helpcode "?Т28Б/.test(value) && /helpevent "?proba-help/.test(value) && /helpwho "2, 3"/.test(value), value);
await win.screenshot({path: shot('hack')});
await closeDialogs();

// 4. Объявления.
const say = win.locator('.signaly-announce-window');
const sayField = label => say.getByLabel(label, {exact: true});

await tool('Объявления');
await say.getByRole('button', {name: '+ Объявление'}).click();
await sayField('Название').fill('Т28');
await sayField('Событие').fill('t28');
check('без записи «важное» не предлагается', (await sayField('Важное — всегда с голосом').count()) === 0);
await sayField('Запись').selectOption('media/audio/t28.wav');
check('без текста — предупреждение', (await say.getByText('показать будет нечего: Т28').count()) === 1);
await sayField('Важное — всегда с голосом').check();
check('важное — предупреждения нет', (await say.getByText('показать будет нечего').count()) === 0);

const gap = say.getByRole('textbox', {name: /^Короткие с голосом — не чаще раза в/});

await gap.fill('15');
await gap.press('Enter');
await win.screenshot({path: shot('announce')});
await say.getByRole('button', {name: 'Сохранить', exact: true}).click();
await win.waitForTimeout(2500);

const said = passageText('Объявления');

check('объявления: счёт и «важное» — в экране', said.includes('<<sg-announce-gap 15>>') && /<<sg-announce "Т28" event t28 important audio "media\/audio\/t28\.wav">>/.test(said.replace(/event "t28"/, 'event t28')), said);

await app.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);
