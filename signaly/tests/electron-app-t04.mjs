// Проверка программы (Electron), Терминал-04: формы Twine для новых полей приложения (П38, П39): «Свои звуки» —
// события «напоминание о непрочитанном файле» и «Прочтено»; «Общее» — «Общий код действует до главы» и иконки
// меню 9×9; «Коды» → «Сотрудники» — свой код настроек и «Раздать 1111…8888 по порядку»; у кода телефона —
// «Название в «Функциях»»; «Опубликовать пакет» — те же поля. Пакет — test-net-pack.sgpack последнего релиза
// signaly-app (node signaly/tools/app-pack.mjs; ответ Ф-13 б).
// Запуск: TWEE=<шаблон> SHOT=<снимок.png> [PACKS=<папка с test-net-pack.sgpack>]
//   xvfb-run -a -s "-screen 0 1600x1000x24" node signaly/tests/electron-app-t04.mjs <playwright>
import {execFileSync} from 'child_process';
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require(process.argv[2] || 'playwright');
const {unzipSync, strFromU8} = require('fflate');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'signaly-t04-'));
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

const source = JSON.parse(strFromU8(unzipSync(fs.readFileSync(packPath))['game.json']));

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
await win.locator('input[type=file]').setInputFiles(process.env.TWEE);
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
const chaptersOf = () => [...passageText('Приложение').matchAll(/<<app-chapter>>(.*?)<<\/app-chapter>>/g)].map(m => JSON.parse(m[1]));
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

const people = () => [...passageText('Коды').matchAll(/<<sg-person "([^"]+)"[^>]*phone '(\{.*?\})'>>/g)].map(m => ({num: m[1], ...JSON.parse(m[2].replace(/\\'/g, "'").replace(/\\\\/g, '\\'))}));
const phoneOf = code => {
	const m = new RegExp(`<<sg-entry "${code}"[^>]*>>[\\s\\S]*?<<sg-phone>>(.*)`).exec(passageText('Коды'));
	return m ? JSON.parse(m[1]) : undefined;
};
const sounds = () => appWin().locator('.signaly-app-sound-row');
const icon = k => appWin().locator(`.signaly-app-icon[data-icon="${k}"]`);
const pixel = (k, r, c) => icon(k).locator('.signaly-app-icon-grid button').nth(r * 9 + c);

// 1. Пакет приложения из релиза — в историю.
await tool('Приложение');
await appWin().locator('input[type=file]').setInputFiles({name: 'СЕТЬ-ТЕСТ.sgpack', mimeType: 'application/zip', buffer: fs.readFileSync(packPath)});
await appWin().locator('.signaly-app-pending').waitFor({timeout: 15000});
await appWin().getByRole('button', {name: 'Загрузить в историю'}).click();
await win.waitForFunction(() => document.querySelector('.signaly-app-message')?.textContent.includes('Загружено'), null, {timeout: 15000});
await win.waitForTimeout(2500);
const ownSounds = source.soundSet.filter(s => ['remind', 'read'].includes(s.ev)).length;

check('пакет загружен: свои звуки «напоминание» и «Прочтено» — в пассаже «Приложение»', ownSounds === 2 &&
	JSON.stringify(general().soundSet) === JSON.stringify(source.soundSet), JSON.stringify(general().soundSet));

// 2. «Общее»: свои звуки двух новых событий, общий код до главы, иконки.
await appWin().getByRole('tab', {name: 'Общее'}).click();
await win.waitForTimeout(400);
const legends = await sounds().locator('legend').allInnerTexts();

check('«Свои звуки»: строки «напоминание о непрочитанном файле» и «Прочтено» из пакета', legends.includes('напоминание о непрочитанном файле') && legends.includes('Прочтено'), legends.join(' | '));
await appWin().getByRole('button', {name: '+ Свой звук'}).click();
await win.waitForTimeout(300);
await sounds().last().getByLabel('Событие', {exact: true}).selectOption({label: 'Прочтено'});
await sounds().last().getByLabel('С какой главы', {exact: true}).selectOption('2');
await field('Общий код действует до главы').fill('1');
check('иконки: 5 вкладок и 8 разделов, сетка 9×9, «своих» нет', (await appWin().locator('.signaly-app-icon').count()) === 13 &&
	(await icon('spy').locator('.signaly-app-icon-grid button').count()) === 81 && (await appWin().locator('.signaly-app-icon legend .signaly-sound-file').count()) === 0);
const spyOn = await pixel('spy', 0, 1).getAttribute('aria-pressed');

await pixel('spy', 0, 1).click();
await pixel('data', 4, 4).click();
await win.waitForTimeout(200);
check('нажатие — пиксель переключён, у иконки пометка «своя»', (await pixel('spy', 0, 1).getAttribute('aria-pressed')) !== spyOn &&
	(await icon('spy').locator('legend').innerText()).includes('своя') && (await icon('data').locator('legend').innerText()).includes('своя'));
await icon('data').getByRole('button', {name: 'По умолчанию'}).click();
await win.waitForTimeout(200);
check('«По умолчанию» — пометки «своя» нет', !(await icon('data').locator('legend').innerText()).includes('своя'));
await win.screenshot({path: shot('general')});
await save();

const g = general();

check('сохранено: до главы 1, своя иконка только у ПЕРЕХВАТА, +1 звук «Прочтено» с главы 2', g.settingsCodeTo === 1 && JSON.stringify(Object.keys(g.menuIcons || {})) === '["spy"]' &&
	g.menuIcons.spy[0][1] === (spyOn === 'true' ? '0' : '1') && g.soundSet.length === source.soundSet.length + 1 && g.soundSet.at(-1).ev === 'read' && g.soundSet.at(-1).chapter === 2,
	JSON.stringify({to: g.settingsCodeTo, i: g.menuIcons, s: g.soundSet}).slice(0, 800));

// 3. «Коды» → «Сотрудники»: «Раздать 1111…8888 по порядку», занятый код.
await win.keyboard.press('Escape');
await win.waitForTimeout(500);
while ((await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').count()) > 0) {
	await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').first().click({timeout: 3000}).catch(() => {});
	await win.waitForTimeout(300);
}
await tool('Коды');
const codesWin = win.locator('.signaly-sounds-window');

await codesWin.getByRole('tab', {name: /Сотрудники/}).click();
await codesWin.locator('.signaly-kinds-item', {hasText: source.accounts[0].name}).first().click();
await win.waitForTimeout(300);
check('персонаж: поле «Свой код настроек» пустое, кнопка раздачи', (await field('Свой код настроек', codesWin).inputValue()) === '' &&
	(await codesWin.getByRole('button', {name: 'Раздать 1111…8888 по порядку'}).count()) === 1);
await codesWin.getByRole('button', {name: 'Раздать 1111…8888 по порядку'}).click();
await win.waitForTimeout(300);
check('после раздачи: у первого — 1111, подсказка «Раздано: №…»', (await field('Свой код настроек', codesWin).inputValue()) === '1111' && (await codesWin.innerText()).includes('Раздано: №'),
	(await codesWin.innerText()).slice(0, 400));
await codesWin.locator('.signaly-kinds-item', {hasText: source.accounts[1].name}).first().click();
await win.waitForTimeout(300);
check('второй — 2222', (await field('Свой код настроек', codesWin).inputValue()) === '2222');
await field('Свой код настроек', codesWin).fill('0000');
await win.waitForTimeout(200);
check('код 0000 — «Этот код уже занят: общий код пакета…»', (await codesWin.innerText()).includes('Этот код уже занят: общий код пакета'));
await field('Свой код настроек', codesWin).fill('2222');
await codesWin.getByRole('button', {name: 'Раздать 1111…8888 по порядку'}).click();
await win.waitForTimeout(300);
check('повторная раздача — «Всем персонажам коды уже заданы.»', (await codesWin.innerText()).includes('Всем персонажам коды уже заданы.'));
await win.screenshot({path: shot('person')});

// 4. Код телефона: «Название в «Функциях»».
const fcode = source.codes.find(c => c.code && !c.app).code;

await codesWin.getByRole('tab', {name: /^Коды/}).click();
await codesWin.locator('.signaly-kinds-item', {hasText: fcode}).first().click();
await win.waitForTimeout(400);
if (await codesWin.getByRole('tab', {name: 'На телефоне'}).count()) await codesWin.getByRole('tab', {name: 'На телефоне'}).click();
await field('Название в «Функциях»', codesWin).fill('Т04 функция');
await win.screenshot({path: shot('code')});
await codesWin.getByRole('button', {name: 'Сохранить'}).click();
await win.waitForTimeout(2500);

const ps = people();

check('сохранено: свои коды 1111…8888 по номерам персонажей (№7 после №8 в списке — всё равно 7777)', ps.length === 8 && ps.every(p => p.settingsCode === p.num.repeat(4)),
	JSON.stringify(ps.map(p => [p.num, p.settingsCode])));
check('сохранено: у кода — название «в Функциях»', phoneOf(fcode)?.funcTitle === 'Т04 функция', JSON.stringify(phoneOf(fcode)).slice(0, 300));
await win.keyboard.press('Escape');
await win.waitForTimeout(500);
while ((await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').count()) > 0) {
	await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').first().click({timeout: 3000}).catch(() => {});
	await win.waitForTimeout(300);
}

// 5. «Опубликовать пакет»: те же поля; повторная загрузка — «совпадает».
await tool('Приложение');
await appWin().getByRole('button', {name: 'Опубликовать пакет (.sgpack)'}).click();
await win.waitForTimeout(3000);
if (await appWin().getByRole('button', {name: 'Собрать всё равно'}).count()) {
	console.log('проверка: ' + (await appWin().locator('.signaly-app-publish').innerText()).slice(0, 600));
	await appWin().getByRole('button', {name: 'Собрать всё равно'}).click();
}
await win.waitForFunction(() => /\.sgpack/.test(document.querySelector('.signaly-app-message')?.textContent || ''), null, {timeout: 20000});
const built = fs.readdirSync(game).filter(f => f.endsWith('.sgpack')).sort().pop();
const pack = JSON.parse(strFromU8(unzipSync(fs.readFileSync(path.join(game, built)))['game.json']));

check('в пакете: свои коды персонажей, до главы 1, иконка ПЕРЕХВАТА, «в Функциях», звук «Прочтено»',
	pack.accounts.length === 8 && pack.accounts.every(a => a.settingsCode === String(a.num).repeat(4)) && pack.settingsCodeTo === 1 &&
	JSON.stringify(pack.menuIcons) === JSON.stringify(g.menuIcons) && pack.codes.some(c => c.code === fcode && c.funcTitle === 'Т04 функция') &&
	pack.soundSet.filter(s => s.ev === 'read').length === 2, JSON.stringify({a: pack.accounts.map(a => [a.num, a.settingsCode]), to: pack.settingsCodeTo, i: pack.menuIcons}).slice(0, 600));
await appWin().locator('input[type=file]').setInputFiles({name: built, mimeType: 'application/zip', buffer: fs.readFileSync(path.join(game, built))});
await appWin().locator('.signaly-app-pending').waitFor({timeout: 15000});
check('повторная загрузка собранного: «совпадает»', (await appWin().innerText()).includes('Пакет совпадает'), (await appWin().innerText()).slice(0, 800));
await appWin().getByRole('button', {name: 'Отмена'}).click();

await app.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);
