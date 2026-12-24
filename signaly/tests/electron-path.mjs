// «Twine СИГНАЛЫ 2», экспресс Т24 (06, 434 (3)): путь автора с нуля — новая история без шаблона и без редактора приложения: персонажи и главы
// одной кнопкой, файл, код, задание, «Карта занятости», «Опубликовать пакет»; собранный пакет проверяет логика самого приложения.
// Запуск: SHOT=<снимок.png> xvfb-run -a -s "-screen 0 1600x1000x24" node signaly/tests/electron-path.mjs <playwright>
import {createRequire} from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';
import vm from 'vm';

const require = createRequire(path.resolve('package.json'));
const {_electron: electron} = require(process.argv[2] || 'playwright');
const {unzipSync, strFromU8} = require('fflate');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'signaly-path-'));
const game = path.join(home, 'Игра СИГНАЛЫ');
const shot = name => (process.env.SHOT || path.join(home, 'shot.png')).replace('.png', `-${name}.png`);
const results = [];
const check = (name, ok, extra = '') => {
	results.push(ok);
	console.log(`${ok ? 'OK  ' : 'FAIL'} ${name} ${ok ? '' : String(extra).slice(0, 1500)}`);
};

fs.mkdirSync(game, {recursive: true});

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

await win.getByRole('tab', {name: 'История'}).click();
await btn(/^Новый$/).first().click();
await win.waitForTimeout(700);
await win.locator('input[type=text]').last().fill('Проба с нуля');
await btn(/^Создать$/).last().click();
await win.waitForTimeout(2500);

const tool = async name => {
	await win.getByRole('tab', {name: 'История'}).click();
	await win.locator('button.icon-button', {hasText: new RegExp(`^${name}$`)}).first().click();
	await win.waitForTimeout(700);
};
const closeWin = w => w.getByRole('button', {name: 'Закрыть', exact: true}).click();
const saveWin = async w => {
	await w.getByRole('button', {name: 'Сохранить', exact: true}).click();
	await win.waitForTimeout(1800);
};

await tool('Подробности');
await btn(/Выбрать папку игры/).click();
await win.waitForTimeout(800);
await win.locator('.dialog-card-header-controls button[aria-label="Закрыть"]').first().click();

// 1. Персонажи и главы — одной кнопкой.
const phoneWin = win.locator('.signaly-app-window').first();

await tool('Приложение');
check('в пустой истории окно предлагает начать с нуля', (await phoneWin.getByRole('button', {name: 'Создать персонажей и главы'}).count()) === 1);
await phoneWin.getByRole('button', {name: 'Создать персонажей и главы'}).click();
await saveWin(phoneWin);
check('шаги: персонажи, главы и папка — готовы', (await phoneWin.locator('.signaly-app-steps li:has(.signaly-check-ok)').count()) === 3, await phoneWin.locator('.signaly-app-steps').innerText());

// 2. Файл: личный, сюжетный, открыт с начала.
await phoneWin.locator('.signaly-app-steps li', {hasText: 'Файлы'}).getByRole('button', {name: 'Открыть'}).click();
await phoneWin.getByLabel('Название нового блока').fill('Журнал');
await phoneWin.getByRole('button', {name: '+ Блок в эту папку'}).click();
await win.waitForTimeout(1500);
await closeWin(phoneWin);

// 3. Код для телефона.
const codeWin = win.locator('.signaly-appearance-window').last();

await tool('Коды');
await codeWin.getByRole('button', {name: 'Добавить код'}).click();
await codeWin.getByLabel('Код', {exact: true}).first().fill('PATH-1');
await codeWin.getByLabel('Где срабатывает код').selectOption({label: 'на телефонах (приложение)'});
await win.waitForTimeout(300);
await win.screenshot({path: shot('code')});
await saveWin(codeWin);
await closeWin(codeWin);

// 4. Два задания: общее и «после» него — с нехваткой: второе открывает только код, которого нет.
const taskWin = win.locator('.signaly-appearance-window').last();

await tool('Задания');
await taskWin.getByRole('button', {name: '+ Добавить'}).click();
await taskWin.getByLabel('Название (видно игроку на плашке)').fill('Первое дело');
await taskWin.getByLabel('Занимает, минут (0 — как у всех)').fill('25');
await taskWin.getByRole('button', {name: '+ Добавить'}).click();
await taskWin.getByLabel('Название (видно игроку на плашке)').fill('Тайное дело');
await taskWin.getByLabel('Когда открывается').selectOption('manual');
await saveWin(taskWin);
await win.screenshot({path: shot('tasks')});
await closeWin(taskWin);

// 5. «Карта занятости»: прогон.
const busyWin = win.locator('.signaly-busy-window');

await tool('Карта занятости');
await busyWin.getByRole('button', {name: 'Прогнать главу 1'}).click();
await busyWin.locator('table').waitFor({timeout: 20000}).catch(() => {});
await win.waitForTimeout(300);
await win.screenshot({path: shot('busy')});

const report = await busyWin.locator('.signaly-busy-main').innerText().catch(() => '');

check('прогон: таблица на 8 персонажей и строка событий', (await busyWin.locator('tbody tr').count()) === 9, report);
check('общее задание — одному, на свои 25 минут', (await busyWin.locator('td .task', {hasText: 'Первое дело'}).count()) === 1 && /от 0 до 25 мин/.test(report), report);
check('в отчёте — задание, которое нечем открыть', /«Тайное дело» не открылось/.test(report), report);
await busyWin.getByRole('button', {name: 'Скопировать для Excel'}).click();
await win.waitForTimeout(300);
check('карта скопирована таблицей', ((await app.evaluate(({clipboard}) => clipboard.readText())).split('\n')[0] ?? '').startsWith('\t0:00\t0:15'));

// 5а. Т29: список «Терминал и общие сцены», «дольше в N раз»; список сохраняется.
await busyWin.locator('.signaly-busy-plan summary').click();
await busyWin.getByRole('button', {name: '+ Строка'}).click();
await busyWin.getByLabel('Через, минут').fill('40');
await busyWin.getByLabel('Что это').fill('Общий сбор');
await busyWin.getByLabel('Заняты, минут').fill('20');
await busyWin.getByLabel('Во сколько раз задания дольше').fill('2');
await busyWin.getByRole('button', {name: 'Прогнать главу 1'}).click();
await win.waitForTimeout(1500);
await win.screenshot({path: shot('plan')});

const planned = await busyWin.locator('.signaly-busy-main').innerText();

check('сцена списка — в общих событиях и в занятом времени каждого', /0:40–1:00 Общий сбор/.test(planned) && (await busyWin.locator('tbody th small', {hasText: 'со сценами'}).count()) === 8, planned);
check('задания дольше в 2 раза', /от 0 до 50 мин/.test(planned), planned);
await busyWin.getByRole('button', {name: 'Сохранить', exact: true}).click();
await win.waitForTimeout(1200);
await closeWin(busyWin);
await tool('Карта занятости');
await busyWin.locator('.signaly-busy-plan summary').click();
check('список и «во сколько раз дольше» сохранены в истории', (await busyWin.getByLabel('Что это').inputValue().catch(() => '')) === 'Общий сбор' && (await busyWin.getByLabel('Во сколько раз задания дольше').inputValue()) === '2');
await closeWin(busyWin);

// 6. Пакет: проверка истории, файл, логика приложения.
await tool('Приложение');
await phoneWin.getByRole('button', {name: /^Опубликовать пакет/}).click();
await win.waitForTimeout(2500);
await win.screenshot({path: shot('pack')});

const anyway = phoneWin.getByRole('button', {name: /Собрать всё равно/});

check('«Проверка» не нашла ошибок', (await anyway.count()) === 0, await phoneWin.innerText());
if (await anyway.count()) await anyway.click();
await win.waitForTimeout(1500);

const pack = fs.readdirSync(game).filter(f => f.endsWith('.sgpack')).pop();
const built = pack ? JSON.parse(strFromU8(unzipSync(fs.readFileSync(path.join(game, pack)))['game.json'])) : {};
const box = {console, setTimeout, Date, Math, JSON};

box.window = box;
vm.runInNewContext(fs.readFileSync('public/signaly-app/logic.js', 'utf8'), box);

const ready = pack ? box.SG.normalize(JSON.parse(JSON.stringify(built))) : {};
const errors = pack ? box.SG.problems(ready).filter(p => p.level === 'error') : ['нет пакета'];

check('пакет собран: 8 персонажей, 3 главы, файл, код, 2 задания, список сцен', built.accounts?.length === 8 && built.chapters?.length === 3 && built.blocks?.length === 1 && built.codes?.length === 1 && built.tasks?.length === 2 && built.termPlan?.[0]?.takes === 20, JSON.stringify(built).slice(0, 600));
check('приложение ошибок в пакете не видит', errors.length === 0, JSON.stringify(errors));
check('вход: код персонажа узнаётся', box.SG.resolveCode(ready, {account: ''}, built.accounts?.[0]?.login).kind === 'login');

await app.close();
console.log(results.every(Boolean) ? `ВСЁ ХОРОШО (${results.length})` : `ОШИБКИ: ${results.filter(r => !r).length} из ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);
