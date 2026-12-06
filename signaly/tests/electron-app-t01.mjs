// Проверка программы (Electron), Терминал-01 (блок К0 плана claude/21; главный редактор — Twine, Т44-1 а):
// формы Twine для механик приложения П25–П31 — окно «Мини-игры» (виды, камера на QR, вдвоём и больше,
// развилки с «у всех участников»), «Кнопки на выбор» у кода телефона, «Шпионаж» у персонажа (виды
// перехвата, свои коды), действие «Вид перехвата»; «Опубликовать пакет» — те же поля, что редактор приложения.
// Пакет — app-test-net-pack-p31.sgpack (test-net-pack signaly-app П31, game.json после SG.normalize).
// Запуск: TWEE=<шаблон> PACKS=<папка с app-test-net-pack-p31.sgpack> SHOT=<снимок.png>
//   xvfb-run -a -s "-screen 0 1600x1000x24" node signaly/tests/electron-app-t01.mjs <playwright>
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require(process.argv[2] || 'playwright');
const {unzipSync, strFromU8} = require('fflate');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'signaly-t01-'));
const game = path.join(home, 'Игра СИГНАЛЫ');
const shot = name => (process.env.SHOT || path.join(home, 'shot.png')).replace('.png', `-${name}.png`);
const results = [];
const check = (name, ok, extra = '') => {
	results.push(ok);
	console.log(`${ok ? 'OK  ' : 'FAIL'} ${name} ${ok ? '' : String(extra).slice(0, 1500)}`);
};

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
const alerts = [];
win.on('dialog', d => {
	alerts.push(d.message());
	d.accept();
});
await win.waitForTimeout(3000);

const btn = re => win.getByRole('button', {name: re});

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
const gameLines = () => [...passageText('Приложение').matchAll(/<<app-game>>(.*?)<<\/app-game>>/g)].map(m => JSON.parse(m[1]));
const phoneOf = (text, code) => {
	const m = new RegExp(`<<sg-entry "${code}"[^>]*>>[\\s\\S]*?<<sg-phone>>(.*)`).exec(text);
	return m ? JSON.parse(m[1]) : undefined;
};
const personOf = num => {
	const m = new RegExp(`<<sg-person "${num}"[^>]*phone '(\\{.*?\\})'>>`).exec(passageText('Коды'));
	return m ? JSON.parse(m[1].replace(/\\'/g, "'").replace(/\\\\/g, '\\')) : undefined;
};

const packs = process.env.PACKS || 'src/util/signaly/__tests__/fixtures';
const source = JSON.parse(strFromU8(unzipSync(fs.readFileSync(path.join(packs, 'app-test-net-pack-p31.sgpack')))['game.json']));
const appWin = () => win.locator('.signaly-app-window').first();
const gw = () => win.locator('.signaly-games-window');
const field = (label, scope = appWin()) => scope.getByLabel(label, {exact: true});
const tool = async name => {
	await win.getByRole('tab', {name: 'История'}).click();
	await win.locator('button.icon-button', {hasText: new RegExp(`^${name}$`)}).first().click();
	await win.waitForTimeout(800);
};
const keys = x => Object.keys(x).sort().join(',');

// 1. Пакет П31 в историю: мини-игры — строками <<app-game>>, не в общих настройках.
await tool('Приложение');
await appWin().locator('input[type=file]').setInputFiles({name: 'СЕТЬ-ТЕСТ-v31.sgpack', mimeType: 'application/zip', buffer: fs.readFileSync(path.join(packs, 'app-test-net-pack-p31.sgpack'))});
await appWin().locator('.signaly-app-pending').waitFor({timeout: 15000});
check('пакет: в сводке — «14 мини-игр»', (await appWin().innerText()).includes('14 мини-игр') && !(await appWin().innerText()).includes('sections.'),
	(await appWin().innerText()).slice(0, 1200));
await appWin().getByRole('button', {name: 'Загрузить в историю'}).click();
await win.waitForFunction(() => document.querySelector('.signaly-app-message')?.textContent.includes('Загружено'), null, {timeout: 15000});
await win.waitForTimeout(2500);
check('пакет загружен: 14 мини-игр строками <<app-game>>', gameLines().length === source.games.length && !('games' in general()), `${gameLines().length} / ${JSON.stringify(Object.keys(general()))}`);
await appWin().getByRole('button', {name: 'Закрыть'}).click();
await win.waitForTimeout(500);

// 2. Окно «Мини-игры»: игра с развилками из пакета — поля на месте.
await tool('Мини-игры');
await gw().waitFor();
check('окно «Мини-игры»: все игры пакета в списке', (await gw().locator('.signaly-kinds-item').count()) === source.games.length);
await gw().locator('.signaly-kinds-item', {hasText: 'Контур с выбором'}).click();
await win.waitForTimeout(300);
check('«Контур с выбором»: вид qr2, развилки (2), «кто выбирает»', (await field('Вид', gw()).inputValue()) === 'qr2' && (await gw().innerText()).includes('Развилки (2)') &&
	(await gw().getByLabel('Вдвоём и больше — кто выбирает', {exact: true}).count()) === 2, await gw().innerText());
await gw().locator('.signaly-kinds-item', {hasText: 'Ползунок'}).first().click();
await win.waitForTimeout(300);
check('«Ползунок»: поля ползунка и «держать камеру на QR»', (await field('Скорость падения (из 100 в секунду)', gw()).count()) === 1 &&
	(await gw().getByRole('checkbox', {name: 'Держать камеру на QR во время игры'}).count()) === 1);

// 3. Новая игра «вдвоём и больше» с развилкой «каждый сам себе» и действием «у всех участников».
await gw().getByRole('button', {name: '+ Добавить'}).click();
await win.waitForTimeout(300);
await field('Вид', gw()).selectOption('qr2');
await field('Название (для мастера и действий)', gw()).fill('Т01 Вдвоём');
await gw().getByRole('checkbox', {name: /^№1 Инженер Тест$/}).check();
await gw().getByRole('checkbox', {name: /^№7 Психолог Тест$/}).check();
await field('QR участника: Инженер Тест', gw()).fill('QR-T01');
await field('Ждать, пока наведут камеру, с', gw()).fill('30');
await gw().getByRole('button', {name: '+ Развилка'}).click();
await win.waitForTimeout(300);
await field('Вдвоём и больше — кто выбирает', gw()).selectOption('each');
await field('Записать выбор в переменную', gw()).fill('bypass');
const br1 = gw().locator('.signaly-game-branch').first();
await br1.getByLabel('Добавить действие телефона', {exact: true}).first().selectOption({label: 'Уведомление'});
await win.waitForTimeout(300);
await br1.getByLabel('Текст (если без шаблона)', {exact: true}).fill('Т01 исход');
check('у действия исхода — «У всех участников игры»', (await br1.getByRole('checkbox', {name: /^У всех участников игры/}).count()) === 1);
await br1.getByRole('checkbox', {name: /^У всех участников игры/}).check();
await win.screenshot({path: shot('games')});
await gw().getByRole('button', {name: 'Сохранить'}).click();
await win.waitForTimeout(2500);
const t01 = gameLines().find(x => x.name === 'Т01 Вдвоём') || {};
check('игра записана: qr2, участники aA и aT, свой QR, ждать 30 с', t01.kind === 'qr2' && JSON.stringify(t01.partners) === '["aA","aT"]' && t01.qrBy?.aA === 'QR-T01' && t01.joinSec === 30, JSON.stringify(t01).slice(0, 600));
check('развилка: каждый сам себе, переменная bypass, у исхода действие co', t01.forks?.[0]?.by === 'each' && t01.forks[0].var === 'bypass' && t01.forks[0].branches[0].okActions?.[0]?.co === true &&
	t01.forks[0].branches[0].okActions[0].text === 'Т01 исход', JSON.stringify(t01.forks));
check('новая игра — те же ключи, что у игр редактора приложения', keys(t01) === keys(source.games[0]), `${keys(t01)}\n${keys(source.games[0])}`);
await gw().getByRole('button', {name: 'Закрыть'}).click();
await win.waitForTimeout(500);

// 4. «Коды» → PANEL: «Кнопки на выбор» — новая кнопка с мини-игрой и вторым шагом через 2 мин.
await tool('Коды');
const codesWin = win.locator('.signaly-sounds-window');

await codesWin.locator('.signaly-kinds-item', {hasText: 'PANEL'}).first().click();
await win.waitForTimeout(400);
if (await codesWin.getByRole('tab', {name: 'На телефоне'}).count()) await codesWin.getByRole('tab', {name: 'На телефоне'}).click();
const firstBtn = codesWin.locator('.signaly-phone-button').first();
check('PANEL: «Кнопки на выбор» — кнопки из пакета', (await codesWin.innerText()).includes('Кнопки на выбор') && (await codesWin.locator('.signaly-phone-button').count()) === 2 &&
	(await firstBtn.getByLabel('Подпись', {exact: true}).inputValue()) === 'ДИАГНОСТИКА', `${await codesWin.locator('.signaly-phone-button').count()} ${await firstBtn.getByLabel('Подпись', {exact: true}).inputValue().catch(e => e.message)}`);
await codesWin.getByRole('button', {name: '+ Кнопка'}).click();
await win.waitForTimeout(300);
const nb = codesWin.locator('.signaly-phone-button').last();
await nb.getByLabel('Подпись', {exact: true}).fill('Т01 ПУСК');
await nb.getByLabel('Мини-игра', {exact: true}).first().selectOption({label: 'Т01 Вдвоём'});
await win.waitForTimeout(200);
await nb.getByLabel('Уровень', {exact: true}).first().selectOption('2');
await nb.getByLabel('Уведомление, когда кнопка загорится «новым»', {exact: true}).first().fill('Т01 готово');
await nb.getByRole('button', {name: '+ Следующий шаг'}).click();
await win.waitForTimeout(300);
const st2 = nb.locator('.signaly-phone-step').last();
await st2.getByLabel('Через сколько минут после прохождения шага 1', {exact: true}).fill('2');
await st2.getByLabel('Ответ (текст в окне после нажатия)', {exact: true}).fill('Т01 второй шаг');
await st2.getByLabel('Добавить действие телефона', {exact: true}).selectOption({label: 'Вид перехвата (шпионаж)'});
await win.waitForTimeout(300);
check('действие «Вид перехвата»: виды и «Кому»', (await st2.getByRole('group', {name: 'Какие виды'}).count()) === 1 && (await st2.getByLabel('Что сделать', {exact: true}).count()) === 1);
await st2.getByRole('group', {name: 'Какие виды'}).getByRole('checkbox', {name: 'видео'}).check();
await win.screenshot({path: shot('buttons')});

// 5. «Сотрудники» → №7: «Шпионаж» — звук с главы 2, свой код «только видео».
await codesWin.getByRole('tab', {name: /Сотрудники/}).click();
await codesWin.locator('.signaly-kinds-item', {hasText: /Психолог Тест/}).first().click();
await win.waitForTimeout(300);
check('персонаж №7: «Шпионаж» и функции «Перехват», «Взлом»', (await codesWin.innerText()).includes('Виды перехвата (что слышит и видит этот шпион)') &&
	(await codesWin.getByRole('checkbox', {name: 'Перехват (шпионаж)'}).isChecked()) && (await codesWin.getByRole('checkbox', {name: 'Взлом (чтение экрана)'}).isChecked()));
await field('Звук', codesWin).selectOption('2');
await codesWin.getByRole('button', {name: '+ Код со своим сочетанием'}).click();
await win.waitForTimeout(300);
const sc = codesWin.locator('.signaly-spy-code').last();
await sc.getByLabel('Код', {exact: true}).fill('7333');
await sc.getByRole('checkbox', {name: 'текст'}).uncheck();
await sc.getByRole('checkbox', {name: 'видео'}).check();
await win.screenshot({path: shot('spy')});
await codesWin.getByRole('button', {name: 'Сохранить'}).click();
await win.waitForTimeout(2500);
const panel = phoneOf(passageText('Коды'), 'PANEL') || {};
const nbtn = (panel.buttons || []).find(b => b.label === 'Т01 ПУСК') || {};
check('PANEL: новая кнопка — игра Т01, уровень 2, уведомление', nbtn.steps?.[0]?.game === t01.id && nbtn.steps[0].level === 2 && nbtn.steps[0].notify === 'Т01 готово', JSON.stringify(nbtn).slice(0, 800));
check('шаг 2: через 2 мин, ответ, «Вид перехвата» видео', nbtn.steps?.[1]?.afterMin === 2 && nbtn.steps[1].text === 'Т01 второй шаг' &&
	JSON.stringify(nbtn.steps[1].actions) === JSON.stringify([{type: 'spykind', on: true, sound: true, accs: [], video: true}]), JSON.stringify(nbtn.steps?.[1]));
check('кнопки пакета не потеряны, у кнопки — те же ключи, что у редактора', (panel.buttons || []).length === 3 && keys(nbtn) === keys(source.codes.find(c => c.code === 'PANEL').buttons[0]) &&
	keys(nbtn.steps[0]) === keys(source.codes.find(c => c.code === 'PANEL').buttons[0].steps[0]), JSON.stringify(panel.buttons).slice(0, 400));
const p7 = personOf('7') || {};
check('№7: spyKinds {text 1, sound 2, video 0}, свой код 7333 — только видео', JSON.stringify(p7.spyKinds) === '{"text":1,"sound":2,"video":0}' &&
	(p7.spyCodes || []).some(c => c.code === '7333' && c.video && !c.text && !c.sound), JSON.stringify({k: p7.spyKinds, c: p7.spyCodes}));
await win.keyboard.press('Escape');
await win.waitForTimeout(500);

// 6. «Опубликовать пакет»: в пакете — новая игра, кнопка, виды перехвата; поля — как у редактора приложения.
while ((await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').count()) > 0) {
	await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').first().click({timeout: 3000}).catch(() => {});
	await win.waitForTimeout(300);
}
await tool('Приложение');
await appWin().getByRole('button', {name: 'Опубликовать пакет (.sgpack)'}).click();
await win.waitForTimeout(3000);
let publishErrors = '';
if (await appWin().getByRole('button', {name: 'Собрать всё равно'}).count()) {
	publishErrors = await appWin().locator('.signaly-app-publish').innerText();
	console.log('проверка: ' + publishErrors.slice(0, 600));
	await appWin().getByRole('button', {name: 'Собрать всё равно'}).click();
}
check('проверка перед публикацией — без ошибок о мини-играх и кнопках', !/Мини-игра|кнопка/.test(publishErrors), publishErrors);
await win.waitForFunction(() => /\.sgpack/.test(document.querySelector('.signaly-app-message')?.textContent || ''), null, {timeout: 20000});
const built = fs.readdirSync(game).filter(f => f.endsWith('.sgpack')).sort().pop();
const pack = JSON.parse(strFromU8(unzipSync(fs.readFileSync(path.join(game, built)))['game.json']));
const pg = pack.games.find(x => x.name === 'Т01 Вдвоём');
check('в пакете: 15 мини-игр, новая — как в истории', pack.games.length === source.games.length + 1 && JSON.stringify(pg) === JSON.stringify(t01), JSON.stringify(pg).slice(0, 300));
check('в пакете: старые мини-игры без изменений', JSON.stringify(pack.games.slice(0, source.games.length)) === JSON.stringify(source.games));
check('в пакете: кнопки PANEL и виды перехвата №7', pack.codes.find(c => c.code === 'PANEL')?.buttons?.length === 3 && pack.accounts.find(a => a.id === 'aT')?.spyKinds?.sound === 2);
await appWin().locator('input[type=file]').setInputFiles({name: built, mimeType: 'application/zip', buffer: fs.readFileSync(path.join(game, built))});
await appWin().locator('.signaly-app-pending').waitFor({timeout: 15000});
check('повторная загрузка собранного: «совпадает»', (await appWin().innerText()).includes('Пакет совпадает'), (await appWin().innerText()).slice(0, 800));
await appWin().getByRole('button', {name: 'Отмена'}).click();
await win.screenshot({path: shot('publish')});

await app.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);
