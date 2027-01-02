// «Twine СИГНАЛЫ»: движок терминала — код, который программа вставляет в
// «JavaScript истории» между метками. Он одинаков для всех историй; все
// настройки он читает из CSS-переменных блока оформления (signaly-appearance.ts),
// поэтому история работает и в обычном Twine.
//
// Что делает (решения автора 12, 20, 21 и ответы к шагу 1.2):
// - стартовый экран «Нажмите, чтобы запустить систему»: SugarCube не
//   запускается до клика (LoadScreen.lock), после клика — полный экран, звук
//   запуска, игра;
// - автокопия прогресса в памяти браузера (localStorage) — при входе на экран
//   и после каждого действия; после сбоя игра продолжается с того же места
//   (музыку после сбоя включает мастер — ответ 2б);
// - «Новая игра» — Shift+Z+N с вопросом;
// - защита экрана: правая кнопка мыши, Ctrl+колесо, скрытие курсора;
// - прокрутка колесом по одной строке (по галочке);
// - история в один шаг (Config.history.maxStates = 1).
//
// - эффекты текста (шаг 2.1): печать — пропуск щелчком, на уже виденном экране
//   сразу весь текст; мигание; глитч по умолчанию;
// - кнопки на экране <<sg-place>> (сессия 6);
// - сессия 7: эффекты «после эффектов выше» (слово after, data-sg-after),
//   начало глитча и мигания (data-sg-start), ссылки в печатающемся тексте
//   нажимаются после допечатки, «тени» глитча печатаются вместе с текстом;
// - шаг 2.2: звуки наведения и нажатия по наборам (setup.signalySounds);
// - шаг 2.3: таймеры <<sg-timer>> (идут в фоне, переживают сбой) и цепочка
//   видео <<sg-chain>>;
// - шаг 3.2: <<sg-open>>, <<sg-timer-stop>>;
// - шаг 3.3: горячие клавиши мастера <<sg-key>> (пассаж с тегом sg-keys) и
//   звук-сигнал <<sg-sound>>;
// - шаг 3.4: общая таблица кодов (пассаж с тегом sg-codes): поле кода со
//   словом table, личный код во втором поле, права, одноразовые коды ($sgUsed),
//   «прогресс вводящего» <<sg-progress>>, _who — кто ввёл;
// - шаг 3.5: события (пассажи с тегом sg-event, <<sg-event условие>>), свой
//   счётчик заходов на экраны setup.visits(), коды, введённые сотрудниками,
//   setup.entered(), «Вернуться на экран, где были» <<sg-back>>;
// - сессия 15: звук цикла — когда игроки видят счётчик; цифры останавливаются
//   справа налево, у каждой своя скорость в начале и в конце;
// - сессия 14: событие ждёт, пока закроют окно-сообщение; шаг 4.1 — строка
//   событий и цикл на главном экране (пассаж с тегом sg-ticker);
// - шаг 4.5: поле кода со словом digits (только цифры); первое посещение —
//   элементы экрана с тегом sg-first-<id> возникают постепенно, из шума,
//   сквозь помехи или через глитч;
// - шаг 5.2: терминал взлома <<sg-hack>> ($sgHack).
// - шаг 5.3: камера <<sg-camera>>: веб-камера, захват окна, обрезка, «нет сигнала»;
//   символы и слова поля взлома звучат наборами наведения и нажатия.
// - шаг 7.1: каталог «Музыка» (<<sg-music>>, <<sg-folder>>, <<sg-track>>), действие <<sg-mus>>,
//   громкость <<sg-volume>>, музыка экрана <<sg-screen-music>>; перебор картинками; цифры цикла DSEG7;
// - шаг 7.2: радио <<sg-radio "Вид">> (виды — пассаж sg-radio, <<sg-radio-view>>): каркас С2, искры,
//   каталог-файловая система, ▶ ❚❚ ■, громкость, «АВТО», выключатель; «Каталог Атмосферы» <<sg-ambient>>
//   (прослушано N из M, «Случайно», сброс); <<sg-mus play section …>>; $sgMusic.done, shuffle, lastIn, from;
// - шаг 7.3: вложенные папки (путь через «/»), громкость файла (gain), раздел «Эфир» (section air, to,
//   width, text); отремонтированное радио (каркас Р2): шкала 88–108 МГц, игла, −/+ раз в секунду, ПОИСК,
//   белый шум и помехи вида, поимка передачи; $sgMusic.freq, scan, caught;
// - этап 6: кнопка-перебор <<sg-pick>>; звук-сигнал приглушает группу на время
//   файла (слова duck, to); все картинки из текста экранов загружаются при запуске.
// - этап 6, порция 2: блок «Значение» обновляется сам; раскрытие <<sg-reveal>>
//   запоминается до новой игры ($sgRevealed); русские служебные надписи SugarCube.
// - Конструктор-02 (движок 66): детали вместо кода — <<sg-record "id">> (файл телефонов — раскрыт для всех), <<sg-got "событие" send>>
//   (сделать вид, что пришло), setup.phoneNew("event", "имя") (каждый раз заново), <<sg-net event "имя" once>> (один раз за игру),
//   <<sg-after-video "Экран" event "имя">> и рамка sg-video-text, <<sg-mark "Список" "строка">> и setup.marked("Список"), setup.musicOn();
// - Конструктор-03 (движок 67): детали вместо кода — список сообщений <<sg-messages>> (номер, код, когда появляется и пропадает) и
//   setup.messages(), шкала <<sg-scale>> (растёт или убывает со временем от события или начала главы), бегущий список имён
//   <<sg-names>>, слово по номеру <<sg-nth>>, setup.ch() — номер главы, у плитки системы — blink "условие" (мигает, когда);
// - Конструктор-04 (движок 68): детали вместо кода — экран, который нельзя перебивать (тег sg-solo), и setup.calm(); экспедиция —
//   setup.trip("id"), setup.tripReady("id"); <<sg-sheet "id" …>> (лист опознан); тишина <<sg-silence>>; входящие записи <<sg-inbox>>;
//   у кучи — ready N early "…" (до главы N — другой текст, без кода); у вопроса решения — alt "…" when "условие"; <<sg-decision-again>>
//   (решение заново), <<sg-net final after vote>> (личное «после» — по решению); setup.turn(2, 8) (по очереди); объявление без
//   записи держится столько, сколько его читать;
// - Конструктор-05 (движок 69): setup.chance(1, 3) — случайно, жребий один на показ экрана; <<sg-pulse>> — рисунок сердцебиения;
//   у картинки — alt "…" (что видно, пока файла нет);
// - Экспресс С3-4 (движок 70; app/05, П-181): <<sg-net light "момент" flash [сек] | on | off | scene>>, <<sg-net light auto>> — свет на ленте
//   через центр игры (ключи light:<момент>, lightscene); чем светить, решает программа «Свет»;
// - Экспресс С3-7 (движок 71; app/05, П-184): терминал и ассистент из колонок не говорят разом — объявление голосом ждёт его, музыка
//   терминала пока тише (поля ассистента в пакете), терминал говорит сам — ключ termsay; аварийный режим и обратный отсчёт с пульта
//   мастера видны и на терминале — полосой вверху;
// - Экспресс С5-1 (движок 73; app/05, П-186): терминал находит центр, который подняли на другом телефоне, — сначала обычный
//   запрос по адресам домашней сети, WebSocket только ответившему (Chrome придерживает WebSocket при переборе), и срок
//   подключения к молчащему адресу.
// - Экспресс С4-2 (движок 72; app/05, П-185): терминал сообщает центру, что у него на табло (ключ termcycle) и что он объявил (termsaid, последние
//   шесть), — ассистент отвечает, какой цикл, и не спорит с объявлениями;
// - Конструктор-01 (движок 65): замок по порядку <<sg-order>> — кнопки нажимают в заданном порядке;
// - сессия 31 (движок 28, этап Т1 приложения): сеть с телефонами игроков — модуль signaly-net-module.ts
//   (окно «Сеть» Ctrl+Shift+N и огонёк в углу), действие <<sg-net …>> «Телефонам: …», условие
//   setup.phone("code" | "event", "имя", ["номер"]) — пришло с телефона ($sgNet), переменные от пульта и итог голосования.
// - сессия 35 (движок 31, этап Т4): общие с телефонами переменные — <<sg-shared "имя" …>> в StoryInit, значение
//   хранит центр («var:имя»), терминал шлёт свои изменения и берёт чужие ($sgNet.shared — что отправлено);
//   у события — слово stay (не переходить на экран) и действия <<sg-event-do>>…<</sg-event-do>> при срабатывании.
// - сессия 36 (движок 32, ответ Т4-8 Б): у события — слово popup: не переходить на экран, а показать текст пассажа
//   окном-сообщением поверх экрана (заголовок — название пассажа); ждёт, пока закроют другое окно.
// - сессия 37 (движок 33, ответ Т6-2 Б): у события-окна — title "…" (свой заголовок) и ack (закрыть только «Принято»).
// - сессия 40 (движок 35, ответы Т31-1…Т31-5): личные «у каждого своя» — <<sg-personal "имя" by '{…}' max '{…}'>> в StoryInit
//   (не синхронизируются как общие); действия <<sg-personal-add "имя" N ["3" | "all"]>>, <<sg-personal-set …>> (без номера —
//   у того, кто ввёл код); в условиях sgPersonal("имя", "3") и sgPersonalWin("имя", "3", минут); без связи прибавка ждёт
//   в очереди модуля и сразу видна на терминале; <<sg-net notify … ticker [repeat N]>> — в бегущую строку телефонов.
// - сессия 41 (движок 36, замечания автора к build-44): команды «кому: №N» доходят до настоящего телефона — к адресу num:N
//   модуль сети добавляет acc:<id> (телефон П20 узнаёт только свой acc); <<sg-net chapter N>> — с force (и назад).
//   Ответ Т32-3 А (П-28): у <<sg-sstv …>> — show "media/img/….png": окно декодера набирает свою картинку вместо расшифрованной.
//   Предпросмотр программы: заглушки <<sg-shared>>, <<sg-personal…>>, sgPersonal(), sgPersonalWin() (раньше — ошибка StoryInit).
// - Терминал-11 (движок 40; 06, 417, 748, 927, 931, 932; Т72-39 а, Т83-14 б): строка событий — сообщения с телефонов
//   (<<sg-phones …>> пассажа sg-ticker): «кого ждём» номерами и «Благодарность» (висит, пока не откроют; окно со снимком,
//   музыка и голос; закрыли — снимок стёрт); записи файлов, выданных до игры (глава 0), на шкалу радио не попадают.
// - Терминал-12 (движок 41; Т85-18 б, 19 б, 21 в, 22 б): «Благодарность» — signal "…" signalvolume N (сигнал на любом экране, раз),
//   phrase "…" (фраза под снимком); кнопка «закрыть» появляется, когда голос дочитал; никто не открыл — окно открывается само,
//   когда день завершён (daydone:<глава>) или глава, в которой её получили (thanks.ch), прошла (с Терминал-13 — через late с).
//
// Код написан без обратных кавычек и без «${», потому что хранится в шаблонной
// строке.

import {defaultGlitch, glitchKeyframes, glitchRules} from './signaly-glitch';
import {signalyStrings} from './signaly-l10n';
import {cameraDefaults, cameraKeys, hackDefaults, hackKeys, timerDefaults} from './signaly-screen-blocks';
import {signalyNetModule} from './signaly-net-module';
import {signalyJsQR} from './signaly-jsqr';
import {signalyQrCode} from './signaly-qrcode';
import {tipBase} from './signaly-tip';

/** Глитч по умолчанию — правила с нулевой силой (их перекрывает всё остальное). */
const glitchBase = [...glitchRules(defaultGlitch, ':where(.glitchy)'), glitchKeyframes].join('\n');

/** Версия движка. Увеличивать при каждом изменении кода ниже. */
export const signalyEngineVersion = 73;

export const signalyEngineStart =
	'/* ===== СИГНАЛЫ: движок терминала — не редактировать вручную ===== */';
export const signalyEngineEnd =
	'/* ===== СИГНАЛЫ: конец движка терминала ===== */';

const engineBody = String.raw`/* Версия движка: ${signalyEngineVersion}. Обновляется программой «Twine СИГНАЛЫ».
   Настройки — в окне «Оформление терминала» (они лежат в таблице стилей).
   Свой код пишите ниже конца этого блока. */
(function () {
	'use strict';

	// История в один шаг: «назад» в браузере не откатывает игру.
	Config.history.maxStates = 1;

	var rootStyle = getComputedStyle(document.documentElement);

	function opt(name, fallback) {
		var raw = rootStyle.getPropertyValue('--sg-' + name).trim();

		if (raw === '') {
			return fallback;
		}
		if (raw.charAt(0) === '"') {
			try {
				return JSON.parse(raw);
			} catch (e) {
				return fallback;
			}
		}

		var number = Number(raw);

		return isNaN(number) ? raw : number;
	}

	var settings = {
		startSound: opt('start-sound', ''),
		startVolume: opt('start-volume', 1),
		noContextMenu: opt('protect-menu', 0) === 1,
		noZoom: opt('protect-zoom', 0) === 1,
		hideCursorAfter: opt('hide-cursor', 0),
		lineScroll: opt('line-scroll', 0) === 1,
		// Печать текста (шаг 2.1): по умолчанию включено (ответ автора 6А).
		typeClick: opt('type-click', 1) === 1,
		typeSeen: opt('type-seen', 1) === 1
	};

	// Предпросмотр в программе: без стартового экрана, автокопии и защиты.
	var preview = window.SIGNALY_PREVIEW;

	setup.signaly = {engine: ${signalyEngineVersion}, preview: !!preview};

	// Русские служебные надписи SugarCube (этап 6, ответ 4А). Код автора стоит
	// ниже движка, поэтому его надписи главнее.
	Object.assign(l10nStrings, ${JSON.stringify(signalyStrings)});
	// Крестик окна SugarCube создаёт раньше, чем выполняется «JavaScript истории».
	$('#ui-dialog-close').attr('aria-label', l10nStrings.textClose);

	function showStartScreen(onClick) {
		var screen = document.createElement('div');

		screen.id = 'sg-start';
		document.body.appendChild(screen);
		screen.addEventListener('click', function () {
			onClick(screen);
		});
		return screen;
	}

	/* ----- Прокрутка по одной строке ----- */

	function scrollTarget(element) {
		while (element && element !== document.documentElement) {
			var style = getComputedStyle(element);

			if (
				/(auto|scroll)/.test(style.overflowY) &&
				element.scrollHeight > element.clientHeight
			) {
				return element;
			}
			element = element.parentElement;
		}
		return null;
	}

	if (settings.lineScroll) {
		document.addEventListener(
			'wheel',
			function (ev) {
				if (ev.ctrlKey || ev.deltaY === 0) {
					return;
				}

				var target = scrollTarget(ev.target);

				if (!target) {
					return;
				}

				// Высота строки — меряем настоящую строку текста этого блока.
				var probe = document.createElement('div');

				probe.textContent = 'X';
				probe.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0;';
				target.appendChild(probe);

				var line = probe.getBoundingClientRect().height;

				target.removeChild(probe);
				ev.preventDefault();
				target.scrollBy({top: ev.deltaY > 0 ? line : -line, behavior: 'instant'});
			},
			{passive: false}
		);
	}

	/* ----- Слой эффектов поверх терминала ----- */

	// Шум и затемнение углов — в слое #sg-fx точно по рамке #passages. Слой
	// живёт внутри #passages (мерцает вместе с ним, экран тревоги остаётся
	// сверху), но закреплён на экране и не прокручивается вместе с текстом.
	function placeEffects() {
		var passages = document.getElementById('passages');

		if (!passages) {
			return;
		}

		var fx = document.getElementById('sg-fx');

		if (!fx) {
			fx = document.createElement('div');
			fx.id = 'sg-fx';
			fx.setAttribute('aria-hidden', 'true');
		}
		if (fx.parentNode !== passages) {
			passages.appendChild(fx);
		}

		var rect = passages.getBoundingClientRect();

		fx.style.left = rect.left + 'px';
		fx.style.top = rect.top + 'px';
		fx.style.width = rect.width + 'px';
		fx.style.height = rect.height + 'px';
	}

	// Движок 64: большое окно SugarCube ставит чуть левее и выше середины (оставляет место полосе прокрутки) — оно вылезало за окно терминала
	function dialogPlace() {
		var dialog = document.getElementById('ui-dialog');
		var passages = document.getElementById('passages');

		if (!dialog || !passages || !Dialog.isOpen()) {
			return;
		}
		dialog.classList.remove('sg-dialog-in');

		var d = dialog.getBoundingClientRect();
		var p = passages.getBoundingClientRect();

		dialog.classList.toggle('sg-dialog-in', d.left < p.left - 0.5 || d.right > p.right + 0.5 || d.top < p.top - 0.5 || d.bottom > p.bottom + 0.5);
	}

	$(document).on(':dialogopened', dialogPlace);
	$(function () {
		var dialog = document.getElementById('ui-dialog');

		if (dialog && window.ResizeObserver) {
			new ResizeObserver(dialogPlace).observe(dialog);
			new MutationObserver(dialogPlace).observe(dialog, {attributes: true, attributeFilter: ['style']});
		}
	});
	$(document).on(':passagedisplay', placeEffects);
	window.addEventListener('resize', placeEffects);
	document.addEventListener('fullscreenchange', placeEffects);
	setInterval(placeEffects, 1000);

	/* ----- Звук по событию (шаг 3.3, с шага 5.4 — и до границы предпросмотра) ----- */

	// Отдельный звук мимо SimpleAudio: его не задевают кнопки A–E, пауза и
	// громкость групп. Файл загружается заранее, звучит до конца.
	var signalAudio = {};

	function signalFor(src) {
		if (!signalAudio[src]) {
			var audio = new Audio(src);

			audio.preload = 'auto';
			audio.sgUi = true;
			signalAudio[src] = audio;
		}
		return signalAudio[src];
	}

	// Экспресс Т19 (06, 354; П-155): пока терминал говорит вслух, телефоны его не слушают — ключ censor:all = {until}. Фильтра в пакете
	// нет или мастер снял его сам — ключ не трогаем. Замолчал раньше — слушают сразу.
	// В2 (движок 56; 06, 405 (8)): и видео со звуком — в сюжетных передачах говорят (немое и по кругу — фон, не в счёт).
	// Сверка-1 (движок 53): срок — самый поздний из звучащих голосов и чужого «не слушать N секунд» (мастер, правило, команда):
	// короткая запись терминала их не обрывает.
	var censorHas = null;
	var censorTalk = [];
	var censorOwn = {};
	var censorAlien = 0;

	/* С3-7 (движок 71; app/05, П-184): ассистент (программа «Свет», колонки ноутбука) и терминал говорят по очереди. Ключи центра:
	   asay {until} — говорит ассистент: объявление голосом ждёт его, не дольше 30 с, музыка терминала — тише (assist.duck, %);
	   termsay {until} — говорит терминал: ассистент думает дальше, но не начинает. Ассистента в пакете нет — ничего не меняется. */
	var assistTalk = [];
	var assistSaid = 0;
	var assistWait = 0;
	var assistDucks = false;

	function assistConf() {
		var a = packGeneral().assist;

		return !preview && a && a.on === true ? a : null;
	}

	function assistSays() {
		var N = window.SgTermNet;
		var v = N && N.state && N.state.asay;

		return !!(v && v.until > N.now());
	}

	function assistTell(audio, sec) {
		var N = window.SgTermNet;
		var a = assistConf();

		if (!a || a.turn === false || !N || !N.state) {
			return;
		}

		var now = N.now();

		assistTalk = assistTalk.filter(function (x) {
			return x.audio !== audio && x.until > now;
		});
		if (sec > 0) {
			assistTalk.push({audio: audio, until: now + Math.round(sec * 1000)});
		}

		var until = assistTalk.reduce(function (m, x) {
			return Math.max(m, x.until);
		}, 0);

		if (until !== assistSaid && (until || assistSaid > now)) {
			N.set('termsay', until ? {until: until, at: now} : null);
		}
		assistSaid = until;
	}

	/* С4-2 (движок 72; app/05, П-185): termcycle {v: "01250", at} — цикл на табло; termsaid {list: [{t, at}]} — что объявлено вслух, последние
	   шесть. Ответ центра приходит не сразу: отправленное помним сами, не дошло — через 8 секунд ещё раз. */
	var assistSent = {v: '', at: 0};
	var assistList = null;

	function assistKnows() {
		var a = assistConf();

		return a && a.know !== false && window.SgTermNet && window.SgTermNet.state ? window.SgTermNet : null;
	}

	function assistSay(text) {
		var N = assistKnows();
		var t = String(text === undefined || text === null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, 400);

		if (!N || !t) {
			return;
		}

		var old = N.state.termsaid && Array.isArray(N.state.termsaid.list) ? N.state.termsaid.list : [];

		// два объявления подряд: первое до центра ещё не дошло
		if (assistList && assistList.length && !old.some(function (x) {
			return x && x.at === assistList[assistList.length - 1].at;
		}) && N.now() - assistList[assistList.length - 1].at < 8000) {
			old = assistList;
		}
		assistList = old.concat({t: t, at: N.now()}).slice(-6);
		N.set('termsaid', {list: assistList});
	}

	function assistCycle(value) {
		var N = assistKnows();

		if (!N || !value || (N.state.termcycle && N.state.termcycle.v === value) || (assistSent.v === value && Date.now() - assistSent.at < 8000)) {
			return;
		}
		assistSent = {v: value, at: Date.now()};
		N.set('termcycle', {v: value, at: N.now()});
	}

	// Объявление готово, а ассистент ещё говорит: подождать. Дольше 30 с не ждём — счёт с первой попытки.
	function assistHolds(a) {
		var conf = assistConf();

		if (!conf || conf.turn === false || !(a.audio || a.speech) || !assistSays()) {
			assistWait = 0;
			return false;
		}
		assistWait = assistWait || Date.now();
		return Date.now() - assistWait < 30000;
	}

	// Музыка терминала, пока он говорит: «звук», который кончается вместе с его словами (duckStart).
	function assistDuck() {
		var conf = assistConf();
		var level = conf ? (conf.duck === undefined || conf.duck === '' ? 30 : Number(conf.duck)) : 100;

		if (assistDucks || !conf || !(level < 100) || !assistSays()) {
			return;
		}
		assistDucks = true;
		duckWith({
			ended: false,
			get paused() {
				if (assistSays()) {
					return false;
				}
				assistDucks = false;
				return true;
			}
		}, ':playing', level);
	}

	function speakHold(audio) {
		var hold = function (sec) {
			var N = window.SgTermNet;

			assistTell(audio, sec);
			if (censorHas === null) {
				censorHas = Story.filter(function (p) {
					return p.tags.indexOf('app-settings') !== -1 && /"censor":\{[^{}]*"on":true/.test(p.text);
				}).length > 0;
			}
			if (preview || !N || !censorHas || !N.state || (N.state['censor:all'] && N.state['censor:all'].off)) {
				return;
			}

			var now = N.now();
			var cur = N.state['censor:all'] || {};

			censorTalk = censorTalk.filter(function (x) {
				return x.audio && x.audio !== audio && x.until > now;
			});
			if (sec > 0) {
				censorTalk.push({audio: audio, until: now + Math.round(sec * 1000)});
			}
			if (cur.until > now && !censorOwn[cur.until]) {
				censorAlien = cur.until;
			} else if (!cur.until) {
				censorAlien = 0;
			}

			var until = censorTalk.reduce(function (m, x) {
				return Math.max(m, x.until);
			}, Math.max(now, censorAlien));

			if (cur.until === until) {
				return;
			}
			censorOwn[until] = 1;
			N.set('censor:all', {until: until, at: now});
		};

		if (audio.sgHold) {
			return audio;
		}
		audio.sgHold = true;
		audio.addEventListener('playing', function () {
			hold((isFinite(audio.duration) && audio.duration > 0 ? audio.duration - audio.currentTime : 60) + 1);
		});
		['pause', 'ended'].forEach(function (name) {
			audio.addEventListener(name, function () {
				hold(0);
			});
		});
		return audio;
	}

	function signalPlay(src, volume, keep) {
		if (!src || !uiSoundOn()) {
			return;
		}

		var audio = signalFor(String(src));
		var level = volume === undefined ? 100 : Number(volume);

		audio.volume = Math.max(0, Math.min(1, (isNaN(level) ? 100 : level) / 100));
		if (!keep) {
			audio.currentTime = 0;
		}
		audio.play().catch(function (e) {
			console.error('СИГНАЛЫ: звук-сигнал', e);
		});
	}

	/* ----- Блоки экрана (шаг 1.4) ----- */

	// Команды: <<sg-image>>, <<sg-video>>, <<sg-alarm>>, <<sg-dialog>>,
	// <<sg-code>> (с <<sg-case>> и <<sg-wrong>>), окно KR2. Их вставляет панель
	// «Добавить блок»; в обычном Twine они работают так же.

	var engineStyle = document.createElement('style');

	engineStyle.id = 'sg-engine-style';
	engineStyle.textContent =
		'@keyframes sg-alarm-blink { 50% { filter: brightness(0.45); } }\n' +
		'html[data-sg-dialog="noclose"] #ui-dialog-close { display: none; }\n' +
		'.sg-dialog-ok { margin-top: 1em; text-align: center; }\n' +
		// Конструктор-02: текст, который видно вместо видео, когда файла нет.
		':where(.sg-video-text) { font-size: 0.85em; margin: 0 auto; max-width: 46em; text-align: left; }\n' +
		// Эффекты текста (шаг 2.1): мигание; глитч — с нулевой силой (:where),
		// его перекрывают и блок оформления, и стили автора.
		'@keyframes sg-text-blink { 50% { opacity: 0; } }\n' +
		'.sg-blink { animation: sg-text-blink 1s steps(1, end) infinite; }\n' +
		// Сессия 7: ссылка в печатающемся тексте ждёт конца своей надписи;
		// глитч и мигание до своего начала — обычный текст.
		'.sg-type-wait { pointer-events: none !important; }\n' +
		// Шаг 4.3: ссылка на закрытый экран — скрыта или не нажимается.
		'.sg-acc-hide { display: none !important; }\n' +
		'.sg-acc-off { pointer-events: none !important; }\n' +
		// Шаг 4.4: список статей и ссылка «Назад».
		'.sg-art-section { margin-bottom: 1em; }\n' +
		// Экспресс В5 (движок 64; автор, 25.12.2026): всё, что поверх экрана, — внутри окна терминала; на весь экран — только заливка.
		// Ширина и высота окна, не больше экрана; -x и -y — сколько до него от края экрана.
		':root { --sg-in-w: min(var(--sg-win-width, 1050px), 100vw); --sg-in-h: min(var(--sg-win-height, 1050px), 100vh); --sg-in-x: calc((100vw - var(--sg-in-w)) / 2); --sg-in-y: calc((100vh - var(--sg-in-h)) / 2); }\n' +
		'#ui-dialog { box-sizing: border-box; max-height: var(--sg-in-h); max-width: var(--sg-in-w); }\n' +
		'#ui-dialog.sg-dialog-in { bottom: 0 !important; height: fit-content; left: 0 !important; margin: auto; right: 0 !important; top: 0 !important; width: fit-content; }\n' +
		'.sg-art-heading { font-weight: bold; margin-bottom: 0.4em; }\n' +
		'.sg-art-grid { display: grid; gap: 0.3em 2em; justify-items: start; }\n' +
		'.sg-art-back { margin-top: 1.5em; }\n' +
		// Терминал-08 (Т70-6, 860): кнопка записи файла становится шкалой; видео — поверх всего.
		'.sg-rec { align-items: stretch; display: flex; gap: 6px; margin: 0.5em 0; }\n' +
		'.sg-rec-btn { flex: 1; }\n' +
		'.sg-rec-bar { background: repeating-linear-gradient(90deg, color-mix(in srgb, currentColor 35%, transparent) 0 2px, transparent 2px 5px); border: 1px solid currentColor; cursor: pointer; flex: 1; min-height: 2.2em; position: relative; touch-action: none; }\n' +
		'.sg-rec-bar[hidden], .sg-rec-btn[hidden] { display: none; }\n' +
		'.sg-rec-fill { background: repeating-linear-gradient(90deg, currentColor 0 2px, transparent 2px 5px); bottom: 0; left: 0; position: absolute; top: 0; width: 0; }\n' +
		'.sg-rec-time { background: var(--sg-bg, #000000); padding: 0 4px; position: absolute; right: 6px; top: 50%; transform: translateY(-50%); }\n' +
		'.sg-rec-vid { flex: none; min-width: 2.5em; }\n' +
		'.sg-rec-overlay { align-items: center; background: rgba(0, 0, 0, 0.9); cursor: pointer; display: flex; inset: 0; justify-content: center; position: fixed; z-index: 2147483000; }\n' +
		'.sg-rec-overlay video { box-sizing: border-box; max-height: var(--sg-in-h); max-width: var(--sg-in-w); }\n' +
		// Шаг 5.1: список состояний и плитка.
		'.sg-list-grid { display: grid; gap: 0.4em 1.5em; justify-items: start; }\n' +
		'.sg-list-tiles { gap: 0.8em; justify-items: stretch; }\n' +
		'.sg-list-tiles .sg-list-item > span { display: block; }\n' +
		'.sg-tile { border: 2px solid currentColor; box-sizing: border-box; display: block; padding: 0.4em 0.7em; text-decoration: none; }\n' +
		'a.sg-tile:not(.sg-list-color):hover { filter: brightness(1.3); }\n' +
		// Свой цвет состояния: те же правила, что у видов, — при наведении цвета
		// меняются местами. Правило сильнее вида, инлайн-стиль убил бы наведение.
		'.sg-list-item .sg-list-color { border-color: var(--sg-state); color: var(--sg-state); }\n' +
		'.sg-list-item button.sg-list-color { box-shadow: 0 0 5px var(--sg-state); }\n' +
		'.sg-list-item a.sg-list-color:hover, .sg-list-item button.sg-list-color:hover { background-color: var(--sg-state); color: #000000; }\n' +
		'.sg-tile-name { display: block; font-weight: bold; }\n' +
		'.sg-tile-status { display: block; }\n' +
		// Шаг 5.2: терминал взлома.
		'.sg-hack { --sg-hack-light: var(--sg-text, #00cc00); display: grid; grid-template: "top top top" auto "left field right" auto "bottom bottom bottom" auto / auto minmax(0, 1fr) auto; text-align: center; }\n' +
		'.sg-hack-field { display: grid; font-variant-ligatures: none; grid-area: field; justify-content: safe center; line-height: 1.5; overflow: auto; user-select: none; white-space: pre; }\n' +
		'.sg-hack-framed .sg-hack-field { border: var(--sg-border-width, 1px) solid var(--sg-border-color, currentColor); box-shadow: inset 0 0 14px var(--sg-glow-color, transparent); padding: 0.7em 1em; }\n' +
		'.sg-hack-final { align-items: center; justify-items: center; text-align: center; white-space: pre-line; }\n' +
		'.sg-hack-slot { display: flex; flex-direction: column; gap: 10px; justify-content: center; min-width: 0; }\n' +
		'.sg-hack-slot:empty { display: none; }\n' +
		'.sg-hack-top { grid-area: top; margin-bottom: 10px; }\n' +
		'.sg-hack-bottom { grid-area: bottom; margin-top: 10px; }\n' +
		'.sg-hack-left { grid-area: left; margin-right: 1.5em; }\n' +
		'.sg-hack-right { grid-area: right; margin-left: 1.5em; }\n' +
		'.sg-hack-hint { min-height: 1.5em; }\n' +
		// Шаг 5.3: камера.
		'.sg-camera { display: block; width: fit-content; }\n' +
		'.sg-camera-box { position: relative; overflow: hidden; }\n' +
		'.sg-camera-box video.sg-camera-fill { width: 100%; height: 100%; display: block; }\n' +
		'.sg-camera-off { position: absolute; left: 0; top: 0; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; text-align: center; background: #000000; }\n' +
		'.sg-camera-off canvas { position: absolute; left: 0; top: 0; width: 100%; height: 100%; image-rendering: pixelated; }\n' +
		'.sg-camera-off span { position: relative; padding: 0 0.5em; }\n' +
		// Экспресс Т28: каналы — картинка поверх веб-камеры, под «нет сигнала»; помехи — без надписи
		'.sg-camera-view, .sg-camera-view img, .sg-camera-view video { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }\n' +
		'.sg-camera-view { background: #000000; }\n' +
		'.sg-camera-view img, .sg-camera-view video { object-fit: cover; }\n' +
		'.sg-camera-off.sg-camera-snow span { visibility: hidden; }\n' +
		'.sg-camera-off.sg-camera-snow canvas { opacity: 1 !important; }\n' +
		'.sg-camera-bar { align-items: center; display: flex; justify-content: space-between; margin-top: 0.4em; }\n' +
		'.sg-camera-bar button { font-size: 1.4em; line-height: 1; padding: 0.25em 0.9em; }\n' +
		// Заглушка предпросмотра: сетка и крест по центру видео — видно, как оно сдвинуто.
		'.sg-camera-grid { background-color: #555555; background-image: linear-gradient(transparent calc(50% - 4px), #cccccc calc(50% - 4px), #cccccc calc(50% + 4px), transparent calc(50% + 4px)), linear-gradient(90deg, transparent calc(50% - 4px), #cccccc calc(50% - 4px), #cccccc calc(50% + 4px), transparent calc(50% + 4px)), linear-gradient(#999999 3px, transparent 3px), linear-gradient(90deg, #999999 3px, transparent 3px); background-size: 100% 100%, 100% 100%, 100px 100px, 100px 100px; }\n' +
		// Шаг 5.4: кнопка камеры прячется, когда захват подключён; подсказка.
		'.sg-camera-link.sg-off { display: none; }\n' +
		'.sg-toggle { cursor: pointer; }\n' +
		${JSON.stringify(tipBase)} +
		'.sg-hack-c:hover, .sg-hack-word:hover { background-color: var(--sg-hack-light); color: #000000; }\n' +
		'.sg-hack-word { cursor: pointer; }\n' +
		'.sg-hack-word:hover { box-shadow: 0 0 8px var(--sg-hack-light); }\n' +
		'.sg-hack-used { cursor: default; pointer-events: none; }\n' +
		'.sg-hack-boxes { display: flex; gap: 0.4em; justify-content: center; }\n' +
		'.sg-hack-box { border: 2px solid var(--sg-hack-light); box-sizing: border-box; height: 0.9em; width: 0.9em; }\n' +
		'.sg-hack-box.sg-on { background-color: var(--sg-hack-light); box-shadow: 0 0 6px var(--sg-hack-light); }\n' +
		'.sg-hack-label { font-weight: bold; line-height: 1.1; visibility: hidden; }\n' +
		'.sg-hack-label.sg-on { visibility: visible; }\n' +
		'.sg-hack-clock { font-variant-numeric: tabular-nums; }\n' +
		'.sg-hack-help { text-align: center; visibility: hidden; width: 8em; }\n' +
		'.sg-hack-help.sg-on { visibility: visible; }\n' +
		'.sg-hack-help svg { display: block; height: auto; width: 100%; }\n' +
		'.sg-hack-help-name { font-weight: bold; overflow-wrap: anywhere; }\n' +
		'.sg-hack-help.sg-wrong .sg-hack-help-name { animation: sg-hack-wrong 0.3s 4 alternate; }\n' +
		'@keyframes sg-hack-wrong { to { opacity: 0.1; } }\n' +
		'.sg-hack-layer { pointer-events: none; position: fixed; z-index: 1002; }\n' +
		'.sg-hack-over { align-items: center; display: flex; font-weight: bold; justify-content: center; line-height: 1; pointer-events: none; position: fixed; text-align: center; z-index: 1003; }\n' +
		'@keyframes sg-hack-flash { 0% { opacity: 0.85; } 100% { opacity: 0; } }\n' +
		'@keyframes sg-hack-flicker { 0%, 40%, 80% { opacity: 0.8; } 20%, 60%, 100% { opacity: 0; } }\n' +
		'.sg-blink.sg-off { animation: none; }\n' +
		'html .glitchy.sg-off { color: inherit; }\n' +
		'html .glitchy.sg-off::before, html .glitchy.sg-off::after { content: none; }\n' +
		${JSON.stringify(glitchBase)};
	document.head.appendChild(engineStyle);

	// Слова команды: сначала значения по порядку, потом «имя значение» и галочки.
	function blockArgs(ctx, positional, keys, flags) {
		var args = ctx.args.slice();
		var result = {};

		positional.forEach(function (name) {
			if (args.length) {
				result[name] = args.shift();
			}
		});
		while (args.length) {
			var word = String(args.shift());

			if (flags.indexOf(word) !== -1) {
				result[word] = true;
			} else if (keys.indexOf(word) !== -1 && args.length) {
				result[word] = args.shift();
			}
		}
		return result;
	}

	var placeKeys = ['place', 'corner', 'x', 'y', 'border', 'color', 'glow'];

	// Внешний вид картинки или видео: рамка, свечение, место «на экране» —
	// от угла окна терминала, как кнопки на экране.
	function placeStyle(el, a) {
		var color = a.color || 'var(--sg-text, #00cc00)';
		var border = Number(a.border) || 0;
		var glow = Number(a.glow) || 0;

		if (border > 0) {
			el.style.border = border + 'px solid ' + color;
		}
		if (glow > 0) {
			el.style.boxShadow = '0 0 ' + glow + 'px ' + color + ', 0 0 ' + glow * 2 + 'px ' + color;
		}
		if (a.place === 'screen') {
			var corner = String(a.corner || 'tl');
			var right = corner === 'tr' || corner === 'br';
			var bottom = corner === 'bl' || corner === 'br';
			var halfW = 'var(--sg-win-width, 1050px) / 2';
			var halfH = 'var(--sg-win-height, 1050px) / 2';
			var offX = 'var(--sg-win-offset-x, 0px)';
			var offY = 'var(--sg-win-offset-y, 0px)';
			var x = (Number(a.x) || 0) + 'px';
			var y = (Number(a.y) || 0) + 'px';

			el.style.position = 'fixed';
			el.style[right ? 'right' : 'left'] = right
				? 'calc(50% - ' + halfW + ' - ' + offX + ' + ' + x + ')'
				: 'calc(50% - ' + halfW + ' + ' + offX + ' + ' + x + ')';
			el.style[bottom ? 'bottom' : 'top'] = bottom
				? 'calc(50% - ' + halfH + ' - ' + offY + ' + ' + y + ')'
				: 'calc(50% - ' + halfH + ' + ' + offY + ' + ' + y + ' + var(--sg-place-shift, 0px) + var(--sg-top-shift, 0px))';
		}
	}

	// Вывод блока: «по центру» — в отдельной строке по центру.
	function putPlaced(ctx, el, a, type) {
		if (preview) {
			// Для перетаскивания мышью в предпросмотре программы.
			el.setAttribute('data-sg-block', type);
			el.setAttribute('data-sg-src', ctx.source);
		}
		if (a.place === 'center') {
			var wrap = document.createElement('div');

			wrap.style.textAlign = 'center';
			wrap.appendChild(el);
			ctx.output.appendChild(wrap);
		} else {
			ctx.output.appendChild(el);
		}
	}

	// Кнопка или ссылка SugarCube с действием (та же разметка, что у <<button>>).
	function actionControl(output, label, asButton, action) {
		var name = asButton ? 'button' : 'link';
		var holder = document.createElement('span');

		$(holder).wiki('<<' + name + ' ' + JSON.stringify(String(label)) + '>><</' + name + '>>');

		// В режиме «Тестировать» SugarCube оборачивает кнопку в рамку отладки.
		var control = holder.querySelector(asButton ? 'button' : 'a');

		$(control).on('click', action);
		while (holder.firstChild) {
			output.appendChild(holder.firstChild);
		}
		return control;
	}

	function videoType(src) {
		var ext = String(src).split('.').pop().toLowerCase();

		return ext === 'webm' ? 'video/webm' : ext === 'ogv' || ext === 'ogg' ? 'video/ogg' : 'video/mp4';
	}

	// Шаг 5.4 (ответ 7А): картинка-переключатель. Щелчок переключает переменную
	// и меняет картинку: выключено — первая, включено — вторая (second). Значение
	// меняет и всё остальное в игре (код, клавиша мастера): картинка следит сама.
	var toggleItems = [];
	var toggleTimer = null;

	function toggleDraw(item) {
		var on = !!State.getVar(item.name);

		if (item.on !== on) {
			item.on = on;
			item.img.src = on ? item.second : item.first;
		}
	}

	function toggleTick() {
		toggleItems.forEach(toggleDraw);
	}

	$(document).on(':passageinit', function () {
		toggleItems = [];
	});

	function imageToggle(img, a) {
		var item = {
			img: img,
			name: /^[$_]/.test(a.toggle) ? a.toggle : '$' + a.toggle,
			first: a.src || '',
			second: a.second || a.src || ''
		};

		// Обе картинки загружены заранее: смена без мигания.
		new Image().src = item.second;
		if (a.sound) {
			signalFor(String(a.sound));
		}
		img.classList.add('sg-toggle');
		toggleDraw(item);
		toggleItems.push(item);
		$(img).on('click', function () {
			var value = State.getVar(item.name);

			// Число остаётся числом: так шаблон сравнивает $buttoner с 0 и 1.
			State.setVar(item.name, typeof value === 'number' ? (value ? 0 : 1) : !value);
			toggleDraw(item);
			signalPlay(a.sound, a.volume);
		});
		if (!toggleTimer) {
			toggleTimer = setInterval(toggleTick, 250);
		}
	}

	Macro.add('sg-image', {
		handler: function () {
			var a = blockArgs(this, ['src'], ['width', 'second', 'toggle', 'sound', 'volume', 'alt'].concat(placeKeys), []);
			var img = document.createElement('img');

			img.src = a.src || '';
			img.alt = a.alt || '';
			if (Number(a.width) > 0) {
				img.style.width = Number(a.width) + 'px';
			}
			placeStyle(img, a);
			if (a.toggle) {
				imageToggle(img, a);
			}
			putPlaced(this, img, a, 'image');
		}
	});

	Macro.add('sg-video', {
		handler: function () {
			var a = blockArgs(
				this,
				['src'],
				['width', 'height'].concat(placeKeys),
				['autoplay', 'loop', 'muted', 'controls', 'buttons']
			);
			var video = document.createElement('video');
			var source = document.createElement('source');

			['controls', 'autoplay', 'loop', 'muted'].forEach(function (flag) {
				if (a[flag]) {
					video.setAttribute(flag, '');
					video[flag] = true;
				}
			});
			video.setAttribute('playsinline', '');
			if (Number(a.width) > 0) {
				video.setAttribute('width', Number(a.width));
			}
			if (Number(a.height) > 0) {
				video.setAttribute('height', Number(a.height));
			}
			source.src = a.src || '';
			source.type = videoType(a.src || '');
			video.appendChild(source);
			placeStyle(video, a);
			if (!a.loop && !a.muted) {
				speakHold(video);
			}

			if (!a.buttons) {
				putPlaced(this, video, a, 'video');
				return;
			}

			// С кнопками «Воспроизвести» и «Остановить» — как в Videotest.
			var box = document.createDocumentFragment();

			box.appendChild(video);
			box.appendChild(document.createElement('br'));
			actionControl(box, 'Воспроизвести', true, function () {
				video.play().catch(function () {});
			});
			box.appendChild(document.createElement('br'));
			actionControl(box, 'Остановить', true, function () {
				video.pause();
			});
			if (preview) {
				video.setAttribute('data-sg-block', 'video');
				video.setAttribute('data-sg-src', this.source);
			}
			if (a.place === 'center') {
				var wrap = document.createElement('div');

				wrap.style.textAlign = 'center';
				wrap.appendChild(box);
				this.output.appendChild(wrap);
			} else {
				this.output.appendChild(box);
			}
		}
	});

	/* ----- Камера (шаг 5.3) ----- */

	// <<sg-camera [source window] width W height H [vwidth … vheight … shiftx … shifty …]
	// [button "…"] [nosignal "…"] [nocolor "…"] [nonoise N] [место, рамка, свечение]>>.
	// Подключение одно на источник и живёт до закрытия игры: смена экрана его не
	// теряет. Веб-камера подключается сама, захват окна браузер разрешает только
	// после нажатия кнопки. Нет живого подключения — надпись и шум поверх картинки.
	var cameraDefaults = ${JSON.stringify(cameraDefaults)};
	var cameraKeys = ${JSON.stringify(cameraKeys)};
	var cameraStreams = {};
	var cameraAsked = {};
	var cameraItems = [];
	var cameraTimer = null;

	function cameraLive(source) {
		var stream = cameraStreams[source];

		return !!stream && stream.getVideoTracks().some(function (track) {
			return track.readyState === 'live';
		});
	}

	// Экспресс Т28 (движок 62; 06, 195, 526; app/05, П-172): каналы. phones 2 clip1 "media/video/…" … clip6 chnoise 1 chsound "…" chvolume 40
	// chlabel "КАНАЛ {номер}". Канал 1 — сама камера блока, остальные перемешаны при каждом показе экрана: фронтальные камеры телефонов
	// (чья — выбирает случай, при каждом переключении заново) и зацикленные ролики без звука. Переключение — chnoise секунд белого шума.
	// Кадров нет: занята, свёрнут — помехи, через 8 с — другой телефон; показать некому — «нет сигнала» и вопрос снова через 5 с.
	function channelOption(a, name) {
		return a[name] === undefined ? cameraDefaults[name] : a[name];
	}

	function channelList(a) {
		var rest = [];
		var i;

		for (i = 0; i < Math.min(12, Math.floor(Number(a.phones) || 0)); i++) {
			rest.push({kind: 'phone'});
		}
		for (i = 1; i <= 6; i++) {
			if (a['clip' + i]) {
				rest.push({kind: 'clip', src: String(a['clip' + i])});
			}
		}
		return rest.length ? [{kind: 'camera'}].concat(preview ? rest : hackShuffle(rest)) : null;
	}

	function channelClose(item) {
		var c = item.chan;

		if (!c) {
			return;
		}
		if (c.run) {
			clearTimeout(c.run.again);
			if (c.run.stop) {
				c.run.stop();
			}
		}
		c.run = null;
		if (c.clip) {
			c.clip.pause();
			c.clip = null;
		}
		c.view.textContent = '';
		c.view.style.display = 'none';
	}

	function channelPhone(item, run, not) {
		var N = window.SgTermNet;
		var c = item.chan;

		run.stop = null;
		run.who = '';
		run.img = false;
		if (!N || !N.camAsk) {
			run.none = true;
			return;
		}
		N.camAsk(function (list) {
			if (c.run !== run) {
				return;
			}

			var other = list.filter(function (who) {
				return who !== not;
			});
			var pool = other.length ? other : list;

			if (!pool.length) {
				run.none = true;
				run.again = setTimeout(function () {
					channelPhone(item, run, '');
				}, 5000);
				cameraRefresh();
				return;
			}
			run.none = false;
			run.at = Date.now();
			run.who = c.who = pool[Math.floor(Math.random() * pool.length)];
			run.stop = N.cam(run.who, function (o) {
				if (c.run !== run) {
					return;
				}
				run.img = !!o.img;
				if (o.img) {
					run.at = Date.now();
					run.shot.src = o.img;
				}
				cameraRefresh();
			});
		});
	}

	function channelSound(a) {
		var volume = Number(channelOption(a, 'chvolume'));

		if (preview || !(volume > 0)) {
			return;
		}
		if (!a.chsound && !channelHiss) {
			// своего звука нет — секунда шипения: WAV, 8 бит, 11025 Гц
			var size = 11025;
			var view = new DataView(new ArrayBuffer(44 + size));

			['RIFF', 'WAVE', 'fmt ', 'data'].forEach(function (word, i) {
				for (var k = 0; k < 4; k++) {
					view.setUint8([0, 8, 12, 36][i] + k, word.charCodeAt(k));
				}
			});
			view.setUint32(4, 36 + size, true);
			view.setUint32(16, 16, true);
			view.setUint16(20, 1, true);
			view.setUint16(22, 1, true);
			view.setUint32(24, size, true);
			view.setUint32(28, size, true);
			view.setUint16(32, 1, true);
			view.setUint16(34, 8, true);
			view.setUint32(40, size, true);
			for (var i = 0; i < size; i++) {
				view.setUint8(44 + i, 128 + (Math.random() * 160 - 80) * Math.min(1, (size - i) / 1500));
			}
			channelHiss = URL.createObjectURL(new Blob([view], {type: 'audio/wav'}));
		}
		signalPlay(a.chsound ? String(a.chsound) : channelHiss, volume);
	}

	var channelHiss = '';

	function channelOpen(item, index, first) {
		var c = item.chan;
		var count = c.list.length;

		channelClose(item);
		c.index = (index + count) % count;

		var channel = c.list[c.index];
		var run = {};

		c.run = run;
		c.until = first || preview ? 0 : Date.now() + Math.max(0, Number(channelOption(item.args, 'chnoise')) || 0) * 1000;
		c.label.textContent = String(channelOption(item.args, 'chlabel')).split('{номер}').join(String(c.index + 1));
		if (channel.kind === 'clip') {
			var clip = document.createElement('video');

			['loop', 'muted', 'autoplay'].forEach(function (flag) {
				clip.setAttribute(flag, '');
				clip[flag] = true;
			});
			clip.setAttribute('playsinline', '');
			clip.src = channel.src;
			c.clip = clip;
			c.view.appendChild(clip);
			c.view.style.display = '';
			clip.play().catch(function () {});
		} else if (channel.kind === 'phone') {
			run.shot = document.createElement('img');
			run.shot.alt = '';
			c.view.appendChild(run.shot);
			c.view.style.display = '';
			if (!preview) {
				channelPhone(item, run, c.who);
			}
		}
		if (!first) {
			channelSound(item.args);
		}
		cameraRefresh();
	}

	// Есть ли картинка на выбранном канале; нет — помехи (snow) или «нет сигнала».
	function channelLive(item) {
		var c = item.chan;
		var kind = c.list[c.index].kind;
		var run = c.run || {};
		var wait = Date.now() < c.until;

		item.off.classList.toggle('sg-camera-snow', wait || (kind === 'phone' && !run.none && !run.img));
		return !wait && (kind === 'camera' ? cameraLive(item.source) : kind === 'clip' ? !!c.clip && c.clip.readyState >= 2 : !!run.img);
	}

	function channelBar(item, root) {
		var c = item.chan;
		var bar = document.createElement('div');

		[['prev', '◀', -1], ['', '', 0], ['next', '▶', 1]].forEach(function (x) {
			var el = document.createElement(x[0] ? 'button' : 'span');

			if (x[0]) {
				el.type = 'button';
				el.className = 'sg-camera-' + x[0];
				el.textContent = x[1];
				el.addEventListener('click', function () {
					channelOpen(item, c.index + x[2]);
				});
			} else {
				c.label = el;
				el.className = 'sg-camera-channel';
			}
			bar.appendChild(el);
		});
		bar.className = 'sg-camera-bar';
		root.appendChild(bar);
	}

	function cameraRefresh() {
		cameraItems.forEach(function (item) {
			if (!item.video) {
				return;
			}

			var live = cameraLive(item.source);

			item.off.style.display = (item.chan ? channelLive(item) : live) ? 'none' : '';
			// Шаг 5.4 (ответ 2А): подключено — кнопки нет, отключилось — вернулась.
			if (item.link) {
				item.link.classList.toggle('sg-off', live);
			}
			if (live && item.video.srcObject !== cameraStreams[item.source]) {
				item.video.srcObject = cameraStreams[item.source];
				item.video.play().catch(function () {});
			} else if (!live && item.video.srcObject) {
				item.video.srcObject = null;
			}
		});
	}

	function cameraConnect(source) {
		var media = navigator.mediaDevices;

		if (preview || !media || cameraLive(source) || cameraAsked[source]) {
			return;
		}
		cameraAsked[source] = true;

		var ask = source === 'window'
			? media.getDisplayMedia({video: true, audio: false})
			: media.getUserMedia({video: true, audio: false});

		ask.then(function (stream) {
			cameraStreams[source] = stream;
			stream.getVideoTracks().forEach(function (track) {
				track.addEventListener('ended', cameraRefresh);
			});
		}).catch(function (error) {
			console.log('Камера не подключена:', error);
		}).then(function () {
			cameraAsked[source] = false;
			cameraRefresh();
		});
	}

	function cameraNoise(item) {
		var canvas = item.canvas;
		var context = canvas.getContext('2d');
		var image = context.createImageData(canvas.width, canvas.height);

		for (var i = 0; i < image.data.length; i += 4) {
			var value = Math.floor(Math.random() * 256);

			image.data[i] = image.data[i + 1] = image.data[i + 2] = value;
			image.data[i + 3] = 255;
		}
		context.putImageData(image, 0, 0);
	}

	function cameraTick() {
		cameraRefresh();
		cameraItems.forEach(function (item) {
			var run = item.chan && item.chan.run;

			if (run && item.box.isConnected) {
				item.seen = true;
				if (run.who && !run.img && Date.now() - run.at > 8000) {
					var gone = run.who;

					run.stop();
					channelPhone(item, run, gone);
				}
			} else if (run && item.seen) {
				// блок убрали с экрана без перехода — телефону больше не снимать
				channelClose(item);
			}
			if (item.canvas && item.off.style.display !== 'none' && item.box.isConnected) {
				cameraNoise(item);
			}
		});
	}

	$(document).on(':passageinit', function () {
		cameraItems.forEach(channelClose);
		cameraItems = [];
	});
	setup.signaly.camera = function () {
		return cameraItems.map(function (item) {
			var c = item.chan;

			return {off: item.off.style.display !== 'none', snow: item.off.classList.contains('sg-camera-snow'), channels: c ? c.list.length : 0, index: c ? c.index : 0, kind: c ? c.list[c.index].kind : 'camera', who: (c && c.run && c.run.who) || ''};
		});
	};

	Macro.add('sg-camera', {
		handler: function () {
			var a = blockArgs(this, [], cameraKeys, []);
			var source = a.source === 'window' ? 'window' : 'web';
			var width = Number(a.width) > 0 ? Number(a.width) : cameraDefaults.width;
			var height = Number(a.height) > 0 ? Number(a.height) : cameraDefaults.height;
			var vwidth = Number(a.vwidth) || 0;
			var vheight = Number(a.vheight) || 0;
			var root = document.createElement('div');
			var box = document.createElement('div');
			var off = document.createElement('div');
			var label = document.createElement('span');
			var noise = a.nonoise === undefined ? cameraDefaults.nonoise : Number(a.nonoise) || 0;
			var list = channelList(a);
			var item = {box: box, off: off, source: source, args: a, chan: list ? {list: list, index: 0, until: 0, who: ''} : null};
			var picture;

			root.className = 'sg-camera';
			box.className = 'sg-camera-box';
			box.style.width = width + 'px';
			box.style.height = height + 'px';
			placeStyle(root, {place: a.place, corner: a.corner, x: a.x, y: a.y});
			placeStyle(box, {border: a.border, color: a.color, glow: a.glow});

			// В предпросмотре вместо картинки — серая заглушка с сеткой.
			if (preview) {
				picture = document.createElement('div');
				picture.className = 'sg-camera-grid';
				picture.style.width = vwidth > 0 ? vwidth + 'px' : '100%';
				picture.style.height = vheight > 0 ? vheight + 'px' : '100%';
			} else {
				picture = document.createElement('video');
				['autoplay', 'muted'].forEach(function (flag) {
					picture.setAttribute(flag, '');
					picture[flag] = true;
				});
				picture.setAttribute('playsinline', '');
				if (vwidth > 0 || vheight > 0) {
					picture.setAttribute('width', vwidth || width);
					picture.setAttribute('height', vheight || height);
				} else {
					picture.className = 'sg-camera-fill';
				}
				item.video = picture;
			}
			picture.style.marginLeft = (Number(a.shiftx) || 0) + 'px';
			picture.style.marginTop = (Number(a.shifty) || 0) + 'px';
			box.appendChild(picture);
			if (item.chan) {
				item.chan.view = document.createElement('div');
				item.chan.view.className = 'sg-camera-view';
				box.appendChild(item.chan.view);
			}

			off.className = 'sg-camera-off';
			off.style.color = a.nocolor || 'var(--sg-text, #00cc00)';
			off.style.fontSize = Math.max(16, Math.round(Math.min(width, height * 2) / 12)) + 'px';
			if (noise > 0 || item.chan) {
				item.canvas = document.createElement('canvas');
				item.canvas.width = 160;
				item.canvas.height = Math.max(1, Math.round(160 * height / width));
				item.canvas.style.opacity = Math.min(100, noise) / 100;
				off.appendChild(item.canvas);
			}
			label.textContent = a.nosignal === undefined ? cameraDefaults.nosignal : String(a.nosignal);
			off.appendChild(label);
			box.appendChild(off);
			root.appendChild(box);
			if (item.chan) {
				channelBar(item, root);
			}

			if (source === 'window') {
				item.link = document.createElement('span');
				item.link.className = 'sg-camera-link';
				item.link.appendChild(document.createElement('br'));
				actionControl(item.link, a.button || cameraDefaults.button, true, function () {
					cameraConnect('window');
				});
				root.appendChild(item.link);
			}
			if (preview) {
				// Щелчок в предпросмотре показывает, как выглядит «нет сигнала».
				off.style.display = 'none';
				box.addEventListener('click', function () {
					off.style.display = off.style.display === 'none' ? '' : 'none';
				});
			}
			if (a.place === 'center') {
				root.style.display = 'inline-block';
				root.style.verticalAlign = 'top';
			}
			cameraItems.push(item);
			putPlaced(this, root, a, 'camera');
			if (item.chan) {
				channelOpen(item, 0, true);
			}
			cameraRefresh();
			if (source === 'web') {
				cameraConnect('web');
			}
			if (!cameraTimer) {
				cameraTimer = setInterval(cameraTick, 90);
			}
		}
	});

	if (!preview) {
		// Как в шаблоне: веб-камера подключается при запуске игры, разрешение
		// браузер спрашивает до первого экрана с камерой.
		$(document).one(':passagestart', function () {
			if (Story.filter(function (p) {
				return /<<sg-camera(?=[\s>])(?![^>]*\bsource\s+"?window)/.test(p.text);
			}).length) {
				cameraConnect('web');
			}
		});
		if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
			navigator.mediaDevices.addEventListener('devicechange', function () {
				if (cameraItems.some(function (item) { return item.source === 'web'; })) {
					cameraConnect('web');
				}
			});
		}
	}

	/* ----- Подсказка при наведении (шаг 5.4, ответ 4А) ----- */

	// <<hovertip "Текст подсказки" [ширина]>>текст<</hovertip>> — hovertip v2.0
	// шаблона: команда и места те же, вид рамки — в «Оформлении терминала». Код
	// шаблона, не узнанный при переносе, остаётся и работает сам: второй раз
	// SugarCube команду не примет, поэтому проверка — когда код истории выполнен.
	var tipTimer = 0;

	function tipLater() {
		clearInterval(tipTimer);
		tipTimer = setInterval(window.UpdateHoverTipTxt, 300);
	}

	function tipPlace(element, container) {
		var id = element.id.substring(11);
		var parent = container.find('#hoverTip' + id);
		var box = $(element);
		var top = Math.round(-box.outerHeight() - 6);
		var left = Math.round((parent.outerWidth() - box.outerWidth()) / 2);
		var zindex = box.css('z-index');
		var limit, rect;

		function keepInside(area) {
			if (rect.top > area.bottom - rect.height - 10) {
				top -= rect.top - (area.bottom - rect.height - 10);
			}
			if (rect.top < area.top + 4) {
				top -= rect.top - (area.top + 4);
			}
			if (rect.left > area.right - rect.width - 26) {
				left -= rect.left - (area.right - rect.width - 26);
			}
			if (rect.left < area.left + 4) {
				left -= rect.left - area.left - 4;
			}
			box.css({top: Math.round(top), left: Math.round(left)});
		}

		zindex = zindex === 'auto' ? 0 : parseInt(zindex, 10);
		// Подсказка внутри чего-то с большим слоем (окно-сообщение) держится в нём.
		while (parent.parent()[0] !== document) {
			if (parent.parent().css('z-index') !== 'auto' && parseInt(parent.parent().css('z-index'), 10) > zindex) {
				limit = parent[0].getBoundingClientRect();
				break;
			}
			parent = parent.parent();
		}
		box.css({top: top, left: left});
		rect = element.getBoundingClientRect();
		keepInside(sayFrame());
		if (limit) {
			rect = element.getBoundingClientRect();
			keepInside(limit);
		}
	}

	$(document).one(':passageinit', function () {
		if (Macro.has('hovertip')) {
			return;
		}
		window.UpdateHoverTipTxt = function (container) {
			clearInterval(tipTimer);
			if (!Engine.isIdle()) {
				tipLater();
				return;
			}

			var area = container === undefined ? $(document) : $(container);

			area.find('span[id^="hoverTipTxt"]').each(function () {
				tipPlace(this, area);
			});
		};
		$(document).on(':passageend', function () {
			window.UpdateHoverTipTxt();
		});
		$(window).on('resize scroll', tipLater);
		$('#ui-bar-toggle').on('click', tipLater);
		Macro.add('hovertip', {
			tags: null,
			handler: function () {
				if (this.args.length === 0) {
					$(this.output).wiki(this.payload[0].contents);
					return;
				}

				var width = parseInt(this.args[1], 10);
				var count = (State.temporary.HoverTipCount || 0) + 1;

				while ($('#hoverTip' + count).length) {
					count++;
				}
				State.temporary.HoverTipCount = count;
				$(this.output).wiki(
					'<span id="hoverTip' + count + '" class="hoverTipTxt hoverTip" tabindex="0" onmouseenter="UpdateHoverTipTxt();">' +
					this.payload[0].contents +
					'<span id="hoverTipTxt' + count + '" class="hoverBox hoverTail"' +
					(width > 0 ? ' style="max-width: ' + width + 'px;"' : '') + '>' +
					this.args[0] + '</span></span>'
				);
			}
		});
	});

	// Предпросмотр окна оформления: показать образец подсказки на открытом экране.
	setup.signaly.tipDemo = function () {
		var old = document.getElementById('sg-tip-demo');

		if (old) {
			old.remove();
			return;
		}

		var demo = document.createElement('div');
		var box = document.createElement('span');
		var host = document.createElement('span');

		demo.id = 'sg-tip-demo';
		demo.style.cssText = 'left: 50%; position: fixed; top: 50%; transform: translate(-50%, -50%); z-index: 1002;';
		host.className = 'hoverTip';
		host.textContent = 'Текст с подсказкой';
		host.style.position = 'relative';
		box.className = 'hoverBox hoverTail';
		box.textContent = 'Так выглядит подсказка при наведении.';
		box.style.cssText = 'bottom: calc(100% + 14px); left: 50%; position: absolute; transform: translateX(-50%);';
		host.appendChild(box);
		demo.appendChild(host);
		document.body.appendChild(demo);
	};

	/* Кнопка на экране (сессия 6): содержимое стоит на месте от угла окна
	   терминала и не прокручивается с текстом; kind — вид кнопок и ссылок. */

	Macro.add('sg-place', {
		tags: null,
		handler: function () {
			var a = blockArgs(this, [], ['kind', 'corner', 'x', 'y', 'hover', 'click'], []);
			var el = document.createElement('span');

			el.className = 'sg-place' + (a.kind ? ' ' + a.kind : '');
			// Шаг 2.2: свой звук наведения и нажатия (none — без звука).
			['hover', 'click'].forEach(function (which) {
				if (a[which] !== undefined) {
					el.setAttribute('data-sg-' + which, a[which] === 'none' ? '' : String(a[which]));
				}
			});
			placeStyle(el, {place: 'screen', corner: a.corner, x: a.x, y: a.y});
			if (preview) {
				el.setAttribute('data-sg-block', 'place');
				el.setAttribute('data-sg-src', this.source);
			}
			$(el).wiki(this.payload[0].contents);
			this.output.appendChild(el);
		}
	});

	/* ----- Таймеры (шаг 2.3) ----- */

	// Таймер именной и идёт в фоне: время окончания лежит в переменной
	// $sgTimers (попадает в автокопию), табло того же таймера можно поставить
	// на несколько экранов. По окончании — переход, окно-сообщение или звук.
	var timerDefaults = ${JSON.stringify(timerDefaults)};
	var timerFonts = {};
	var restoring = false;

	function timerStore() {
		var v = State.variables;

		if (!v.sgTimers || typeof v.sgTimers !== 'object') {
			v.sgTimers = {};
		}
		return v.sgTimers;
	}

	function timersChanged() {
		if (setup.signaly.saveTimers) {
			setup.signaly.saveTimers();
		}
	}

	function pad(n) {
		return n < 10 ? '0' + n : String(n);
	}

	function timerText(end, format) {
		var left = Math.max(0, Math.ceil((end - Date.now()) / 1000));

		if (format === 'hms') {
			return pad(Math.floor(left / 3600)) + ':' + pad(Math.floor(left / 60) % 60) + ':' + pad(left % 60);
		}
		return pad(Math.floor(left / 60)) + ':' + pad(left % 60);
	}

	// Шрифт табло — файл из папки игры (свой @font-face на каждый файл).
	function timerFont(file) {
		if (file === 'none') {
			return '';
		}
		if (!timerFonts[file]) {
			var family = 'sg-timer-font-' + (Object.keys(timerFonts).length + 1);
			var style = document.createElement('style');

			style.textContent =
				'@font-face { font-family: "' + family + '"; src: url(' + JSON.stringify(file) +
				'); font-weight: normal; font-style: normal; }';
			document.head.appendChild(style);
			timerFonts[file] = family;
		}
		return '"' + timerFonts[file] + '", monospace';
	}

	function timerEnded(name, t) {
		var store = timerStore();

		delete store[name];
		timersChanged();
		if (t.sound) {
			try {
				new Audio(t.sound).play().catch(function () {});
			} catch (e) {
				console.error('СИГНАЛЫ: звук таймера', e);
			}
		}
		if (t.passage || t.text || t.title) {
			setup.signaly.openDialog({title: t.title, passage: t.passage, text: t.text});
		}
		if (t.goto && Story.has(t.goto)) {
			accessGo(t.goto, 'auto', 'timer:' + name);
		}
	}

	function tickTimers() {
		var store = State.variables && State.variables.sgTimers;

		if (!store || restoring || (Engine.isIdle && !Engine.isIdle())) {
			return;
		}
		$('.sg-timer[data-sg-timer]').each(function () {
			var t = store[this.getAttribute('data-sg-timer')];

			if (t) {
				this.firstChild.textContent = timerText(t.end, this.getAttribute('data-sg-format'));
			}
		});
		Object.keys(store).forEach(function (name) {
			var t = store[name];

			if (t && Date.now() >= t.end && State.variables.sgTimers === store && store[name] === t) {
				timerEnded(name, t);
			}
		});
	}

	setInterval(tickTimers, 250);

	Macro.add('sg-timer', {
		handler: function () {
			var a = blockArgs(
				this,
				['name'],
				['hours', 'minutes', 'seconds', 'start', 'goto', 'title', 'passage', 'text', 'sound',
					'font', 'color', 'bg', 'size', 'border', 'glow', 'format'],
				['hidden']
			);
			var name = String(a.name || State.passage);
			var store = timerStore();

			if (a.start !== 'running' && !(restoring && store[name])) {
				var total =
					(Number(a.hours) || 0) * 3600 + (Number(a.minutes) || 0) * 60 + (Number(a.seconds) || 0);
				var t = {end: Date.now() + total * 1000};

				['goto', 'title', 'passage', 'text', 'sound'].forEach(function (key) {
					if (a[key] !== undefined && a[key] !== '') {
						t[key] = String(a[key]);
					}
				});
				store[name] = t;
				timersChanged();
			}

			var running = store[name];

			// Табло не видно: скрытый таймер или таймер ещё не идёт.
			if (a.hidden || !running) {
				return;
			}

			var color = a.color || timerDefaults.color;
			var border = a.border === undefined ? timerDefaults.border : Number(a.border) || 0;
			var glow = a.glow === undefined ? timerDefaults.glow : Number(a.glow) || 0;
			var el = document.createElement('div');
			var text = document.createElement('span');
			var s = el.style;
			var font = timerFont(a.font === undefined ? timerDefaults.font : String(a.font));

			el.className = 'sg-timer';
			el.setAttribute('data-sg-timer', name);
			if (a.format === 'hms') {
				el.setAttribute('data-sg-format', 'hms');
			}
			if (font) {
				s.fontFamily = font;
			}
			s.fontSize = (a.size === undefined ? timerDefaults.size : Number(a.size) || 0) + 'px';
			s.color = color;
			s.backgroundColor = a.bg || timerDefaults.bg;
			if (border > 0) {
				s.border = border + 'px solid ' + color;
			}
			if (glow > 0) {
				s.boxShadow = '0 0 ' + glow + 'px ' + color + ', 0 0 ' + glow * 2 + 'px ' + color;
			}
			s.padding = '10px 20px';
			s.width = 'fit-content';
			s.margin = '20px auto';
			s.textAlign = 'center';
			s.display = 'flex';
			s.justifyContent = 'center';
			s.alignItems = 'center';
			text.textContent = timerText(running.end, a.format);
			el.appendChild(text);
			this.output.appendChild(el);
		}
	});

	// Действие ссылки или кнопки (шаг 3.2): остановить таймер по имени.
	// Запустить — тот же <<sg-timer … hidden>> внутри ссылки.
	Macro.add('sg-timer-stop', {
		handler: function () {
			var store = timerStore();
			var name = String(this.args.length ? this.args[0] : State.passage);

			if (store[name]) {
				delete store[name];
				timersChanged();
			}
		}
	});

	/* ----- Цепочка видео (шаг 2.3) ----- */

	// Шаги по порядку; следующий включает щелчок по видео, окончание видео или
	// N секунд. Все видео загружаются сразу — переход мгновенный (ответ 7А).
	Macro.add('sg-chain', {
		tags: ['sg-step'],
		handler: function () {
			var a = blockArgs(this, [], ['width', 'height', 'goto'].concat(placeKeys), []);
			var steps = this.payload.slice(1).map(function (part) {
				return blockArgs({args: part.args}, ['src'], ['next', 'seconds'], ['loop', 'muted']);
			});
			var box = document.createElement('span');
			var current = 0;
			var stepTimer = null;
			var done = false;
			var look = {border: a.border, glow: a.glow, color: a.color};

			box.className = 'sg-chain';

			var videos = steps.map(function (step, index) {
				var video = document.createElement('video');
				var source = document.createElement('source');

				['loop', 'muted'].forEach(function (flag) {
					if (step[flag]) {
						video.setAttribute(flag, '');
						video[flag] = true;
					}
				});
				if (index === 0) {
					video.setAttribute('autoplay', '');
					video.autoplay = true;
				} else {
					video.setAttribute('preload', 'auto');
					video.style.display = 'none';
				}
				if (Number(a.width) > 0) {
					video.setAttribute('width', Number(a.width));
				}
				if (Number(a.height) > 0) {
					video.setAttribute('height', Number(a.height));
				}
				source.src = step.src || '';
				source.type = videoType(step.src || '');
				video.appendChild(source);
				placeStyle(video, look);
				if (!step.loop && !step.muted) {
					speakHold(video);
				}
				video.addEventListener('click', function () {
					if ((step.next || 'end') === 'click') {
						advance(index);
					}
				});
				video.addEventListener('ended', function () {
					if ((step.next || 'end') === 'end') {
						advance(index);
					}
				});
				box.appendChild(video);
				if (index > 0) {
					video.load();
				}
				return video;
			});

			function arm(index) {
				var step = steps[index];

				clearTimeout(stepTimer);
				if (step && step.next === 'time') {
					stepTimer = setTimeout(function () {
						advance(index);
					}, Math.max(0, Number(step.seconds) || 0) * 1000);
				}
			}

			function advance(index) {
				if (index !== current || done || !box.isConnected) {
					return;
				}
				clearTimeout(stepTimer);
				if (index + 1 < videos.length) {
					var old = videos[index];
					var next = videos[index + 1];

					old.pause();
					old.style.display = 'none';
					current = index + 1;
					next.style.display = '';
					next.currentTime = 0;
					next.play().catch(function () {});
					arm(current);
					return;
				}
				done = true;
				if (a.goto && Story.has(a.goto)) {
					accessGo(a.goto, 'auto', 'chain:' + State.passage);
				}
			}

			placeStyle(box, {place: a.place, corner: a.corner, x: a.x, y: a.y});
			putPlaced(this, box, a, 'chain');
			if (videos.length) {
				$(document).one(':passagedisplay', function () {
					arm(0);
				});
			}
		}
	});

	/* ----- Эффекты текста (шаг 2.1) ----- */

	// Экраны, которые уже показывали: при возврате <<type>> печатает сразу
	// весь текст (ответ 6А). Список попадает в автокопию.
	var seen = {};
	var seenNow = false;

	setup.signaly.seen = seen;
	$(document).on(':passagestart', function (ev) {
		seenNow = settings.typeSeen && !preview && seen[ev.passage.title] === true;
		skipAll = false;
	});
	$(document).on(':passagedisplay', function (ev) {
		seen[ev.passage.title] = true;
	});

	/* ----- Звуки наведения и нажатия (шаг 2.2) ----- */

	// Наборы — в блоке «СИГНАЛЫ: звуки наведения и нажатия» (setup.signalySounds).
	// У ссылки или кнопки звучит набор её вида (ближайший класс вида у неё или
	// вокруг неё), у вида без своего — набор вида «Обычный». Свой звук у элемента
	// — data-sg-hover / data-sg-click ("" — без звука). Из набора — случайный
	// файл; новый звук наведения прерывает предыдущий.
	var uiAudio = {};
	var hoverNow = null;
	var hoverTimer = null;

	function uiSoundOn() {
		return !preview || window.SIGNALY_UI_SOUND === true;
	}

	function uiAudioFor(file) {
		if (!uiAudio[file]) {
			var audio = new Audio(file);

			audio.preload = 'auto';
			audio.sgUi = true;
			uiAudio[file] = audio;
		}
		return uiAudio[file];
	}

	$(document).one(':passagestart', function () {
		var data = setup.signalySounds;

		if (data && data.sets) {
			data.sets.forEach(function (set) {
				(set.files || []).forEach(uiAudioFor);
			});
		}
	});

	function uiSet(el, which) {
		var data = setup.signalySounds;

		if (!data || !data.sets || !data.kinds) {
			return null;
		}

		var own = $(el).closest('[data-sg-' + which + ']');
		var name;

		if (own.length) {
			name = own.attr('data-sg-' + which);
		} else {
			for (var node = el; node && node.nodeType === 1 && name === undefined; node = node.parentNode) {
				for (var i = 0; i < node.classList.length; i++) {
					var kind = data.kinds[node.classList[i]];

					if (kind && kind[which] !== undefined) {
						name = kind[which];
						break;
					}
				}
			}
			if (name === undefined && data.kinds['']) {
				name = data.kinds[''][which];
			}
		}
		if (!name) {
			return null;
		}
		return (
			data.sets.filter(function (set) {
				return set.name === name;
			})[0] || null
		);
	}

	function playSet(set) {
		var files = set.files || [];
		var file = files[Math.floor(Math.random() * files.length)];

		if (!file) {
			return null;
		}

		var audio = uiAudioFor(file);

		audio.volume = Math.max(0, Math.min(1, (set.volume === undefined ? 100 : set.volume) / 100));
		audio.currentTime = 0;
		audio.play().catch(function () {});
		return audio;
	}

	function later(set, play) {
		if (set.delay > 0) {
			return setTimeout(play, set.delay);
		}
		play();
		return null;
	}

	// Шаг 5.3: символы и слова поля взлома звучат при наведении, как ссылки.
	$(document).on('mouseenter', 'a, button, .sg-hack-c, .sg-hack-word', function () {
		if (!uiSoundOn()) {
			return;
		}

		var set = uiSet(this, 'hover');

		clearTimeout(hoverTimer);
		if (hoverNow) {
			hoverNow.pause();
			hoverNow.currentTime = 0;
			hoverNow = null;
		}
		if (set) {
			hoverTimer = later(set, function () {
				hoverNow = playSet(set);
			});
		}
	});
	function uiClick(el) {
		var set = uiSoundOn() && uiSet(el, 'click');

		if (set) {
			later(set, function () {
				playSet(set);
			});
		}
	}

	$(document).on('click', 'a, button', function () {
		// Шаг 7.4: «РЕВЕРС» держат нажатым — звук нажатия звучит в начале, а не при отпускании.
		if (!this.classList.contains('sg-r-revbtn')) {
			uiClick(this);
		}
	});

	/* ----- Порядок эффектов (сессия 7): «после эффектов выше» ----- */

	// Эффект со словом after (<<type 40ms after>>, <<timed 2s after>>) или span
	// с data-sg-after="1" ждёт, пока всё, что выше по тексту на этом экране,
	// допечатается, появится, сменится или включится, и только потом отсчитывает
	// свою задержку. waits — что ещё не закончилось, waiters — кто ждёт.
	var waits = [];
	var waiters = [];
	var checkTimer = null;

	$(document).on(':passageinit', function () {
		waits = [];
		waiters = [];
	});

	function takeWord(args, word) {
		var at = args.indexOf(word);

		if (at < 1) {
			return false;
		}
		args.splice(at, 1);
		return true;
	}

	function rootOf(node) {
		var el = node.nodeType === 1 ? node : node.parentNode;

		return el && el.closest ? el.closest('#ui-dialog-body, #passages') : null;
	}

	function busyBefore(node) {
		var root = rootOf(node);

		return waits.some(function (w) {
			if (w.node === node || !w.node.isConnected || rootOf(w.node) !== root || !w.pending()) {
				return false;
			}

			var pos = node.compareDocumentPosition(w.node);

			return (pos & Node.DOCUMENT_POSITION_PRECEDING) !== 0 && (pos & Node.DOCUMENT_POSITION_CONTAINS) === 0;
		});
	}

	function runWaiters() {
		checkTimer = null;
		waiters = waiters.filter(function (w) {
			return !w.started && w.node.isConnected;
		});
		waiters.sort(function (a, b) {
			return a.node.compareDocumentPosition(b.node) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
		});
		waiters.forEach(function (w) {
			if (!w.started && w.node.isConnected && !busyBefore(w.node)) {
				w.started = true;
				w.run();
			}
		});
	}

	function check() {
		if (waiters.length && checkTimer === null) {
			checkTimer = setTimeout(runWaiters, 0);
		}
	}

	$(document).on(':passageend :passagedisplay', check);
	setInterval(check, 500);

	function wait(node, run) {
		var waiter = {node: node, run: run, started: false};

		waiters.push(waiter);
		waits.push({
			node: node,
			pending: function () {
				return !waiter.started;
			}
		});
		check();
	}

	// Команда со словом after: на её месте — метка; когда подойдёт очередь,
	// команда выполняется в это место.
	function deferMacro(ctx, run, args) {
		var anchor = document.createComment('sg-after');

		ctx.output.appendChild(anchor);
		wait(anchor, function () {
			var holder = document.createElement('span');
			var parent = anchor.parentNode;

			parent.insertBefore(holder, anchor.nextSibling);
			run(
				Object.create(ctx, {
					_output: {value: holder},
					_debugView: {value: null, writable: true}
				}),
				args
			);
			while (holder.firstChild) {
				parent.insertBefore(holder.firstChild, holder);
			}
			parent.removeChild(holder);
		});
	}

	var typeMacro = Macro.get('type');

	if (typeMacro) {
		var typeHandler = typeMacro.handler;
		var runType = function (ctx, args) {
			var marker = document.createComment('sg-type');
			var was = ctx.self.typeId;

			ctx.output.appendChild(marker);

			var result = typeHandler.apply(ctx, args);
			var id = ctx.self.typeId;

			if (id !== was) {
				waits.push({
					node: marker,
					pending: function () {
						var queue = TempState.macroTypeQueue;

						return !!queue && queue.some(function (item) {
							return item.id === id;
						});
					}
				});
			} else if (marker.parentNode) {
				marker.parentNode.removeChild(marker);
			}
			return result;
		};

		typeMacro.handler = function () {
			var after = takeWord(this.args, 'after');

			if (seenNow && this.args.length) {
				this.args[0] = '0s';
			}
			return after ? deferMacro(this, runType, arguments) : runType(this, arguments);
		};
	}

	var timedMacro = Macro.get('timed');

	if (timedMacro) {
		var timedHandler = timedMacro.handler;
		var timedRegister = timedMacro.registerTimeout;
		var timedNow = null;

		// Появление закончилось — показан последний раздел (и прошла плавность).
		timedMacro.registerTimeout = function (callback, items) {
			var info = timedNow;
			var left = items.length;

			timedNow = null;
			if (!info) {
				return timedRegister.call(this, callback, items);
			}
			info.registered = true;
			return timedRegister.call(
				this,
				function () {
					var result = callback.apply(this, arguments);

					if (--left === 0) {
						setTimeout(function () {
							info.done = true;
							check();
						}, info.fade ? 450 : 0);
					}
					return result;
				},
				items
			);
		};

		var runTimed = function (ctx, args) {
			var info = {done: false, registered: false, fade: ctx.args.length > 1 && /^(?:transition|t8n)$/.test(ctx.args[1])};
			var out = ctx.output;
			var last = out.lastChild;
			var result;

			timedNow = info;
			try {
				result = timedHandler.apply(ctx, args);
			} finally {
				timedNow = null;
			}
			if (info.registered && out.lastChild && out.lastChild !== last) {
				waits.push({
					node: out.lastChild,
					pending: function () {
						return !info.done;
					}
				});
			}
			return result;
		};

		timedMacro.handler = function () {
			return takeWord(this.args, 'after') ? deferMacro(this, runTimed, arguments) : runTimed(this, arguments);
		};
	}

	// Глитч и мигание с началом: data-sg-start="2s" (через N с), data-sg-after="1"
	// (после эффектов выше). До начала — класс sg-off (обычный текст).
	function startSpans(root) {
		$(root)
			.find('[data-sg-start], [data-sg-after]')
			.addBack('[data-sg-start], [data-sg-after]')
			.each(function () {
				var el = this;

				if (el.sgOn !== undefined) {
					return;
				}
				el.sgOn = false;
				el.classList.add('sg-off');

				var go = function () {
					var delay = 0;

					try {
						delay = cssTimeToMS(el.getAttribute('data-sg-start') || '0s');
					} catch (e) {
						delay = 0;
					}
					setTimeout(function () {
						el.sgOn = true;
						el.classList.remove('sg-off');
						check();
					}, delay);
				};

				if (el.getAttribute('data-sg-after')) {
					wait(el, go);
				} else {
					go();
				}
				waits.push({
					node: el,
					pending: function () {
						return !el.sgOn;
					}
				});
			});
	}

	/* ----- Ссылки и глитч в печатающемся тексте (сессия 7) ----- */

	// Ссылка или кнопка внутри <<type>> нажимается, только когда допечатана
	// целиком (пока печатается — класс sg-type-wait). «Тени» глитча печатаются
	// вместе с текстом.
	var typingNow = [];

	function followed(el, wrap) {
		for (var node = el; node && node !== wrap; node = node.parentNode) {
			if (node.nextSibling) {
				return true;
			}
		}
		return false;
	}

	function typingAround(el) {
		return (
			typingNow.some(function (wrap) {
				return (wrap.contains(el) && !followed(el, wrap)) || el.contains(wrap);
			}) ||
			!!el.querySelector('.macro-type-target') ||
			$(el)
				.find('.macro-type:not(.macro-type-done)')
				.toArray()
				.some(function (wrap) {
					return wrap.textContent === '';
				})
		);
	}

	function syncTyping() {
		var waiting = [];

		typingNow.forEach(function (wrap) {
			$(wrap)
				.find('a, button')
				.each(function () {
					if (!followed(this, wrap)) {
						waiting.push(this);
					}
				});
		});
		$('.sg-type-wait').each(function () {
			if (waiting.indexOf(this) === -1) {
				this.classList.remove('sg-type-wait');
			}
		});
		waiting.forEach(function (el) {
			el.classList.add('sg-type-wait');
		});
		$('.glitchy').each(function () {
			var full = this.getAttribute('data-sg-text');

			if (typingAround(this)) {
				if (full === null) {
					full = this.getAttribute('data-text') || '';
					this.setAttribute('data-sg-text', full);
				}
				this.setAttribute('data-text', Array.from(full).slice(0, Array.from(this.textContent).length).join(''));
			} else if (full !== null) {
				this.setAttribute('data-text', full);
				this.removeAttribute('data-sg-text');
			}
		});
	}

	$(document).on(':typingstart', function (ev) {
		typingNow.push(ev.target);
		syncTyping();
	});
	$(document).on(':typingstop', function (ev) {
		setTimeout(function () {
			typingNow = typingNow.filter(function (wrap) {
				return wrap !== ev.target && wrap.isConnected;
			});
			syncTyping();
			check();
		}, 0);
	});
	$(document).on(':passageinit', function () {
		typingNow = [];
	});

	new MutationObserver(function (records) {
		records.forEach(function (record) {
			for (var i = 0; i < record.addedNodes.length; i++) {
				if (record.addedNodes[i].nodeType === 1) {
					startSpans(record.addedNodes[i]);
				}
			}
		});
		if (typingNow.length || document.querySelector('[data-sg-text], .glitchy .macro-type')) {
			syncTyping();
		}
	}).observe(document.body, {childList: true, subtree: true, characterData: true});

	// Щелчок мышью (не по ссылке, кнопке или полю) допечатывает текст сразу —
	// и всё, что на этом экране ещё будет печататься.
	var skipAll = false;

	function skipTyping() {
		setTimeout(function () {
			document.body.dispatchEvent(
				new KeyboardEvent('keydown', {key: Config.macros.typeSkipKey, bubbles: true})
			);
		}, 0);
	}

	$(document).on(':typingstart', function () {
		if (skipAll) {
			skipTyping();
		}
	});
	if (settings.typeClick) {
		document.addEventListener(
			'click',
			function (ev) {
				if (
					!document.querySelector('.macro-type:not(.macro-type-done):not(.macro-type-target)') ||
					$(ev.target).closest('a, button, input, textarea, select, label, #ui-dialog').length
				) {
					return;
				}
				skipAll = true;
				skipTyping();
			},
			true
		);
	}

	/* Экран тревоги: поверх всего экрана, закрывается щелчком, через N секунд
	   или только мастером (Shift+Z+X закрывает любой). */

	var alarmSounds = [];

	function stopAlarmSound(sound) {
		if (sound) {
			sound.pause();
			alarmSounds = alarmSounds.filter(function (s) {
				return s !== sound;
			});
		}
	}

	$(document).on(':passagestart', function () {
		alarmSounds.slice().forEach(stopAlarmSound);
	});

	function closeAlarm(el) {
		if (!el || !el.parentNode || el.getAttribute('data-sg-closed')) {
			return;
		}
		el.setAttribute('data-sg-closed', '1');
		stopAlarmSound(el.sgSound);
		el.parentNode.removeChild(el);

		var target = el.getAttribute('data-sg-goto');

		if (target && Story.has(target)) {
			accessGo(target, 'auto', 'alarm:' + State.passage);
		}
	}

	setup.signaly.closeAlarm = function () {
		var all = document.querySelectorAll('.sg-alarm');

		closeAlarm(all[all.length - 1]);
	};

	Macro.add('sg-alarm', {
		tags: null,
		handler: function () {
			var a = blockArgs(
				this,
				[],
				['bg', 'color', 'size', 'blink', 'sound', 'volume', 'close', 'seconds', 'goto'],
				['loop']
			);
			var el = document.createElement('div');
			var s = el.style;

			el.className = 'sg-alarm';
			s.position = 'fixed';
			s.top = '0';
			s.left = '0';
			s.width = '100%';
			s.height = '100%';
			s.backgroundColor = a.bg || '#cc0000';
			s.color = a.color || '#000000';
			s.display = 'flex';
			s.justifyContent = 'center';
			s.alignItems = 'center';
			s.fontSize = (Number(a.size) || 70) + 'px';
			s.zIndex = '1002';
			if (Number(a.blink) > 0) {
				s.animation = 'sg-alarm-blink ' + Number(a.blink) + 's steps(1, end) infinite';
			}
			if (a.goto) {
				el.setAttribute('data-sg-goto', a.goto);
			}
			$(el).wiki(this.payload[0].contents);
			this.output.appendChild(el);

			if (a.sound) {
				try {
					var sound = new Audio(a.sound);

					sound.loop = !!a.loop;
					sound.volume = Math.max(0, Math.min(1, (a.volume === undefined ? 100 : Number(a.volume)) / 100));
					sound.play().catch(function () {});
					el.sgSound = sound;
					alarmSounds.push(sound);
				} catch (e) {
					console.error('СИГНАЛЫ: звук тревоги', e);
				}
			}
			if (a.close === 'click') {
				el.style.cursor = 'pointer';
				el.addEventListener('click', function () {
					closeAlarm(el);
				});
			} else if (a.close === 'time') {
				setTimeout(function () {
					closeAlarm(el);
				}, Math.max(0, Number(a.seconds) || 5) * 1000);
			}
		}
	});

	/* Окно-сообщение: заголовок, текст или пассаж; закрывается крестиком,
	   только кнопкой «Принято» или само через N секунд. */

	var dialogTurn = 0;

	document.addEventListener(
		'click',
		function (ev) {
			// Пока окно закрывается только кнопкой, щелчок мимо окна его не закрывает.
			if (
				document.documentElement.getAttribute('data-sg-dialog') === 'noclose' &&
				ev.target &&
				ev.target.id === 'ui-overlay'
			) {
				ev.stopPropagation();
				ev.preventDefault();
			}
		},
		true
	);

	function trimContent(text) {
		return String(text || '').replace(/^[ \t]*\n/, '').replace(/\n\s*$/, '');
	}

	setup.signaly.openDialog = function (o) {
		var turn = ++dialogTurn;
		var html = document.documentElement;

		Dialog.create(o.title || '');
		if (o.passage) {
			Dialog.wikiPassage(o.passage);
		} else {
			Dialog.wiki(o.text || '');
		}
		if (o.close === 'ok') {
			html.setAttribute('data-sg-dialog', 'noclose');
			var box = $('<div class="sg-dialog-ok"></div>').appendTo(Dialog.body());

			$('<button type="button" class="ui-close"></button>')
				.text(o.ok || 'Принято')
				.appendTo(box);
		}
		Dialog.open(null, function () {
			if (turn === dialogTurn) {
				html.removeAttribute('data-sg-dialog');
			}
		});
		if (o.close === 'time') {
			setTimeout(function () {
				if (turn === dialogTurn && Dialog.isOpen()) {
					Dialog.close();
				}
			}, Math.max(0, Number(o.seconds) || 5) * 1000);
		}
	};

	Macro.add('sg-dialog', {
		tags: null,
		handler: function () {
			var a = blockArgs(this, ['label'], ['title', 'passage', 'close', 'seconds', 'ok'], ['button']);
			var text = trimContent(this.payload[0].contents);

			actionControl(this.output, a.label === undefined ? '' : a.label, !!a.button, function () {
				setup.signaly.openDialog({
					title: a.title,
					passage: a.passage,
					text: text,
					close: a.close,
					seconds: a.seconds,
					ok: a.ok
				});
			});
		}
	});

	// Действие ссылки или кнопки (шаг 3.2): открыть окно-сообщение —
	// <<sg-open "Заголовок" passage "Пассаж" close ok|time ok "Принято" seconds 5>>текст<</sg-open>>.
	Macro.add('sg-open', {
		tags: null,
		handler: function () {
			var a = blockArgs(this, ['title'], ['passage', 'close', 'seconds', 'ok'], []);

			setup.signaly.openDialog({
				title: a.title,
				passage: a.passage,
				text: trimContent(this.payload[0].contents),
				close: a.close,
				seconds: a.seconds,
				ok: a.ok
			});
		}
	});

	/* Поле кода: таблица «код → действие» прямо в команде. */

	function codeAction(o, code) {
		State.temporary.code = code;
		if (o.sound) {
			try {
				new Audio(o.sound).play().catch(function () {});
			} catch (e) {
				console.error('СИГНАЛЫ: звук поля кода', e);
			}
		}
		if (o.passage || o.text || o.title) {
			setup.signaly.openDialog(o);
		}
		if (o.goto && Story.has(o.goto)) {
			accessGo(o.goto, 'code', String(code));
		}
	}

	/* ----- Общая таблица кодов (шаг 3.4) -----
	   Пассаж с тегом sg-codes («Коды»):
	     <<sg-replies title "Ошибка" wrong "…" denied "…" badpin "…" used "…" ask "…">>
	     <<sg-person "3" pin "417" var "$progress3">>
	     <<sg-entry "205" "Подпись" who "3, 5" once all|each title "…" goto "…" denied "…" used "…">>
	     действия<<sg-answer>>ответ<</sg-entry>>
	   Поле кода со словом table проверяет сначала свои коды, потом таблицу.
	   Если коду важно, кто вводит (who, once each, <<sg-progress>>, _who), —
	   под полем появляется второе поле для личного кода. Отметки одноразовых
	   кодов — в $sgUsed (попадают в автокопию, «Новая игра» их стирает). */

	var codeTable = null;
	var codeCollect = null;
	var codePerson = null;

	// Сессия 32: слово phone '{…}' — данные телефона (персонаж приложения); терминал их не читает.
	Macro.add('sg-person', {
		handler: function () {
			if (!codeCollect) {
				return;
			}

			var a = blockArgs(this, ['id'], ['pin', 'var', 'phone'], []);
			var app = '';

			// Сессия 40 (движок 35): id персонажа приложения — для личных переменных («var:имя@id»).
			if (a.phone !== undefined) {
				try {
					var pd = JSON.parse(String(a.phone));

					app = pd && pd.id ? String(pd.id) : '';
				} catch (e) {
					app = '';
				}
			}
			codeCollect.people.push({
				id: a.id === undefined ? '' : String(a.id),
				pin: a.pin === undefined ? '' : String(a.pin).trim(),
				variable: a['var'] === undefined ? '' : String(a['var']).replace(/^\$/, ''),
				app: app,
				name: pd ? String(pd.name || '') : '',
				prof: pd ? String(pd.profession || '') : ''
			});
		}
	});

	Macro.add('sg-replies', {
		handler: function () {
			if (!codeCollect) {
				return;
			}

			var a = blockArgs(this, [], ['title', 'wrong', 'denied', 'badpin', 'used', 'ask'], []);

			Object.keys(a).forEach(function (key) {
				codeCollect.texts[key] = String(a[key]);
			});
		}
	});

	// Сессия 32 (этап Т2 приложения): where phone — код только телефонов (терминал его не знает),
	// where both — у кода и часть телефона <<sg-phone>>…, её терминал пропускает.
	Macro.add('sg-entry', {
		tags: ['sg-answer', 'sg-phone', 'sg-when'],
		handler: function () {
			if (!codeCollect) {
				return;
			}

			var a = blockArgs(this, ['code', 'label'], ['who', 'once', 'title', 'goto', 'denied', 'used', 'lock', 'where'], []);
			var actions = this.payload[0].contents;
			var answer = '';
			var when = '';

			if (a.where === 'phone') {
				return;
			}
			this.payload.slice(1).forEach(function (part) {
				if (part.name === 'sg-answer') {
					answer = trimContent(part.contents);
				} else if (part.name === 'sg-when') {
					when = part.contents.trim();
				}
			});

			var who = a.who === undefined ? [] : String(a.who).split(',').map(function (s) {
				return s.trim();
			}).filter(Boolean);

			codeCollect.codes.push({
				code: a.code === undefined ? '' : String(a.code).trim(),
				who: who,
				once: a.once === 'all' || a.once === 'each' ? a.once : '',
				title: a.title === undefined ? '' : String(a.title),
				goto: a.goto === undefined ? '' : String(a.goto),
				denied: a.denied === undefined ? '' : String(a.denied),
				used: a.used === undefined ? '' : String(a.used),
				lock: a.lock === undefined ? '' : String(a.lock),
				when: when,
				run: actions,
				answer: answer,
				pin:
					who.length > 0 ||
					a.once === 'each' ||
					/<<sg-progress[\s>]|\b_who\b|<<sg-net\s[^>]*\bto\s+self\b/.test(actions + answer + (a.title === undefined ? '' : a.title)) ||
					// Сессия 40: «Личная переменная» без номера — у того, кто ввёл код.
					/<<sg-personal-(?:add|set)\s+(?:"[^"]*"|'[^']*')\s+(?:"(?:\\.|[^"\\])*"|[^\s>"]+)\s*>>/.test(actions)
			});
		}
	});

	// Действие «Прогресс вводящего +N»: переменная прогресса того, кто ввёл код.
	Macro.add('sg-progress', {
		handler: function () {
			var n = this.args.length ? Number(this.args[0]) : 1;

			if (!codePerson || !codePerson.variable) {
				return;
			}
			State.variables[codePerson.variable] =
				(Number(State.variables[codePerson.variable]) || 0) + (isFinite(n) ? n : 0);
		}
	});

	function codes() {
		if (codeTable) {
			return codeTable;
		}
		codeTable = {
			people: [],
			codes: [],
			texts: {
				title: 'Ошибка',
				wrong: 'Неверный код',
				denied: 'Нет доступа',
				badpin: 'Неверный личный код',
				used: 'Пусто',
				ask: 'Введите личный код'
			}
		};
		codeCollect = codeTable;
		Story.filter(function (p) {
			return p.tags.indexOf('sg-codes') !== -1;
		}).forEach(function (p) {
			try {
				new Wikifier(document.createDocumentFragment(), p.text);
			} catch (e) {
				console.error('СИГНАЛЫ: таблица кодов', e);
			}
		});
		codeCollect = null;

		// Шаг 3.5: код упомянут в условии «сотрудник ввёл код» — терминал
		// спросит личный код, чтобы знать, кто ввёл.
		var referenced = {};
		var refRe = /setup\.entered\(\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')\s*,\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')\s*\)/g;

		Story.filter(function () {
			return true;
		}).forEach(function (p) {
			var m;

			refRe.lastIndex = 0;
			while ((m = refRe.exec(p.text))) {
				referenced[unquoteArg(m[2]).trim()] = true;
			}
		});
		codeTable.codes.forEach(function (c) {
			if (referenced[c.code]) {
				c.pin = true;
			}
		});
		return codeTable;
	}

	function unquoteArg(s) {
		try {
			return s.charAt(0) === '"' ? JSON.parse(s) : s.slice(1, -1).replace(/\\(.)/g, '$1');
		} catch (e) {
			return s.slice(1, -1);
		}
	}

	function usedMarks() {
		var v = State.variables;

		if (!v.sgUsed || typeof v.sgUsed !== 'object') {
			v.sgUsed = {};
		}
		return v.sgUsed;
	}

	function codeMessage(text) {
		setup.signaly.openDialog({title: codes().texts.title, text: text});
	}

	// Код найден в таблице и проверен: действия, ответ, переход.
	function runTableCode(c, person, value) {
		if (c.once) {
			usedMarks()[c.once === 'each' ? c.code + '|' + person.id : c.code] = true;
		}
		// Шаг 3.5: какие коды ввёл сотрудник — для условий «сотрудник ввёл код».
		if (person) {
			var entered = State.variables.sgEntered;

			if (!entered || typeof entered !== 'object') {
				entered = State.variables.sgEntered = {};
			}
			if (!Array.isArray(entered[person.id])) {
				entered[person.id] = [];
			}
			if (entered[person.id].indexOf(c.code) === -1) {
				entered[person.id].push(c.code);
			}
		}
		State.temporary.code = value;
		State.temporary.who = person ? person.id : '';
		codePerson = person;
		try {
			if (c.run.trim() !== '') {
				Wikifier.wikifyEval(c.run);
			}
		} catch (e) {
			console.error('СИГНАЛЫ: код ' + c.code, e);
		}
		codePerson = null;
		if (c.title || c.answer) {
			setup.signaly.openDialog({title: c.title, text: c.answer});
		}
		if (c.goto && Story.has(c.goto)) {
			accessGo(c.goto, 'code', c.code);
		}
	}

	// Проверка с известным вводящим (или без него, если коду это не важно).
	function checkTableCode(c, person, value) {
		var marks = usedMarks();

		if (person && c.who.length && c.who.indexOf(person.id) === -1) {
			codeMessage(c.denied || codes().texts.denied);
			return;
		}
		if ((c.once === 'all' && marks[c.code]) || (c.once === 'each' && person && marks[c.code + '|' + person.id])) {
			codeMessage(c.used || codes().texts.used);
			return;
		}
		runTableCode(c, person, value);
	}

	function findTableCode(value) {
		var found = null;

		codes().codes.forEach(function (c) {
			if (!found && c.code !== '' && c.code === value) {
				found = c;
			}
		});
		return found;
	}

	// Шаг 4.5: буквы и знаки просто не печатаются (и при вставке из буфера).
	function onlyDigits(el) {
		el.setAttribute('inputmode', 'numeric');
		el.addEventListener('input', function () {
			var clean = el.value.replace(/\D/g, '');

			if (clean !== el.value) {
				var at = el.selectionStart - (el.value.length - clean.length);

				el.value = clean;
				el.setSelectionRange(Math.max(0, at), Math.max(0, at));
			}
		});
	}

	Macro.add('sg-code', {
		tags: ['sg-case', 'sg-wrong'],
		handler: function () {
			var a = blockArgs(this, [], ['var', 'button', 'gap'], ['password', 'focus', 'clear', 'table', 'digits']);
			var cases = [];
			var wrong = null;

			this.payload.slice(1).forEach(function (part) {
				var isCase = part.name === 'sg-case';
				var o = blockArgs(
					{args: part.args},
					isCase ? ['code'] : [],
					['goto', 'title', 'passage', 'sound'],
					[]
				);

				o.text = trimContent(part.contents);
				if (isCase) {
					cases.push(o);
				} else {
					wrong = o;
				}
			});

			var input = document.createElement('input');
			var varName = a['var'] ? String(a['var']).replace(/^\$/, '') : '';

			input.type = a.password ? 'password' : 'text';
			input.className = 'sg-code';
			input.setAttribute('tabindex', '0');
			if (a.digits) {
				onlyDigits(input);
			}
			if (varName) {
				var start = State.variables[varName];

				input.value = start === undefined || start === null ? '' : String(start);
				input.addEventListener('input', function () {
					State.variables[varName] = input.value;
				});
			}

			// Шаг 3.4: второе поле — личный код того, кто вводит.
			var pinHolder = document.createElement('span');

			pinHolder.className = 'sg-code-pin';

			function closePin() {
				while (pinHolder.firstChild) {
					pinHolder.removeChild(pinHolder.firstChild);
				}
			}

			function askPin(entry, value) {
				var texts = codes().texts;
				var pin = document.createElement('input');

				function checkPin() {
					var typed = pin.value.trim();
					var person = null;

					codes().people.forEach(function (p) {
						if (!person && p.pin !== '' && p.pin === typed) {
							person = p;
						}
					});
					closePin();
					if (!person) {
						codeMessage(texts.badpin);
						return;
					}
					checkTableCode(entry, person, value);
				}

				pinHolder.appendChild(document.createElement('br'));
				if (texts.ask) {
					pinHolder.appendChild(document.createTextNode(texts.ask));
					pinHolder.appendChild(document.createElement('br'));
				}
				pin.type = a.password ? 'password' : 'text';
				pin.className = 'sg-code';
				pin.setAttribute('tabindex', '0');
				if (a.digits) {
					onlyDigits(pin);
				}
				pin.addEventListener('keydown', function (ev) {
					if (ev.key === 'Enter') {
						ev.preventDefault();
						checkPin();
					}
				});
				pinHolder.appendChild(pin);
				if (a.button) {
					var gap = a.gap === undefined ? 1 : Math.max(0, Number(a.gap) || 0);

					if (gap === 0) {
						pinHolder.appendChild(document.createTextNode(' '));
					}
					for (var i = 0; i < gap; i++) {
						pinHolder.appendChild(document.createElement('br'));
					}
					actionControl(pinHolder, a.button, true, checkPin);
				}
				pin.focus();
			}

			// Шаг 4.5: у кода своё «когда можно ввести». Раньше времени — как у
			// закрытого экрана: пассаж блокировки, код не тратится.
			function tableEarly(entry) {
				var open = true;

				if (preview || !entry.when) {
					return false;
				}
				try {
					open = !!Scripting.evalTwineScript(entry.when);
				} catch (e) {
					console.error('СИГНАЛЫ: условие кода ' + entry.code, e);
				}
				if (open) {
					return false;
				}

				var shared = Story.filter(function (p) {
					return p.tags.indexOf('sg-lock') !== -1;
				});
				var lock = entry.lock && Story.has(entry.lock) ? entry.lock : shared.length ? shared[0].title : '';

				if (!lock || lock === State.passage) {
					codeMessage(codes().texts.wrong);
					return true;
				}
				State.variables.sgEventFrom = State.passage;
				accessSkip = true;
				try {
					Engine.play(lock);
				} finally {
					accessSkip = false;
				}
				return true;
			}

			function tableEntry(entry, value) {
				if (entry.once === 'all' && usedMarks()[entry.code]) {
					codeMessage(entry.used || codes().texts.used);
				} else if (tableEarly(entry)) {
					return;
				} else if (accessEarly(entry.goto, entry.code, tableRefuse(entry))) {
					return;
				} else if (entry.pin) {
					askPin(entry, value);
				} else {
					checkTableCode(entry, null, value);
				}
			}

			// Шаг 4.3: чем ответить, если код пришёл на закрытый экран раньше времени.
			function tableRefuse(entry) {
				return {
					wrong: function () {
						codeMessage(codes().texts.wrong);
					},
					denied: function () {
						codeMessage(entry.denied || codes().texts.denied);
					}
				};
			}

			function fieldRefuse(value) {
				return {
					wrong: function () {
						if (wrong) {
							codeAction(wrong, value);
						} else {
							codeMessage(codes().texts.wrong);
						}
					},
					denied: function () {
						codeMessage(codes().texts.denied);
					}
				};
			}

			function confirm() {
				var value = input.value;
				var found = null;
				var entry = null;

				cases.forEach(function (c) {
					if (!found && String(c.code) === value) {
						found = c;
					}
				});
				if (a.clear) {
					input.value = '';
					if (varName) {
						State.variables[varName] = '';
					}
				}
				closePin();
				// 06, 603: код финала — в любом поле кода
				if (!found && finaleOf(value)) {
					Engine.play(finaleOf(value));
					return;
				}
				// Экспресс Т21 (06, 431; П-157): номер горячей линии набран на терминале
				if (!found && lineCode(value)) {
					codeMessage(dayText('lineDeny', 'ЛИНИЯ НЕДОСТУПНА'));
					return;
				}
				if (!found && a.table) {
					entry = findTableCode(value.trim());
				}
				if (found && accessEarly(found.goto, String(found.code), fieldRefuse(value))) {
					return;
				}
				if (found) {
					codeAction(found, value);
				} else if (entry) {
					tableEntry(entry, value.trim());
				} else if (wrong) {
					codeAction(wrong, value);
				} else if (a.table) {
					State.temporary.code = value;
					codeMessage(codes().texts.wrong);
				}
			}

			input.addEventListener('keydown', function (ev) {
				if (ev.key === 'Enter') {
					ev.preventDefault();
					confirm();
				}
			});
			this.output.appendChild(input);

			if (a.button) {
				var gap = a.gap === undefined ? 1 : Math.max(0, Number(a.gap) || 0);

				if (gap === 0) {
					this.output.appendChild(document.createTextNode(' '));
				}
				for (var i = 0; i < gap; i++) {
					this.output.appendChild(document.createElement('br'));
				}
				actionControl(this.output, a.button, true, confirm);
			}
			if (a.table) {
				this.output.appendChild(pinHolder);
			}
			if (a.focus) {
				$(document).one(':passagedisplay', function () {
					input.focus();
				});
			}
		}
	});

	/* Окно KR2 (экран с тегом kr2): текст и навигация, картинка, статусы.
	   Если в JavaScript истории остался свой код KR2 — движок его не трогает. */

	$(document).one(':passageinit', function () {
		if (Macro.has('kr2image') || Macro.has('kr2vars') || Macro.has('kr2main')) {
			return;
		}

		var kr2 = null;

		function reset() {
			kr2 = {image: '', vars: null, varsSrc: '', main: null, cols: null, rows: null};
		}

		// Статусы обновляются сами (ответ 1А, сессия 25): 4 раза в секунду текст
		// зоны статусов выводится заново в скрытый блок и сравнивается с прошлым;
		// изменился — зона заменяется. Печать и «через N секунд» внутри статусов
		// так не обновляются: каждый новый вывод запускал бы их снова.
		var kr2Live = null;
		var kr2Timer;

		function kr2Fresh(src) {
			var tmp = $('<div style="display:none"></div>').appendTo(document.body);

			tmp.wiki(src);
			return tmp;
		}

		function kr2Tick() {
			var box = document.getElementById('kr2-vars');

			if (!kr2Live || !box || fvNow || !Engine.isIdle()) {
				return;
			}

			var tmp = kr2Fresh(kr2Live.src);
			var html = tmp.html();

			if (html !== kr2Live.html) {
				kr2Live.html = html;
				$(box).empty().append(tmp.contents());
			}
			tmp.remove();
		}

		function render(contents) {
			var tmp = $('<div style="display:none"></div>').appendTo(document.body);
			var frag = document.createDocumentFragment();

			tmp.wiki(contents);
			while (tmp[0].firstChild) {
				frag.appendChild(tmp[0].firstChild);
			}
			tmp.remove();
			return frag;
		}

		reset();

		Macro.add('kr2image', {
			handler: function () {
				kr2.image = this.args[0] || '';
			}
		});
		Macro.add('kr2layout', {
			handler: function () {
				kr2.cols = Number(this.args[0]) || null;
				kr2.rows = Number(this.args[1]) || null;
			}
		});
		Macro.add('kr2vars', {
			tags: null,
			handler: function () {
				kr2.vars = render(this.payload[0].contents);
				kr2.varsSrc = this.payload[0].contents;
			}
		});
		Macro.add('kr2main', {
			tags: null,
			handler: function () {
				kr2.main = render(this.payload[0].contents);
			}
		});

		$(document).on(':passagestart', function () {
			reset();
			kr2Live = null;
			$('#kr2-overlay').remove();
		});

		$(document).on(':passageend', function () {
			var passage = Story.get(State.passage);
			var $passages = $('#passages');

			if (!passage.tags.includes('kr2')) {
				$passages.removeClass('kr2-layout').css({gridTemplateColumns: '', gridTemplateRows: ''});
				return;
			}

			$passages.addClass('kr2-layout').css({
				gridTemplateColumns: kr2.cols ? kr2.cols + '% ' + (100 - kr2.cols) + '%' : '',
				gridTemplateRows: kr2.rows ? kr2.rows + '% ' + (100 - kr2.rows) + '%' : ''
			});

			var $passageEl = $passages.find('.passage');
			var $main = $('<div id="kr2-main"></div>');
			var $nav = $('<div id="kr2-nav"></div>');
			var $vars = $('<div id="kr2-vars"></div>');
			var $img = $('<div id="kr2-image"></div>');
			var image = kr2.image;

			if (kr2.vars) {
				$vars.append(kr2.vars);
				if (!/<<(type|timed)[\s>]/.test(kr2.varsSrc)) {
					var first = kr2Fresh(kr2.varsSrc);

					kr2Live = {src: kr2.varsSrc, html: first.html()};
					first.remove();
					if (!kr2Timer) {
						kr2Timer = setInterval(kr2Tick, 250);
					}
				}
			}
			$passageEl.find('a, button').each(function () {
				$nav.append(this);
			});
			if (kr2.main) {
				$main.append(kr2.main);
			} else {
				$passageEl.find('p').each(function () {
					if ($(this).text().trim() === '' && $(this).children().length === 0) {
						$(this).remove();
					}
				});
				$main.append($passageEl.contents());
			}
			if (image) {
				$('<img>').attr('src', image).attr('alt', '').appendTo($img);
			}

			// Щелчок по картинке — во весь терминал; ещё щелчок — обратно.
			$img.on('click', function () {
				if ($('#kr2-overlay').length) {
					$('#kr2-overlay').remove();
					return;
				}
				if (!image) {
					return;
				}

				var $overlay = $('<div id="kr2-overlay"></div>');

				$('<img>').attr('src', image).attr('alt', '').appendTo($overlay);
				$overlay.on('click', function () {
					$(this).remove();
				});
				$passages.append($overlay);
			});

			$passageEl.empty().append($main, $nav, $img, $vars);
		});
	});

	/* ----- События, заходы на экраны, коды сотрудников (шаг 3.5) ----- */

	/* Событие — пассаж с тегом sg-event, первой строкой
	     <<sg-event [repeat] [delay N] [priority N] условие>>.
	   Терминал сам переходит на него, когда условие станет верным (проверка —
	   при каждом изменении и 4 раза в секунду). Отметки событий — $sgEvents,
	   откуда перешли — $sgEventFrom, заходы на экраны — $sgVisits, коды,
	   введённые сотрудниками, — $sgEntered (всё попадает в автокопию,
	   «Новая игра» стирает). */

	// В самом экране команда события ничего не показывает.
	Macro.add('sg-event', {
		skipArgs: true,
		handler: function () {}
	});
	// Сессия 35 (Т4-4): действия события выполняются, когда оно срабатывает, — на экране их нет.
	Macro.add('sg-event-do', {
		skipArgs: true,
		tags: null,
		handler: function () {}
	});

	function varObject(name) {
		var v = State.variables;

		if (!v[name] || typeof v[name] !== 'object') {
			v[name] = {};
		}
		return v[name];
	}

	// Сколько раз заходили на экран (свой счётчик: у SugarCube история в один
	// шаг, а после сбоя visited() начинает заново).
	setup.visits = function (title) {
		var visits = State.variables.sgVisits;

		return (visits && Number(visits[String(title)])) || 0;
	};

	// Ввёл ли сотрудник код общей таблицы кодов.
	setup.entered = function (person, code) {
		var entered = State.variables.sgEntered;
		var list = entered && entered[String(person).trim()];

		return Array.isArray(list) && list.indexOf(String(code).trim()) !== -1;
	};

	/* ----- Сеть: телефоны игроков (сессия 31, приложение СИГНАЛЫ, этап Т1) ----- */

	function netNorm(s) {
		return String(s === undefined || s === null ? '' : s)
			.toLowerCase()
			.replace(/ё/g, 'е')
			.replace(/\s+/g, ' ')
			.trim();
	}

	// Сколько раз пришло с телефона: код или фраза голосом ("code"), событие ("event");
	// who — номер сотрудника («Номер на терминале» у персонажа приложения), без него — с любого телефона.
	setup.phone = function (what, name, who) {
		var store = State.variables.sgNet;
		var got = store && store.got;

		if (!got) {
			return 0;
		}
		return Number(got[String(what) + '|' + netNorm(name) + '|' + netNorm(who)]) || 0;
	};

	// Конструктор-02: «пришло событие — каждый раз заново». В условии события: пришло больше, чем было, когда это событие
	// сработало в прошлый раз. Счётчик ведёт движок ($sgSeen), отметка — в миг срабатывания (phoneSeen).
	var phoneBy = '';

	setup.phoneNew = function (what, name, who) {
		var seen = State.variables.sgSeen;
		var key = String(what) + '|' + netNorm(name) + '|' + netNorm(who);

		return setup.phone(what, name, who) > (Number(seen && seen[phoneBy] && seen[phoneBy][key]) || 0);
	};

	// Событие сработало: всё, что пришло к этому мигу, для него — уже не новое.
	function phoneSeen(ev) {
		var str = '("(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\')';
		var re = new RegExp('setup\\.phoneNew\\(\\s*' + str + '\\s*,\\s*' + str + '\\s*(?:,\\s*' + str + '\\s*)?\\)', 'g');
		var text = function (s) {
			return s ? s.slice(1, -1).replace(/\\(.)/g, '$1') : '';
		};
		var m;

		while ((m = re.exec(ev.expr))) {
			var all = varObject('sgSeen');
			var mine = all[ev.name] || (all[ev.name] = {});

			mine[text(m[1]) + '|' + netNorm(text(m[2])) + '|' + netNorm(text(m[3]))] = setup.phone(text(m[1]), text(m[2]), text(m[3]));
		}
	}

	// Конструктор-02: списки отметок — <<sg-mark "Список" "строка" [off]>>, setup.marked("Список") — сколько отмечено,
	// setup.marked("Список", "строка") — отмечена ли эта (1 или 0). Хранится в $sgMarks.
	setup.marked = function (list, item) {
		var all = State.variables.sgMarks;
		var one = all && all[netNorm(list)];

		if (!one) {
			return 0;
		}
		return item === undefined ? Object.keys(one).length : one[netNorm(item)] ? 1 : 0;
	};

	// Конструктор-02: играет ли сейчас музыка каталога «Музыка».
	setup.musicOn = function () {
		var m = State.variables.sgMusic;

		return !!(m && m.playing);
	};

	// Кому: 'self' — тот, кто ввёл код (иначе не отправлять), номера через запятую, пусто или all — всем.
	function netTo(to) {
		if (to === 'self') {
			var who = codePerson ? codePerson.id : State.temporary.who;

			return who ? [String(who)] : null;
		}
		if (to === undefined || to === null || to === '' || to === 'all') {
			return [];
		}
		return String(to)
			.split(',')
			.map(function (s) {
				return s.trim();
			})
			.filter(Boolean);
	}

	// Блокировка приложений — ключ центра lock = {on, at}: телефон запоминает её и без сети; телефоны мастера не закрываются.
	function netLock(on, ask) {
		var set = function () {
			window.SgTermNet.set('lock', {on: on, at: window.SgTermNet.now()});
		};

		if (!ask) {
			set();
			return;
		}
		// окно — после щелчка: иначе сам щелчок его и закроет
		setTimeout(function () {
			Dialog.create(on ? 'ЗАБЛОКИРОВАТЬ ПРИЛОЖЕНИЯ?' : 'СНЯТЬ БЛОКИРОВКУ?', 'sg-lock-dialog');

			var body = $(Dialog.body());

			$('<p></p>').text(on ? 'Приложения закроются на всех телефонах игроков — и после перезапуска, и без сети. Телефоны мастера останутся.' : 'Приложения снова откроются на всех телефонах.').appendTo(body);
			$('<button type="button" class="sg-lock-yes"></button>').text(on ? 'ЗАБЛОКИРОВАТЬ' : 'СНЯТЬ').appendTo(body).on('click', function () {
				set();
				Dialog.close();
			});
			$('<button type="button" class="sg-lock-no"></button>').text('ОТМЕНА').appendTo(body).on('click', function () {
				Dialog.close();
			});
			Dialog.open();
		}, 0);
	}

	// Экран финала на телефонах — ключ центра final = {st, end, at}: wait — «ожидание решения» (и голосование на нём), after — личное «после»
	// итога end (0 — любой); иначе — убрать. Телефон мастера не закрывается.
	function finalSet(st, end) {
		var N = window.SgTermNet;

		if (preview || !N) {
			return;
		}
		N.set('final', st === 'wait' || st === 'after' ? {st: st, end: st === 'after' ? Math.max(0, Math.min(3, Math.round(Number(end)) || 0)) : 0, at: N.now()} : null);
	}

	// Событие телефонам — только один раз за игру ($sgOnce). Без сети не считается отправленным.
	function eventOnce(name) {
		var N = window.SgTermNet;
		var key = netNorm(name);
		var sent;

		if (preview || !N || !key) {
			return;
		}
		sent = varObject('sgOnce');
		if (!sent[key]) {
			sent[key] = 1;
			N.event(String(name));
		}
	}

	setup.signaly.eventOnce = eventOnce;

	// Действие «Телефонам: …» — <<sg-net notify "Заголовок" "Текст" [to self | to "3, 5"]>> и др.
	function netRun(args) {
		var N = window.SgTermNet;
		var a = Array.prototype.slice.call(args);
		var at = a.indexOf('to');
		var list = [];

		if (preview || !N) {
			return;
		}
		if (at !== -1) {
			list = netTo(a[at + 1]);
			a.splice(at, 2);
			if (list === null) {
				console.warn('СИГНАЛЫ: «тому, кто ввёл код» — неизвестно, кто ввёл; команда телефонам не отправлена');
				return;
			}
		}
		switch (String(a[0])) {
			case 'notify':
				// Сессия 40 (Т31-5 А): ticker [repeat N] — в бегущую строку телефонов.
				if (a.indexOf('ticker') > 2) {
					var nb = {title: String(a[1] || ''), text: String(a[2] || ''), ticker: true};
					var rp = a.indexOf('repeat');

					if (rp > 2 && isFinite(Number(a[rp + 1]))) {
						nb.repeat = Math.max(0, Math.round(Number(a[rp + 1])));
					}
					N.msg(list, 'notify', nb);
				} else {
					N.notify(a[1], a[2], list);
				}
				break;
			case 'open':
				N.open(a[1], a[2], list);
				break;
			case 'glitch':
				N.glitch(a[1], list);
				break;
			case 'fix':
				N.fix(a[1], list);
				break;
			case 'module':
				N.module(a[1], a[2], list);
				break;
			case 'alarm':
				N.alarm(a[1] !== 'off', a[1] === 'off' ? '' : a[1], a[2]);
				break;
			case 'chapter':
				N.chapter(a[1]);
				break;
			case 'countdown':
				N.countdown(a[1] === 'off' ? false : a[1], a[2]);
				break;
			case 'event':
				// Конструктор-02: once — только один раз за игру, с какого бы экрана ни шло.
				if (a.indexOf('once') === 2) {
					eventOnce(a[1]);
				} else {
					N.event(a[1]);
				}
				break;
			// Экспресс Т25 (06, 867): после игры — блокировка приложений; ask — сначала спросить на терминале.
			case 'lock':
				netLock(a[1] !== 'off', a.indexOf('ask') === 2);
				break;
			// Экспресс Т27 (06, 203, 204; app/05, П-170): финал на телефонах — wait, after [итог], off; письма вернулись.
			case 'final':
				// Конструктор-04: after vote — итог, который выбрали в решении.
				finalSet(String(a[1]), a[2] === 'vote' ? decisionEnding() : a[2]);
				break;
			case 'letterback':
				N.set('letterback', {at: N.now()});
				break;
			// Экспресс С3-4 (app/05, П-181): свет на ленте — ключи центра light:<момент> и lightscene; чем светить, решает программа «Свет».
			case 'light':
				if (a[1] === 'auto') {
					N.set('lightscene', null);
				} else if (a[2] === 'scene') {
					N.set('lightscene', {key: String(a[1]), at: N.now()});
				} else {
					N.set(
						'light:' + String(a[1]),
						a[2] === 'off' ? null : a[2] === 'on' ? {at: N.now(), until: 0} : Number(a[3]) > 0 ? {at: N.now(), until: N.now() + Number(a[3]) * 1000} : {at: N.now(), ev: true}
					);
				}
				break;
			// Экспресс Т19: фильтр цензуры — снять, вернуть, не слушать N секунд.
			case 'censor':
				N.set('censor:all', /^(on|off)$/.test(String(a[1])) ? {off: a[1] === 'off', at: N.now()} : {until: N.now() + (Number(a[1]) || 60) * 1000, at: N.now()});
				break;
			// Экспресс Т18: статус отсека; запрос «подтвердить / отклонить» — ответ приходит событием yes или no.
			case 'room':
				roomSet(a[1], a[2]);
				break;
			case 'ask':
				N.msg(list, 'ask', {
					id: 'term-' + N.now(),
					title: String(a[1] || ''),
					text: String(a[2] || ''),
					yes: '',
					no: '',
					evYes: a.indexOf('yes', 3) > 2 ? String(a[a.indexOf('yes', 3) + 1] || '') : '',
					evNo: a.indexOf('no', 3) > 2 ? String(a[a.indexOf('no', 3) + 1] || '') : ''
				});
				break;
			default:
				console.warn('СИГНАЛЫ: <<sg-net>> — неизвестная команда', a[0]);
		}
	}

	if (!Macro.has('sg-net')) {
		Macro.add('sg-net', {
			handler: function () {
				netRun(this.args);
			}
		});
	}

	/* ----- Конструктор-02 (движок 66): детали вместо кода ----- */

	// «Открыть запись на терминале» — <<sg-record "id файла" [from "кто"]>>: файл приложения появляется среди раскрытых для
	// всех (мостик, «Раскрытые файлы»); название — из самого файла. off — убрать.
	Macro.add('sg-record', {
		handler: function () {
			var a = blockArgs(this, ['id'], ['from'], ['off']);
			var N = window.SgTermNet;
			var id = String(a.id === undefined ? '' : a.id).trim();
			var b;

			if (preview || !N || !id) {
				return;
			}
			b = revealBlocks()[id];
			N.set('reveal:term:' + id, a.off ? null : {id: id, title: b ? b.title : id, acc: 'term', name: String(a.from || 'ТЕРМИНАЛ'), num: '', at: N.now(), auto: true});
		}
	});

	// «Сделать вид, что событие пришло» — <<sg-got "событие" [who "3"] [send]>>: терминал считает, что оно пришло с телефона
	// (от сотрудника who); send — ещё и сообщает его телефонам и правилам.
	Macro.add('sg-got', {
		handler: function () {
			var a = blockArgs(this, ['name'], ['who'], ['send']);
			var name = String(a.name === undefined ? '' : a.name).trim();
			var store;
			var got;
			var who = netNorm(a.who);

			if (preview || !name) {
				return;
			}
			if (a.send && window.SgTermNet) {
				window.SgTermNet.event(name);
			}
			store = varObject('sgNet');
			got = store.got || (store.got = {});
			(who ? ['', who] : ['']).forEach(function (w) {
				var key = 'event|' + netNorm(name) + '|' + w;

				got[key] = (Number(got[key]) || 0) + 1;
			});
		}
	});

	// «Отметить в списке» — <<sg-mark "Список" "строка" [off]>>: одна и та же строка считается один раз.
	Macro.add('sg-mark', {
		handler: function () {
			var a = blockArgs(this, ['list', 'item'], [], ['off']);
			var list = netNorm(a.list);
			var item = netNorm(a.item);
			var all;

			if (!list || !item) {
				return;
			}
			all = varObject('sgMarks');
			if (a.off) {
				if (all[list]) {
					delete all[list][item];
				}
			} else {
				(all[list] || (all[list] = {}))[item] = 1;
			}
		}
	});

	// «После видео — экран» — <<sg-after-video "Экран" [event "событие"]>>: видео этого экрана кончилось — событие телефонам
	// (один раз за игру) и переход. Рамка «Текст вместо видео» (class="sg-video-text") видна, только если файла нет или он не
	// играет: столько, сколько её читать (не меньше 8 с), потом — то же самое.
	var pageDrawing = false;

	$(document).on(':passagestart', function () {
		pageDrawing = true;
	});
	$(document).on(':passageend', function () {
		pageDrawing = false;
	});

	function afterVideo(goto, event) {
		var here = State.passage;
		var box = document.querySelector('#passages');
		var video = box && box.querySelector('video');
		var text = box && box.querySelector('.sg-video-text');
		var over = false;
		var noVideo = false;

		function end() {
			if (over) {
				return;
			}
			over = true;
			if (State.passage === here) {
				eventOnce(event);
				if (goto && Story.has(goto)) {
					Engine.play(goto);
				}
			}
		}

		function lost() {
			if (noVideo) {
				return;
			}
			noVideo = true;
			if (video) {
				video.style.display = 'none';
			}
			if (text) {
				text.style.display = '';
			}
			setTimeout(end, Math.max(8000, (text ? text.textContent.length : 0) * 65));
		}

		if (text) {
			text.style.display = 'none';
		}
		if (!video) {
			lost();
			return;
		}
		video.addEventListener('ended', end);
		video.addEventListener('error', lost, true);
		Array.prototype.forEach.call(video.querySelectorAll('source'), function (s) {
			s.addEventListener('error', lost);
		});
	}

	Macro.add('sg-after-video', {
		handler: function () {
			var a = blockArgs(this, ['goto'], ['event'], []);
			var run = function () {
				afterVideo(String(a.goto || ''), String(a.event || ''));
			};

			if (preview) {
				return;
			}
			if (pageDrawing) {
				$(document).one(':passageend', run);
			} else {
				run();
			}
		}
	});

	/* ----- Конструктор-03 (движок 67): детали вместо кода ----- */

	// Номер главы: setup.ch() gte 2. Центра нет — первая.
	setup.ch = revealChapter;

	// Строки детали со всех экранов истории: они нужны и там, где самой детали нет (мигает плитка, время события).
	var detailCollect = null;

	function detailRows(macro, row) {
		var out = [];
		var found = '';
		var re = new RegExp('<<' + row + '(?=[\\s>])(?:"(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\'|[^>"\'])*>>', 'g');

		Story.filter(function (p) {
			return p.text.indexOf('<<' + row) !== -1;
		}).forEach(function (p) {
			found += (p.text.match(re) || []).join('');
		});
		if (found) {
			detailCollect = out;
			try {
				new Wikifier(document.createDocumentFragment(), '<<' + macro + '>>' + found + '<</' + macro + '>>');
			} catch (e) {
				console.error('СИГНАЛЫ: строки «' + macro + '»', e);
			} finally {
				detailCollect = null;
			}
		}
		return out;
	}

	function inBody(box) {
		return document.body.contains(box);
	}

	// «Список сообщений» — <<sg-messages head "НОВЫЕ" hint "Нажмите…" none "Пусто." whom "КОМУ: " seconds 30 [gap]>> со строками
	// <<sg-message "Номер" to "Кому" code "QR" on "событие" off "событие">>: строка видна с события on до события off; нажали —
	// QR-код на весь экран. Строк нет — показываются те, что заданы на другом экране. Меняется сам. gap — пустая строка после
	// списка, пока он не пуст. setup.messages() — сколько новых во всех списках истории.
	var messageAll = null;
	var messageBoxes = [];

	function messageRows() {
		if (!messageAll || preview) {
			messageAll = detailRows('sg-messages', 'sg-message');
		}
		return messageAll;
	}

	function messagesNew(rows) {
		return rows.filter(function (r) {
			return (!r.on || setup.phone('event', r.on) > 0) && !(r.off && setup.phone('event', r.off) > 0);
		});
	}

	function messagesDraw(box) {
		var a = box.sgArgs;
		var rows = box.sgRows.length ? box.sgRows : messageRows();
		var list = preview ? rows : messagesNew(rows);
		var stamp = JSON.stringify(list);

		if (box.sgStamp === stamp) {
			return;
		}
		box.sgStamp = stamp;
		box.innerHTML = '';
		if (!list.length) {
			if (a.none) {
				$(box).wiki(String(a.none));
			}
			return;
		}
		if (a.head) {
			$('<strong class="sg-messages-head"></strong>').text(String(a.head)).appendTo(box);
			$(box).append('<br><br>');
		}
		list.forEach(function (r) {
			var cell = document.createElement('span');
			var name = String(r.name === undefined ? '' : r.name);

			$(cell).wiki('<<link "—">><</link>>');
			$(cell).find('a').text(name).on('click', function () {
				if (r.code) {
					qrShow(String(r.code), name + (r.to ? ' · ' + String(a.whom === undefined ? '' : a.whom) + String(r.to).toUpperCase() : ''), Number(a.seconds) || 30);
				}
			});
			$(box).append(cell.childNodes).append('<br>');
		});
		if (a.hint) {
			$(box).append('<br>').wiki(String(a.hint));
		}
		if (a.gap) {
			$(box).append('<br><br>');
		}
	}

	Macro.add('sg-messages', {
		tags: ['sg-message'],
		handler: function () {
			var box = document.createElement('span');
			var rows = this.payload.slice(1).map(function (part) {
				return blockArgs({args: part.args}, ['name'], ['to', 'code', 'on', 'off'], []);
			});

			if (detailCollect) {
				detailCollect.push.apply(detailCollect, rows);
				return;
			}
			box.className = 'sg-messages';
			box.sgArgs = blockArgs(this, [], ['head', 'hint', 'none', 'whom', 'seconds'], ['gap']);
			box.sgRows = rows;
			messageBoxes.push(box);
			messagesDraw(box);
			this.output.appendChild(box);
		}
	});
	setup.messages = function () {
		return messagesNew(messageRows()).length;
	};
	setup.signaly.messageRows = messageRows;

	// «Шкала» — <<sg-scale "Название" unit " %" max 100>> со строками <<sg-scale-row after "событие" from 3 to 60 speed 0.35>> или
	// <<sg-scale-row chapter 3 from 60 to 96 speed 0.24>>: с этого мига число идёт от from к to (вниз — тоже), меняясь на speed за
	// минуту. Действует последняя из начавшихся строк. Ни одна не началась — стоит на начале первой.
	var scaleAll = null;
	var scaleBoxes = [];

	// Когда событие пришло впервые ($sgSince) — по часам терминала.
	function eventSince(name) {
		var key = netNorm(name);
		var since;

		if (!key || !(setup.phone('event', key) > 0)) {
			return 0;
		}
		since = varObject('sgSince');
		if (!since[key]) {
			since[key] = Date.now();
			saveVars();
		}
		return since[key];
	}

	function scaleMinutes(row) {
		var N = window.SgTermNet;
		var ch = Math.round(Number(row.chapter)) || 0;
		var at;

		if (!ch) {
			at = eventSince(row.after);
			return at ? (Date.now() - at) / 60000 : -1;
		}
		if (revealChapter() < ch) {
			return -1;
		}
		at = N && N.state && N.state.chapter ? Number(N.state.chapter.at) : 0;
		return at ? Math.max(0, (N.now() - at) / 60000) : 0;
	}

	function scaleValue(rows) {
		var from = Number(rows.length && rows[0].from) || 0;
		var value = from;

		rows.forEach(function (row) {
			var min = preview ? 0 : scaleMinutes(row);
			var a = Number(row.from) || 0;
			var b = Number(row.to) || 0;
			var go = Math.abs(Number(row.speed) || 0) * min;

			// предпросмотр — посередине первой строки: шкалу видно
			if (preview) {
				value = row === rows[0] ? Math.round((a + b) / 2) : value;
			} else if (min >= 0) {
				value = Math.round(a <= b ? Math.min(b, a + go) : Math.max(b, a - go));
			}
		});
		return value;
	}

	function scaleDraw(box) {
		var a = box.sgArgs;
		var value = scaleValue(box.sgRows);
		var max = Number(a.max) || 100;

		if (box.sgValue === value) {
			return;
		}
		box.sgValue = value;
		box.firstChild.textContent = (a.label ? String(a.label) + ': ' : '') + value + String(a.unit === undefined ? '' : a.unit);
		box.lastChild.firstChild.style.width = Math.max(0, Math.min(100, value / max * 100)) + '%';
	}

	Macro.add('sg-scale', {
		tags: ['sg-scale-row'],
		handler: function () {
			var box = document.createElement('span');
			var rows = this.payload.slice(1).map(function (part) {
				return blockArgs({args: part.args}, [], ['after', 'chapter', 'from', 'to', 'speed'], []);
			});

			if (detailCollect) {
				detailCollect.push.apply(detailCollect, rows);
				return;
			}
			box.className = 'sg-scale';
			box.innerHTML = '<span class="sg-scale-text"></span><div class="sg-scale-bar"><div></div></div>';
			box.sgArgs = blockArgs(this, ['label'], ['unit', 'max'], []);
			box.sgRows = rows;
			scaleBoxes.push(box);
			scaleDraw(box);
			this.output.appendChild(box);
		}
	});

	// «Бегущий список имён» — <<sg-names columns 3 height 15 every 70>>имена, каждое с новой строки<</sg-names>>: новые появляются
	// сверху, по кругу.
	var namesMax = 60;

	Macro.add('sg-names', {
		tags: null,
		handler: function () {
			var a = blockArgs(this, [], ['columns', 'height', 'every'], []);
			var names = this.payload[0].contents.split('\n').map(function (x) {
				return x.trim();
			}).filter(Boolean);
			var box = document.createElement('div');
			var i = 0;

			function add() {
				var row = document.createElement('div');

				row.textContent = names[i++ % names.length];
				box.insertBefore(row, box.firstChild);
				while (box.children.length > namesMax) {
					box.lastChild.remove();
				}
			}

			box.className = 'sg-names';
			box.style.columnCount = String(Math.max(1, Math.round(Number(a.columns)) || 3));
			box.style.height = (Number(a.height) || 15) + 'em';
			this.output.appendChild(box);
			if (!names.length) {
				return;
			}
			if (preview) {
				names.slice(0, namesMax).forEach(add);
				return;
			}

			// Экран рисуется не сразу; ушли с него — остановиться.
			var seen = false;
			var wait = 0;
			var timer = setInterval(function () {
				if (inBody(box)) {
					seen = true;
					add();
				} else if (seen || ++wait > 200) {
					clearInterval(timer);
				}
			}, Math.max(20, Number(a.every) || 70));
		}
	});

	// «Слово по номеру» — <<sg-nth var "$номер" none "нет такого">> со строками <<sg-nth-row "Слово">>: в переменной 1 — первая строка,
	// 2 — вторая… Меняется само.
	var nthBoxes = [];

	function nthDraw(box) {
		var name = String(box.sgArgs['var'] || '');
		var n = Math.round(Number(name && State.getVar(/^[$_]/.test(name) ? name : '$' + name))) || (preview ? 1 : 0);
		var row = box.sgRows[n - 1];
		var word = String(row && row.label !== undefined ? row.label : box.sgArgs.none === undefined ? '' : box.sgArgs.none);

		if (box.sgWord !== word) {
			box.sgWord = word;
			box.innerHTML = '';
			$(box).wiki(word);
		}
	}

	Macro.add('sg-nth', {
		tags: ['sg-nth-row'],
		handler: function () {
			var box = document.createElement('span');

			box.className = 'sg-nth';
			box.sgArgs = blockArgs(this, [], ['var', 'none'], []);
			box.sgRows = this.payload.slice(1).map(function (part) {
				return blockArgs({args: part.args}, ['label'], [], []);
			});
			nthBoxes.push(box);
			nthDraw(box);
			this.output.appendChild(box);
		}
	});

	function detailsTick() {
		messageBoxes = messageBoxes.filter(inBody);
		messageBoxes.forEach(messagesDraw);
		scaleBoxes = scaleBoxes.filter(inBody);
		scaleBoxes.forEach(scaleDraw);
		nthBoxes = nthBoxes.filter(inBody);
		nthBoxes.forEach(nthDraw);
		inboxBoxes = inboxBoxes.filter(inBody);
		inboxBoxes.forEach(inboxDraw);
		if (preview || !started || restoring) {
			return;
		}
		// время события шкалы — с его прихода, а не с первого показа экрана
		scaleAll = scaleAll || detailRows('sg-scale', 'sg-scale-row');
		scaleAll.forEach(function (row) {
			if (!row.chapter && row.after) {
				eventSince(row.after);
			}
		});
	}

	setInterval(detailsTick, 500);
	engineStyle.textContent +=
		'.sg-messages-head { animation: sg-system-blink 2.4s infinite; }\n' +
		':where(.sg-scale-bar) { border: 1px solid; height: 1.4em; margin: 0.5em 0; }\n' +
		':where(.sg-scale-bar > div) { background: currentColor; height: 100%; }\n' +
		':where(.sg-names) { font-size: 0.8em; opacity: 0.8; overflow: hidden; }\n';

	/* ----- Конструктор-04 (движок 68): детали вместо кода ----- */

	// Экран с тегом sg-solo нельзя перебивать; setup.calm() в условии события или объявления — открыт обычный экран.
	setup.calm = function () {
		var p = State.passage ? Story.get(State.passage) : null;

		return !p || p.tags.indexOf('sg-solo') === -1;
	};

	// Экспедиция приложения: setup.trip("id") — "wait" (собираются, ждут готовых), "on" (идёт), "" (не начата, отменили, вернулись);
	// setup.tripReady("id") — сколько уже готовы.
	setup.trip = function (id) {
		var t = netState().trip;

		return t && String(t.id) === String(id) ? String(t.st || '') : '';
	};
	setup.tripReady = function (id) {
		var st = netState();

		return Object.keys(st).filter(function (k) {
			return /^tripok:/.test(k) && st[k] && String(st[k].id) === String(id);
		}).length;
	};

	// «По очереди»: setup.turn(2, 8) — сейчас очередь второго из восьми; сменяется раз в 6 минут или setup.turn(2, 8, 10) — в 10.
	setup.turn = function (n, of, minutes) {
		var step = Math.floor(Date.now() / ((Number(minutes) > 0 ? Number(minutes) : 6) * 60000));

		return step % Math.max(1, Math.round(Number(of)) || 1) === Math.round(Number(n)) - 1;
	};

	// «Случайно»: setup.chance(1, 3) — выпал первый из трёх. Жребий бросается один раз на показ экрана: «1 из 3», «2 из 3», «3 из 3»
	// на одном экране — всегда ровно одно верно; открыли экран снова — новый жребий.
	var chances = {};

	$(document).on(':passageinit', function () {
		chances = {};
	});
	setup.chance = function (n, of) {
		var all = Math.max(1, Math.round(Number(of)) || 1);

		if (!chances[all]) {
			// chanceFirst — «Попробовать» в конструкторе: первый показ — с выбранным вариантом
			var first = (setup.signaly && setup.signaly.chanceFirst) || {};

			chances[all] = first[all] || 1 + Math.floor(Math.random() * all);
			delete first[all];
		}
		return chances[all] === Math.round(Number(n));
	};

	// «Пульс» — <<sg-pulse color "#ff3030" height 14 seconds 2.2 width 700>>: бегущий рисунок сердцебиения; высота — в строках,
	// seconds — за сколько пробегает экран (меньше — чаще бьётся), width — в точках (нет — во всю ширину).
	Macro.add('sg-pulse', {
		handler: function () {
			var a = blockArgs(this, [], ['color', 'height', 'seconds', 'width'], []);
			var ns = 'http://www.w3.org/2000/svg';
			var svg = document.createElementNS(ns, 'svg');
			var path = document.createElementNS(ns, 'path');

			svg.setAttribute('class', 'sg-pulse');
			svg.setAttribute('viewBox', '0 0 700 140');
			svg.style.height = (Number(a.height) > 0 ? Number(a.height) : 14) + 'em';
			if (Number(a.width) > 0) {
				svg.style.width = Number(a.width) + 'px';
			}
			path.setAttribute('d', 'M0 70 H230 L250 60 L262 78 L280 14 L300 126 L316 62 L330 70 H470 L486 60 L498 74 L514 40 L530 98 L542 70 H700');
			path.style.stroke = a.color || '#ff3030';
			path.style.animationDuration = (Number(a.seconds) > 0 ? Number(a.seconds) : 2.2) + 's';
			svg.appendChild(path);
			putPlaced(this, svg, {}, 'pulse');
		}
	});

	// «Лист опознан» — <<sg-sheet "id" "id" …>>: терминал сам отмечает красные листы прочитанными целиком, за всех.
	Macro.add('sg-sheet', {
		handler: function () {
			var N = window.SgTermNet;

			if (preview || !N) {
				return;
			}
			this.args.forEach(function (x) {
				var id = String(x).trim();
				var now = netState()['sheet:' + id];

				if (id && (!now || now.st !== 'true')) {
					N.set('sheet:' + id, {at: N.now(), ch: revealChapter(), st: 'true', acc: 'term'});
				}
			});
		}
	});

	// «Тишина» — <<sg-silence seconds 120 phones "Надпись" on "событие" off "событие" goto "Экран">>: крупный отсчёт, один раз за игру
	// ($sgSilence — когда кончится, по экранам). phones — та же надпись и отсчёт на телефонах (ключ vote без вариантов); on, off —
	// события телефонам в начале и в конце.
	function silenceText(ms) {
		var s = Math.max(0, Math.ceil(ms / 1000));

		return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
	}

	Macro.add('sg-silence', {
		handler: function () {
			var a = blockArgs(this, [], ['seconds', 'phones', 'on', 'off', 'goto'], []);
			var long = Math.max(1, Number(a.seconds) || 120) * 1000;
			var box = document.createElement('div');
			var screen = State.passage;
			var N = window.SgTermNet;
			var clock = function () {
				return N ? N.now() : Date.now();
			};

			box.className = 'sg-silence';
			box.textContent = silenceText(long);
			this.output.appendChild(box);
			if (preview) {
				return;
			}

			var all = varObject('sgSilence');
			var vote = function (on) {
				if (N && a.phones) {
					N.set('vote', {on: on, id: 'sil-' + all[screen], title: String(a.phones), options: [], until: all[screen], to: [], term: '', win: false, quiet: true});
				}
			};

			if (!all[screen]) {
				all[screen] = clock() + long;
				vote(true);
				eventOnce(a.on);
				saveVars();
			}
			box.textContent = silenceText(all[screen] - clock());

			var seen = false;
			var wait = 0;
			var timer = setInterval(function () {
				if (!inBody(box)) {
					// экран рисуется не сразу; ушли с него — остановиться
					if (seen || ++wait > 60) {
						clearInterval(timer);
					}
					return;
				}
				seen = true;

				var left = (varObject('sgSilence')[screen] || 0) - clock();

				box.textContent = silenceText(left);
				if (left <= 0) {
					clearInterval(timer);
					vote(false);
					eventOnce(a.off);
					if (a['goto'] && Story.has(String(a['goto']))) {
						Engine.play(String(a['goto']));
					}
				}
			}, 200);
		}
	});

	// «Входящие записи» — <<sg-inbox none "Пусто.">> со строками <<sg-inbox-row "Название" after "событие" record "id файла">> или
	// goto "Экран": строка появляется, когда пришло событие; нажали — запись в окне или экран. Меняется сам.
	var inboxBoxes = [];

	function inboxOpen(id) {
		var key = 'reveal:term:' + id;
		var b;

		if (revealRecords().some(function (r) {
			return r.key === key;
		})) {
			revealOpen(key);
			return;
		}
		b = revealBlocks()[id];
		if (b) {
			revealShow(b, b.title || id, true, '');
		}
	}

	function inboxDraw(box) {
		var list = box.sgRows.filter(function (r) {
			return preview || !r.after || setup.phone('event', r.after) > 0;
		});
		var stamp = JSON.stringify(list);

		if (box.sgStamp === stamp) {
			return;
		}
		box.sgStamp = stamp;
		box.innerHTML = '';
		if (!list.length && box.sgArgs.none) {
			$(box).wiki(String(box.sgArgs.none));
		}
		list.forEach(function (r) {
			var cell = document.createElement('span');

			$(cell).wiki('<<link "—">><</link>>');
			$(cell).find('a').text(String(r.name === undefined ? '' : r.name)).on('click', function () {
				if (preview) {
					return;
				}
				if (r['goto'] && Story.has(String(r['goto']))) {
					Engine.play(String(r['goto']));
				} else if (r.record) {
					inboxOpen(String(r.record));
				}
			});
			$(box).append(cell.childNodes).append('<br>');
		});
	}

	Macro.add('sg-inbox', {
		tags: ['sg-inbox-row'],
		handler: function () {
			var box = document.createElement('span');

			box.className = 'sg-inbox';
			box.sgArgs = blockArgs(this, [], ['none'], []);
			box.sgRows = this.payload.slice(1).map(function (part) {
				return blockArgs({args: part.args}, ['name'], ['after', 'record', 'goto'], []);
			});
			inboxBoxes.push(box);
			inboxDraw(box);
			this.output.appendChild(box);
		}
	});
	engineStyle.textContent +=
		'.sg-pulse { max-width: 100%; width: 100%; }\n' +
		'.sg-pulse path { animation: sg-pulse 2.2s linear infinite; fill: none; stroke-dasharray: 700; stroke-width: 3; }\n' +
		'@keyframes sg-pulse { from { stroke-dashoffset: 700; } to { stroke-dashoffset: -700; } }\n' +
		':where(.sg-silence) { color: #ffffff; font-size: 11em; font-variant-numeric: tabular-nums; letter-spacing: 0.05em; padding-top: 1.1em; text-align: center; }\n';

	var prevPassage = '';

	$(document).on(':passageinit', function () {
		prevPassage = State.passage;
	});

	$(document).on(':passagestart', function (ev) {
		// После сбоя тот же экран показывается заново — это не новый заход.
		if (restoring) {
			return;
		}

		var visits = varObject('sgVisits');
		var title = ev.passage.title;

		visits[title] = (Number(visits[title]) || 0) + 1;
	});

	// «Вернуться на экран, где были»: туда, откуда терминал перешёл на
	// событие; если события не было — на предыдущий экран.
	function goBack(target) {
		setTimeout(function () {
			// Назад ведёт туда, где уже были, — доступ не проверяется.
			accessSkip = true;
			articleReturn = true;
			try {
				Engine.play(target);
			} finally {
				accessSkip = false;
			}
		}, Engine.DOM_DELAY || 40);
	}

	Macro.add('sg-back', {
		handler: function () {
			var target = State.variables.sgEventFrom || prevPassage;

			if (target && Story.has(target)) {
				goBack(target);
			}
		}
	});

	/* ----- Статьи (шаг 4.4) ----- */

	// Экран с тегом sg-article: первой строкой <<sg-article title … section …
	// order … back …>>. На самом экране команда ничего не выводит.
	// <<sg-articles>> собирает список при показе экрана, поэтому новая статья
	// попадает в него сама; закрытые статьи скрывает accessScan, как любую
	// ссылку. Внизу статьи — ссылка «Назад» на экран, откуда статью открыли:
	// $sgArticles = {"Статья": "Откуда"}. Возврат не переписывает запись, поэтому
	// цепочка «список → статья → другая статья» разматывается назад до списка.
	var articleCollect = null;
	var articleTable = null;
	var articleReturn = false;

	Macro.add('sg-article', {
		handler: function () {
			if (articleCollect) {
				var a = blockArgs(this, [], ['title', 'section', 'order', 'back'], []);

				articleCollect.title = String(a.title || articleCollect.name);
				articleCollect.section = String(a.section || '');
				articleCollect.order = Number(a.order) || 0;
				articleCollect.back = String(a.back || '');
			}
		}
	});

	function articles() {
		if (articleTable) {
			return articleTable;
		}
		articleTable = {};
		Story.filter(function (p) {
			return p.tags.indexOf('sg-article') !== -1;
		}).forEach(function (p) {
			var rec = {name: p.title, title: p.title, section: '', order: 0, back: ''};
			var m = /<<sg-article(?=[\s>])/.exec(p.text);
			var end = m ? macroEnd(p.text, m.index + 2) : -1;

			articleTable[p.title] = rec;
			if (end === -1) {
				return;
			}
			articleCollect = rec;
			try {
				new Wikifier(document.createDocumentFragment(), p.text.slice(m.index, end + 2));
			} catch (e) {
				console.error('СИГНАЛЫ: статья «' + p.title + '»', e);
			}
			articleCollect = null;
		});
		return articleTable;
	}

	// Разделы: по наименьшему порядку статьи в них, потом по названию; статьи
	// без раздела — в конце. Внутри раздела — по порядку, потом по названию.
	function articleGroups(picked) {
		var table = articles();
		var groups = [];
		var bySection = {};

		Object.keys(table)
			.map(function (name) {
				return table[name];
			})
			.filter(function (rec) {
				return !picked.length || picked.indexOf(rec.section) !== -1;
			})
			.sort(function (x, y) {
				return x.order - y.order || x.title.localeCompare(y.title, 'ru');
			})
			.forEach(function (rec) {
				var key = 's:' + rec.section;

				if (!bySection[key]) {
					bySection[key] = {name: rec.section, order: rec.order, items: []};
					groups.push(bySection[key]);
				}
				bySection[key].items.push(rec);
			});
		return groups.sort(function (x, y) {
			if (!x.name !== !y.name) {
				return x.name ? -1 : 1;
			}
			return x.order - y.order || x.name.localeCompare(y.name, 'ru');
		});
	}

	Macro.add('sg-articles', {
		handler: function () {
			var a = blockArgs(this, [], ['sections', 'form', 'kind', 'columns'], ['headings']);
			var picked = String(a.sections || '')
				.split(',')
				.map(function (name) {
					return name.trim();
				})
				.filter(Boolean);
			var tag = a.form === 'button' ? 'button' : 'link';
			var columns = Math.max(1, Math.round(Number(a.columns)) || 1);
			var box = document.createElement('div');

			box.className = 'sg-art-list';
			articleGroups(picked).forEach(function (group) {
				var section = document.createElement('div');
				var grid = document.createElement('div');

				section.className = 'sg-art-section';
				if (a.headings && group.name) {
					var heading = document.createElement('div');

					heading.className = 'sg-art-heading';
					heading.textContent = group.name;
					section.appendChild(heading);
				}
				grid.className = 'sg-art-grid';
				grid.style.gridTemplateColumns = 'repeat(' + columns + ', minmax(0, 1fr))';
				group.items.forEach(function (rec) {
					var item = document.createElement('div');
					var inner = item;

					item.className = 'sg-art-item';
					if (a.kind) {
						inner = document.createElement('span');
						inner.className = String(a.kind);
						item.appendChild(inner);
					}
					$(inner).wiki(
						'<<' + tag + ' ' + JSON.stringify(rec.title) + ' ' + JSON.stringify(rec.name) + '>><</' + tag + '>>'
					);
					grid.appendChild(item);
				});
				section.appendChild(grid);
				box.appendChild(section);
			});
			this.output.appendChild(box);
		}
	});

	function articleFrom(title) {
		var map = State.variables.sgArticles;
		var from = map && map[title];

		return from && Story.has(from) ? from : '';
	}

	Macro.add('sg-article-back', {
		handler: function () {
			var from = articleFrom(State.passage);

			if (from) {
				goBack(from);
			}
		}
	});

	// Откуда открыли статью. Обработчик стоит раньше saveEntry, поэтому запись
	// попадает в автокопию; после сбоя «Назад» ведёт туда же.
	$(document).on(':passagestart', function (ev) {
		var returning = articleReturn;
		var title = ev.passage.title;

		articleReturn = false;
		if (!restoring && !returning && prevPassage && prevPassage !== title && articles()[title]) {
			varObject('sgArticles')[title] = prevPassage;
		}
	});

	$(document).on(':passagedisplay', function (ev) {
		var rec = articles()[State.passage];

		if (!rec || (!preview && !articleFrom(State.passage))) {
			return;
		}

		var box = document.createElement('div');
		var inner = box;
		var kind = String(opt('article-kind', ''));
		var tag = opt('article-button', 0) ? 'button' : 'link';
		var label = rec.back || String(opt('article-back', 'Назад'));

		box.className = 'sg-art-back';
		if (kind) {
			inner = document.createElement('span');
			inner.className = kind;
			box.appendChild(inner);
		}
		$(inner).wiki('<<' + tag + ' ' + JSON.stringify(label) + '>><<sg-article-back>><</' + tag + '>>');
		ev.content.appendChild(box);
	});

	/* ----- Терминал-07 (06, 675, 795, 833; К11): «РАСКРЫТИЕ» — раскрытые файлы персонажей ----- */

	// Телефон пишет общий ключ центра reveal:<аккаунт>:<id блока> = {id, title, acc, name, num, at[, auto]} (П45 —
	// app/05, П-131; auto — «ОпубСраз»: опубликован сам после прочтения владельцем, 06, 833; контракт twine2/26).
	// <<sg-published [sec "5, 2"] [audio "условие"] [lock "надпись"] [empty "надпись"] [form button] [kind "вид"]
	// [columns N] [headings]>> — Терминал-08 (06, 860 — меняет 838; движок 39): по разделам файлов (одни на терминале и в
	// телефоне, порядок 860; sec — только эти номера или названия, пусто — все), без персонажей; имя — «Имя на экранах» файла (showName; пусто —
	// название блока), порядок в разделе — по дате в мире игры (из начала имени, без неё — из кода без «Б»; нет — в конце,
	// по времени публикации); headings — названия разделов. Слово who (Терминал-07) больше не действует. Искажённый файл
	// планшета (836: garble — до главы N) не показывается, пока глава центра меньше N (как SG.tabletOf телефона).
	// Файл открывается окном: текст блока приложения как есть (пассаж с тегом app-block и тем же id; разметка — как на
	// телефоне), картинки, записи — кнопкой «▶ ПРОСЛУШАТЬ ЗАПИСЬ», которая при нажатии становится шкалой (тянуть —
	// перемотка, нажать — пауза; Т70-6 — как П40), видео файла — поверх, до конца или щелчка. Записи и видео играют,
	// только когда верно условие audio (795, 860: после снятия фильтра цензуры); иначе — надпись lock.
	// В предпросмотре Twine центра нет: список — все сюжетные файлы, которые можно раскрыть (глава 1).
	var revealTable = null;
	var revealLive = [];
	var revealArgsOf = {};

	function revTokens(s) {
		var out = [];
		var re = /\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[^\s"']+)/g;
		var m;

		while ((m = re.exec(s)) && m[1]) {
			out.push(m[1]);
		}
		return out;
	}

	function revVal(t) {
		var q = t === undefined ? '' : t.charAt(0);

		if ((q === '"' || q === "'") && t.length > 1 && t.charAt(t.length - 1) === q) {
			return t.slice(1, -1).replace(/\\(.)/g, '$1');
		}
		return t === undefined ? '' : t;
	}

	// Разметка текста — как в приложении (signaly-app, logic.js markup; MIT, П-59): # заголовок, **жирный**, _курсив_,
	// ~~зачёркнутый~~, --- черта, переводы строк; игрок на терминале видит файл так же, как на телефоне.
	function revMarkup(text) {
		var html = [];
		var para = [];
		var esc = function (x) {
			return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
		};
		var inline = function (x) {
			return esc(x)
				.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
				.replace(/~~(.+?)~~/g, '<s>$1</s>')
				.replace(/(^|[\s(])_(.+?)_(?=$|[\s.,!?:;)])/g, '$1<i>$2</i>');
		};
		var flush = function () {
			if (para.length) {
				html.push('<p>' + para.map(inline).join('<br>') + '</p>');
			}
			para = [];
		};

		String(text || '').split(/\r?\n/).forEach(function (l) {
			var m = /^(#{1,2})\s+(.*)$/.exec(l);

			if (m) {
				flush();
				html.push('<h' + (m[1].length + 2) + '>' + inline(m[2]) + '</h' + (m[1].length + 2) + '>');
			} else if (/^\s*$/.test(l)) {
				flush();
			} else if (/^-{3,}\s*$/.test(l)) {
				flush();
				html.push('<hr>');
			} else {
				para.push(l);
			}
		});
		flush();
		return html.join('');
	}

	function revArgs(line, name) {
		var at = line.indexOf('<<' + name);
		var end = line.lastIndexOf('>>');

		return revTokens(line.slice(at + name.length + 2, end > at ? end : line.length));
	}

	function revealBlocks() {
		if (revealTable) {
			return revealTable;
		}
		revealTable = {};
		Story.filter(function (p) {
			return p.tags.indexOf('app-block') !== -1;
		}).forEach(function (p) {
			var lines = p.text.split('\n');
			var head = lines.shift();

			if (!/^\s*<<app-block(?=[\s>])/.test(head)) {
				return;
			}

			var w = revArgs(head, 'app-block');
			var rec = {id: revVal(w.shift()), title: p.title.split('/').pop(), more: {}, items: [], garble: 0, chapter: 1, ch: 1, all: [], start: false, hidden: false, folder: p.title.split('/').slice(0, -1).join('/')};
			var buf = [];
			var flush = function () {
				var text = buf.join('\n').replace(/^\s*\n/, '').replace(/\s+$/, '');

				if (text) {
					rec.items.push({type: 'text', text: text});
				}
				buf = [];
			};

			while (w.length) {
				var word = w.shift();

				if (word === 'title' && w.length) {
					rec.title = revVal(w.shift());
				} else if (word === 'more' && w.length) {
					try {
						rec.more = JSON.parse(revVal(w.shift())) || {};
					} catch (e) {
						rec.more = {};
					}
				} else if (word === 'who' && w.length) {
					rec.all = revVal(w.shift()).split(',').map(function (x) {
						return x.trim();
					}).filter(Boolean);
					rec.who = rec.all[0] || '';
				} else if (word === 'garble' && w.length) {
					rec.garble = Math.max(0, Math.round(Number(revVal(w.shift()))) || 0);
				} else if (word === 'chapter' && w.length) {
					var chWord = revVal(w.shift()).trim();

					rec.chapter = chWord === '0' ? 0 : 1;
					rec.ch = chWord === '0' ? 0 : Math.max(1, Math.round(Number(chWord)) || 1);
				} else if (word === 'folder' && w.length) {
					rec.folder = revVal(w.shift());
				} else if (word === 'start' || word === 'hidden') {
					rec[word] = true;
				}
			}
			lines.forEach(function (line) {
				var m = /^\s*<<app-(img|audio|text)(?=[\s>])/.exec(line);

				if (!m) {
					buf.push(line.replace(/^\\(\\*<<app-(?:img|audio|text))/, '$1'));
					return;
				}
				flush();
				if (m[1] !== 'text') {
					var a = revArgs(line, 'app-' + m[1]);

					rec.items.push({type: m[1], file: revVal(a[0]), caption: revVal(a[1])});
				}
			});
			flush();
			if (rec.id) {
				revealTable[rec.id] = rec;
			}
		});
		return revealTable;
	}

	// Терминал-08 (06, 860), Т14 (901: десятый — «Реклама»): разделы файлов; у файла — номер (docSec 1…10), названия — из пассажа
	// «Приложение» (game.story.docSecNames; пусто — по умолчанию; у девятого по умолчанию — нейтральное «Раздел 9»: открытый
	// репозиторий). Раздел и дата — как signaly-app-story.ts (docSecNames, docSecOf, defaultDocSec, worldDays; signaly-t08).
	var revealSecDefaults = ['Земуслуги', 'Новости', 'Плакаты', 'Видео', 'Архив', 'Записи экипажа', 'Световолновая связь', 'Найденное', 'Раздел 9', 'Реклама'];
	var revealNamesCache = null;

	function revealNames() {
		if (revealNamesCache) {
			return revealNamesCache;
		}

		var own = [];

		Story.filter(function (p) {
			return p.tags.indexOf('app-settings') !== -1;
		}).forEach(function (p) {
			var m = /<<app-general>>([\s\S]*?)<<\/app-general>>/.exec(p.text);

			if (m) {
				try {
					var g = JSON.parse(m[1]);

					if (g && g.story && Array.isArray(g.story.docSecNames)) {
						own = g.story.docSecNames;
					}
				} catch (e) {
					/* нет */
				}
			}
		});
		revealNamesCache = revealSecDefaults.map(function (d, i) {
			return String(own[i] === undefined || own[i] === null ? '' : own[i]).trim() || d;
		});
		return revealNamesCache;
	}

	function revealSecOf(b) {
		var more = b.more || {};
		var n = Number(more.docSec);

		if (n === Math.round(n) && n >= 1 && n <= revealSecDefaults.length) {
			return n;
		}
		if (more.cycle) {
			return 2;
		}
		if (more.mOf || /[МM]$/.test(String(b.title || '').trim())) {
			return 6;
		}
		return /-[БB]\d/.test(String(b.title || '')) ? 7 : 5;
	}

	function revealDays(name, title) {
		var m = /^\s*([−–+-])\s*((?:\d+\s*[а-яё]+\.?\s*)+)/i.exec(String(name || ''));

		if (m) {
			var days = 0;
			var re = /(\d+)\s*([а-яё]+)/gi;
			var u;

			while ((u = re.exec(m[2]))) {
				var w = u[2].toLowerCase();
				var k = /^(год|лет)/.test(w) ? 365 : /^месяц/.test(w) ? 30 : /^недел/.test(w) ? 7 : /^(дн|ден)/.test(w) ? 1 : 0;

				days += Number(u[1]) * k;
			}
			return m[1] === '+' ? days : -days;
		}

		var c = /-(\d)(\d)(\d)(\d)\s*[МM]?\s*$/.exec(String(title || ''));

		return c ? -(Number(c[1]) * 365 + Number(c[2]) * 30 + Number(c[3]) * 7 + Number(c[4])) : null;
	}

	// Глава центра (ключ chapter = {n}); без центра — 1.
	function revealChapter() {
		var N = window.SgTermNet;
		var c = N && N.state ? N.state.chapter : null;

		return Math.max(1, Math.round(Number(c && c.n)) || 1);
	}

	// Запись списка: раздел, имя на экранах, дата в мире игры — из своего блока приложения по id (Т71-9 а).
	function revealDress(r) {
		var b = revealBlocks()[r.id] || {title: r.title, more: {}, items: [], garble: 0};
		var name = String((b.more && b.more.showName) || '').trim();

		r.sec = revealSecOf(b);
		r.show = name || b.title || r.title || r.id;
		r.days = revealDays(name, b.title || r.title);
		r.garble = b.garble || 0;
		return r;
	}

	// Раскрытые: из состояния центра; в предпросмотре — образец из блоков приложения.
	function revealRecords() {
		var N = window.SgTermNet;
		var st = N && N.state ? N.state : null;
		var out = [];
		var chapter = revealChapter();

		if (st) {
			Object.keys(st).forEach(function (k) {
				var v = st[k];

				if (k.indexOf('reveal:') === 0 && v && typeof v === 'object') {
					out.push({
						key: k,
						id: String(v.id || k.split(':').slice(2).join(':')),
						title: String(v.title || ''),
						acc: String(v.acc || k.split(':')[1] || ''),
						name: String(v.name || ''),
						num: String(v.num || ''),
						at: Number(v.at) || 0,
						auto: !!v.auto
					});
				}
			});
		} else if (preview) {
			var table = revealBlocks();

			Object.keys(table).forEach(function (id, i) {
				var b = table[id];
				var who = String(b.who || '');

				if (b.more.story && (b.more.mOf || b.more.pub !== 'no')) {
					out.push({key: 'demo:' + id, id: id, title: b.title, acc: '', name: '', num: who, at: i, auto: b.more.pub === 'now'});
				}
			});
		}
		// 836: искажённый файл планшета — не на терминале, пока не расшифрован (глава меньше N).
		return out.map(revealDress).filter(function (r) {
			return !(r.garble && chapter < r.garble);
		});
	}

	function revTime(t) {
		if (!isFinite(t) || t < 0) {
			return '--:--';
		}
		t = Math.floor(t);
		return Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2);
	}

	// Т70-6 (как П40 приложения, Т47-36): «▶ ПРОСЛУШАТЬ ЗАПИСЬ» на всю ширину; нажал — шкала (тянуть — перемотка, нажать —
	// пауза и прежний вид). Одна запись за раз: новая останавливает прежнюю.
	function revRecButton(file, box, onVideo) {
		var w = $('<div class="sg-rec"></div>').appendTo(box);
		var btn = $('<button type="button" class="sg-rec-btn"></button>').text('▶ ПРОСЛУШАТЬ ЗАПИСЬ').appendTo(w);
		var bar = $('<div class="sg-rec-bar" hidden></div>').appendTo(w);
		var fill = $('<div class="sg-rec-fill"></div>').appendTo(bar);
		var time = $('<span class="sg-rec-time">0:00 / --:--</span>').appendTo(bar);
		var a = speakHold(new Audio(file));
		var drag = null;
		var upd = function () {
			fill.css('width', (a.duration ? (a.currentTime / a.duration) * 100 : 0) + '%');
			time.text(revTime(a.currentTime) + ' / ' + revTime(a.duration));
		};
		var look = function (on) {
			btn.prop('hidden', on);
			bar.prop('hidden', !on);
		};
		var seek = function (x) {
			var r = bar[0].getBoundingClientRect();

			if (a.duration && r.width) {
				a.currentTime = Math.max(0, Math.min(1, (x - r.left) / r.width)) * a.duration;
				upd();
			}
		};

		a.preload = 'metadata';
		a.className = 'sg-rec-audio';
		w[0].sgAudio = a;
		['timeupdate', 'loadedmetadata'].forEach(function (e) {
			a.addEventListener(e, upd);
		});
		a.addEventListener('pause', function () {
			look(false);
		});
		a.addEventListener('ended', function () {
			a.currentTime = 0;
			look(false);
			upd();
		});
		a.addEventListener('play', function () {
			look(true);
			upd();
		});
		btn.on('click', function () {
			$('.sg-rec').each(function () {
				if (this.sgAudio && this.sgAudio !== a) {
					this.sgAudio.pause();
				}
			});
			look(true);
			a.play().catch(function () {
				look(false);
			});
		});
		bar.on('pointerdown', function (e) {
			drag = {x: e.clientX, moved: false};
			try {
				bar[0].setPointerCapture(e.pointerId);
			} catch (er) {
				/* нет */
			}
		});
		bar.on('pointermove', function (e) {
			if (!drag) {
				return;
			}
			if (Math.abs(e.clientX - drag.x) > 8) {
				drag.moved = true;
			}
			if (drag.moved) {
				seek(e.clientX);
			}
		});
		bar.on('pointerup', function () {
			var d = drag;

			drag = null;
			if (d && !d.moved) {
				a.pause();
				look(false);
			}
		});
		bar.on('pointercancel', function () {
			drag = null;
		});
		if (onVideo) {
			$('<button type="button" class="sg-rec-vid" title="видео">▶</button>')
				.appendTo(w)
				.on('click', function () {
					a.pause();
					onVideo();
				});
		}
		return w;
	}

	// 860: видео файла на терминале — поверх всего, играет и закрывается (конец или щелчок).
	function revVideo(file) {
		$('.sg-rec-overlay').remove();

		var over = $('<div class="sg-rec-overlay"></div>').appendTo(document.body);
		var v = $('<video playsinline></video>').attr('src', file).appendTo(over)[0];
		var close = function () {
			v.pause();
			over.remove();
		};

		v.addEventListener('ended', close);
		over.on('click', close);
		speakHold(v);
		v.play().catch(function () {
			v.muted = true;
			v.play().catch(function () {});
		});
	}

	function revealOpen(key) {
		var rec = (key.indexOf('common:') === 0 ? commonRecords() : revealRecords()).filter(function (r) {
			return r.key === key;
		})[0];
		var a = revealArgsOf[key] || {};

		if (!rec) {
			return;
		}

		var b = revealBlocks()[rec.id] || {title: rec.title, more: {}, items: []};
		// 860: личные — после снятия цензуры (условие audio); общие — сразу
		var sound = !!rec.common;

		if (a.audio && !sound) {
			try {
				sound = !!Scripting.evalTwineScript(String(a.audio));
			} catch (e) {
				console.error('СИГНАЛЫ: условие записей «РАСКРЫТИЯ»', e);
			}
		}

		revealShow(b, rec.show || b.title || rec.id, sound, String(a.lock || 'ЗАПИСЬ НЕДОСТУПНА'));
	}

	// Окно с содержимым блока приложения: записи и видео — по sound, иначе — надпись lock.
	function revealShow(b, title, sound, lock) {
		var flash = b.more.flash ? 'media/app/' + String(b.more.flash) : '';

		Dialog.create(title, 'sg-published-dialog');

		var body = $(Dialog.body());
		var audio = function (file, caption, video) {
			var box = $('<div class="sg-published-audio"></div>').appendTo(body);

			if (caption) {
				$('<div class="sg-published-caption"></div>').text(caption).appendTo(box);
			}
			if (sound) {
				revRecButton(file, box, video ? function () {
					revVideo(video);
				} : null);
			} else {
				$('<div class="sg-published-lock"></div>').text(lock).appendTo(box);
			}
		};

		if (b.more.audio) {
			audio('media/app/' + String(b.more.audio), '', flash);
		} else if (flash) {
			// видео без записи — своя кнопка (те же условия)
			var vbox = $('<div class="sg-published-audio"></div>').appendTo(body);

			if (sound) {
				$('<button type="button" class="sg-rec-btn sg-rec-video"></button>')
					.text('▶ СМОТРЕТЬ ВИДЕО')
					.appendTo(vbox)
					.on('click', function () {
						revVideo(flash);
					});
			} else {
				$('<div class="sg-published-lock"></div>').text(lock).appendTo(vbox);
			}
		}
		b.items.forEach(function (it) {
			if (it.type === 'text') {
				$('<div class="sg-published-text"></div>').html(revMarkup(it.text)).appendTo(body);
			} else if (it.type === 'img') {
				var fig = $('<div class="sg-published-img"></div>').appendTo(body);

				$('<img>').attr('src', it.file).css({maxWidth: '100%'}).appendTo(fig);
				if (it.caption) {
					$('<div class="sg-published-caption"></div>').text(it.caption).appendTo(fig);
				}
			} else {
				audio(it.file, it.caption, '');
			}
		});
		Dialog.open();
	}

	setup.signaly.revealOpen = revealOpen;
	setup.signaly.revealRecords = revealRecords;
	$(document).on(':dialogclosed', function () {
		$('.sg-rec').each(function () {
			if (this.sgAudio) {
				this.sgAudio.pause();
			}
		});
		$('.sg-rec-overlay').remove();
	});

	function revealRender(box) {
		var a = box.sgReveal;
		var names = revealNames();
		// sec — номера разделов через запятую (или их названия)
		var picked = String(a.sec || '')
			.split(',')
			.map(function (w) {
				var t = w.trim();
				var n = Number(t);
				var byName = names
					.map(function (x) {
						return x.toLowerCase();
					})
					.indexOf(t.toLowerCase());

				return t && n === Math.round(n) && n >= 1 && n <= names.length ? n : byName + 1;
			})
			.filter(Boolean);
		var tag = a.form === 'button' ? 'button' : 'link';
		var columns = Math.max(1, Math.round(Number(a.columns)) || 1);
		var bySec = {};
		var total = 0;

		revealRecords()
			.filter(function (r) {
				return !picked.length || picked.indexOf(r.sec) !== -1;
			})
			.forEach(function (r) {
				(bySec[r.sec] = bySec[r.sec] || []).push(r);
				total++;
			});
		box.innerHTML = '';
		box.setAttribute('data-count', String(total));
		if (!total) {
			$('<div class="sg-published-empty"></div>').text(String(a.empty || 'НЕТ РАСКРЫТЫХ ФАЙЛОВ')).appendTo(box);
			return;
		}
		revealSecOrder.forEach(function (sec) {
			var name = names[sec - 1];
			var list = bySec[sec];

			if (!list) {
				return;
			}

			var section = document.createElement('div');
			var grid = document.createElement('div');

			// по дате в мире игры; без даты — в конце, по времени публикации
			list.sort(function (x, y) {
				var dx = x.days === null ? Infinity : x.days;
				var dy = y.days === null ? Infinity : y.days;

				return dx === dy ? x.at - y.at : dx < dy ? -1 : 1;
			});
			section.className = 'sg-art-section sg-published-sec';
			section.setAttribute('data-sec', String(sec));
			if (a.headings) {
				$('<div class="sg-art-heading"></div>').text(name).appendTo(section);
			}
			grid.className = 'sg-art-grid';
			grid.style.gridTemplateColumns = 'repeat(' + columns + ', minmax(0, 1fr))';
			list.forEach(function (r) {
				var item = document.createElement('div');
				var inner = item;

				revealArgsOf[r.key] = a;
				item.className = 'sg-art-item sg-published-item';
				item.setAttribute('data-id', r.id);
				if (a.kind) {
					inner = document.createElement('span');
					inner.className = String(a.kind);
					item.appendChild(inner);
				}
				$(inner).wiki('<<' + tag + ' ' + JSON.stringify(r.show) + '>><<run setup.signaly.revealOpen(' + JSON.stringify(r.key) + ')>><</' + tag + '>>');
				grid.appendChild(item);
			});
			section.appendChild(grid);
			box.appendChild(section);
		});
	}

	function revealRefresh() {
		revealLive = revealLive.filter(function (box) {
			return document.body.contains(box);
		});
		revealLive.forEach(revealRender);
		bridgeLive.forEach(bridgeRender);
	}

	setup.signaly.revealRefresh = revealRefresh;
	Macro.add('sg-published', {
		handler: function () {
			var box = document.createElement('div');

			box.className = 'sg-art-list sg-published';
			revealListen();
			box.sgReveal = blockArgs(this, [], ['sec', 'who', 'audio', 'lock', 'empty', 'form', 'kind', 'columns'], ['headings']);
			revealRender(box);
			revealLive.push(box);
			this.output.appendChild(box);
		}
	});

	// Модуль сети появляется в движке ниже (только в игре): слушать — с первого показа блока.
	var revealHeard = false;

	function revealListen() {
		if (revealHeard || !window.SgTermNet) {
			return;
		}
		revealHeard = true;
		window.SgTermNet.listen(function (type, o) {
			if ((type === 'state' && o && /^(reveal|room|sheet|chapter$)/.test(String(o.key || ''))) || type === 'reset' || (type === 'status' && o && o.t === 'welcome')) {
				setTimeout(revealRefresh, 0);
			}
		});
	}

	/* ----- Мостик: разделы файлов плитками (Экспресс Т14, движок 43; 06, 860, 890, 892, 899, 901, 917) ----- */

	// <<sg-bridge title "ФАЙЛЫ БОРТА" columns 2 audio "условие" lock "…" empty "…" posters "Все плакаты" back "НАЗАД"
	// idle 60 each 30 when7 "условие" [still]>> — плитки десяти разделов; щелчок — список файлов раздела на том же месте
	// (строка событий и цикл остаются), «Назад» — снова плитки. Файлы — раскрытые игроками (reveal:…) и общие: сюжетный файл
	// или блок в папке с названием раздела, которые с начала открыты всем («Кому» пусто, «с начала» или глава 0). Раздел без файлов — тусклый.
	// Порядок плиток — 860 и 901: «Реклама» (номер 10 — чтобы номера прежних файлов не сдвинулись) — после «Видео».
	var revealSecOrder = [1, 2, 3, 4, 10, 5, 6, 7, 8, 9];
	var bridgeLive = [];

	function folderSecOf(b) {
		var names = revealNames().map(function (x) {
			return x.toLowerCase();
		});
		var found = 0;

		String(b.folder || '').split('/').forEach(function (part) {
			var i = names.indexOf(part.trim().toLowerCase());

			found = i === -1 ? found : i + 1;
		});
		return found;
	}

	// Раскрытые (один файл двух владельцев — одной строкой) и общие.
	function bridgeRecords() {
		var chapter = revealChapter();
		var seen = {};
		var table = revealBlocks();
		var out = revealRecords().filter(function (r) {
			var b = table[r.id];

			if (seen[r.id]) {
				return false;
			}
			seen[r.id] = true;
			if (b && !b.more.story) {
				r.sec = folderSecOf(b) || r.sec;
			}
			return true;
		});

		return out.concat(commonRecords().filter(function (r) {
			return !seen[r.id] && !(r.garble && chapter < r.garble);
		}));
	}

	function commonRecords() {
		var chapter = revealChapter();
		var table = revealBlocks();

		return Object.keys(table).filter(function (id) {
			var b = table[id];

			return !b.all.length && !b.hidden && (b.start || b.ch === 0) && b.ch <= chapter && b.more.pub !== 'no' && !b.more.mOf &&
				(b.more.story || folderSecOf(b) > 0);
		}).map(function (id) {
			var b = table[id];
			var r = revealDress({key: 'common:' + id, id: id, title: b.title, acc: '', name: '', num: '', at: 0, auto: false, common: true});

			if (!b.more.story) {
				r.sec = folderSecOf(b);
			}
			return r;
		});
	}

	function bridgeSort(list) {
		return list.sort(function (x, y) {
			var dx = x.days === null ? Infinity : x.days;
			var dy = y.days === null ? Infinity : y.days;

			return dx === dy ? x.at - y.at : dx < dy ? -1 : 1;
		});
	}

	function bridgeWhen(a, sec) {
		var expr = String(a['when' + sec] || '').trim();

		if (!expr || preview) {
			return true;
		}
		try {
			return !!Scripting.evalTwineScript(expr);
		} catch (e) {
			console.error('СИГНАЛЫ: условие раздела ' + sec + ' мостика', e);
			return false;
		}
	}

	function bridgePoster(r) {
		var b = revealBlocks()[r.id];
		var img = b && b.items.filter(function (it) {
			return it.type === 'img' && it.file;
		})[0];

		return img ? img.file : '';
	}

	// Плитка: имя, щелчок; потёртости и яркость — свои у каждой (892).
	function bridgeTile(name, act) {
		var el = document.createElement('button');
		var label = document.createElement('span');

		el.type = 'button';
		el.className = 'sg-tile sg-bridge-tile';
		label.className = 'sg-tile-name';
		label.textContent = name;
		el.appendChild(label);
		el.style.setProperty('--sg-old', (0.78 + Math.random() * 0.22).toFixed(2));
		el.style.setProperty('--sg-worn', Math.round(Math.random() * 100) + '% ' + Math.round(Math.random() * 100) + '%');
		if (act) {
			el.addEventListener('click', act);
		} else {
			el.disabled = true;
			el.classList.add('sg-bridge-dim');
		}
		return el;
	}

	// Части мостика: файлы (<<sg-bridge>>), системы (<<sg-systems>>); кучи (<<sg-heaps>>) — внутри файлов. Ширина частей — по числу
	// плиток (06, 917). Перерисовка — только когда что-то изменилось: у плиток не сбиваются эффекты, у списка — прокрутка.
	function bridgeRender(box) {
		var files = box.sgBridge ? bridgeFiles(box) : null;
		var systems = box.sgSystems ? box.sgSystems.rows.map(systemState) : null;
		var rooms = box.sgRooms ? roomItems(box) : null;
		var stamp = JSON.stringify([files && files.stamp, systems, rooms && rooms.map(function (x) {
			return [x.name, x.st];
		})]);

		if (box.sgStamp === stamp) {
			return;
		}
		box.sgStamp = stamp;
		box.innerHTML = '';
		if (files) {
			bridgeDrawFiles(box, files);
		}
		if (systems) {
			systemsDraw(box, systems);
		}
		if (rooms) {
			roomsDraw(box, rooms);
		}
	}

	function bridgePart(box, cls, title) {
		var part = $('<div class="sg-bridge-part"></div>').addClass(cls).appendTo(box);

		if (title) {
			$('<div class="sg-bridge-head"></div>').text(title).appendTo(part);
		}
		return part;
	}

	function bridgeGrid(part, columns, count) {
		part[0].style.flexGrow = String(Math.max(1, count));
		return $('<div class="sg-bridge-tiles"></div>').css('gridTemplateColumns', 'repeat(' + Math.max(1, Math.round(Number(columns)) || 2) + ', minmax(0, 1fr))').appendTo(part);
	}

	function bridgeFiles(box) {
		var a = box.sgBridge;
		var heaps = (box.sgHeaps ? box.sgHeaps.rows : []).filter(heapHere);
		var own = {};

		heaps.concat(box.sgHeaps ? box.sgHeaps.rows : []).forEach(function (h) {
			own[String(h.block || '')] = true;
		});

		// файл кучи — в самой куче, отдельной строкой не показывается
		var records = bridgeRecords().filter(function (r) {
			return !own[r.id];
		});
		var shown = revealSecOrder.filter(function (sec) {
			return bridgeWhen(a, sec);
		});
		var sec = shown.indexOf(box.sgSec) === -1 ? 0 : box.sgSec;

		return {
			sec: sec,
			shown: shown,
			records: records,
			heaps: heaps,
			stamp: [sec, shown, records.map(function (r) {
				return [r.key, r.sec, r.show];
			}), heaps.map(function (h) {
				return [heapName(h), heapTile(h)];
			})]
		};
	}

	function bridgeDrawFiles(box, f) {
		var a = box.sgBridge;
		var names = revealNames();
		var sec = f.sec;
		var part = bridgePart(box, 'sg-bridge-files', sec ? names[sec - 1] : String(a.title === undefined ? 'ФАЙЛЫ' : a.title));
		var of = function (n) {
			return f.records.filter(function (r) {
				return r.sec === n;
			});
		};
		var heapsOf = function (n) {
			return f.heaps.filter(function (h) {
				return !heapTile(h) && heapSec(box) === n;
			});
		};
		var tiles = f.heaps.filter(heapTile);

		box.sgSec = sec;
		if (!sec) {
			var grid = bridgeGrid(part, a.columns, f.shown.length + tiles.length);

			f.shown.forEach(function (n) {
				var tile = bridgeTile(names[n - 1], of(n).length || heapsOf(n).length ? function () {
					box.sgSec = n;
					bridgeRender(box);
				} : null);

				tile.setAttribute('data-sec', String(n));
				grid.append(tile);
			});
			tiles.forEach(function (h) {
				var tile = bridgeTile(heapName(h), function () {
					heapOpen(h, box);
				});

				tile.classList.add('sg-bridge-heap');
				grid.append(tile);
			});
			return;
		}

		part[0].style.flexGrow = String(Math.max(1, f.shown.length + tiles.length));

		var list = $('<div class="sg-bridge-list"></div>').attr('data-sec', String(sec)).appendTo(part);
		var row = function (text, act, id) {
			return $('<button type="button" class="sg-bridge-file"></button>').text(text).attr('data-id', id).appendTo(list).on('click', act);
		};
		var files = bridgeSort(of(sec));
		var posters = sec === 3 ? files.filter(bridgePoster) : [];

		if (posters.length) {
			row(String(a.posters === undefined ? 'Все плакаты' : a.posters), function () {
				postersOpen(posters.map(bridgePoster), a);
			}, '');
		}
		heapsOf(sec).forEach(function (h) {
			row(heapName(h), function () {
				heapOpen(h, box);
			}, String(h.block || '')).addClass('sg-bridge-heap');
		});
		files.forEach(function (r) {
			revealArgsOf[r.key] = a;
			row(r.show, function () {
				revealOpen(r.key);
			}, r.id);
		});
		if (!list.children().length) {
			$('<div class="sg-published-empty"></div>').text(String(a.empty || 'ПУСТО')).appendTo(list);
		}
		$('<button type="button" class="sg-bridge-back"></button>')
			.text('◄ ' + String(a.back === undefined ? 'НАЗАД' : a.back))
			.appendTo(part)
			.on('click', function () {
				box.sgSec = 0;
				bridgeRender(box);
			});
	}

	/* ----- «Системы» плитками (Экспресс Т15, движок 44; 06, 890 (4), 892, 916, 917) ----- */

	// <<sg-systems title "СИСТЕМЫ" columns 2>><<sg-system "Название" var "$имя" goto "Экран" tasks "t1,t2" urgent "условие" blink "условие">>…<</sg-systems>>
	// сразу после <<sg-bridge>> — правая часть мостика, иначе — сам по себе. Значение переменной: пусто или 0 — не открыта (серая),
	// 1 — требует ремонта (красная), 2 и другое — работает. Работает, а в этой главе есть незакрытые задания с ней — жёлтая, иначе —
	// зелёная. Открыто задание — плитка медленно мигает; красная с верным urgent — мигает часто; у серой — белый шум. Верно условие
	// blink — медленно мигает любая (Конструктор-03).
	function systemTask(t) {
		var st = netState();
		var ch = revealChapter();
		var first = Math.max(1, parseInt(t.chapter, 10) || 1);
		var last = Math.max(first, parseInt(t.till, 10) || 0);
		var shut = function (v) {
			return v === true || !!(v && (v.st === 'done' || v.st === 'drop'));
		};
		var ids = codes().people.map(function (p) {
			return p.app;
		}).filter(function (id) {
			return id && (!(t.who || []).length || t.who.map(String).indexOf(id) !== -1);
		});
		var closed = t.mode === 'each' ? ids.length > 0 && ids.every(function (id) {
			return shut(st['task:' + t.id + '@' + id]);
		}) : shut(st['task:' + t.id]);

		if (first > ch || last < ch || closed) {
			return '';
		}

		// как SG.taskIsOpen приложения (В1; 06, 921): нужны все условия — событие или действие и все «после»; «не позже» (late) — и без
		// них; само задание и удалённые из списка «после» — не в счёт
		var known = dutyTasks().map(function (x) {
			return String(x.id);
		});
		var after = [].concat(t.after || []).every(function (id) {
			return String(id) === String(t.id) || known.indexOf(String(id)) === -1 || shut(st['task:' + id]) || Object.keys(st).some(function (k) {
				return k.indexOf('task:' + id + '@') === 0 && shut(st[k]);
			});
		});
		var opened = st['taskopen:' + t.id];

		return (opened && opened.late) || ((!t.open || opened) && after) ? 'open' : 'wait';
	}

	function systemState(row, i) {
		var value = row['var'] ? State.getVar(/^[$_]/.test(String(row['var'])) ? String(row['var']) : '$' + row['var']) : 2;
		var ids = String(row.tasks || '').split(',').map(function (x) {
			return x.trim();
		}).filter(Boolean);
		var kinds = dutyTasks().filter(function (t) {
			return ids.indexOf(String(t.id)) !== -1;
		}).map(systemTask);
		var urgent = false;
		// предпросмотр: по кругу все виды
		var state = preview ? ['ok', 'task', 'broken', 'closed'][i % 4] :
			value === undefined || value === null || value === '' || value === false || String(value) === '0' ? 'closed' :
			String(value) === '1' ? 'broken' :
			kinds.some(Boolean) ? 'task' : 'ok';

		var yes = function (expr) {
			try {
				return !!Scripting.evalTwineScript(String(expr));
			} catch (e) {
				console.error('СИГНАЛЫ: условие плитки «' + row.label + '»', e);
				return false;
			}
		};

		if (state === 'broken' && row.urgent && !preview) {
			urgent = yes(row.urgent);
		}
		return {name: String(row.label || ''), state: state, blink: urgent ? 'fast' : (state !== 'closed' && kinds.indexOf('open') !== -1) || (row.blink && !preview && yes(row.blink)) ? 'slow' : '', go: String(row['goto'] || '')};
	}

	function systemsDraw(box, systems) {
		var a = box.sgSystems.args;
		var part = bridgePart(box, 'sg-bridge-systems', String(a.title === undefined ? 'СИСТЕМЫ' : a.title));
		var grid = bridgeGrid(part, a.columns, systems.length);

		systems.forEach(function (x) {
			var tile = bridgeTile(x.name, x.state !== 'closed' && x.go ? function () {
				if (Story.has(x.go)) {
					Engine.play(x.go);
				}
			} : null);

			tile.classList.remove('sg-bridge-dim');
			tile.classList.add('sg-system', 'sg-system-' + x.state);
			if (x.blink) {
				tile.classList.add('sg-system-' + x.blink);
			}
			grid.append(tile);
		});
	}

	// Рядом с мостиком — его частью; нет мостика — сам по себе.
	function bridgeJoin(output) {
		var all = output.querySelectorAll ? output.querySelectorAll('.sg-bridge') : [];
		var box = all[all.length - 1];

		if (!box) {
			box = document.createElement('div');
			box.className = 'sg-bridge';
			bridgeLive.push(box);
			output.appendChild(box);
		}
		return box;
	}

	Macro.add('sg-systems', {
		tags: ['sg-system'],
		handler: function () {
			var box = bridgeJoin(this.output);

			revealListen();
			box.sgSystems = {
				args: blockArgs(this, [], ['title', 'columns'], []),
				rows: this.payload.slice(1).map(function (part) {
					return blockArgs({args: part.args}, ['label'], ['var', 'goto', 'tasks', 'urgent', 'blink'], []);
				})
			};
			bridgeRender(box);
		}
	});

	/* ----- Сцены (Экспресс Т22, движок 51; 06, 418, 527, 591, 863; app/05, П-158, П-159) ----- */

	// Порицание — ключ центра shame = {acc, name, role, photo, at}: снимок, роль, слово и отсчёт на весь экран, потом исчезает само; можно
	// повторить. Музыка сцены — ключ scene = {st, victim, at}: пока st = fall — играет с того места, где должна; дальше — затихает.
	var shameLayer = null;
	var sceneAudio = null;

	function shameClose() {
		if (shameLayer) {
			shameLayer.remove();
			shameLayer = null;
		}
	}

	function shameCheck(p, store) {
		var N = window.SgTermNet;
		var v = netState().shame;
		var left = v && N ? p.shameSec - (N.now() - (Number(v.at) || 0)) / 1000 : 0;

		if (preview || !p.shameOn || !N || !v || left <= 0 || left > p.shameSec + 5) {
			shameClose();
			return false;
		}
		if (!shameLayer) {
			var photo = /^data:image\//.test(String(v.photo || '')) ? String(v.photo) : '';

			shameLayer = $('<div class="sg-shame" role="alert"><div class="sg-shame-word"></div><img class="sg-shame-img" alt=""><div class="sg-shame-role"></div><div class="sg-shame-left"></div></div>').appendTo(document.body)[0];
			$(shameLayer).attr('data-at', String(v.at)).find('.sg-shame-word').text(p.shame);
			$(shameLayer).find('.sg-shame-role').text(String(v.role || v.name || ''));
			wordsFit(shameLayer);
			$(shameLayer).find('.sg-shame-img').attr('src', photo).prop('hidden', !photo);
		} else if (shameLayer.getAttribute('data-at') !== String(v.at)) {
			shameClose();
			return shameCheck(p, store);
		}
		$(shameLayer).find('.sg-shame-left').text(Math.ceil(left));
		if (store.shame !== v.at) {
			store.shame = v.at;
			signalPlay(p.shameSound, p.shameVolume);
			return true;
		}
		return false;
	}

	function sceneMusic(p) {
		var v = netState().scene;
		var N = window.SgTermNet;
		var on = !preview && !!p.sceneMusic && !!v && v.st === 'fall';

		if (!on) {
			if (sceneAudio && !sceneAudio.sgOff) {
				var old = sceneAudio;
				var from = old.volume;
				var start = Date.now();

				old.sgOff = setInterval(function () {
					var rest = 1 - (Date.now() - start) / 3000;

					if (rest <= 0) {
						clearInterval(old.sgOff);
						old.pause();
					} else {
						old.volume = from * rest;
					}
				}, 100);
				sceneAudio = null;
			}
			return;
		}
		if (!sceneAudio) {
			var at = Math.max(0, (N.now() - (Number(v.at) || 0)) / 1000);
			var audio = new Audio(p.sceneMusic);

			sceneAudio = audio;
			audio.volume = p.sceneVolume;
			// фон терминала молчит, пока идёт сцена
			musPause();
			audio.addEventListener('loadedmetadata', function () {
				if (at < audio.duration) {
					audio.currentTime = at;
				}
			});
			audio.play().catch(function () {});
		}
	}

	setup.signaly.sceneNow = function () {
		return {shame: !!shameLayer, music: sceneAudio ? {src: sceneAudio.src, paused: sceneAudio.paused, at: sceneAudio.currentTime} : null};
	};

	// <<sg-synth title "…" ask "…" yes "ДА" box "QR ящика" boxvar "$…" stock "$…" hand "личная" extra 5 text "… {x} {need} {now}" go "ПРОДОЛЖИТЬ"
	// back "НАЗАД" seconds 60 step 10 least 10 glitch "сбой" event "…" show "scene-info" exit "Экран" [always]>> — строка синтеза есть с события
	// show и до конца сцены. Подтвердили — хранилище (stock) переходит в синтез: нужно хранилище + всё на руках + extra, поэтому не
	// хватит никогда; полоса доходит до 90 % — сбой у всех телефонов и назад, каждый раз быстрее.
	function synthVar(name) {
		var n = String(name || '').replace(/^\$/, '');

		return n ? Math.max(0, Math.floor(Number(State.variables[n]) || 0)) : 0;
	}

	function synthShown(a) {
		var got = (State.variables.sgNet || {}).got || {};
		var v = netState().scene;

		return preview || !!a.always || (!!got['event|' + netNorm(a.show === undefined ? 'scene-info' : a.show) + '|'] && !(v && v.st !== 'fall'));
	}

	function synthDraw(box) {
		var a = box.sgSynth;
		var s = varObject('sgSynth');
		var shown = synthShown(a);
		var now = (s.x || 0) + synthVar(a.boxvar);
		var stamp = JSON.stringify([shown, s.st, s.tries, now, box.sgOpen]);

		if (box.sgStamp === stamp) {
			return;
		}
		box.sgStamp = stamp;
		box.innerHTML = '';
		if (!shown) {
			return;
		}

		var button = function (text, cls, act) {
			return $('<button type="button"></button>').addClass(cls).text(text).appendTo(box).on('click', act);
		};
		var word = function (key, def) {
			return String(a[key] === undefined ? def : a[key]);
		};
		var save = function () {
			saveVars();
			synthDraw(box);
		};

		if (!box.sgOpen && s.st !== 'load') {
			button(word('title', 'Синтез'), 'sg-bridge-file sg-synth-line', function () {
				box.sgOpen = true;
				synthDraw(box);
			});
			return;
		}
		if (!s.st) {
			$('<div class="sg-finale-ask"></div>').text(word('ask', 'Запустить синтез?')).appendTo(box);
			// вариантов два, и оба — «да»
			[1, 2].forEach(function () {
				button(word('yes', 'ДА'), 'sg-bridge-file sg-synth-yes', function () {
					var hand = String(a.hand || '').replace(/^\$/, '');
					var st = netState();
					var y = 0;

					if (preview) {
						return;
					}
					Object.keys(st).forEach(function (k) {
						if (hand && k.indexOf('var:' + hand + '@') === 0) {
							y += Math.max(0, Math.floor(Number(st[k]) || 0));
						}
					});
					s.x = synthVar(a.stock);
					s.need = s.x + y + (a.extra === undefined ? 5 : Math.max(0, Number(a.extra) || 0));
					s.st = 'add';
					s.tries = 0;
					if (a.stock) {
						State.variables[String(a.stock).replace(/^\$/, '')] = 0;
					}
					save();
				});
			});
			return;
		}
		if (s.st === 'load') {
			var bar = $('<div class="sg-synth-bar"><div></div></div>').appendTo(box);

			bar.find('div').css('width', Math.min(90, s.pct || 0) + '%');
			return;
		}

		var text = word('text', 'Извлечено: {x}. Недостаточно для запуска. Требуется: {need}. Добавьте и продолжите. Сейчас: {now}.');

		// движок 59: слева — текст и кнопки, справа — QR: блок помещается на экран целиком
		var row = $('<div class="sg-synth-row"></div>').appendTo(box);
		var side = $('<div class="sg-synth-side"></div>').appendTo(row);

		$('<div class="sg-synth-text"></div>').html(revMarkup(text.replace(/\{x\}/g, s.x).replace(/\{need\}/g, s.need).replace(/\{now\}/g, now).replace(/\\n/g, '\n'))).appendTo(side);
		if (a.box) {
			$('<div class="sg-synth-qr"></div>').html(qrSvg(String(a.box))).appendTo(row);
		}
		button(word('go', 'ПРОДОЛЖИТЬ'), 'sg-synth-go', function () {
			var least = a.least === undefined ? 10 : Math.max(1, Number(a.least) || 1);

			s.sec = Math.max(least, (a.seconds === undefined ? 60 : Number(a.seconds) || 60) - (a.step === undefined ? 10 : Number(a.step) || 0) * (s.tries || 0));
			s.st = 'load';
			s.at = Date.now();
			s.pct = 0;
			save();
		}).appendTo(side);
		button(word('back', 'НАЗАД'), 'sg-synth-back', function () {
			box.sgOpen = false;
			if (a.exit && Story.has(String(a.exit))) {
				Engine.play(String(a.exit));
			} else {
				synthDraw(box);
			}
		}).appendTo(side);
	}

	var synthBoxes = [];

	function synthTick() {
		synthBoxes = synthBoxes.filter(function (box) {
			return document.body.contains(box);
		});
		synthBoxes.forEach(function (box) {
			var a = box.sgSynth;
			var s = varObject('sgSynth');

			if (!preview && s.st === 'load') {
				s.pct = Math.min(90, (100 * (Date.now() - s.at)) / 1000 / s.sec);
				$(box).find('.sg-synth-bar div').css('width', s.pct + '%');
				if (s.pct >= 90) {
					var N = window.SgTermNet;

					s.st = 'add';
					s.tries = (s.tries || 0) + 1;
					box.sgOpen = true;
					if (N && a.glitch) {
						N.glitch(String(a.glitch), []);
					}
					if (N && a.event) {
						N.event(String(a.event));
					}
					saveVars();
				}
			}
			synthDraw(box);
		});
	}

	Macro.add('sg-synth', {
		handler: function () {
			var box = document.createElement('div');

			box.className = 'sg-synth';
			box.sgSynth = blockArgs(
				this,
				[],
				['title', 'ask', 'yes', 'box', 'boxvar', 'stock', 'hand', 'extra', 'text', 'go', 'back', 'seconds', 'step', 'least', 'glitch', 'event', 'show', 'exit'],
				['always']
			);
			box.sgOpen = preview;
			synthBoxes.push(box);
			this.output.appendChild(box);
			synthDraw(box);
		}
	});
	setInterval(synthTick, 250);
	setup.signaly.synthTick = synthTick;
	engineStyle.textContent +=
		'.sg-shame { align-items: center; background: #1a0000; color: #ff3322; display: flex; flex-direction: column; gap: 2.5vh; inset: 0; justify-content: center; position: fixed; text-align: center; z-index: 2147482500; }\n' +
		'.sg-shame-word { font-size: 14vh; font-weight: bold; letter-spacing: 0.1em; line-height: 1; }\n' +
		'.sg-shame-img { border: 0.6vh solid currentColor; filter: grayscale(1) contrast(1.2); max-height: 52vh; max-width: calc(var(--sg-in-w) - 40px); object-fit: contain; }\n' +
		'.sg-shame > * { box-sizing: border-box; max-width: calc(var(--sg-in-w) - 40px); }\n' +
		'.sg-shame-img[hidden] { display: none; }\n' +
		'.sg-shame-role { font-size: 5vh; }\n' +
		'.sg-shame-left { font-size: 4vh; opacity: 0.7; }\n' +
		'.sg-synth { display: flex; flex-direction: column; gap: 0.7em; }\n' +
		'.sg-synth-bar { border: 2px solid currentColor; height: 2em; }\n' +
		'.sg-synth-bar div { background: currentColor; height: 100%; transition: width 0.25s linear; }\n' +
		'.sg-synth-row { align-items: flex-start; display: flex; gap: 1.2em; }\n' +
		'.sg-synth-side { display: flex; flex: 1 1 0; flex-direction: column; gap: 0.7em; min-width: 0; overflow-wrap: anywhere; }\n' +
		'.sg-synth-qr { flex: 0 1 32vh; min-width: 8em; }\n' +
		'.sg-synth-qr svg { display: block; height: auto; width: 100%; }\n' +
		'button.sg-synth-go, button.sg-synth-back { align-self: flex-start; }\n';

	/* ----- Объявления (Экспресс Т23, движок 52; 06, 192, 249, 367, 372, 550, 629, 884; app/05, П-161) ----- */

	// Экран с тегом sg-announce: <<sg-announce "Имя" event "событие" chapter 2 minutes 10 when "условие" delay 10 text "…" audio "…" volume 100
	// view big|line|none seconds 8 music over|pause silence 10 done "событие" speech "id речи приложения" timer 180 timerat 60 timertext "…"
	// timerend "…" timerevent "…" timergoto "Экран" manual>>. По одному, один раз за игру; <<sg-say "Имя">> — запустить самому. Терминал
	// выключился посреди — договорённое не повторяет, таймер идёт дальше. Начать можно, только когда экран свободен.
	var sayTable = null;
	var sayNow = null;
	var sayLayer = null;
	var sayTimerLayer = null;
	var sayPieces = {};

	function sayList() {
		if (!sayTable) {
			sayTable = [];
			Story.filter(function (p) {
				return p.tags.indexOf('sg-announce') !== -1;
			}).forEach(function (p) {
				sayCollect = sayTable;
				try {
					$(document.createDocumentFragment()).wiki(p.processText());
				} finally {
					sayCollect = null;
				}
			});
		}
		return sayTable;
	}

	var sayCollect = null;

	Macro.add('sg-announce', {
		handler: function () {
			if (sayCollect) {
				sayCollect.push(
					blockArgs(
						this,
						['name'],
						['event', 'chapter', 'minutes', 'when', 'delay', 'text', 'audio', 'volume', 'view', 'seconds', 'music', 'silence', 'done', 'speech', 'timer', 'timerat', 'timertext', 'timerend', 'timerevent', 'timergoto'],
						['manual', 'important']
					)
				);
			}
		}
	});

	// Экспресс Т28 (движок 62; 06, 692, 801): <<sg-announce-gap 10>> — короткие с голосом не чаще раза в 10 минут (0 — без счёта); нет — 10.
	var sayGap = 10;

	Macro.add('sg-announce-gap', {
		handler: function () {
			if (sayCollect) {
				sayGap = Math.max(0, Number(this.args[0]) || 0);
			}
		}
	});

	// Короткое с голосом: запись поверх музыки. Важное, длинное (музыка затихает) и с таймером — вне счёта: и не ждут, и не считаются.
	function sayShort(a) {
		return !!a.audio && !a.important && a.music !== 'pause' && !a.timer;
	}

	// Пора ли: событие пришло; глава началась minutes минут назад; условие верно.
	function sayReady(a, store) {
		var st = netState();

		if (a.manual) {
			return false;
		}
		if (a.event) {
			var got = ((State.variables.sgNet || {}).got || {})['event|' + netNorm(a.event) + '|'] || 0;

			return got > 0;
		}
		if (a.chapter) {
			var ch = Math.round(Number(a.chapter)) || 1;
			var now = revealChapter();
			var at = st.chapter && Number(st.chapter.n) === ch ? Date.now() - (window.SgTermNet ? window.SgTermNet.now() : Date.now()) + Number(st.chapter.at) : 0;

			if (now !== ch) {
				return false;
			}
			if (!at) {
				// первая глава, пока её не отметил центр, — с первого взгляда терминала
				store.seen = store.seen || {};
				at = store.seen[ch] || (store.seen[ch] = Date.now());
			}
			return Date.now() - at >= (Number(a.minutes) || 0) * 60000;
		}
		if (a.when) {
			try {
				return !!Scripting.evalTwineScript(String(a.when));
			} catch (e) {
				if (!a.failed) {
					a.failed = true;
					console.error('СИГНАЛЫ: условие объявления «' + a.name + '»', e);
				}
			}
		}
		return false;
	}

	function sayBusy() {
		return !!sayNow || Dialog.isOpen() || !!thanksLayer || !!dayLayer || !!shameLayer || !!document.querySelector('.sg-qr-show, .sg-rec-overlay');
	}

	/* Полоса объявления (движок 59) — по рамке терминала, а не окна, и не поверх кнопок. Рамка на это время становится ниже,
	   полоса — под ней: ничего не закрыто, остальное прокручивается. Кнопка при этом ушла бы за край (или закреплена внизу) —
	   рамка прежняя, полоса — в ближайшем снизу промежутке без кнопок; промежутка нет — всё-таки под рамкой. */
	var sayKeepOff = 'a, a img, button, button img, input, select, textarea, summary, label, [role="button"], canvas, video, iframe, svg[shape-rendering="crispEdges"], #sg-ticker';
	var sayDocked = null;

	function sayFrame() {
		var r = document.getElementById('passages').getBoundingClientRect();
		var top = Math.max(0, r.top);
		var left = Math.max(0, r.left);

		return {left: left, top: top, right: Math.min(window.innerWidth, r.right), bottom: Math.min(window.innerHeight, r.bottom)};
	}

	// Видимые кнопки, поля, игры и QR экрана: место на экране после обрезки прокруткой.
	function sayRects() {
		return Array.prototype.map.call(document.querySelectorAll('#passages ' + sayKeepOff.split(', ').join(', #passages ')), function (el) {
			var r = el.getBoundingClientRect();
			var out = {el: el, left: r.left, top: r.top, right: r.right, bottom: r.bottom};
			var look = getComputedStyle(el);

			if (!r.width || !r.height || look.visibility === 'hidden' || look.pointerEvents === 'none') {
				return null;
			}
			for (var p = el; p && p !== document.body; p = p.parentElement) {
				look = getComputedStyle(p);
				if (p !== el && look.overflow !== 'visible') {
					var c = p.getBoundingClientRect();

					out.left = Math.max(out.left, c.left);
					out.top = Math.max(out.top, c.top);
					out.right = Math.min(out.right, c.right);
					out.bottom = Math.min(out.bottom, c.bottom);
				}
				if (look.position === 'fixed') {
					break;
				}
			}
			out.top = Math.max(0, out.top);
			out.bottom = Math.min(window.innerHeight, out.bottom);
			return out.right - out.left > 1 && out.bottom - out.top > 1 ? out : null;
		}).filter(Boolean);
	}

	function sayOver(rects, f, top, h) {
		return rects.reduce(function (sum, r) {
			return sum + Math.max(0, Math.min(r.right, f.right) - Math.max(r.left, f.left)) * Math.max(0, Math.min(r.bottom, top + h) - Math.max(r.top, top));
		}, 0);
	}

	function sayUndock() {
		var el = document.getElementById('passages');

		if (sayDocked && el) {
			el.style.height = sayDocked.height;
			el.style.marginBottom = sayDocked.margin;
		}
		sayDocked = null;
	}

	function sayPlace() {
		var el = document.getElementById('passages');

		if (!sayLayer || !el || !sayLayer.classList.contains('sg-say-line')) {
			return;
		}

		var was = sayDocked;
		var scroll = el.scrollTop;

		sayUndock();

		var f = sayFrame();

		sayLayer.style.left = f.left + 'px';
		sayLayer.style.width = f.right - f.left + 'px';

		var h = Math.ceil(sayLayer.getBoundingClientRect().height);
		var full = el.getBoundingClientRect();
		// рамка выше окна — низ, который за краем, тоже убрать
		var cut = h + Math.max(0, full.bottom - f.bottom);
		var before = sayRects();
		var low = !was && el.scrollTop > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
		var dock = function () {
			sayDocked = {height: el.style.height, margin: el.style.marginBottom};
			el.style.marginBottom = (parseFloat(getComputedStyle(el).marginBottom) || 0) + cut + 'px';
			el.style.height = full.height - cut + 'px';
			el.scrollTop = low ? el.scrollHeight : scroll;
		};
		var set = function (top) {
			sayLayer.style.top = top + 'px';
			placeEffects();
		};
		var end = f.bottom - h;

		dock();

		var after = sayRects();
		var lost = sayOver(after, f, end, h) > 0 || before.some(function (b) {
			var now = after.filter(function (x) {
				return x.el === b.el;
			})[0];

			return !now || now.bottom - now.top < b.bottom - b.top - 2;
		});

		if (!lost) {
			set(end);
			return;
		}
		sayUndock();
		el.scrollTop = scroll;

		var best = {top: end, over: sayOver(before, f, end, h)};

		for (var y = end; y >= f.top && best.over > 0; y -= 4) {
			var over = sayOver(before, f, y, h);

			if (over < best.over) {
				best = {top: y, over: over};
			}
		}
		if (best.over > 0) {
			dock();
			if (sayOver(sayRects(), f, end, h) <= best.over) {
				best.top = end;
			} else {
				sayUndock();
				el.scrollTop = scroll;
			}
		}
		set(best.top);
	}

	// Экран прокрутили или перерисовали — полоса снова не на кнопках.
	function sayCheckPlace() {
		var f;

		if (sayLayer && sayLayer.classList.contains('sg-say-line')) {
			f = sayLayer.getBoundingClientRect();
			if (sayOver(sayRects(), f, f.top, f.height) > 0) {
				sayPlace();
			}
		}
	}

	function sayHide() {
		if (sayLayer) {
			sayLayer.remove();
			sayLayer = null;
		}
		if (sayDocked) {
			sayUndock();
			placeEffects();
		}
	}

	$(document).on(':passagedisplay', function () {
		if (topDock) {
			topPlace();
		} else {
			sayPlace();
		}
	});
	window.addEventListener('resize', function () {
		if (topDock) {
			topPlace();
		} else {
			sayPlace();
		}
		sayFit();
	});

	function sayShow(a, mute) {
		var view = mute ? 'line' : String(a.view || 'big');

		sayHide();
		if (view === 'none' || !a.text) {
			return;
		}
		sayLayer = $('<div class="sg-say" role="status"><div class="sg-say-text"></div></div>').addClass('sg-say-' + (view === 'line' ? 'line' : 'big')).appendTo(document.body)[0];
		$(sayLayer).attr('data-name', String(a.name)).find('.sg-say-text').html(revMarkup(String(a.text).replace(/\\n/g, '\n')));
		sayPlace();
		sayFit();
	}

	// Объявление на весь экран — крупно, но не крупнее, чем помещается в окно терминала (движок 64).
	function sayFit() {
		var e = sayLayer && sayLayer.classList.contains('sg-say-big') && sayLayer.querySelector('.sg-say-text');
		var root = document.getElementById('passages');
		var most = Math.min(window.innerHeight, root && parseFloat(getComputedStyle(root).getPropertyValue('--sg-win-height')) || 1050) * 0.94;

		if (e) {
			for (var size = 6; size > 2.4 && (e.scrollHeight > most || e.scrollWidth > e.clientWidth + 1); size -= 0.1) {
				e.style.fontSize = (size - 0.1).toFixed(1) + 'vh';
			}
		}
	}

	// Крупные надписи во весь экран (глава, «Благодарность», порицание): самое длинное слово помещается в окно целиком, а не рвётся.
	function wordsFit(layer) {
		Array.prototype.forEach.call(layer.children, function (e) {
			var size = parseFloat(getComputedStyle(e).fontSize) || 0;

			for (var least = size * 0.35; size > least && e.textContent && e.scrollWidth > e.clientWidth + 1; size -= 2) {
				e.style.fontSize = size - 2 + 'px';
			}
		});
	}

	/* Полосы над экраном: отсчёт и голосование за музыку (движок 64; автор, 25.12.2026, Т88-7 а). Они — верх окна терминала, экран на это
	   время ниже на их высоту: ничего не закрыто, всё — в пределах того же окна; что не поместилось — прокручивается (на это время у html класс sg-top-on). */
	var topBars = {};
	var topDock = null;

	function topPlace() {
		var el = document.getElementById('passages');

		if (!el) {
			return;
		}

		var said = !!sayDocked;
		var scroll = el.scrollTop;

		sayUndock();
		if (topDock) {
			el.style.height = topDock.height;
			el.style.marginTop = topDock.margin;
			topDock = null;
		}

		var f = sayFrame();
		var full = el.getBoundingClientRect();
		var y = f.top;

		['alarm', 'count', 'timer', 'vote'].forEach(function (k) {
			var bar = topBars[k];

			if (!bar) {
				return;
			}
			bar.style.left = f.left + 'px';
			bar.style.width = f.right - f.left + 'px';
			bar.style.top = y + 'px';
			y += Math.ceil(bar.getBoundingClientRect().height);
		});

		var h = y - f.top;

		if (h > 0) {
			topDock = {height: el.style.height, margin: el.style.marginTop};
			el.style.marginTop = (parseFloat(getComputedStyle(el).marginTop) || 0) + h + 'px';
			el.style.height = full.height - h + 'px';
			document.documentElement.style.setProperty('--sg-top-shift', h + 'px');
		} else {
			document.documentElement.style.removeProperty('--sg-top-shift');
		}
		$(document.documentElement).toggleClass('sg-top-on', h > 0);
		el.scrollTop = scroll;
		if (said || sayLayer) {
			sayPlace();
		}
		placeEffects();
		if (radioItems) {
			radioDrawAll();   // радио берёт размер по окну — сразу, а не со своим тиком
		}
	}

	function topBar(name, el) {
		if (topBars[name] === el || (!topBars[name] && !el)) {
			return;
		}
		if (el) {
			topBars[name] = el;
		} else {
			delete topBars[name];
		}
		topPlace();
	}

	function sayEvent(name) {
		if (name && window.SgTermNet) {
			window.SgTermNet.event(String(name));
		}
	}

	function sayStart(a) {
		var store = varObject('sgSay');
		var N = window.SgTermNet;
		var short = sayShort(a);
		// голос был недавно — это объявление строкой, без голоса
		var mute = short && sayGap > 0 && store.voice > 0 && Date.now() >= store.voice && Date.now() - store.voice < sayGap * 60000;
		var run = {a: a, at: Date.now(), mute: mute};
		var over = function () {
			if (run.over) {
				return;
			}
			run.over = Date.now();
			sayHide();
			sayEvent(a.done);
			// 884: после длинного — 10 секунд тишины, потом музыка с того же места
			setTimeout(function () {
				if (run.music) {
					musPlay(run.music, 3);
				}
				if (sayNow === run) {
					sayNow = null;
				}
			}, a.music === 'pause' ? (a.silence === undefined ? 10 : Math.max(0, Number(a.silence) || 0)) * 1000 : 0);
		};

		sayNow = run;
		store.done = store.done || {};
		store.done[a.name] = Date.now();
		if (short && !mute) {
			store.voice = Date.now();
		}
		if (a.timer) {
			store.timer = {name: a.name, from: Date.now() + (Number(a.timerat) || 0) * 1000, sec: Math.max(5, Number(a.timer) || 180)};
		}
		if (N && a.speech) {
			sayPieces = {};
			run.speech = a.speech;
			N.set('speech', {id: String(a.speech), at: N.now()});
		}
		saveVars();
		assistSay(a.text);
		sayShow(a, mute);
		if (a.music === 'pause' && musState().playing && musState().cur) {
			// терминал перезапустили — музыку, как всегда после сбоя, включает мастер
			run.music = musState().cur;
			musFadeOut(5);
		}
		if (mute) {
			setTimeout(over, a.text ? Math.max(1, Number(a.seconds) || 8) * 1000 : 0);
		} else if (a.audio) {
			var audio = speakHold(new Audio(String(a.audio)));

			// Конструктор-04: записи нет — текст держится столько, сколько его читать (не меньше 4 с)
			var lost = function () {
				var text = document.querySelector('.sg-say');

				if (!run.lost) {
					run.lost = true;
					setTimeout(over, text ? 300 + Math.max(4000, text.textContent.length * 65) : 0);
				}
			};

			run.audio = audio;
			audio.volume = a.volume === undefined ? 1 : Math.max(0, Math.min(1, Number(a.volume) / 100));
			audio.addEventListener('ended', over);
			audio.addEventListener('error', lost);
			// длинное — когда музыка стихла
			setTimeout(function () {
				audio.play().catch(function (e) {
					if (audio.error || (e && e.name === 'NotSupportedError')) {
						lost();
					} else {
						over();
					}
				});
			}, run.music ? 5000 : 0);
		} else if (a.speech) {
			saySpeech(a, over);
		} else {
			setTimeout(over, Math.max(1, Number(a.seconds) || 8) * 1000);
		}
		return run;
	}

	// 367 (5): речь идёт с телефонов кусками; какой кусок не прозвучал — терминал в конце тихо договаривает сам.
	function saySpeech(a, over) {
		var speech = null;

		Story.filter(function (p) {
			return p.tags.indexOf('app-settings') !== -1;
		}).forEach(function (p) {
			var re = /<<app-speech>>(.*?)<<\/app-speech>>/g;
			var m;

			while ((m = re.exec(p.text))) {
				try {
					var x = JSON.parse(m[1]);

					if (String(x.id) === String(a.speech)) {
						speech = x;
					}
				} catch (e) {
					/* нет */
				}
			}
		});

		var files = (speech && speech.files) || [];
		var sec = (speech && Number(speech.sec)) || 5;
		var spread = speech && speech.spread !== undefined ? Number(speech.spread) || 0 : 2;
		var next = function (i) {
			while (i < files.length && sayPieces[i]) {
				i++;
			}
			if (i >= files.length) {
				over();
				return;
			}

			var piece = speakHold(new Audio('media/app/' + files[i]));
			var go = function () {
				if (!piece.sgDone) {
					piece.sgDone = true;
					next(i + 1);
				}
			};

			piece.volume = 0.4;
			piece.addEventListener('ended', go);
			piece.addEventListener('error', go);
			piece.play().catch(go);
		};

		setTimeout(function () {
			next(0);
		}, 2000 + files.length * (sec + spread) * 1000 + 1500);
	}

	function sayTimer() {
		var store = varObject('sgSay');
		var v = store.timer;
		var a = v && sayList().filter(function (x) {
			return x.name === v.name;
		})[0];

		if (!v || !a) {
			if (sayTimerLayer) {
				sayTimerLayer.remove();
				sayTimerLayer = null;
				topBar('timer', null);
			}
			return;
		}

		var left = v.from + v.sec * 1000 - Date.now();
		var N = window.SgTermNet;

		if (Date.now() < v.from) {
			return;
		}
		if (left > 0) {
			if (!sayTimerLayer) {
				sayTimerLayer = $('<div class="sg-say-timer" role="timer"><div class="sg-say-timer-text"></div><div class="sg-say-timer-num"></div></div>').appendTo(document.body)[0];
				$(sayTimerLayer).find('.sg-say-timer-text').text(String(a.timertext || ''));
			}
			if (!v.told && N) {
				// 885: на телефонах — строкой вверху
				v.told = 1;
				N.set('countdown', {on: true, title: String(a.timertext || ''), until: N.now() + left, at: N.now(), line: true});
				saveVars();
			}

			var s = Math.ceil(left / 1000);

			$(sayTimerLayer).find('.sg-say-timer-num').text(Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2));
			topBar('timer', sayTimerLayer);
			return;
		}
		if (!v.end) {
			v.end = Date.now();
			saveVars();
			if (N) {
				N.set('countdown', {on: false});
			}
			sayEvent(a.timerevent);
			if (sayTimerLayer) {
				topBar('timer', null);
				sayTimerLayer.style.top = '';
				sayTimerLayer.style.left = '';
				sayTimerLayer.style.width = '';
				$(sayTimerLayer).addClass('sg-say-timer-end').find('.sg-say-timer-num').text('0:00');
				$(sayTimerLayer).find('.sg-say-timer-text').text(String(a.timerend || a.timertext || ''));
			}
		}
		// итог таймера висит 6 секунд, потом — экран
		if (Date.now() - v.end >= 6000 || !sayTimerLayer) {
			delete store.timer;
			saveVars();
			if (sayTimerLayer) {
				sayTimerLayer.remove();
				sayTimerLayer = null;
				topBar('timer', null);
			}
			if (a.timergoto && Story.has(String(a.timergoto))) {
				Engine.play(String(a.timergoto));
			}
		}
	}

	/* С3-7 (движок 71): общая авария и обратный отсчёт с пульта мастера (или из правила) — у телефонов на экране, у «Света» на ленте,
	   а на терминале их не было видно. Теперь — полоса над экраном: ничего не закрывает, экран ниже на её высоту. Отсчёт самого
	   терминала (line) идёт своей полосой; авария одному телефону (alarm@…) — не сюда. */
	var wallBars = {alarm: null, count: null};

	function wallBar(kind, text, num) {
		var el = wallBars[kind];

		if (!text && !num) {
			if (el) {
				el.remove();
				wallBars[kind] = null;
				topBar(kind, null);
			}
			return;
		}
		if (!el) {
			el = wallBars[kind] = $('<div class="sg-wall-bar"><span class="sg-wall-text"></span><span class="sg-wall-num"></span></div>').addClass('sg-wall-' + kind).attr('role', kind === 'alarm' ? 'alert' : 'timer').appendTo(document.body)[0];
		}

		var was = el.firstChild.textContent;

		$(el).find('.sg-wall-text').text(text);
		$(el).find('.sg-wall-num').text(num);
		if (topBars[kind] === el && was !== text) {
			topPlace();
		}
		topBar(kind, el);
	}

	function wallTick() {
		if (preview || !started || restoring || !State.passage) {
			return;
		}

		var st = netState();
		var N = window.SgTermNet;
		var a = st.alarm;
		var c = st.countdown;
		var left = c && c.on === true && !c.line && N ? Math.ceil((Number(c.until) - N.now()) / 1000) : 0;

		wallBar('alarm', a && a.on === true ? String(a.title || 'АВАРИЙНЫЙ РЕЖИМ') + (a.text ? '. ' + a.text : '') : '', '');
		wallBar('count', left > 0 ? String(c.title || '') : '', left > 0 ? Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2) : '');
	}
	setInterval(wallTick, 500);

	function sayTick() {
		if (preview || !started || restoring || !State.passage || (Engine.isIdle && !Engine.isIdle()) || !sayList().length) {
			return;
		}

		var store = varObject('sgSay');
		var due = store.due || (store.due = {});
		var changed = false;

		store.done = store.done || {};
		sayCheckPlace();
		sayList().forEach(function (a) {
			if (!store.done[a.name] && !due[a.name] && sayReady(a, store)) {
				due[a.name] = Date.now() + (Number(a.delay) || 0) * 60000;
				changed = true;
			}
		});
		sayTimer();
		if (!sayBusy()) {
			var next = sayList().filter(function (a) {
				return !store.done[a.name] && due[a.name] && due[a.name] <= Date.now();
			}).sort(function (x, y) {
				return due[x.name] - due[y.name];
			})[0];

			if (next && !assistHolds(next)) {
				assistWait = 0;
				sayStart(next);
				changed = false;
			}
		}
		if (changed) {
			saveVars();
		}
	}

	Macro.add('sg-say', {
		handler: function () {
			var name = String(this.args[0] || '');
			var a = sayList().filter(function (x) {
				return x.name === name;
			})[0];

			if (!a) {
				return this.error('<<sg-say>> — нет объявления «' + name + '»');
			}
			if (preview) {
				return;
			}

			// по команде — сразу в очередь, и второй раз тоже
			var store = varObject('sgSay');

			store.done = store.done || {};
			store.due = store.due || {};
			delete store.done[name];
			store.due[name] = Date.now();
			saveVars();
		}
	});
	if (window.SgTermNet) {
		window.SgTermNet.listen(function (type, o) {
			if (type === 'msg' && o && o.kind === 'event' && o.body && o.body.name === 'speech-piece') {
				sayPieces[Number(o.body.i)] = true;
			}
		});
	}
	setInterval(sayTick, 500);
	setInterval(assistDuck, 300);
	setup.signaly.sayTick = sayTick;
	setup.signaly.sayNow = function () {
		return sayNow ? {name: sayNow.a.name, over: !!sayNow.over, music: sayNow.music || '', mute: !!sayNow.mute, playing: !!sayNow.audio && !sayNow.audio.paused} : null;
	};
	engineStyle.textContent +=
		'.sg-say { pointer-events: none; position: fixed; text-align: center; z-index: 2147481000; }\n' +
		'.sg-say-big { align-items: center; background: rgba(0, 0, 0, 0.88); display: flex; inset: 0; justify-content: center; }\n' +
		'.sg-say-big .sg-say-text { box-sizing: border-box; font-size: 6vh; font-weight: bold; padding: 0 1em; width: var(--sg-in-w); line-height: 1.35; text-shadow: 0 0 2vh currentColor; }\n' +
		'.sg-say-line { background: rgba(0, 0, 0, 0.9); border: 2px solid currentColor; box-sizing: border-box; padding: 0.6em 1em; }\n' +
		'.sg-say-line .sg-say-text { font-size: 1.1em; line-height: 1.3; overflow-wrap: anywhere; }\n' +
		'.sg-wall-bar { align-items: center; background: #140000; border: 3px solid #ff2211; box-sizing: border-box; color: #ff2211; display: flex; font-size: 3vh; font-weight: bold; gap: 0 1em; justify-content: center; letter-spacing: 0.06em; line-height: 1.25; padding: 0.35em 1em; pointer-events: none; position: fixed; text-align: center; z-index: 2147480900; }\n' +
		'.sg-wall-text { overflow-wrap: anywhere; }\n' +
		'.sg-wall-num { flex: none; font-size: 6vh; font-variant-numeric: tabular-nums; line-height: 1; }\n' +
		'.sg-wall-alarm { animation: sg-wall-beat 2s ease-in-out infinite; }\n' +
		'@keyframes sg-wall-beat { 50% { background: #4a0000; } }\n' +
		'.sg-say-timer { align-items: center; background: #140000; border: 3px solid #ff2211; box-sizing: border-box; color: #ff2211; display: flex; gap: 0 1em; justify-content: space-evenly; left: 0; padding: 1vh 0.8em; pointer-events: none; position: fixed; right: 0; text-align: center; top: 0; z-index: 2147481500; }\n' +
		'.sg-say-timer-text { flex: 0 1 auto; font-size: 3.5vh; letter-spacing: 0.08em; line-height: 1.25; min-width: 0; }\n' +
		'.sg-say-timer-num { flex: none; font-size: 16vh; font-variant-numeric: tabular-nums; font-weight: bold; line-height: 1; text-shadow: 0 0 3vh currentColor; }\n' +
		'.sg-say-timer-end { border: none; bottom: 0; flex-direction: column; justify-content: center; }\n' +
		'.sg-say-timer-end > * { box-sizing: border-box; max-width: var(--sg-in-w); padding: 0 0.3em; }\n' +
		'.sg-say-timer-end .sg-say-timer-text { font-size: 9vh; font-weight: bold; }\n';

	/* ----- Отсеки (Экспресс Т18, движок 48; 06, 411, 874, 886, 529) ----- */

	// Список — из пакета приложения (строки <<app-room>> экрана с тегом app-settings). Статус — как у телефонов: ключ центра room:<id> =
	// {st, at, ch} или из пакета; статус «с начала главы» важнее заданного в прошлой главе.
	var roomTable = null;
	var roomRanks = ['unknown', 'locked', 'open', 'better', 'truth'];

	function roomList() {
		if (!roomTable) {
			roomTable = [];
			Story.filter(function (p) {
				return p.tags.indexOf('app-settings') !== -1;
			}).forEach(function (p) {
				var re = /<<app-room>>(.*?)<<\/app-room>>/g;
				var m;

				while ((m = re.exec(p.text))) {
					try {
						roomTable.push(JSON.parse(m[1]));
					} catch (e) {
						/* нет */
					}
				}
			});
		}
		return roomTable;
	}

	function roomFind(id) {
		var name = netNorm(id);

		return roomList().filter(function (r) {
			return String(r.id) === String(id) || netNorm(r.name) === name;
		})[0] || null;
	}

	function roomRankOf(st) {
		var i = roomRanks.indexOf(String(st));

		return i < 0 ? 2 : i;
	}

	function roomStatus(r) {
		var st = netState();
		var ch = revealChapter();
		var v = st['room:' + r.id];
		var at = v ? Number(v.ch) || (st.chapter && Number(v.at) >= Number(st.chapter.at) ? Number(st.chapter.n) : 1) : 0;
		var by = r.byCh || {};
		var best = 0;

		Object.keys(by).forEach(function (k) {
			if (by[k] && Number(k) > at && Number(k) > best && Number(k) <= ch) {
				best = Number(k);
			}
		});
		return String(best ? by[best] : (v && v.st) || r.status || 'open');
	}

	// <<sg-net room "id" open>>: телефонам — новый статус; открылся впервые — уведомление всем, как из приложения.
	function roomSet(id, st) {
		var N = window.SgTermNet;
		var r = roomFind(id);

		if (!r) {
			console.warn('СИГНАЛЫ: <<sg-net room>> — нет отсека', id);
			return;
		}

		var was = roomRankOf(roomStatus(r));
		var next = roomRanks.indexOf(String(st)) === -1 ? 'open' : String(st);

		if (N && !preview) {
			N.set('room:' + r.id, {st: next, at: N.now(), ch: revealChapter()});
			if (was < 2 && roomRankOf(next) >= 2) {
				N.notify(dayText('roomOpen', 'ОТКРЫТ ОТСЕК'), String(r.name || ''));
			}
		}
	}

	function roomCode(r, row, seconds) {
		return r.code && !row.noqr && (!r.owner || row.qr) ? function () {
			qrShow(String(r.code), String(r.name || ''), seconds);
		} : null;
	}

	function roomOpen(box, x) {
		var a = box.sgRooms.args;
		var row = x.row;

		if (x.rank < 2) {
			signalPlay(a.locksound ? String(a.locksound) : '', a.volume === undefined ? 100 : Number(a.volume));
		} else if (row['goto'] && Story.has(String(row['goto']))) {
			Engine.play(String(row['goto']));
			return;
		}
		Dialog.create(x.name, 'sg-published-dialog sg-room-dialog');

		var body = $(Dialog.body());
		var text = x.rank < 2 ? x.room.lockedText || dayText('roomLocked', 'ЗАБЛОКИРОВАНО') : row.text || x.room.text || '';
		var show = x.rank < 2 ? null : roomCode(x.room, row, Number(a.seconds) || 30);

		if (row.img && x.rank >= 2) {
			$('<img class="sg-room-img" alt="">').attr('src', String(row.img)).appendTo(body);
		}
		$('<div class="sg-published-text"></div>').html(revMarkup(String(text).replace(/\\n/g, '\n'))).appendTo(body);
		if (show) {
			$('<button type="button" class="sg-heap-code"></button>').text(String(a.button === undefined ? 'ПОКАЗАТЬ КОД' : a.button)).appendTo(body).on('click', show);
		}
		Dialog.open();
	}

	// Что на плитках: неизвестного отсека на терминале нет (886); предпросмотр — все, закрытые через один.
	function roomItems(box) {
		var rows = box.sgRooms.rows;
		var list = roomList();

		return list.map(function (r, i) {
			var row = rows.filter(function (x) {
				return String(x.room) === String(r.id);
			})[0] || {};
			var st = preview ? (i % 3 === 2 ? 'locked' : 'open') : roomStatus(r);

			return {room: r, row: row, st: st, rank: roomRankOf(st), name: String(row.name || r.name || ''), order: rows.indexOf(row)};
		}).filter(function (x) {
			return x.rank > 0 && !x.row.hide;
		}).sort(function (x, y) {
			return (x.order < 0 ? 1e6 : x.order) - (y.order < 0 ? 1e6 : y.order);
		});
	}

	function roomsDraw(box, items) {
		var a = box.sgRooms.args;
		var part = bridgePart(box, 'sg-bridge-rooms', String(a.title === undefined ? 'ОТСЕКИ' : a.title));
		var grid = bridgeGrid(part, a.columns, items.length);

		items.forEach(function (x) {
			var tile = bridgeTile(x.name, function () {
				roomOpen(box, x);
			});

			tile.classList.add('sg-room');
			tile.setAttribute('data-st', x.st);
			if (x.rank < 2) {
				tile.classList.add('sg-room-locked');
				$('<svg class="sg-room-lock" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="3" y="7" width="10" height="7" fill="currentColor"/></svg>').appendTo(tile);
			}
			grid.append(tile);
		});
	}

	Macro.add('sg-rooms', {
		tags: ['sg-room'],
		handler: function () {
			var box = document.createElement('div');

			revealListen();
			box.className = 'sg-bridge sg-bridge-own';
			box.sgRooms = {
				args: blockArgs(this, [], ['title', 'columns', 'button', 'seconds', 'locksound', 'volume'], []),
				rows: this.payload.slice(1).map(function (part) {
					return blockArgs({args: part.args}, ['room'], ['name', 'goto', 'img', 'text'], ['noqr', 'qr', 'hide']);
				})
			};
			bridgeLive.push(box);
			this.output.appendChild(box);
			bridgeRender(box);
		}
	});

	// <<sg-roomcode "id" button "ПОКАЗАТЬ КОД" seconds 30>> — кнопка QR отсека на его экране.
	Macro.add('sg-roomcode', {
		handler: function () {
			var a = blockArgs(this, ['room'], ['button', 'seconds'], []);
			var r = roomFind(a.room);
			var show = r && r.code ? roomCode(r, {qr: true}, Number(a.seconds) || 30) : null;

			if (show) {
				$('<button type="button" class="sg-heap-code"></button>').text(String(a.button === undefined ? 'ПОКАЗАТЬ КОД' : a.button)).appendTo(this.output).on('click', show);
			}
		}
	});
	setup.signaly.roomStatus = function (id) {
		var r = roomFind(id);

		return r ? roomStatus(r) : '';
	};
	engineStyle.textContent +=
		'button.sg-room { position: relative; }\n' +
		'button.sg-room-locked { opacity: 0.55; }\n' +
		'.sg-room-lock { height: 1.1em; position: absolute; right: 0.5em; top: 0.5em; width: 1.1em; }\n' +
		'.sg-room-img { display: block; margin: 0 auto 0.8em; max-height: 50vh; max-width: 100%; }\n';

	/* ----- Кучи и находки с кодом (Экспресс Т15, движок 44; 06, 423, 886, 890 (3)) ----- */

	// <<sg-heaps sec 9 button "ПОКАЗАТЬ КОД" seconds 30>><<sg-heap "Куча 1" after "Новое название" text "Описание" code "QR" block "id" var "$имя"
	// seen "Описание потом" from 3 tile "2,3" once "2">>…<</sg-heaps>> — строки раздела sec мостика (сразу после <<sg-bridge>>).
	// До скана — описание и QR; отсканировали (верна переменная или файл block опубликован) — новое название у всех и содержимое
	// блока; запись — по кнопке, из колонок терминала. from — с какой главы есть; tile — в каких главах — плиткой среди разделов;
	// once — в каких из них после прочтения возвращается в раздел. ready N early "Описание до" (Конструктор-04) — до главы N другое
	// описание и без кода.
	function heapList(v) {
		return String(v === undefined ? '' : v).split(',').map(function (x) {
			return Math.round(Number(x)) || 0;
		}).filter(Boolean);
	}

	function heapSec(box) {
		return Math.round(Number(box.sgHeaps.args.sec)) || 9;
	}

	function heapHere(h) {
		return preview || revealChapter() >= (Math.round(Number(h.from)) || 1);
	}

	function heapSeen(h) {
		var st = netState();
		var name = String(h['var'] || '');

		if (preview) {
			return false;
		}
		if (name && State.getVar(/^[$_]/.test(name) ? name : '$' + name)) {
			return true;
		}
		// красный лист (Экспресс Т18; 423): телефон прочитал его целиком — в главе, где данные уже не повреждены
		if (h.sheet && st['sheet:' + h.sheet] && st['sheet:' + h.sheet].st === 'true') {
			return true;
		}
		return !!h.block && Object.keys(st).some(function (k) {
			return /^reveal:/.test(k) && st[k] && String(st[k].id || k.split(':').slice(2).join(':')) === String(h.block);
		});
	}

	function heapEarly(h) {
		return !preview && revealChapter() < (Math.round(Number(h.ready)) || 1);
	}

	function heapName(h) {
		return String((heapSeen(h) && h.after) || h.label || '');
	}

	function heapTile(h) {
		var ch = revealChapter();
		var read = varObject('sgHeapRead')[String(h.label)] || [];

		return heapList(h.tile).indexOf(ch) !== -1 && !(heapList(h.once).indexOf(ch) !== -1 && read.indexOf(ch) !== -1);
	}

	function heapOpen(h, box) {
		var a = box.sgHeaps.args;
		var seen = heapSeen(h);
		var b = seen && h.block ? revealBlocks()[h.block] : null;
		var name = heapName(h);

		if (b) {
			revealShow(b, name, true, '');
		} else {
			Dialog.create(name, 'sg-published-dialog');

			var body = $(Dialog.body());
			var early = heapEarly(h);
			var text = String((seen && h.seen) || (early ? h.early : h.text) || '');

			$('<div class="sg-published-text"></div>').html(revMarkup(text.replace(/\\n/g, '\n'))).appendTo(body);
			if (h.code && !early) {
				$('<button type="button" class="sg-heap-code"></button>')
					.text(String(a.button === undefined ? 'ПОКАЗАТЬ КОД' : a.button))
					.appendTo(body)
					.on('click', function () {
						qrShow(String(h.code), name, Number(a.seconds) || 30);
					});
			}
			Dialog.open();
		}

		var read = varObject('sgHeapRead');
		var ch = revealChapter();
		var list = read[String(h.label)] || [];

		if (!preview && list.indexOf(ch) === -1) {
			read[String(h.label)] = list.concat(ch);
			saveVars();
		}
	}

	Macro.add('sg-heaps', {
		tags: ['sg-heap'],
		handler: function () {
			var all = this.output.querySelectorAll ? this.output.querySelectorAll('.sg-bridge') : [];
			var box = all[all.length - 1];

			if (!box || !box.sgBridge) {
				return this.error('<<sg-heaps>> — сразу после <<sg-bridge>>');
			}
			box.sgHeaps = {
				args: blockArgs(this, [], ['sec', 'button', 'seconds'], []),
				rows: this.payload.slice(1).map(function (part) {
					return blockArgs({args: part.args}, ['label'], ['after', 'text', 'seen', 'code', 'block', 'sheet', 'var', 'from', 'tile', 'once', 'ready', 'early'], []);
				})
			};
			bridgeRender(box);
		}
	});

	// «Показать код» (886): QR на весь экран N секунд; щелчок или Esc — раньше.
	var qrMake = null;

	function qrSvg(code) {
		if (!qrMake) {
			(function () {
				var module = {exports: {}};
				var exports = module.exports;
				var define;

				${signalyQrCode}
				qrMake = module.exports;
			})();
		}

		var q = qrMake(0, 'M');
		var path = '';

		q.addData(code);
		q.make();

		var n = q.getModuleCount();

		for (var r = 0; r < n; r++) {
			for (var c = 0; c < n; c++) {
				if (q.isDark(r, c)) {
					path += 'M' + (c + 4) + ' ' + (r + 4) + 'h1v1h-1z';
				}
			}
		}

		return '<svg viewBox="0 0 ' + (n + 8) + ' ' + (n + 8) + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#ffffff"/><path fill="#000000" d="' + path + '"/></svg>';
	}

	function qrShow(code, caption, seconds) {
		$('.sg-qr-show').remove();

		var over = $('<div class="sg-qr-show">' + qrSvg(code) + '<div class="sg-qr-name"></div><div class="sg-qr-bar"><div></div></div></div>').appendTo(document.body);
		var close = function () {
			clearTimeout(timer);
			$(document).off('.sgQr');
			over.remove();
		};
		var timer = setTimeout(close, seconds * 1000);

		over.attr('data-code', code).find('.sg-qr-name').text(caption);
		over.find('.sg-qr-bar div').css('animationDuration', seconds + 's');
		over.on('click', close);
		$(document).on('keydown.sgQr', function (e) {
			if (e.key === 'Escape') {
				e.stopPropagation();
				close();
			}
		});
	}

	setup.signaly.qrShow = qrShow;

	/* ----- Каскад поломок (Экспресс Т17, движок 45; 06, 241, 286, 886, 893; Т45-3 б) ----- */

	// <<sg-cascade columns 3 ok 4 every 60 limit 10 miss "событие" siren "…" volume 100 breaksound "…" fixsound "…" lastsound "…" soundvolume 100
	// failtext "…" failtime 15 win "Экран" fail "Экран" winevent "…" failevent "…" var "$итог" seconds 30 [inline] [manual]>>
	// со строками <<sg-cascade-row "Система" event "событие ремонта" code "QR">>. Первый показ экрана — начало: ok систем целы (случайные),
	// каждые every секунд ломается случайная из целых. Ремонт — событие телефона (мини-игра после скана); событие miss — внеочередная
	// поломка, время до следующей — заново. Все целы — тишина 2 с, win; все сломаны или вышло limit минут — failtext, fail. Идёт на любом
	// экране и после перезагрузки: всё нужное — в $sgCascade. Телефонам — ключ центра cascade = {on, ok, total, last, fixed, at, end}.
	var cascadeSiren = null;
	var cascadeBoxes = [];

	function cascadeCount(name) {
		var net = State.variables.sgNet;
		var key = netNorm(name);

		return key && net && net.got ? net.got['event|' + key + '|'] || 0 : 0;
	}

	function cascadeOk(c) {
		return c.tiles.filter(Boolean).length;
	}

	// Экспресс Т25 (docs/06 приложения; app/05, П-164): bad — названия сломанных систем. Телефон сверяет их со своими строками
	// («Сцены» → «Каскад поломок»): у системы с тем же событием ремонта — её название оттуда.
	function cascadeBad(c) {
		var rows = ((packGeneral().cascade || {}).rows || []).filter(Boolean);

		return c.rows.filter(function (_, i) {
			return !c.tiles[i];
		}).map(function (row) {
			var key = netNorm(row.event || row.label);
			var twin = rows.filter(function (r) {
				return netNorm(r.event || r.name) === key;
			})[0];

			return String(twin ? twin.name === undefined ? '' : twin.name : row.label || '');
		});
	}

	function cascadeTell(c) {
		var N = window.SgTermNet;

		if (N && !preview) {
			N.set('cascade', {on: !c.end, ok: cascadeOk(c), total: c.tiles.length, bad: cascadeBad(c), last: c.last || '', fixed: c.fixed || 0, at: N.now(), end: c.end || ''});
		}
	}

	function cascadeSound(src, a) {
		if (src) {
			signalPlay(src, a.soundvolume === undefined ? 100 : a.soundvolume);
		}
	}

	// Сирена — тем тише, чем больше целых; кончилось — молчит.
	function cascadeAlarm(c) {
		var src = c && !c.end ? String(c.args.siren || '') : '';

		if (cascadeSiren && cascadeSiren.sgSrc !== src) {
			cascadeSiren.pause();
			cascadeSiren = null;
		}
		if (!src || preview) {
			return;
		}
		if (!cascadeSiren) {
			cascadeSiren = new Audio(src);
			cascadeSiren.sgSrc = src;
			cascadeSiren.loop = true;
		}
		cascadeSiren.volume = Math.max(0, Math.min(1, (Number(c.args.volume === undefined ? 100 : c.args.volume) / 100) * ((c.tiles.length - cascadeOk(c)) / c.tiles.length)));
		if (cascadeSiren.paused) {
			cascadeSiren.play().catch(function () {});
		}
	}

	function cascadeStart(args, rows) {
		var total = rows.length;
		var ok = Math.max(0, Math.min(total - 1, Math.round(Number(args.ok === undefined ? 4 : args.ok)) || 0));
		var order = rows.map(function (_, i) {
			return i;
		}).sort(function () {
			return Math.random() - 0.5;
		}).slice(0, ok);
		var now = Date.now();
		var c = {
			args: args,
			rows: rows,
			tiles: rows.map(function (_, i) {
				return order.indexOf(i) === -1 ? 0 : 1;
			}),
			base: rows.map(function (row) {
				return cascadeCount(row.event);
			}),
			miss: cascadeCount(args.miss),
			start: now,
			next: now + cascadeEvery(args),
			fixed: 0,
			end: ''
		};

		State.variables.sgCascade = c;
		saveVars();
		cascadeTell(c);
		return c;
	}

	function cascadeEvery(args) {
		return Math.max(1, Number(args.every) || 60) * 1000;
	}

	function cascadeBreak(c, now) {
		var whole = [];

		c.tiles.forEach(function (x, i) {
			if (x) {
				whole.push(i);
			}
		});
		c.next = now + cascadeEvery(c.args);
		if (whole.length) {
			var i = whole[Math.floor(Math.random() * whole.length)];

			c.tiles[i] = 0;
			c.last = String(c.rows[i].label || '');
			c.hit = i;
			c.hitAt = now;
			cascadeSound(c.args.breaksound, c.args);
		}
	}

	function cascadeEnd(c, kind, now) {
		c.end = kind;
		c.endAt = now;
		if (kind === 'fail') {
			c.tiles = c.tiles.map(function () {
				return 0;
			});
		}
	}

	// После конца: победа — 2 с тишины, провал — надпись failtime секунд; потом итог, событие телефонам и экран.
	function cascadeFinish(c) {
		var win = c.end === 'win';
		var name = String(c.args['var'] || '');
		var N = window.SgTermNet;
		var go = String((win ? c.args.win : c.args.fail) || '');
		var event = String((win ? c.args.winevent : c.args.failevent) || '');

		c.done = true;
		if (name) {
			State.setVar(/^[$_]/.test(name) ? name : '$' + name, win ? 1 : 2);
		}
		saveVars();
		if (event && N && !preview) {
			N.event(event);
		}
		if (go && Story.has(go)) {
			Engine.play(go);
		}
	}

	function cascadeTick() {
		var c = State.variables.sgCascade;

		cascadeBoxes = cascadeBoxes.filter(function (box) {
			return document.body.contains(box);
		});
		if (!c || !c.rows || preview) {
			cascadeAlarm(null);
			return;
		}
		if (c.done) {
			cascadeAlarm(null);
			cascadeBoxes.forEach(cascadeDraw);
			return;
		}

		var now = Date.now();
		var was = JSON.stringify([c.tiles, c.end, c.fixed]);

		if (c.end) {
			if (now - c.endAt >= (c.end === 'win' ? 2 : Math.max(0, Number(c.args.failtime === undefined ? 15 : c.args.failtime))) * 1000) {
				cascadeFinish(c);
			}
			cascadeBoxes.forEach(cascadeDraw);
			return;
		}
		// терминал был выключен — пропущенные поломки не накапливаются
		if (now - c.next > cascadeEvery(c.args)) {
			c.next = now + cascadeEvery(c.args);
		}
		c.rows.forEach(function (row, i) {
			var n = cascadeCount(row.event);

			if (n === c.base[i]) {
				return;
			}
			c.base[i] = n;
			if (!c.tiles[i]) {
				c.tiles[i] = 1;
				c.fixed++;
				if (cascadeOk(c) === c.tiles.length) {
					cascadeSound(c.args.lastsound || c.args.fixsound, c.args);
					cascadeEnd(c, 'win', now);
				} else {
					cascadeSound(c.args.fixsound, c.args);
				}
			}
		});
		if (!c.end) {
			var miss = cascadeCount(c.args.miss);

			if (miss !== c.miss || now >= c.next) {
				c.miss = miss;
				cascadeBreak(c, now);
			}
			if (!cascadeOk(c) || (Number(c.args.limit === undefined ? 10 : c.args.limit) > 0 && now - c.start >= Number(c.args.limit === undefined ? 10 : c.args.limit) * 60000)) {
				cascadeEnd(c, 'fail', now);
			}
		}
		cascadeAlarm(c);
		if (JSON.stringify([c.tiles, c.end, c.fixed]) !== was) {
			saveVars();
			cascadeTell(c);
		}
		cascadeBoxes.forEach(cascadeDraw);
	}

	function cascadeDraw(box) {
		var c = State.variables.sgCascade;
		var rows = box.sgRows;
		var a = box.sgArgs;

		if (!c || !c.tiles || preview) {
			c = {args: a, rows: rows, tiles: rows.map(function (_, i) {
				return i < (Number(a.ok === undefined ? 4 : a.ok) || 0) ? 1 : 0;
			}), next: 0, end: '', idle: true};
		}

		var now = Date.now();
		var left = c.idle || c.end ? null : Math.max(0, Math.ceil((c.next - now) / 1000));
		var stamp = JSON.stringify([c.tiles, c.end]);
		var fail = c.end === 'fail';

		if (box.sgStamp !== stamp) {
			box.sgStamp = stamp;
			box.innerHTML = '';
			$('<div class="sg-cascade-head"><span class="sg-cascade-ok"></span><span class="sg-cascade-left"></span></div>').appendTo(box);

			var grid = $('<div class="sg-bridge-tiles"></div>').css('gridTemplateColumns', 'repeat(' + Math.max(1, Math.round(Number(a.columns)) || 3) + ', minmax(0, 1fr))').appendTo(box);

			c.rows.forEach(function (row, i) {
				var ok = !!c.tiles[i];
				var tile = bridgeTile(String(row.label || ''), !ok && !c.end && row.code && !a.inline ? function () {
					qrShow(String(row.code), String(row.label || ''), Number(a.seconds) || 30);
				} : null);

				tile.classList.remove('sg-bridge-dim');
				tile.classList.add('sg-system', ok ? 'sg-system-ok' : 'sg-system-broken');
				if (!ok && c.hit === i && now - c.hitAt < 3000 && !c.end) {
					tile.classList.add('sg-system-fast');
					setTimeout(function () {
						tile.classList.remove('sg-system-fast');
					}, 3000);
				}
				if (!ok && !c.end && row.code && a.inline) {
					$('<div class="sg-cascade-qr"></div>').html(qrSvg(String(row.code))).appendTo(tile);
				}
				grid.append(tile);
			});
			if (fail) {
				$('<div class="sg-cascade-fail"></div>').text(String(a.failtext === undefined ? 'УПРАВЛЕНИЕ ПОТЕРЯНО. ЗАПУСК АВТОМАТИЧЕСКОГО УСТРАНЕНИЯ.' : a.failtext)).appendTo(box);
			}
		}
		box.querySelector('.sg-cascade-ok').textContent = cascadeOk(c) + ' / ' + c.tiles.length;
		box.querySelector('.sg-cascade-left').textContent = left === null ? '' : Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2);
	}

	setup.signaly.cascadeTick = cascadeTick;
	// Мастеру и для «manual»: начать (или начать заново) — на экране с каскадом.
	setup.signaly.cascadeStart = function () {
		var box = cascadeBoxes[cascadeBoxes.length - 1];

		if (box) {
			cascadeStart(box.sgArgs, box.sgRows);
			cascadeTick();
		}
	};
	Macro.add('sg-cascade', {
		tags: ['sg-cascade-row'],
		handler: function () {
			var box = document.createElement('div');

			box.className = 'sg-cascade';
			box.sgArgs = blockArgs(this, [], ['columns', 'ok', 'every', 'limit', 'miss', 'siren', 'volume', 'breaksound', 'fixsound', 'lastsound', 'soundvolume', 'failtext', 'failtime', 'win', 'fail', 'winevent', 'failevent', 'var', 'seconds'], ['inline', 'manual']);
			box.sgRows = this.payload.slice(1).map(function (part) {
				return blockArgs({args: part.args}, ['label'], ['event', 'code'], []);
			});
			if (!box.sgRows.length) {
				return;
			}
			if (!preview && !box.sgArgs.manual && !(State.variables.sgCascade && State.variables.sgCascade.rows)) {
				cascadeStart(box.sgArgs, box.sgRows);
			}
			cascadeBoxes.push(box);
			cascadeDraw(box);
			this.output.appendChild(box);
		}
	});
	setInterval(cascadeTick, 250);

	// «Все плакаты» (860, 545): плакат на всё окно, стрелки по бокам; щелчок по плакату или минута без движения — слайд-шоу в
	// случайном порядке (смена — 30 с); щелчок в слайд-шоу — снова стрелки; «✕», Esc — закрыть.
	function postersOpen(files, a) {
		$('.sg-posters').remove();

		var idle = Math.max(1, Number(a.idle) || 60) * 1000;
		var each = Math.max(1, Number(a.each) || 30) * 1000;
		var over = $('<div class="sg-posters" tabindex="0"><button type="button" class="sg-posters-prev">◄</button><img alt=""><button type="button" class="sg-posters-next">►</button><button type="button" class="sg-posters-close">✕</button></div>').appendTo(document.body);
		var img = over.find('img');
		var at = 0;
		var show = false;
		var queue = [];
		var moved = Date.now();
		var put = function (n) {
			at = (n + files.length) % files.length;
			img.attr('src', files[at]);
			moved = Date.now();
		};
		var next = function () {
			if (!queue.length) {
				queue = files.map(function (_, i) {
					return i;
				}).filter(function (i) {
					return i !== at || files.length === 1;
				}).sort(function () {
					return Math.random() - 0.5;
				});
			}
			put(queue.shift());
		};
		var mode = function (on) {
			show = on;
			over.toggleClass('sg-posters-show', on);
			moved = Date.now();
		};
		var close = function () {
			clearInterval(timer);
			$(document).off('.sgPosters');
			over.remove();
		};
		var timer = setInterval(function () {
			if (!over[0].isConnected) {
				close();
			} else if (show && Date.now() - moved >= each) {
				next();
			} else if (!show && Date.now() - moved >= idle) {
				mode(true);
				next();
			}
		}, 250);

		put(0);
		over.find('.sg-posters-prev').on('click', function () {
			put(at - 1);
		});
		over.find('.sg-posters-next').on('click', function () {
			put(at + 1);
		});
		over.find('.sg-posters-close').on('click', close);
		img.on('click', function () {
			mode(!show);
			if (show) {
				next();
			}
		});
		over.on('mousemove', function () {
			if (!show) {
				moved = Date.now();
			}
		});
		$(document).on('keydown.sgPosters', function (e) {
			if (e.key === 'Escape') {
				close();
			} else if (e.key === 'ArrowLeft' && !show) {
				put(at - 1);
			} else if (e.key === 'ArrowRight' && !show) {
				put(at + 1);
			}
		});
	}

	// Старая панель (892): раз в несколько секунд у одной случайной плитки — один мягкий эффект.
	var bridgeEffects = [['sg-fx-fade', 4200], ['sg-fx-fade', 4200], ['sg-fx-glow', 3200], ['sg-fx-noise', 700], ['sg-fx-ripple', 1200], ['sg-fx-flick', 900]];

	function bridgeTick() {
		bridgeLive = bridgeLive.filter(function (box) {
			return document.body.contains(box);
		});
		bridgeLive.forEach(function (box) {
			bridgeRender(box);
			if (box.sgBridge && box.sgBridge.still) {
				return;
			}

			// не открытые системы — белый шум часто (892)
			var shut = box.querySelectorAll('.sg-system-closed');

			if (shut.length && Math.random() < 0.6) {
				bridgeFx(shut[Math.floor(Math.random() * shut.length)], ['sg-fx-noise', 900]);
			}
			if (Math.random() > 0.3) {
				return;
			}

			// мигающую по делу не трогаем: сигнал важнее красоты
			var tiles = box.querySelectorAll('.sg-bridge-tile:not(.sg-system-slow):not(.sg-system-fast):not(.sg-system-closed)');

			bridgeFx(tiles[Math.floor(Math.random() * tiles.length)], bridgeEffects[Math.floor(Math.random() * bridgeEffects.length)]);
		});
	}

	function bridgeFx(tile, fx) {
		if (!tile || /sg-fx-/.test(tile.className)) {
			return;
		}
		tile.classList.add(fx[0]);
		setTimeout(function () {
			tile.classList.remove(fx[0]);
		}, fx[1]);
	}

	setup.signaly.bridgeRecords = bridgeRecords;
	setup.signaly.bridgeTick = bridgeTick;
	Macro.add('sg-bridge', {
		handler: function () {
			var box = document.createElement('div');

			box.className = 'sg-bridge';
			revealListen();
			box.sgBridge = blockArgs(this, [], ['title', 'columns', 'audio', 'lock', 'empty', 'posters', 'back', 'idle', 'each'].concat(revealSecOrder.map(function (n) {
				return 'when' + n;
			})), ['still']);
			box.sgSec = 0;
			bridgeRender(box);
			bridgeLive.push(box);
			this.output.appendChild(box);
		}
	});
	setInterval(bridgeTick, 1500);
	$(document).on(':passagestart', function () {
		$('.sg-posters, .sg-qr-show').remove();
	});

	engineStyle.textContent +=
		'.sg-bridge { align-items: stretch; display: flex; gap: 2.5em; width: 100%; }\n' +
		'.sg-bridge-part { flex: 1 1 0; min-width: 0; }\n' +
		'.sg-bridge-head { font-weight: bold; letter-spacing: 0.08em; margin-bottom: 0.6em; }\n' +
		'.sg-bridge-tiles { display: grid; gap: 0.7em; }\n' +
		'button.sg-bridge-tile { background: none; color: inherit; cursor: pointer; filter: brightness(var(--sg-old, 1)); font: inherit; min-height: 3.2em; overflow: hidden; position: relative; text-align: left; }\n' +
		'button.sg-bridge-tile::before { background: radial-gradient(circle at var(--sg-worn, 20% 80%), transparent 60%, rgba(0, 0, 0, 0.4)), repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.18) 0 1px, transparent 1px 3px); content: ""; inset: 0; pointer-events: none; position: absolute; }\n' +
		'button.sg-bridge-tile::after { background: repeating-radial-gradient(#000 0 0.0001%, #fff 0 0.0002%) 50% 0 / 2500px 2500px, repeating-conic-gradient(#000 0 0.0001%, #fff 0 0.0002%) 60% 60% / 2500px 2500px; background-blend-mode: difference; content: ""; inset: 0; opacity: 0; pointer-events: none; position: absolute; }\n' +
		'button.sg-bridge-tile .sg-tile-name { position: relative; z-index: 1; }\n' +
		'button.sg-bridge-tile:hover:not(:disabled) { filter: brightness(1.35); }\n' +
		'button.sg-bridge-tile.sg-bridge-dim { cursor: default; opacity: 0.45; }\n' +
		'.sg-fx-fade { animation: sg-fx-fade 4.2s ease-in-out; }\n' +
		'.sg-fx-glow { animation: sg-fx-glow 3.2s ease-in-out; }\n' +
		'.sg-fx-ripple { animation: sg-fx-ripple 0.4s linear 3; }\n' +
		'.sg-fx-flick { animation: sg-fx-flick 0.9s steps(1, end); }\n' +
		'button.sg-bridge-tile.sg-fx-noise::after { animation: sg-fx-noise 0.1s steps(2, end) infinite; opacity: 0.28; }\n' +
		'@keyframes sg-fx-fade { 50% { filter: brightness(0.4); } }\n' +
		'@keyframes sg-fx-glow { 50% { filter: brightness(1.4); } }\n' +
		'@keyframes sg-fx-ripple { 25% { transform: translateX(1px) skewX(0.6deg); } 75% { transform: translateX(-1px) skewX(-0.6deg); } }\n' +
		'@keyframes sg-fx-flick { 20% { filter: brightness(0.6); } 35% { filter: brightness(var(--sg-old, 1)); } 60% { filter: brightness(0.75); } 75% { filter: brightness(var(--sg-old, 1)); } }\n' +
		'@keyframes sg-fx-noise { 0% { background-position: 50% 0, 60% 60%; } 100% { background-position: 47% 9%, 66% 52%; } }\n' +
		'.sg-bridge-list { display: flex; flex-direction: column; gap: 0.35em; max-height: 62vh; overflow: auto; }\n' +
		'button.sg-bridge-file, button.sg-bridge-back { background: none; border: none; color: inherit; cursor: pointer; font: inherit; padding: 0.15em 0.3em; text-align: left; }\n' +
		'button.sg-bridge-file:hover, button.sg-bridge-back:hover { background: var(--sg-text, #00cc00); color: #000000; }\n' +
		'button.sg-bridge-back { margin-top: 1em; }\n' +
		'.sg-posters { align-items: center; background: #000000; display: flex; inset: 0; justify-content: center; position: fixed; z-index: 2147481000; }\n' +
		'.sg-posters img { cursor: pointer; flex: 0 1 auto; max-height: calc(var(--sg-in-h) - 13vh); max-width: calc(var(--sg-in-w) - 15vh); min-width: 0; object-fit: contain; }\n' +
		'.sg-posters button { background: none; border: none; color: inherit; cursor: pointer; flex: none; font-size: 7vh; padding: 0; width: 7.5vh; }\n' +
		'.sg-posters button.sg-posters-close { font-size: 4vh; padding: 1vh 0; position: absolute; right: var(--sg-in-x); top: var(--sg-in-y); }\n' +
		'.sg-posters-show button { display: none; }\n' +
		'.sg-posters-show img { max-height: var(--sg-in-h); max-width: var(--sg-in-w); }\n' +
		'button.sg-system { border: 2px solid currentColor; box-shadow: 0 0 6px currentColor; }\n' +
		'button.sg-system-ok { color: #22cc44; }\n' +
		'button.sg-system-task { color: #e0b400; }\n' +
		'button.sg-system-broken { color: #ff3322; }\n' +
		'button.sg-system-closed { color: #777777; cursor: default; }\n' +
		'button.sg-system-slow { animation: sg-system-blink 2.4s ease-in-out infinite; }\n' +
		'button.sg-system-fast { animation: sg-system-blink 0.7s ease-in-out infinite; }\n' +
		'@keyframes sg-system-blink { 50% { opacity: 0.35; } }\n' +
		'.sg-heap-code { margin-top: 1em; }\n' +
		'.sg-qr-show { align-items: center; background: #000000; cursor: pointer; display: flex; box-sizing: border-box; flex-direction: column; gap: 2vh; inset: 0; justify-content: center; padding: calc(var(--sg-in-y) + 1vh) var(--sg-in-x); position: fixed; z-index: 2147483100; }\n' +
		'.sg-qr-show svg { flex: 0 1 78vh; min-height: 0; width: 78vh; }\n' +
		'.sg-qr-name { box-sizing: border-box; font-size: 4vh; line-height: 1.2; max-width: var(--sg-in-w); overflow-wrap: anywhere; padding: 0 0.5em; text-align: center; }\n' +
		'.sg-qr-bar { border: 1px solid currentColor; height: 1.2vh; width: 78vh; }\n' +
		'.sg-qr-bar div { animation: sg-qr-bar 30s linear forwards; background: currentColor; height: 100%; width: 100%; }\n' +
		'@keyframes sg-qr-bar { to { width: 0; } }\n' +
		'.sg-cascade-head { display: flex; font-size: 1.6em; justify-content: space-between; margin-bottom: 0.6em; }\n' +
		'.sg-cascade button.sg-bridge-tile { min-height: 6.5em; }\n' +
		'.sg-cascade button.sg-bridge-tile:disabled { cursor: default; }\n' +
		'.sg-cascade-qr svg { display: block; height: auto; margin-top: 0.5em; max-width: 11em; position: relative; width: 100%; z-index: 1; }\n' +
		'.sg-cascade-fail { animation: sg-system-blink 2.4s ease-in-out infinite; color: #ff3322; font-size: 1.4em; margin-top: 1em; text-align: center; }\n';

	/* ----- Финальное меню и решение (Экспресс Т20, движок 47; 06, 433, 597, 598, 603) ----- */

	// <<sg-finale code "1234567890" last "Последняя строка" goto "Экран" back "ДАЛЬШЕ" event "…" [early]>> со строками
	// <<sg-finale-row "Вопрос" who "Кто отвечает" text "Ответ" audio "…" passage "Экран с ответом">>. code — в любом поле кода терминала
	// открывает экран с меню (603); выбранная строка исчезает; строки кончились — последняя (early — видна сразу) → экран goto.
	var finaleCodes = null;
	var finaleAudio = null;

	// пробелы и тире в коде из десяти цифр не считаются
	function finaleNorm(x) {
		return netNorm(x).replace(/[\s-]+/g, '');
	}

	function finaleOf(value) {
		if (!finaleCodes) {
			finaleCodes = {};
			Story.filter(function (p) {
				return /<<sg-finale[\s>]/.test(p.text);
			}).forEach(function (p) {
				var m = /<<sg-finale\s[^>]*?\bcode\s+(?:"([^"]*)"|'([^']*)'|([^\s>]+))/.exec(p.text);
				var code = m ? finaleNorm(m[1] || m[2] || m[3]) : '';

				if (code) {
					finaleCodes[code] = p.title;
				}
			});
		}
		return finaleCodes[finaleNorm(value)] || '';
	}

	function finaleStop() {
		if (finaleAudio) {
			finaleAudio.pause();
			finaleAudio = null;
		}
	}

	function finaleDraw(box) {
		var a = box.sgArgs;
		var rows = box.sgRows;
		var store = varObject('sgFinale');
		var seen = store.seen || (store.seen = []);
		var open = box.sgOpen;
		var row = open === undefined ? null : rows[open];

		box.innerHTML = '';
		finaleStop();
		if (row) {
			$('<div class="sg-finale-ask"></div>').text(String(row.label || '')).appendTo(box);
			if (row.who) {
				$('<div class="sg-finale-who"></div>').text(String(row.who)).appendTo(box);
			}

			var body = $('<div class="sg-finale-text"></div>').appendTo(box);

			if (row.passage && Story.has(String(row.passage))) {
				body.wiki(Story.get(String(row.passage)).processText());
			} else {
				body.html(revMarkup(String(row.text || '').replace(/\\n/g, '\n')));
			}
			if (row.audio && !preview) {
				finaleAudio = speakHold(new Audio(String(row.audio)));
				finaleAudio.volume = row.volume === undefined ? 1 : Math.max(0, Math.min(1, Number(row.volume) / 100));
				finaleAudio.play().catch(function () {});
			}
			$('<button type="button" class="sg-finale-back"></button>').text(String(a.back === undefined ? 'ДАЛЬШЕ' : a.back)).appendTo(box).on('click', function () {
				box.sgOpen = undefined;
				finaleDraw(box);
			});
			return;
		}

		var left = rows.filter(function (_, i) {
			return seen.indexOf(i) === -1;
		});

		rows.forEach(function (x, i) {
			if (seen.indexOf(i) !== -1) {
				return;
			}
			$('<button type="button" class="sg-bridge-file sg-finale-row"></button>').text(String(x.label || '')).appendTo(box).on('click', function () {
				if (!preview) {
					seen.push(i);
					saveVars();
				}
				box.sgOpen = i;
				finaleDraw(box);
			});
		});
		if ((!left.length || a.early) && a.last !== '') {
			$('<button type="button" class="sg-bridge-file sg-finale-last"></button>').text(String(a.last === undefined ? 'Что дальше?' : a.last)).appendTo(box).on('click', function () {
				if (a['goto'] && Story.has(String(a['goto'])) && !preview) {
					Engine.play(String(a['goto']));
				}
			});
		}
	}

	Macro.add('sg-finale', {
		tags: ['sg-finale-row'],
		handler: function () {
			var box = document.createElement('div');
			var N = window.SgTermNet;
			var store = varObject('sgFinale');

			box.className = 'sg-finale';
			box.sgArgs = blockArgs(this, [], ['code', 'last', 'goto', 'back', 'event'], ['early']);
			box.sgRows = this.payload.slice(1).map(function (part) {
				return blockArgs({args: part.args}, ['label'], ['who', 'text', 'audio', 'volume', 'passage'], []);
			});
			// телефонам — один раз: финал начался (06, 204 — «ОЖИДАНИЕ РЕШЕНИЯ»)
			if (box.sgArgs.event && !store.told && N && !preview) {
				store.told = 1;
				saveVars();
				N.event(String(box.sgArgs.event));
			}
			finaleDraw(box);
			this.output.appendChild(box);
		}
	});
	$(document).on(':passagestart', finaleStop);

	// <<sg-decision title "…" minutes 5 o1 "Исход" t1 "Описание" goto1 "Экран" o2 … o3 … var "$final" event "…" show 6>> со строками
	// <<sg-decision-row "Капитан" text "Вопрос" a "…" b "…" c "…">>: вопросы персонажам по одному; ответ a, b, c — балл исходу 1, 2, 3. Потом —
	// три исхода с описанием, ведущий подсвечен, голосование на телефонах minutes минут: все проголосовали — их вариант, часть — по
	// большинству, поровну — тот, что выше в списке, никто — подсвеченный. Всё — в $sgDecision: переживает перезагрузку.
	// Экспресс Т27 (06, 204): wait — на телефонах «ожидание решения», как только решение открыли (голосуют на этом же экране); after N —
	// личное «после» выбранного итога через N секунд после того, как открылся экран исхода.
	var decisionBoxes = [];

	function decisionOf() {
		var store = varObject('sgDecision');

		if (!store.stage) {
			store.stage = 'ask';
			store.answers = [];
		}
		return store;
	}

	function decisionLead(store) {
		var score = [0, 0, 0];

		store.answers.forEach(function (x) {
			score[x]++;
		});
		return score.indexOf(Math.max.apply(null, score));
	}

	function decisionOptions(a) {
		return [1, 2, 3].map(function (n) {
			return {name: String(a['o' + n] || ''), text: String(a['t' + n] || ''), go: String(a['goto' + n] || '')};
		});
	}

	function decisionVoters() {
		var st = netState();

		var list = [].concat(st.accs || []);

		// списка у центра нет — персонажи истории с номером телефона (как «кого ждём»)
		if (!list.length) {
			list = codes().people.filter(function (p) {
				return p.app;
			}).map(function (p) {
				return {id: p.app};
			});
		}
		return list.filter(function (x) {
			return !st['auto:' + x.id];
		});
	}

	function decisionVotes(store) {
		var st = netState();
		var pre = 'v:' + store.id + ':';

		return Object.keys(st).filter(function (k) {
			return k.indexOf(pre) === 0 && st[k] !== null && Number(st[k]) >= 0 && Number(st[k]) < 3;
		}).map(function (k) {
			return Number(st[k]);
		});
	}

	function decisionVoteStart(box, store) {
		var a = box.sgArgs;
		var N = window.SgTermNet;
		var now = N ? N.now() : Date.now();

		store.stage = 'vote';
		store.id = 'final-' + now;
		store.until = now + Math.max(0.1, Number(a.minutes) || 5) * 60000;
		if (N) {
			N.set('vote', decisionVote(a, store, true));
		}
		saveVars();
	}

	function decisionVote(a, store, on) {
		return {on: on, id: store.id, title: String(a.title || 'РЕШЕНИЕ'), options: decisionOptions(a).map(function (x) {
			return x.name;
		}), until: store.until, to: [], term: ''};
	}

	function decisionFinish(box, store) {
		var a = box.sgArgs;
		var N = window.SgTermNet;
		var count = [0, 0, 0];
		var votes = decisionVotes(store);
		var name = String(a['var'] || '');

		votes.forEach(function (v) {
			count[v]++;
		});
		store.result = votes.length ? count.indexOf(Math.max.apply(null, count)) : decisionLead(store);
		store.count = count;
		store.stage = 'done';
		store.at = Date.now();
		if (a.after !== undefined) {
			store.after = store.at + (Math.max(0, Number(a.show === undefined ? 6 : a.show)) + Math.max(0, Number(a.after) || 0)) * 1000;
		}
		if (name) {
			State.setVar(/^[$_]/.test(name) ? name : '$' + name, store.result + 1);
		}
		if (N) {
			N.set('vote', decisionVote(a, store, false));
			if (a.event) {
				N.event(String(a.event) + '-' + (store.result + 1));
			}
		}
		saveVars();
	}

	function decisionTick() {
		decisionBoxes = decisionBoxes.filter(function (box) {
			return document.body.contains(box);
		});

		var box = decisionBoxes[0];

		if (!box || preview) {
			return;
		}

		var store = decisionOf();
		var N = window.SgTermNet;

		if (store.stage === 'vote') {
			var voters = decisionVoters();
			var st = netState();
			var all = voters.length;
			var got = voters.filter(function (x) {
				var v = st['v:' + store.id + ':' + x.id];

				return v !== undefined && v !== null;
			}).length;
			var left = store.until - (N ? N.now() : Date.now());

			if ((all && got >= all) || left <= 0) {
				decisionFinish(box, store);
			} else {
				var s = Math.ceil(left / 1000);

				$(box).find('.sg-decision-left').text(Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2) + (all ? '   ' + got + ' / ' + all : ''));
				return;
			}
			decisionDraw(box);
		} else if (store.stage === 'done' && !store.gone && Date.now() - store.at >= Math.max(0, Number(box.sgArgs.show === undefined ? 6 : box.sgArgs.show)) * 1000) {
			var go = decisionOptions(box.sgArgs)[store.result].go;

			store.gone = 1;
			saveVars();
			if (go && Story.has(go)) {
				Engine.play(go);
			}
		}
	}

	// Личное «после» — и когда экран решения уже закрыт, и после перезагрузки.
	function finalTick() {
		var store = State.variables.sgDecision;

		if (!preview && started && !restoring && store && store.stage === 'done' && store.after && Date.now() >= store.after) {
			store.after = 0;
			saveVars();
			finalSet('after', store.result + 1);
		}
	}

	// Конструктор-04: вопрос может быть другим — alt "…" when "условие".
	function decisionAsk(row) {
		var other = false;

		if (row.when && row.alt !== undefined && !preview) {
			try {
				other = !!Scripting.evalTwineScript(String(row.when));
			} catch (e) {
				console.error('СИГНАЛЫ: условие вопроса «' + row.label + '»', e);
			}
		}
		return String((other ? row.alt : row.text) || '');
	}

	// В какой переменной <<sg-decision>> хранит решение (var), и на каком экране он стоит.
	var decisionAt = null;

	function decisionPlace() {
		if (!decisionAt) {
			decisionAt = {screen: '', name: 'final'};
			Story.filter(function (p) {
				return /<<sg-decision[\s>]/.test(p.text);
			}).slice(0, 1).forEach(function (p) {
				var head = /<<sg-decision((?:\s+(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\s>"']+))*)\s*>>/.exec(p.text);
				var words = (head && head[1].match(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\s"']+/g)) || [];
				var at = words.indexOf('var');

				decisionAt.screen = p.title;
				if (at !== -1 && words[at + 1]) {
					decisionAt.name = words[at + 1].replace(/^["']|["']$/g, '').replace(/^\$/, '');
				}
			});
		}
		return decisionAt;
	}

	// Итог решения: 1, 2 или 3; ещё не решали — первый.
	function decisionEnding() {
		return Math.max(1, Math.min(3, Math.round(Number(State.getVar('$' + decisionPlace().name))) || 1));
	}

	// «Начать решение заново» — <<sg-decision-again ["Экран"]>>: ответы и голоса стираются, открывается экран с решением.
	Macro.add('sg-decision-again', {
		handler: function () {
			var a = blockArgs(this, ['goto'], [], []);
			var screen = String(a['goto'] || decisionPlace().screen);

			if (preview) {
				return;
			}
			delete State.variables.sgDecision;
			State.setVar('$' + decisionPlace().name, 0);
			if (window.SgTermNet) {
				window.SgTermNet.set('vote', null);
			}
			if (Story.has(screen)) {
				Engine.play(screen);
			}
		}
	});

	function decisionDraw(box) {
		var a = box.sgArgs;
		var rows = box.sgRows;
		var store = preview ? {stage: 'ask', answers: []} : decisionOf();

		box.innerHTML = '';
		if (store.stage === 'ask' && store.answers.length < rows.length) {
			var row = rows[store.answers.length];

			$('<div class="sg-finale-who"></div>').text(String(row.label || '')).appendTo(box);
			$('<div class="sg-finale-ask"></div>').text(decisionAsk(row)).appendTo(box);
			['a', 'b', 'c'].forEach(function (k, i) {
				if (row[k] === undefined) {
					return;
				}
				$('<button type="button" class="sg-bridge-file sg-decision-answer"></button>').text(String(row[k])).appendTo(box).on('click', function () {
					if (preview) {
						return;
					}
					store.answers.push(i);
					if (store.answers.length >= rows.length) {
						decisionVoteStart(box, store);
					}
					saveVars();
					decisionDraw(box);
				});
			});
			$('<div class="sg-decision-step"></div>').text(store.answers.length + 1 + ' / ' + rows.length).appendTo(box);
			return;
		}
		if (store.stage === 'ask') {
			decisionVoteStart(box, store);
		}

		var lead = decisionLead(store);
		var done = store.stage === 'done';

		$('<div class="sg-finale-ask"></div>').text(String(a.title || 'РЕШЕНИЕ')).appendTo(box);
		decisionOptions(a).forEach(function (x, i) {
			var el = $('<div class="sg-decision-option"></div>').attr('data-n', i + 1).appendTo(box);

			$('<div class="sg-decision-name"></div>').text(x.name).appendTo(el);
			if (x.text) {
				$('<div class="sg-decision-text"></div>').html(revMarkup(x.text.replace(/\\n/g, '\n'))).appendTo(el);
			}
			el.toggleClass('sg-decision-lead', done ? store.result === i : lead === i).toggleClass('sg-decision-off', done && store.result !== i);
		});
		$('<div class="sg-decision-left"></div>').appendTo(box);
	}

	setup.signaly.decisionTick = decisionTick;
	Macro.add('sg-decision', {
		tags: ['sg-decision-row'],
		handler: function () {
			var box = document.createElement('div');

			box.className = 'sg-decision';
			box.sgArgs = blockArgs(this, [], ['title', 'minutes', 'var', 'event', 'show', 'after', 'o1', 't1', 'goto1', 'o2', 't2', 'goto2', 'o3', 't3', 'goto3'], ['wait']);
			box.sgRows = this.payload.slice(1).map(function (part) {
				return blockArgs({args: part.args}, ['label'], ['text', 'a', 'b', 'c', 'alt', 'when'], []);
			});
			decisionBoxes.push(box);
			decisionDraw(box);
			this.output.appendChild(box);
			if (box.sgArgs.wait && !preview) {
				var store = decisionOf();

				if (!store.wait && store.stage !== 'done') {
					store.wait = 1;
					saveVars();
					finalSet('wait');
				}
			}
		}
	});
	setInterval(decisionTick, 500);
	setInterval(finalTick, 500);
	setup.signaly.finalTick = finalTick;
	engineStyle.textContent +=
		'.sg-finale, .sg-decision { display: flex; flex-direction: column; gap: 0.7em; }\n' +
		'.sg-finale-ask { font-size: 1.4em; font-weight: bold; margin-bottom: 0.5em; }\n' +
		'.sg-finale-who { letter-spacing: 0.1em; opacity: 0.75; }\n' +
		'.sg-finale-text { line-height: 1.5; max-height: 60vh; overflow: auto; }\n' +
		'button.sg-finale-row, button.sg-finale-last, button.sg-decision-answer { font-size: 1.15em; }\n' +
		'button.sg-finale-last { font-weight: bold; }\n' +
		'button.sg-finale-back { align-self: flex-start; }\n' +
		'.sg-decision-option { border: 2px solid currentColor; opacity: 0.6; padding: 0.7em 1em; }\n' +
		'.sg-decision-name { font-size: 1.25em; font-weight: bold; }\n' +
		'.sg-decision-lead { box-shadow: 0 0 1.2em currentColor; opacity: 1; }\n' +
		'.sg-decision-off { opacity: 0.2; }\n' +
		'.sg-decision-left { font-size: 1.6em; text-align: center; white-space: pre; }\n' +
		'.sg-decision-step { opacity: 0.6; }\n';

	/* ----- Письма на экране (Экспресс Т27, движок 61; 06, 203, 517, 633, 793; app/05, П-170) ----- */

	// <<sg-letters title "ВХОДЯЩИЕ" from "{номер} · {имя}" date "…" why "НЕ ДОСТАВЛЕНО" speed 25 pause 8 sound "…" volume 40 back end event "…"
	// goto "Экран" empty "…">>: письма, которые игроки отправили с телефонов (ключи центра letter:<персонаж>), — по очереди, буква за буквой;
	// внизу — why. back start | end — когда на телефонах «письма вернулись». Всё — в $sgLetters: после перезагрузки — с того же письма.
	// Показаны все — листаются кнопками. Текст писем — только текст: разметка и команды в нём не действуют.
	var letterBoxes = [];

	function letterAll() {
		var st = netState();

		return Object.keys(st).filter(function (k) {
			return k.indexOf('letter:') === 0 && st[k] && String(st[k].text || '').trim();
		}).map(function (k) {
			return {id: k.slice(7), num: String(st[k].num || ''), name: String(st[k].name || ''), text: String(st[k].text).trim(), at: Number(st[k].at) || 0};
		}).sort(function (a, b) {
			return (Number(a.num) || 1e9) - (Number(b.num) || 1e9) || a.at - b.at;
		});
	}

	function letterOf(id) {
		return letterAll().filter(function (x) {
			return x.id === id;
		})[0];
	}

	function letterSay(box, on) {
		var a = box.sgArgs;

		if (box.sgSound && !on) {
			box.sgSound.pause();
			box.sgSound = null;
		} else if (on && !box.sgSound && a.sound) {
			box.sgSound = new Audio(String(a.sound));
			box.sgSound.loop = true;
			box.sgSound.volume = a.volume === undefined ? 0.4 : Math.max(0, Math.min(1, Number(a.volume) / 100));
			box.sgSound.play().catch(function () {});
		}
	}

	function letterBack(a, when) {
		var N = window.SgTermNet;
		var store = varObject('sgLetters');

		if (N && !preview && !store.back && String(a.back || '') === when) {
			store.back = 1;
			N.set('letterback', {at: N.now()});
		}
	}

	// Письмо x; full — сразу целиком.
	function letterShow(box, x, full) {
		var a = box.sgArgs;
		var fill = function (s) {
			return String(s).split('{номер}').join(x.num).split('{имя}').join(x.name);
		};

		box.innerHTML = '';
		if (a.title !== '') {
			$('<div class="sg-finale-ask"></div>').text(String(a.title === undefined ? 'ВХОДЯЩИЕ' : a.title)).appendTo(box);
		}
		$('<div class="sg-letters-from"></div>').text(fill(a.from === undefined ? '{номер} · {имя}' : a.from)).appendTo(box);
		if (a.date) {
			$('<div class="sg-letters-date"></div>').text(fill(a.date)).appendTo(box);
		}
		$('<div class="sg-letters-text"></div>').text(full ? x.text : '').appendTo(box);
		$('<div class="sg-letters-why"></div>').text(fill(a.why === undefined ? 'НЕ ДОСТАВЛЕНО' : a.why)).toggleClass('sg-letters-hide', !full).appendTo(box);
		box.sgLetter = {x: x, at: Date.now(), n: 0, full: !!full};
	}

	// Всё показано: листать.
	function letterNav(box, store) {
		var at = box.sgAt === undefined ? store.ids.length - 1 : box.sgAt;
		var x = letterOf(store.ids[at]);

		if (x) {
			letterShow(box, x, true);
		}
		if (store.ids.length > 1) {
			var nav = $('<div class="sg-letters-nav"></div>').appendTo(box);

			[['‹', -1], [null, 0], ['›', 1]].forEach(function (b) {
				if (b[0] === null) {
					$('<span></span>').text(at + 1 + ' / ' + store.ids.length).appendTo(nav);
					return;
				}
				$('<button type="button"></button>').text(b[0]).appendTo(nav).on('click', function () {
					box.sgAt = (at + b[1] + store.ids.length) % store.ids.length;
					letterNav(box, store);
				});
			});
		}
	}

	function letterTick() {
		letterBoxes = letterBoxes.filter(function (box) {
			if (document.body.contains(box)) {
				return true;
			}
			letterSay(box, false);
			return false;
		});

		var box = letterBoxes[0];

		if (!box || preview || !started || restoring || box.sgDone) {
			return;
		}

		var a = box.sgArgs;
		var store = varObject('sgLetters');
		var cur = box.sgLetter;

		if (store.done) {
			box.sgDone = true;
			box.classList.remove('sg-letters-run');
			letterNav(box, store);
			return;
		}
		if (!store.ids) {
			var all = letterAll();

			// связи нет или писем нет — ждём здесь же
			if (!all.length) {
				if (!box.firstChild) {
					$('<div class="sg-letters-empty"></div>').text(String(a.empty === undefined ? 'Сообщений нет.' : a.empty)).appendTo(box);
				}
				return;
			}
			store.ids = all.map(function (x) {
				return x.id;
			});
			store.n = 0;
			letterBack(a, 'start');
			saveVars();
		}
		if (!cur || cur.full && Date.now() - cur.at >= Math.max(0, a.pause === undefined ? 8 : Number(a.pause) || 0) * 1000) {
			if (cur) {
				store.n++;
				saveVars();
			}

			var x = null;

			while (store.n < store.ids.length && !(x = letterOf(store.ids[store.n]))) {
				// после перезагрузки письма приходят от центра не сразу
				if (!letterAll().length) {
					if (!box.firstChild) {
						$('<div class="sg-letters-empty"></div>').text('…').appendTo(box);
					}
					return;
				}
				store.n++;
			}
			if (x) {
				box.classList.add('sg-letters-run');
				letterShow(box, x);
				letterSay(box, true);
				return;
			}
			store.done = 1;
			letterBack(a, 'end');
			if (a.event && window.SgTermNet) {
				window.SgTermNet.event(String(a.event));
			}
			saveVars();
			if (a['goto'] && Story.has(String(a['goto']))) {
				Engine.play(String(a['goto']));
			}
			return;
		}
		if (!cur.full) {
			var chars = Array.from(cur.x.text);
			var n = Math.min(chars.length, Math.floor(((Date.now() - cur.at) / 1000) * Math.max(1, Number(a.speed) || 25)));
			var body = box.querySelector('.sg-letters-text');

			if (n > cur.n) {
				cur.n = n;
				body.textContent = chars.slice(0, n).join('');
				body.scrollTop = body.scrollHeight;
			}
			if (n >= chars.length) {
				cur.full = true;
				cur.at = Date.now();
				letterSay(box, false);
				$(box).find('.sg-letters-why').removeClass('sg-letters-hide');
			}
		}
	}

	Macro.add('sg-letters', {
		handler: function () {
			var box = document.createElement('div');

			box.className = 'sg-letters';
			box.sgArgs = blockArgs(this, [], ['title', 'from', 'date', 'why', 'speed', 'pause', 'sound', 'volume', 'back', 'event', 'goto', 'empty'], []);
			if (preview) {
				letterShow(box, {num: '1', name: 'Персонаж', text: 'Письмо с телефона персонажа — буква за буквой.'}, true);
			} else {
				letterBoxes.push(box);
			}
			this.output.appendChild(box);
		}
	});
	setInterval(letterTick, 40);
	setup.signaly.letterTick = letterTick;

	/* ----- «Цвета»: слово на экране, ответы на телефонах (Экспресс Т27, движок 61; 06, 541 (6); app/05, П-171) ----- */

	// <<sg-ink title "…" button "НАЧАТЬ" seconds 20 pause 4 opts "Красный, Синий" event "…" goto "Экран">> со строками
	// <<sg-ink-row "Жёлтый" ok "Зелёный" color "#22cc44" audio "…" volume 100>>: слово, каким цветом оно написано и сам цвет; запись — голос,
	// который произносит слово. Раунд = строка. Телефонам — ключ центра ink = {id, n, of, opts, ok, at}, ответы — inka:<персонаж>; ответили все,
	// кроме авторежима, или вышло время — итог на pause секунд и следующее слово. Кончили или ушли с экрана — ключ убран.
	var inkBoxes = [];

	function inkRows(box) {
		return box.sgRows.filter(function (r) {
			return String(r.ok || '').trim();
		});
	}

	// Варианты на телефонах: свой список или все цвета и слова строк.
	function inkOpts(box) {
		var own = String(box.sgArgs.opts || '').split(',');
		var out = [];

		inkRows(box).forEach(function (r) {
			own.push(String(r.ok));
			if (!box.sgArgs.opts) {
				own.push(String(r.label || ''));
			}
		});
		own.forEach(function (x) {
			x = x.trim();
			if (x && !out.some(function (y) {
				return netNorm(y) === netNorm(x);
			})) {
				out.push(x);
			}
		});
		return out.sort();
	}

	function inkSay(box, row) {
		if (box.sgSound) {
			box.sgSound.pause();
			box.sgSound = null;
		}
		if (row && row.audio && !preview) {
			box.sgSound = speakHold(new Audio(String(row.audio)));
			box.sgSound.volume = row.volume === undefined ? 1 : Math.max(0, Math.min(1, Number(row.volume) / 100));
			box.sgSound.play().catch(function () {});
		}
	}

	function inkRound(box, store, n) {
		var N = window.SgTermNet;
		var rows = inkRows(box);
		var row = rows[n - 1];
		var now = N ? N.now() : Date.now();
		var opts = inkOpts(box);

		store.n = n;
		store.st = 'ask';
		store.until = now + Math.max(3, Number(box.sgArgs.seconds) || 20) * 1000;
		if (N) {
			N.set('ink', {id: store.id, n: n, of: rows.length, opts: opts, ok: opts.map(netNorm).indexOf(netNorm(row.ok)), at: now});
		}
		saveVars();
		inkDraw(box, store);
		inkSay(box, row);
	}

	function inkClear(store) {
		if (window.SgTermNet) {
			window.SgTermNet.set('ink', null);
		}
		store.id = '';
		saveVars();
	}

	function inkAnswers(store) {
		var st = netState();

		return decisionVoters().map(function (x) {
			return st['inka:' + x.id];
		}).filter(function (v) {
			return v && v.id === store.id && Number(v.n) === store.n;
		});
	}

	function inkDraw(box, store) {
		var a = box.sgArgs;
		var rows = inkRows(box);
		var row = rows[(store.n || 1) - 1];
		var run = !!store.id && !!row;

		box.innerHTML = '';
		box.classList.toggle('sg-ink-run', run);
		if (a.title) {
			$('<div class="sg-finale-ask"></div>').text(String(a.title)).appendTo(box);
		}
		if (run || preview) {
			$('<div class="sg-ink-word"></div>').text(row ? String(row.label || '') : '').css('color', row && row.color ? String(row.color) : '').appendTo(box);
			$('<div class="sg-ink-info"></div>').text(preview ? 'РАУНД 1 / ' + rows.length : '').appendTo(box);
		} else if (!store.done && rows.length) {
			$('<button type="button" class="sg-ink-go"></button>').text(String(a.button || 'НАЧАТЬ')).appendTo(box).on('click', function () {
				store.id = 'ink-' + (window.SgTermNet ? window.SgTermNet.now() : Date.now());
				inkRound(box, store, 1);
			});
		} else if (store.done) {
			$('<div class="sg-ink-info"></div>').text(String(a.end === undefined ? 'ГОТОВО' : a.end)).appendTo(box);
		}
	}

	function inkTick() {
		inkBoxes = inkBoxes.filter(function (box) {
			if (document.body.contains(box)) {
				return true;
			}
			inkSay(box, null);
			return false;
		});

		var store = State.variables.sgInk;
		var box = inkBoxes[0];

		if (preview || !started || restoring || !store || !store.id) {
			return;
		}
		// ушли с экрана посреди игры — телефоны отпустить
		if (!box) {
			inkClear(store);
			return;
		}

		var rows = inkRows(box);
		var now = window.SgTermNet ? window.SgTermNet.now() : Date.now();
		var got = inkAnswers(store);
		var all = decisionVoters().length;
		var row = rows[store.n - 1];

		if (!row) {
			inkClear(store);
			inkDraw(box, store);
			return;
		}
		if (store.st === 'ask' && ((all && got.length >= all) || now >= store.until)) {
			store.st = 'show';
			store.until = now + Math.max(0, box.sgArgs.pause === undefined ? 4 : Number(box.sgArgs.pause) || 0) * 1000;
			saveVars();
		}
		if (store.st === 'ask') {
			$(box).find('.sg-ink-info').text('РАУНД ' + store.n + ' / ' + rows.length + ' · ' + Math.max(0, Math.ceil((store.until - now) / 1000)) + ' с' + (all ? ' · ОТВЕТИЛИ ' + got.length + ' / ' + all : ''));
			return;
		}
		$(box).find('.sg-ink-info').text(String(row.ok).toUpperCase() + ' · ВЕРНО: ' + got.filter(function (v) {
			return v.ok;
		}).length + (all ? ' / ' + all : ''));
		if (now < store.until) {
			return;
		}
		if (store.n < rows.length) {
			inkRound(box, store, store.n + 1);
			return;
		}
		store.done = 1;
		inkClear(store);
		inkSay(box, null);
		inkDraw(box, store);
		if (box.sgArgs.event && window.SgTermNet) {
			window.SgTermNet.event(String(box.sgArgs.event));
		}
		if (box.sgArgs['goto'] && Story.has(String(box.sgArgs['goto']))) {
			Engine.play(String(box.sgArgs['goto']));
		}
	}

	Macro.add('sg-ink', {
		tags: ['sg-ink-row'],
		handler: function () {
			var box = document.createElement('div');

			box.className = 'sg-ink';
			box.sgArgs = blockArgs(this, [], ['title', 'button', 'seconds', 'pause', 'opts', 'end', 'event', 'goto'], []);
			box.sgRows = this.payload.slice(1).map(function (part) {
				return blockArgs({args: part.args}, ['label'], ['ok', 'color', 'audio', 'volume'], []);
			});
			inkBoxes.push(box);
			inkDraw(box, preview ? {} : varObject('sgInk'));
			this.output.appendChild(box);
		}
	});
	setInterval(inkTick, 250);
	setup.signaly.inkTick = inkTick;
	engineStyle.textContent +=
		'.sg-letters, .sg-ink { display: flex; flex-direction: column; gap: 0.7em; }\n' +
		'.sg-letters-from { font-size: 1.25em; font-weight: bold; overflow-wrap: anywhere; }\n' +
		'.sg-letters-date { opacity: 0.75; }\n' +
		'.sg-letters-text { border-left: 2px solid currentColor; font-size: 1.15em; line-height: 1.5; max-height: 55vh; min-height: 9em; overflow: auto; overflow-wrap: anywhere; padding-left: 1em; white-space: pre-wrap; }\n' +
		'.sg-letters-why { color: #ff3322; font-weight: bold; }\n' +
		'.sg-letters-hide { visibility: hidden; }\n' +
		'.sg-letters-nav { align-items: center; display: flex; gap: 1em; justify-content: center; }\n' +
		'.sg-ink { align-items: center; text-align: center; }\n' +
		'.sg-ink-word { font-size: 5em; font-weight: bold; line-height: 1.2; overflow-wrap: anywhere; text-transform: uppercase; }\n' +
		'.sg-ink-info { font-size: 1.4em; min-height: 1.4em; white-space: pre-wrap; }\n' +
		'button.sg-ink-go { font-size: 1.4em; }\n';

	/* ----- Список состояний (шаг 5.1) ----- */

	// Процедуры и системы ИНЖИНАРИУМА: <<sg-list>> с <<sg-state>> (надпись, вид,
	// цвет и действие состояния — одни на весь список) и <<sg-row>> (номер,
	// название, переменная, экран). Состояние строки — значение её переменной:
	// пустая считается 0, значения нет в списке — первое состояние. Значение
	// меняется кодом или клавишей, поэтому строка перерисовывается сама.
	// В предпросмотре строки показаны в разных состояниях: видны все сразу.
	var listTimer = 0;

	function listFill(text, row) {
		return String(text === undefined ? '' : text)
			.split('{номер}')
			.join(String(row.num === undefined ? '' : row.num))
			.split('{название}')
			.join(String(row.name === undefined ? '' : row.name));
	}

	function listIndex(info) {
		var states = info.list.states;

		if (preview) {
			return info.index % states.length;
		}

		var value = info.row['var'] ? State.getVar(String(info.row['var'])) : undefined;
		var text = value === undefined || value === null || value === false ? '0' : value === true ? '1' : String(value);

		for (var i = 0; i < states.length; i++) {
			if (String(states[i].value) === text) {
				return i;
			}
		}
		return 0;
	}

	function listSpan(cls, text) {
		var span = document.createElement('span');

		span.className = cls;
		span.textContent = text;
		return span;
	}

	function listDraw(item) {
		var info = item.sgList;
		var list = info.list;
		var row = info.row;
		var index = listIndex(info);
		var st = list.states[index];
		var key = row.key && st.keykind;
		var kind = key ? st.keykind : st.kind;
		var color = key ? '' : st.color;
		var label = listFill(st.label, row);
		var name = String(row.name || row.num || '');
		var way = st['do'];
		var go = way === 'row' ? row.passage : way ? '' : st.goto;
		var body = listFill(st.text, row);
		var tile = list.form === 'tile';
		var inner = item;
		var el;

		info.state = index;
		item.textContent = '';
		go = go && Story.has(String(go)) ? String(go) : '';
		if (way === 'window' && row.passage && Story.has(String(row.passage))) {
			body +=
				'<<sg-open ' +
				JSON.stringify(listFill(st.title || '{название}', row)) +
				' passage ' +
				JSON.stringify(String(row.passage)) +
				'>><</sg-open>>';
		}
		if (kind) {
			inner = document.createElement('span');
			inner.className = String(kind);
			item.appendChild(inner);
		}
		if (tile && !go && !body) {
			el = document.createElement('div');
			el.className = 'sg-tile';
			inner.appendChild(el);
		} else {
			var tag = list.form === 'button' ? 'button' : 'link';

			$(inner).wiki(
				'<<' + tag + ' ' + JSON.stringify(label || name || '—') + (go ? ' ' + JSON.stringify(go) : '') + '>>' + body + '<</' + tag + '>>'
			);
			el = inner.querySelector('a, button');
			if (el && tile) {
				el.classList.add('sg-tile');
				el.textContent = '';
			}
		}
		if (!el) {
			return;
		}
		if (tile) {
			el.appendChild(listSpan('sg-tile-name', listFill('{название}', row) || name));
			el.appendChild(listSpan('sg-tile-status', label));
		}
		// Правило «Доступа»: у строки — её название, у состояния со своим
		// экраном — надпись состояния (она одна на весь список).
		el.setAttribute('data-sg-label', way || !st.goto ? name : String(st.label || ''));
		if (color) {
			el.classList.add('sg-list-color');
			el.style.setProperty('--sg-state', String(color));
		}
	}

	function listTick() {
		var items = document.querySelectorAll('.sg-list-item');

		for (var i = 0; i < items.length; i++) {
			if (items[i].sgList && listIndex(items[i].sgList) !== items[i].sgList.state) {
				listDraw(items[i]);
			}
		}
	}

	Macro.add('sg-list', {
		tags: ['sg-state', 'sg-row'],
		handler: function () {
			var a = blockArgs(this, [], ['form', 'columns'], []);
			var list = {form: a.form === 'button' || a.form === 'tile' ? a.form : 'link', states: [], rows: []};
			var columns = Math.max(1, Math.round(Number(a.columns)) || 1);
			var grid = document.createElement('div');

			this.payload.slice(1).forEach(function (part) {
				if (part.name === 'sg-state') {
					var st = blockArgs({args: part.args}, ['value'], ['label', 'kind', 'color', 'keykind', 'do', 'goto', 'title'], []);

					st.text = trimContent(part.contents);
					list.states.push(st);
				} else {
					list.rows.push(blockArgs({args: part.args}, ['num', 'name'], ['var', 'passage'], ['key']));
				}
			});
			grid.className = 'sg-list-grid' + (list.form === 'tile' ? ' sg-list-tiles' : '');
			grid.style.gridTemplateColumns = 'repeat(' + columns + ', minmax(0, 1fr))';
			if (list.states.length) {
				list.rows.forEach(function (row, index) {
					var item = document.createElement('div');

					item.className = 'sg-list-item';
					item.sgList = {list: list, row: row, index: index, state: -1};
					grid.appendChild(item);
					listDraw(item);
				});
			}
			this.output.appendChild(grid);
			if (!listTimer && !preview) {
				listTimer = setInterval(listTick, 250);
			}
		}
	});

	/* ----- Музыка: каталог, общий плеер, громкость, музыка экрана (шаг 7.1) ----- */

	// Каталог — пассажи с тегом sg-music: <<sg-music>>, <<sg-folder>>, <<sg-track>>.
	// Звучит один трек (ответ 3А), громкость одна, 0–99 (ответ 4А). Состояние —
	// $sgMusic = {vol, auto, cur, playing, pos: {трек: секунды}, seen: {трек: 1},
	// last: {ambient, radio}}. Плеер — свой Audio, мимо SimpleAudio: кнопки A–E
	// старого вида его не трогают. После сбоя музыку включает мастер (решение 37).
	var musCollect = null;
	var musTable = null;
	// duck — приглушение звуком-сигналом (сессия 30: и общий плеер, и эфир; было только SimpleAudio).
	var mus = {audio: null, id: '', mult: 1, duck: 1, pre: null, rev: null, timers: [], ramps: [], screen: [], fresh: true};
	var volItems = [];
	var volTimer = null;

	function musNum(value, fallback) {
		var n = Number(String(value === undefined ? '' : value).replace(',', '.'));

		return value !== undefined && value !== '' && isFinite(n) ? n : fallback;
	}

	function musClamp(n) {
		return Math.max(0, Math.min(99, Math.round(Number(n) || 0)));
	}

	Macro.add('sg-music', {
		handler: function () {
			if (musCollect) {
				musCollect.settings = blockArgs(this, [], ['volume', 'spin', 'vote', 'votesec', 'votetitle', 'votech'], ['auto']);
			}
		}
	});

	Macro.add('sg-folder', {
		handler: function () {
			if (musCollect) {
				var a = blockArgs(this, ['name'], ['section', 'tip'], ['playlist']);

				musCollect.folders.push({
					name: String(a.name || ''),
					section: a.section === 'radio' || a.section === 'air' || a.section === 'jam' ? a.section : 'ambient',
					tip: a.tip ? String(a.tip) : '',
					// В3 (движок 57; 06, 525 (4)): плейлисты встроены в радио — такая папка участвует в голосовании, как «Атмосфера»
					playlist: !!a.playlist,
					tracks: []
				});
			}
		}
	});

	Macro.add('sg-track', {
		tags: null,
		handler: function () {
			if (!musCollect) {
				return;
			}

			var a = blockArgs(this, ['name', 'src'], ['pre', 'wait', 'tail', 'prevolume', 'start', 'gain', 'to', 'width', 'text', 'reverse'], []);

			if (!musCollect.folders.length) {
				musCollect.folders.push({name: 'Музыка', section: 'ambient', tracks: []});
			}
			musCollect.folders[musCollect.folders.length - 1].tracks.push({
				name: String(a.name || ''),
				src: String(a.src || ''),
				pre: a.pre ? String(a.pre) : '',
				wait: Math.max(0, musNum(a.wait, 3)),
				tail: Math.max(0, musNum(a.tail, 2)),
				prevolume: Math.max(0, Math.min(100, musNum(a.prevolume, 100))),
				start: a.start === undefined ? undefined : musClamp(a.start),
				when: trimContent(this.payload[0].contents),
				// Шаг 7.3: громкость файла (ответ 2А); у передачи эфира — куда после поимки,
				// ширина слышимости и своё сообщение.
				gain: Math.max(1, Math.min(100, musNum(a.gain, 100))),
				to: a.to ? String(a.to) : '',
				width: Math.max(0.1, Math.min(20, musNum(a.width, 1.5))),
				text: a.text ? String(a.text) : '',
				// Шаг 7.4, ответ 2А: свой файл «что слышно задом наперёд»; нет — копия программы.
				rev: a.reverse ? String(a.reverse) : ''
			});
		}
	});

	function music() {
		if (musTable !== null) {
			return musTable;
		}

		var c = {settings: {}, folders: []};

		musCollect = c;
		Story.filter(function (p) {
			return p.tags.indexOf('sg-music') !== -1;
		}).forEach(function (p) {
			try {
				new Wikifier(document.createDocumentFragment(), p.text);
			} catch (e) {
				console.error('СИГНАЛЫ: музыка', e);
			}
		});
		musCollect = null;
		// Сессия 30: папки раздела «Помехи» (section jam) названы по видам радио — в byName их нет,
		// у их треков id «jam:Вид/Трек»; jamsByView — помехи каждого вида.
		var jamFolders = c.folders.filter(function (f) {
			return f.section === 'jam';
		});

		c.folders = c.folders.filter(function (f) {
			return f.section !== 'jam';
		});
		// Терминал-11 (06, 931): записи файлов, выданных до игры, — не в эфире: ни передачей, ни помехой.
		c.folders.concat(jamFolders).forEach(function (f) {
			if (f.section === 'air' || f.section === 'jam') {
				f.tracks = f.tracks.filter(function (t) {
					return !preAir(t.src);
				});
			}
		});
		musTable = {
			volume: musClamp(musNum(c.settings.volume, 30)),
			spin: Math.max(0, musNum(c.settings.spin, 0.8)),
			auto: !!c.settings.auto,
			// Экспресс Т25 (06, 525, 885): голосование по окончании плейлиста — сколько вариантов (0 — нет), секунд, в каких главах
			vote: Math.max(0, Math.min(6, Math.round(musNum(c.settings.vote, 0)))),
			voteSec: Math.max(5, musNum(c.settings.votesec, 30)),
			voteTitle: c.settings.votetitle === undefined ? 'МУЗЫКА' : String(c.settings.votetitle),
			voteCh: String(c.settings.votech === undefined ? '' : c.settings.votech).split(',').map(Number).filter(Boolean),
			folders: c.folders,
			byId: {},
			byName: {},
			air: [],
			jamsByView: {}
		};
		c.folders.forEach(function (f) {
			musTable.byName[f.name] = f;
		});
		// Шаг 7.3, ответ 1Б: вложенная папка — путь через «/»; раздел — как у папки выше.
		c.folders.forEach(function (f) {
			f.parent = musParent(f.name);
		});
		c.folders.slice().sort(function (x, y) {
			return x.name.split('/').length - y.name.split('/').length;
		}).forEach(function (f) {
			if (f.parent) {
				f.section = musTable.byName[f.parent].section;
			}
		});
		c.folders.forEach(function (f) {
			f.tracks.slice().forEach(function (t) {
				t.id = f.name + '/' + t.name;
				t.folder = f;
				musTable.byId[t.id] = t;
				if (f.section === 'air') {
					// Передача эфира: в каталоге — в своей папке радио, когда поймана.
					var home = t.to && musTable.byName[t.to];

					t.air = true;
					musTable.air.push(t);
					if (home && home.section === 'radio') {
						t.folder = home;
						home.tracks.push(t);
					} else {
						t.only = true;
					}
				}
			});
		});
		musJams(jamFolders);
		return musTable;
	}

	// Терминал-11 (06, 931): запись (или видео) сюжетного файла, выданного до игры (глава 0; и его «М»), — по имени файла без
	// папок и расширения: «media/audio/X.flac» и «media/app/X.mp3» — одна запись. То же — preFiles в signaly-app-story.ts.
	var preAirNames = null;

	function preAirBase(src) {
		return String(src === undefined || src === null ? '' : src).trim().replace(/^.*[\\/]/, '').replace(/\.[^.]*$/, '').toLowerCase();
	}

	function preAir(src) {
		if (!preAirNames) {
			var table = revealBlocks();

			preAirNames = {};
			Object.keys(table).forEach(function (id) {
				var b = table[id];
				var pair = b.more.mOf ? table[String(b.more.mOf)] : null;

				if (!b.more.story || !(b.chapter === 0 || (pair && pair !== b && pair.chapter === 0))) {
					return;
				}
				[b.more.audio, b.more.flash].concat(b.items.filter(function (i) {
					return i.type === 'audio';
				}).map(function (i) {
					return i.file;
				})).forEach(function (f) {
					if (preAirBase(f)) {
						preAirNames['f:' + preAirBase(f)] = true;
					}
				});
			});
		}
		return preAirNames['f:' + preAirBase(src)] === true;
	}

	setup.signaly.preAir = preAir;

	// Помехи по видам радио (сессия 30). Нет папки — старая запись jam у вида. Пойманная помеха —
	// трек папки радио «Помехи» (своя папка радио «Помехи» — она, иначе папка появляется сама).
	function musJams(jamFolders) {
		var views = radioViews();
		var home = null;

		radioOrder.forEach(function (name) {
			var view = views[name];

			if (view.type === 'broken' || !view.jams.length || jamFolders.some(function (f) {
				return f.name === name;
			})) {
				return;
			}
			view.jams = view.jams.filter(function (j) {
				return !preAir(j.src);
			});

			var used = {};

			jamFolders.push({name: name, section: 'jam', tip: '', tracks: view.jams.map(function (j) {
				var base = String(j.src).replace(/^.*\//, '').replace(/\.[^.]*$/, '') || j.src;
				var nm = base;

				for (var n = 2; used[nm]; n++) {
					nm = base + ' ' + n;
				}
				used[nm] = 1;
				return {name: nm, src: j.src, pre: '', wait: 3, tail: 2, prevolume: 100, start: undefined, when: '', gain: Math.max(1, j.volume), to: '', width: j.width, text: '', rev: ''};
			})});
		});
		jamFolders.forEach(function (f) {
			if (!f.tracks.length) {
				return;
			}
			if (!home) {
				home = musTable.byName['Помехи'];
				if (!home || home.section !== 'radio') {
					home = {name: 'Помехи', section: 'radio', tip: '', tracks: [], parent: '', virtual: true};
					musTable.folders.push(home);
					musTable.byName[home.name] = home;
				}
			}
			musTable.jamsByView[f.name] = f.tracks;
			f.tracks.forEach(function (t) {
				t.id = 'jam:' + f.name + '/' + t.name;
				t.air = true;
				t.jam = true;
				t.view = f.name;
				t.folder = home;
				musTable.byId[t.id] = t;
				home.tracks.push(t);
			});
		});
	}

	// Папка выше: ближайшая существующая по пути, иначе '' (верхняя).
	function musParent(name) {
		var parts = name.split('/');

		while (parts.length > 1) {
			parts.pop();
			if (musTable.byName[parts.join('/')]) {
				return parts.join('/');
			}
		}
		return '';
	}

	// Есть ли в папке или во вложенных хоть один видимый трек.
	function musDeep(f) {
		return f.tracks.some(musVisible) || music().folders.some(function (c) {
			return c.name.indexOf(f.name + '/') === 0 && c.tracks.some(musVisible);
		});
	}

	function musState() {
		var st = varObject('sgMusic');

		if (st.vol === undefined) {
			st.vol = music().volume;
			st.auto = music().auto;
		}
		['pos', 'seen', 'last', 'lastIn', 'done', 'from', 'caught'].forEach(function (key) {
			if (!st[key] || typeof st[key] !== 'object') {
				st[key] = {};
			}
		});
		// После сбоя страница новая: что играло, уже молчит (музыку включает мастер);
		// поиск в эфире тоже выключен.
		if (mus.fresh) {
			mus.fresh = false;
			st.playing = false;
			st.scan = false;
			st.dec = false;
		}
		return st;
	}

	// Передача эфира видна в каталоге, когда поймана; условие у неё — для эфира (musCond).
	function musVisible(t) {
		if (t.air) {
			return !preview && !!musState().caught[t.id];
		}
		return musCond(t);
	}

	function musCond(t) {
		if (!t.when) {
			return true;
		}
		try {
			return !!Scripting.evalTwineScript(t.when);
		} catch (e) {
			console.error('СИГНАЛЫ: условие трека «' + t.id + '»', e);
			return false;
		}
	}

	function musFolder(name) {
		return music().byName[name];
	}

	function musFirst(folders) {
		for (var i = 0; i < folders.length; i++) {
			var list = folders[i].tracks.filter(musVisible);

			if (list.length) {
				return list[0].id;
			}
		}
		return '';
	}

	function musChanged() {
		saveVars();
		volDrawAll();
		radioDrawAll();
		ambDrawAll();
	}

	/* ----- Реверс (шаг 7.4) ----- */

	// Длина треков, секунды: узнаётся при загрузке (для прогресса и реверса).
	var musDur = {};

	// Развёрнутый файл трека: свой (ответ 2А) или копия программы (ответ 1А) —
	// media/audio/reverse/<путь внутри media/audio без расширения>.wav
	// (то же правило — reversePath в signaly-reverse.ts).
	function musRevSrc(t) {
		if (t.rev) {
			return t.rev;
		}

		var src = String(t.src).replace(/^\.\//, '');
		var rel = src.indexOf('media/audio/') === 0 ? src.slice(12) : src.indexOf('media/') === 0 ? src.slice(6) : src;

		return 'media/audio/reverse/' + rel.replace(/\.[^./]*$/, '') + '.wav';
	}

	// Длина трека; не знаем — узнать в фоне (вернётся 0).
	function musLength(t) {
		if (musDur[t.id]) {
			return musDur[t.id];
		}
		if (mus.audio && mus.id === t.id && isFinite(mus.audio.duration) && mus.audio.duration > 0) {
			musDur[t.id] = mus.audio.duration;
			return musDur[t.id];
		}
		if (!preview && !musDur['?' + t.id]) {
			musDur['?' + t.id] = 1;

			var probe = new Audio();

			probe.preload = 'metadata';
			probe.addEventListener('loadedmetadata', function () {
				if (isFinite(probe.duration) && probe.duration > 0) {
					musDur[t.id] = probe.duration;
				}
			}, {once: true});
			probe.src = t.src;
		}
		return 0;
	}

	// Где трек, пока звучит задом наперёд: место в развёрнутом файле → место в прямом
	// (по доле длины: свой файл с посланием может быть другой длины).
	function revPosition(rev) {
		if (!rev.ok) {
			return rev.at;
		}

		var q = rev.audio.ended ? rev.rdur : rev.audio.currentTime;

		return Math.max(0, (rev.rdur - q) * rev.dur / rev.rdur);
	}

	// Ответ 4А: пока кнопка зажата — трек задом наперёд с обычной скоростью, место едет
	// назад; дошли до начала — тишина, пока держат.
	function revStart() {
		var st = musState();
		var t = music().byId[st.cur];

		if (preview || !t || t.folder.section !== 'radio' || mus.rev) {
			return;
		}

		var at = mus.audio && mus.id === t.id ? mus.audio.currentTime : Number(st.pos[t.id]) || 0;
		var dur = musLength(t);

		musHalt(true);
		if (st.scan) {
			st.scan = false;
			airStop();
		}

		var audio = new Audio(musRevSrc(t));
		var rev = {audio: audio, t: t, at: at, dur: dur, rdur: 0, ok: false};

		audio.preload = 'auto';
		audio.addEventListener('loadedmetadata', function () {
			if (mus.rev !== rev || !isFinite(audio.duration) || audio.duration <= 0) {
				return;
			}
			rev.rdur = audio.duration;
			rev.dur = rev.dur || musLength(t) || audio.duration;
			audio.currentTime = Math.max(0, Math.min(audio.duration, audio.duration - rev.at * audio.duration / rev.dur));
			rev.ok = true;
			audio.play().catch(function () {});
		}, {once: true});
		audio.addEventListener('error', function () {
			// Сессия 30, ответ 5А: копии нет — строка пишет, пока держат.
			rev.err = true;
			musChanged();
			console.warn('СИГНАЛЫ: нет развёрнутого файла «' + audio.getAttribute('src') + '» для трека «' + t.id + '»');
		});
		mus.rev = rev;
		mus.id = t.id;
		st.cur = t.id;
		st.playing = true;
		musApply();
		musChanged();
	}

	// Отпустили — трек играет вперёд с нового места (без предзвука).
	function revEnd() {
		var rev = mus.rev;

		if (preview || !rev) {
			return;
		}

		var pos = revPosition(rev);

		rev.audio.pause();
		mus.rev = null;
		musState().pos[rev.t.id] = pos;
		musPlay(rev.t.id, 0, true);
	}

	// Текущий трек, где он и сколько длится — для полосы прогресса.
	function musWhere() {
		var st = radioState();
		var t = music().byId[st.cur];

		if (!t || preview) {
			return null;
		}

		var pos = mus.rev && mus.rev.t === t ? revPosition(mus.rev) : mus.audio && mus.id === t.id ? mus.audio.currentTime : Number(st.pos[t.id]) || 0;

		return {t: t, pos: pos, dur: musLength(t)};
	}

	// Перемотка полосой прогресса (ответ 5Б): и на паузе — место запоминается.
	function musSeek(frac) {
		var w = musWhere();

		if (!w || !w.dur || mus.rev) {
			return;
		}

		var pos = Math.max(0, Math.min(w.dur - 0.05, frac * w.dur));

		if (mus.audio && mus.id === w.t.id) {
			mus.audio.currentTime = pos;
		}
		musState().pos[w.t.id] = pos;
		saveVars();
	}

	// Громкость файла трека (шаг 7.3, ответ 2А), 1–100 %.
	function musGain(id) {
		var t = music().byId[id];

		return t ? t.gain / 100 : 1;
	}

	function musApply() {
		var master = (musState().vol / 99) * mus.duck;

		if (mus.audio) {
			mus.audio.volume = Math.max(0, Math.min(1, master * mus.mult * musGain(mus.id)));
		}
		if (mus.rev) {
			mus.rev.audio.volume = Math.max(0, Math.min(1, master * musGain(mus.rev.t.id)));
		}
		if (mus.pre) {
			mus.pre.volume = Math.max(0, Math.min(1, master * mus.pre.sgLevel));
		}
	}

	function musClear() {
		mus.timers.forEach(clearTimeout);
		mus.timers = [];
		if (mus.pre) {
			mus.pre.pause();
			mus.pre = null;
		}
	}

	// Плавно: from → to за seconds; step(значение) на каждом шаге, done в конце.
	function musRamp(from, to, seconds, step, done) {
		var start = Date.now();
		var ramp = {};

		ramp.timer = setInterval(function () {
			var k = seconds > 0 ? Math.min(1, (Date.now() - start) / (seconds * 1000)) : 1;

			step(from + (to - from) * k);
			if (k >= 1) {
				clearInterval(ramp.timer);
				mus.ramps.splice(mus.ramps.indexOf(ramp), 1);
				if (done) {
					done();
				}
			}
		}, 50);
		mus.ramps.push(ramp);
		return ramp;
	}

	// Остановить текущий трек (место запоминается); silent — не трогать «играет».
	function musHalt(keepPlace) {
		var st = musState();

		musClear();
		if (mus.rise) {
			clearInterval(mus.rise.timer);
			mus.rise = null;
		}
		if (mus.audio) {
			st.pos[mus.id] = keepPlace && !mus.audio.ended ? mus.audio.currentTime : 0;
			mus.audio.pause();
			mus.audio = null;
		}
		if (mus.rev) {
			// Шаг 7.4: реверс прервало другое действие — место там, куда доехали назад.
			st.pos[mus.rev.t.id] = keepPlace ? revPosition(mus.rev) : 0;
			mus.rev.audio.pause();
			mus.rev = null;
		}
		mus.mult = 1;
	}

	// quiet — без предзвука (шаг 7.4: трек играет дальше после реверса).
	function musPlay(id, rise, quiet) {
		var t = music().byId[id];
		var st = musState();

		if (!t || preview) {
			return;
		}
		musRun(t);
		musHalt(true);
		// Шаг 7.3, ответ 7А: включили трек — поиск в эфире выключается.
		if (st.scan) {
			st.scan = false;
			airStop();
		}
		st.cur = id;
		st.playing = true;
		st.last[t.folder.section] = id;
		st.lastIn[t.folder.name] = id;
		if (!st.seen[id]) {
			st.seen[id] = 1;
			if (t.start !== undefined) {
				st.vol = musClamp(t.start);
			}
		}

		var audio = new Audio(t.src);
		var at = Number(st.pos[id]) || 0;

		audio.preload = 'auto';
		if (at > 0) {
			audio.addEventListener('loadedmetadata', function () {
				if (at < audio.duration) {
					audio.currentTime = at;
				}
			}, {once: true});
		}
		audio.addEventListener('ended', function () {
			if (mus.audio === audio) {
				musEnded(id);
			}
		});
		audio.addEventListener('loadedmetadata', function () {
			if (isFinite(audio.duration) && audio.duration > 0) {
				musDur[id] = audio.duration;
			}
		}, {once: true});
		mus.audio = audio;
		mus.id = id;
		mus.mult = rise > 0 ? 0 : 1;
		musApply();

		var go = function () {
			if (mus.audio !== audio) {
				return;
			}
			audio.play().catch(function (e) {
				console.warn('СИГНАЛЫ: трек «' + id + '»', e);
			});
			if (rise > 0) {
				mus.rise = musRamp(0, 1, rise, function (k) {
					mus.mult = k;
					musApply();
				}, function () {
					mus.rise = null;
				});
			}
		};

		if (t.pre && !quiet) {
			// Предзвук: сначала он, через wait секунд — трек, ещё tail секунд — оба.
			var pre = new Audio(t.pre);

			pre.sgLevel = t.prevolume / 100;
			mus.pre = pre;
			musApply();
			pre.play().catch(function () {});
			mus.timers.push(setTimeout(go, t.wait * 1000));
			mus.timers.push(setTimeout(function () {
				if (mus.pre === pre) {
					pre.pause();
					mus.pre = null;
				}
			}, (t.wait + t.tail) * 1000));
		} else {
			go();
		}
		musChanged();
	}

	function musEnded(id) {
		var st = musState();
		var t = music().byId[id];

		st.pos[id] = 0;
		// Шаг 7.2, ответ 7А: прослушан — доигран до конца хотя бы раз.
		st.done[id] = 1;
		mus.audio = null;
		if (musListEnd(t)) {
			return;
		}
		if (st.auto && t) {
			// «АВТО»: следующий трек той же папки, после последнего — первый.
			var next = musAfter(t);

			if (next) {
				st.pos[next.id] = 0;
				musPlay(next.id);
				return;
			}
		}
		st.playing = false;
		musChanged();
	}

	// Следующий трек папки: по порядку (после последнего — первый) или, при
	// «Случайно» (шаг 7.2, ответ 6А), случайный, кроме текущего.
	function musAfter(t) {
		var list = t.folder.tracks.filter(musVisible);
		// Сессия 30: у радио своё «СЛУЧАЙНО» (rshuffle), у Атмосферы — своё (shuffle).
		var random = t.folder.section === 'radio' ? musState().rshuffle : musState().shuffle;

		if (random && list.length > 1) {
			var others = list.filter(function (x) {
				return x !== t;
			});
			// Экспресс Т25: с голосованием плейлист кончается, когда звучали все, — ещё не звучавшие первыми
			var run = musState().run;
			var fresh = musVoteOn(t) && run && run.folder === t.folder.name ? others.filter(function (x) {
				return !run.played[x.id];
			}) : [];

			others = fresh.length ? fresh : others;

			return others[Math.floor(Math.random() * others.length)];
		}
		return list[(list.indexOf(t) + 1) % list.length] || list[0];
	}

	/* Голосование за музыку (Экспресс Т25, движок 54; 06, 525, 885). Плейлист — папка «Атмосферы» или папка радио с отметкой playlist (В3). Доиграл последний трек (при
	   «СЛУЧАЙНО» — прозвучали все) и включено «АВТО» — телефонам окно с несколькими ещё не прослушанными плейлистами (ключ vote, win,
	   quiet: итог — на терминале); проголосовали все или вышло время — играет выбранный, поровну или никто — случайный из них.
	   Включили музыку на терминале — голосования нет, оно будет после этого плейлиста; выбранный голосованием и заменённый вручную
	   считается прослушанным. Прослушаны все — с начала, кроме только что доигравшего. $sgMusic: run = {folder, played, voted}, heard
	   = {плейлист: 1}, vote = {id, list, until, from, result}. */
	var musVoteOwn = '';
	var musVoteLayer = null;
	var musVoting = false;

	function musIsList(f) {
		return f.section === 'ambient' || (f.section === 'radio' && !!f.playlist);
	}

	function musVoteOn(t) {
		var m = music();

		return m.vote > 0 && !!t && musIsList(t.folder) && (!m.voteCh.length || m.voteCh.indexOf(revealChapter()) !== -1);
	}

	// Включили трек: новый плейлист — счёт с начала; начатое голосование отменяется.
	function musRun(t) {
		var st = musState();

		if (st.vote && !musVoting) {
			musVoteStop();
		}
		if (!musIsList(t.folder)) {
			return;
		}
		if (!st.run || st.run.folder !== t.folder.name) {
			if (st.run && st.run.voted) {
				st.heard = st.heard || {};
				st.heard[st.run.folder] = 1;
			}
			st.run = {folder: t.folder.name, played: {}, voted: musVoting ? 1 : 0};
		}
	}

	function musVoteTell(on) {
		var st = musState();
		var N = window.SgTermNet;

		if (N && st.vote && st.vote.id) {
			N.set('vote', {on: on, id: st.vote.id, title: music().voteTitle, options: st.vote.names, until: st.vote.until, to: [], term: '', win: true, quiet: true});
		}
	}

	function musVoteStop() {
		var st = musState();

		if (st.vote && st.vote.result === undefined) {
			musVoteTell(false);
		}
		st.vote = null;
		musVoteDraw();
	}

	// Трек доиграл: был последним в плейлисте — начать голосование (true — дальше решает оно).
	function musListEnd(t) {
		var st = musState();
		var m = music();

		if (!t || !st.auto || !musVoteOn(t) || t.folder.virtual) {
			return false;
		}

		var tracks = t.folder.tracks.filter(musVisible);

		st.run = st.run && st.run.folder === t.folder.name ? st.run : {folder: t.folder.name, played: {}, voted: 0};
		st.run.played[t.id] = 1;
		if ((t.folder.section === 'radio' ? st.rshuffle : st.shuffle) ? tracks.some(function (x) {
			return !st.run.played[x.id];
		}) : tracks.indexOf(t) < tracks.length - 1) {
			return false;
		}
		st.heard = st.heard || {};
		st.heard[t.folder.name] = 1;

		var free = function () {
			return m.folders.filter(function (f) {
				return musIsList(f) && !f.virtual && f !== t.folder && !st.heard[f.name] && f.tracks.some(musVisible);
			});
		};
		var list = free();

		if (!list.length) {
			st.heard = {};
			st.heard[t.folder.name] = 1;
			list = free();
		}
		if (!list.length) {
			// других плейлистов нет — тот же с начала
			st.run = null;
			return false;
		}
		for (var i = list.length - 1; i > 0; i--) {
			var j = Math.floor(Math.random() * (i + 1));
			var x = list[i];

			list[i] = list[j];
			list[j] = x;
		}
		list = list.slice(0, Math.max(2, m.vote));

		var leaf = function (f) {
			return f.name.split('/').pop();
		};

		st.vote = {
			list: list.map(function (f) {
				return f.name;
			}),
			names: list.map(function (f) {
				return list.some(function (g) {
					return g !== f && leaf(g) === leaf(f);
				}) ? f.name : leaf(f);
			}),
			id: '',
			until: 0
		};
		musVoteOwn = 'now';
		st.playing = false;
		musChanged();
		musVoteTick();
		return true;
	}

	// Звучит что-то важнее музыки: пауза главы, порицание, сцена, объявление.
	function musVoteHold() {
		return !!(sayNow || dayLayer || shameLayer || sceneAudio || thanksLayer);
	}

	function musVoteTick() {
		if (preview || !started || restoring || !State.passage) {
			return;
		}

		var st = musState();
		var v = st.vote;
		var N = window.SgTermNet;

		if (!v) {
			musVoteDraw();
			return;
		}

		var now = N ? N.now() : Date.now();
		var net = netState();

		if (v.result === undefined && !v.id) {
			var other = net.vote;

			// один вариант или телефонов нет — без голосования; идёт другое голосование — подождать
			if (v.list.length < 2 || !N || !N.on || !decisionVoters().length) {
				v.result = 0;
				v.at = now;
				v.alone = 1;
			} else if (!(other && other.on && Number(other.until) > now)) {
				v.id = 'music-' + now;
				v.until = now + music().voteSec * 1000;
				musVoteTell(true);
			}
			saveVars();
		} else if (v.result === undefined) {
			var pre = 'v:' + v.id + ':';
			var count = v.list.map(function () {
				return 0;
			});
			var got = Object.keys(net).filter(function (k) {
				return k.indexOf(pre) === 0 && net[k] !== null && count[Number(net[k])] !== undefined;
			});
			var all = decisionVoters();

			if (now >= v.until || (all.length && all.every(function (a) {
				return got.indexOf(pre + a.id) !== -1;
			}))) {
				got.forEach(function (k) {
					count[Number(net[k])]++;
				});

				var top = Math.max.apply(null, count);
				var best = count.map(function (n, i) {
					return n === top ? i : -1;
				}).filter(function (i) {
					return i !== -1;
				});

				v.count = count;
				musVoteTell(false);
				v.result = best[Math.floor(Math.random() * best.length)];
				v.at = now;
				saveVars();
			}
		}
		if (v.result !== undefined && !v.played && !musVoteHold()) {
			var id = musFirstOf(v.list[v.result]);

			v.played = 1;
			if (id && musVoteOwn) {
				musVoting = true;
				st.pos[id] = 0;
				musPlay(id);
				musVoting = false;
			} else if (id) {
				// терминал перезапустили посреди голосования — музыку, как всегда после сбоя, включает мастер
				st.cur = id;
				st.last.ambient = id;
			}
			v.at = now;
			saveVars();
		}
		if (v.played && now - v.at > 6000) {
			st.vote = null;
			saveVars();
		}
		musVoteDraw();
	}

	// Первый трек плейлиста; при «СЛУЧАЙНО» — случайный.
	function musFirstOf(name) {
		var f = musFolder(name);
		var list = f ? f.tracks.filter(musVisible) : [];

		return list.length ? list[musState().shuffle ? Math.floor(Math.random() * list.length) : 0].id : '';
	}

	// Окошко на терминале: варианты и отсчёт, потом — что выбрали (6 секунд). Щелчкам не мешает.
	function musVoteDraw() {
		var v = musState().vote;
		var shown = v && !v.alone && (v.id || v.result !== undefined);
		var voteNew = false;

		if (!shown) {
			if (musVoteLayer) {
				musVoteLayer.remove();
				musVoteLayer = null;
				topBar('vote', null);
			}
			return;
		}
		if (!musVoteLayer || !document.body.contains(musVoteLayer) || musVoteLayer.getAttribute('data-id') !== v.id) {
			if (musVoteLayer) {
				musVoteLayer.remove();
			}
			musVoteLayer = $('<div class="sg-mus-vote" role="status"><div class="sg-mus-vote-title"></div></div>').attr('data-id', v.id).appendTo(document.body)[0];
			$(musVoteLayer).find('.sg-mus-vote-title').text(music().voteTitle);
			v.names.forEach(function (n) {
				$('<div class="sg-mus-vote-row"></div>').text(n).appendTo(musVoteLayer);
			});
			$('<div class="sg-mus-vote-left"></div>').appendTo(musVoteLayer);
			voteNew = true;
		}

		var N = window.SgTermNet;
		var left = Math.max(0, Math.ceil((v.until - (N ? N.now() : Date.now())) / 1000));

		$(musVoteLayer).toggleClass('sg-mus-vote-done', v.result !== undefined).find('.sg-mus-vote-row').each(function (i) {
			$(this).toggleClass('sg-mus-vote-win', v.result === i);
		});
		$(musVoteLayer).find('.sg-mus-vote-left').text(v.result === undefined ? Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2) : '');
		if (voteNew) {
			topBar('vote', musVoteLayer);
		}
	}

	setup.signaly.musicVoteTick = musVoteTick;
	if (!preview) {
		setInterval(musVoteTick, 500);
	}
	engineStyle.textContent +=
		'.sg-mus-vote { background: var(--sg-win-bg, #000); border: 2px solid currentColor; box-sizing: border-box; display: flex; flex-wrap: wrap; gap: 0.2em 1.4em; padding: 0.4em 1em; pointer-events: none; position: fixed; z-index: 9000; }\n' +
		'.sg-mus-vote-title { flex: 1 1 100%; font-weight: bold; letter-spacing: 0.08em; }\n' +
		'.sg-mus-vote-left { font-variant-numeric: tabular-nums; margin-left: auto; }\n' +
		'.sg-mus-vote-done .sg-mus-vote-row { opacity: 0.4; }\n' +
		'.sg-mus-vote-done .sg-mus-vote-win { font-weight: bold; opacity: 1; text-shadow: 0 0 0.6em currentColor; }\n';

	// Раздел: последний трек раздела, иначе первый, который есть в каталоге.
	function musSection(section) {
		var st = musState();

		return st.last[section] && music().byId[st.last[section]] ? st.last[section] : musFirst(music().folders.filter(function (f) {
			return f.section === section;
		}));
	}

	function musStop() {
		var st = musState();

		musHalt(false);
		if (st.cur) {
			st.pos[st.cur] = 0;
		}
		st.playing = false;
		musChanged();
	}

	function musPause() {
		musHalt(true);
		musState().playing = false;
		musChanged();
	}

	// Затухание за seconds, потом пауза (место запоминается).
	function musFadeOut(seconds) {
		var st = musState();
		var audio = mus.audio;
		var id = mus.id;
		var from = mus.mult;
		var gain = musGain(id);

		musClear();
		if (!audio) {
			st.playing = false;
			return;
		}
		mus.audio = null;
		st.playing = false;
		musRamp(from, 0, seconds, function (k) {
			audio.volume = Math.max(0, Math.min(1, (st.vol / 99) * mus.duck * k * gain));
		}, function () {
			st.pos[id] = audio.ended ? 0 : audio.currentTime;
			audio.pause();
			saveVars();
		});
		mus.mult = 1;
		musChanged();
	}

	function musToggle(section) {
		var st = musState();
		var t = music().byId[st.cur];

		if (st.playing && t && t.folder.section === section) {
			musPause();
			return;
		}

		var id = musSection(section);

		if (id) {
			musPlay(id);
		}
	}

	function musNext() {
		var st = musState();
		var t = music().byId[st.cur];

		if (!t) {
			return;
		}

		var next = musAfter(t);

		if (next) {
			musHalt(true);
			st.pos[next.id] = 0;
			musPlay(next.id);
		}
	}

	function musSetVolume(n) {
		var st = musState();

		st.vol = musClamp(n);
		musApply();
		musChanged();
	}

	function musWords(raw) {
		var re = /"((?:\\.|[^"\\])*)"|'([^']*)'|(\S+)/g;
		var out = [];
		var m;

		while ((m = re.exec(raw))) {
			out.push(m[1] !== undefined ? m[1].replace(/\\(.)/g, '$1') : m[2] !== undefined ? m[2] : m[3]);
		}
		return out;
	}

	// <<sg-mus …>> — действие ссылки, кнопки, клавиши, кода.
	Macro.add('sg-mus', {
		skipArgs: true,
		handler: function () {
			if (preview) {
				return;
			}

			var w = musWords(this.args.raw || this.args.full || '');
			var st = musState();

			switch (w[0]) {
				case 'play':
					if (w[1] === 'track') {
						musPlay(w[2]);
					} else if (w[1] === 'section') {
						var sid = musSection(w[2] === 'radio' ? 'radio' : 'ambient');

						if (sid && !(st.cur === sid && st.playing)) {
							musPlay(sid);
						}
					} else if (w[1] === 'folder') {
						var f = musFolder(w[2]);
						var id = f ? musFirst([f]) : '';

						if (id) {
							musPlay(id);
						}
					}
					break;
				case 'toggle':
					musToggle(w[1] === 'radio' ? 'radio' : 'ambient');
					break;
				case 'pause':
					musPause();
					break;
				case 'resume':
					if (st.cur && !st.playing) {
						musPlay(st.cur);
					}
					break;
				case 'stop':
					musStop();
					break;
				case 'next':
					musNext();
					break;
				case 'volume':
					var v = String(w[1] || '');

					musSetVolume(/^[+-]/.test(v) ? st.vol + Number(v) : Number(v));
					break;
				case 'auto':
					st.auto = w[1] === 'on' ? true : w[1] === 'off' ? false : !st.auto;
					musChanged();
					break;
			}
		}
	});

	// Музыка экрана: <<sg-screen-music delay 5 now fade fade 3 play folder "Папка" after 1 rise 2>>.
	// Отсчёт идёт, пока игроки на экране; ушли раньше — отменяется. Смена началась —
	// доходит до конца, новая музыка играет дальше (ответ 5А).
	function screenMusicRun(o) {
		var st = musState();
		var wasPlaying = st.playing;
		var id = '';

		if (o.play === 'track') {
			id = music().byId[o.target] ? o.target : '';
		} else if (o.play === 'folder') {
			var f = musFolder(o.target);

			id = f ? musFirst([f]) : '';
		} else if (o.play === 'ambient' && !(wasPlaying && o.now === '')) {
			// Как на главном экране шаблона: Атмосфера продолжает, только если её
			// уже включали; в начале игры здесь тишина.
			id = st.last.ambient && music().byId[st.last.ambient] ? st.last.ambient : '';
		}
		// Уже играет то же — ничего не трогать.
		if (id && id === st.cur && wasPlaying) {
			return;
		}
		if (o.now === 'stop') {
			musPause();
		} else if (o.now === 'fade') {
			musFadeOut(o.fade);
		}
		if (!id) {
			return;
		}
		if (o.now === 'fade' && o.after > 0 && wasPlaying) {
			mus.screen.push(setTimeout(function () {
				musPlay(id, o.rise);
			}, o.after * 1000));
		} else if (o.now === '' && wasPlaying) {
			musPlay(id, o.rise);
		} else {
			musPlay(id, o.rise);
		}
	}

	Macro.add('sg-screen-music', {
		skipArgs: true,
		handler: function () {
			if (preview || restoring) {
				return;
			}

			var w = musWords(this.args.raw || this.args.full || '');
			var o = {delay: 0, now: '', fade: 3, play: '', target: '', after: 0, rise: 0};

			for (var i = 0; i < w.length; i++) {
				if (/^(delay|fade|after|rise)$/.test(w[i])) {
					o[w[i]] = Math.max(0, musNum(w[i + 1], 0));
					i++;
				} else if (w[i] === 'now') {
					o.now = w[i + 1] === 'stop' || w[i + 1] === 'fade' ? w[i + 1] : '';
					i++;
				} else if (w[i] === 'play') {
					o.play = w[i + 1];
					if (o.play === 'track' || o.play === 'folder') {
						o.target = w[i + 2] || '';
						i++;
					}
					i++;
				}
			}
			mus.screen.push(setTimeout(function () {
				screenMusicRun(o);
			}, o.delay * 1000));
		}
	});

	$(document).on(':passageinit', function () {
		mus.screen.forEach(clearTimeout);
		mus.screen = [];
		volItems = [];
	});

	/* Громкость: «−», окошко 00–99 цифрами DSEG7, «+». На паузе — 00 (ТЗ, раздел 2). */

	function volShown() {
		var st = preview ? {vol: music().volume, playing: true} : musState();

		return ('0' + (st.playing ? st.vol : 0)).slice(-2);
	}

	function volDraw(item, now) {
		var target = volShown();

		if (item.target === null) {
			// Первый показ — сразу, без кручения.
			item.target = target;
			item.chars = target.split('');
			item.cells[0].textContent = target[0];
			item.cells[1].textContent = target[1];
		} else if (target !== item.target) {
			item.target = target;
			for (var i = 0; i < 2; i++) {
				if (target[i] !== item.chars[i]) {
					var spin = preview ? 0 : music().spin * 1000;

					// Цифры крутятся и останавливаются справа налево, как у цикла.
					item.stop[i] = now + spin * (i === 0 ? 1 : 0.7);
					item.start[i] = now;
					item.next[i] = now;
				}
			}
		}
		for (var j = 0; j < 2; j++) {
			if (item.stop[j] === 0) {
				continue;
			}
			if (now >= item.stop[j]) {
				item.stop[j] = 0;
				item.chars[j] = target[j];
				item.cells[j].textContent = target[j];
			} else if (now >= item.next[j]) {
				var k = (now - item.start[j]) / Math.max(1, item.stop[j] - item.start[j]);
				var rate = 25 + (4 - 25) * k;

				item.cells[j].textContent = String(Math.floor(Math.random() * 10));
				item.next[j] = now + 1000 / rate;
			}
		}
	}

	function volDrawAll() {
		var now = Date.now();

		volItems.forEach(function (item) {
			volDraw(item, now);
		});
	}

	Macro.add('sg-volume', {
		handler: function () {
			var a = blockArgs(this, [], ['step', 'size', 'kind'].concat(placeKeys), []);
			var step = Math.max(1, musNum(a.step, 5));
			var box = document.createElement('span');
			var inner = box;
			var digits = document.createElement('span');
			var item = {target: null, chars: ['', ''], cells: [], stop: [0, 0], start: [0, 0], next: [0, 0]};

			box.className = 'sg-volume';
			if (a.kind) {
				inner = document.createElement('span');
				inner.className = String(a.kind);
				box.appendChild(inner);
			}
			$(inner).wiki('<<button "−">><</button>>');
			digits.className = 'sg-vol-box';
			digits.style.fontFamily = timerFont(timerDefaults.font);
			digits.style.fontSize = Math.max(8, musNum(a.size, 40)) + 'px';
			for (var i = 0; i < 2; i++) {
				var cell = document.createElement('span');

				cell.textContent = '0';
				digits.appendChild(cell);
				item.cells.push(cell);
			}
			inner.appendChild(digits);
			$(inner).wiki('<<button "+">><</button>>');

			var buttons = inner.querySelectorAll('button');

			$(buttons[0]).on('click', function () {
				if (!preview) {
					musSetVolume(musState().vol - step);
				}
			});
			$(buttons[buttons.length - 1]).on('click', function () {
				if (!preview) {
					musSetVolume(musState().vol + step);
				}
			});
			placeStyle(box, a);
			putPlaced(this, box, a, 'volume');
			volItems.push(item);
			volDraw(item, Date.now());
			if (!volTimer) {
				volTimer = setInterval(volDrawAll, 40);
			}
		}
	});

	engineStyle.textContent +=
		'.sg-volume { display: inline-flex; align-items: center; gap: 0.4em; }\n' +
		'.sg-volume > span { display: inline-flex; align-items: center; gap: 0.4em; }\n' +
		'.sg-vol-box { display: inline-flex; padding: 0.1em 0.25em; line-height: 1; ' +
		'border: var(--sg-border-width, 2px) solid var(--sg-border-color, currentColor); ' +
		'box-shadow: 0 0 var(--sg-glow-size, 0) var(--sg-glow-color, transparent); background: var(--sg-win-bg, #000); }\n' +
		'.sg-vol-box span { display: inline-block; width: 1ch; text-align: center; }\n';

	/* ----- Радио и «Каталог Атмосферы» (шаг 7.2) ----- */

	// Виды радио — пассажи с тегом sg-radio: <<sg-radio-view "Имя" type broken frame "#…"
	// elements "#…" label "…" sparks 30 [sparksound "…" sparkvolume 80]>> (окно «Радио», ответ 1).
	// На экране — <<sg-radio "Имя" [size N]>>: каркас С2 линиями (SVG), кнопки и окна поверх.
	// Звучит общий плеер «Музыки»: радио — его пульт.
	var radioCollect = null;
	var radioTable = null;
	// Порядок видов в пассаже «Радио» — порядок радио в игре (сессия 30).
	var radioOrder = [];
	var radioItems = [];
	var radioTimer = null;
	var ambItems = [];
	var ambTipCount = 5000;
	var svgNS = 'http://www.w3.org/2000/svg';

	Macro.add('sg-radio-view', {
		handler: function () {
			if (radioCollect) {
				radioCollect.push(blockArgs(this, ['name'], ['type', 'frame', 'elements', 'label', 'sparks', 'sparksound', 'sparkvolume',
					'noise', 'noisevolume', 'noiseranges', 'jam', 'jamsmin', 'jamsmax', 'incoming', 'catch',
					'buttons', 'power', 'scale', 'catalog', 'inner', 'lamp', 'decoder'], []));
			}
		}
	});

	function radioViews() {
		if (radioTable !== null) {
			return radioTable;
		}

		var list = [];

		radioCollect = list;
		Story.filter(function (p) {
			return p.tags.indexOf('sg-radio') !== -1;
		}).forEach(function (p) {
			try {
				new Wikifier(document.createDocumentFragment(), p.text);
			} catch (e) {
				console.error('СИГНАЛЫ: радио', e);
			}
		});
		radioCollect = null;
		radioTable = {};
		radioOrder = [];
		list.forEach(function (a) {
			var name = String(a.name === undefined ? '' : a.name);

			if (!radioTable[name]) {
				radioOrder.push(name);
			}
			radioTable[name] = {
				name: name,
				type: a.type === 'fixed' || a.type === 'reverse' || a.type === 'decoder' ? a.type : 'broken',
				frame: String(a.frame || '#c9a24a'),
				elements: String(a.elements || '#39ff7a'),
				label: a.label === undefined ? 'ОРБИТА-3' : String(a.label),
				// Сессия 29: свои цвета частей; нет — как у элементов (внутренний каркас — как у каркаса).
				buttons: a.buttons ? String(a.buttons) : '',
				power: a.power ? String(a.power) : '',
				scale: a.scale ? String(a.scale) : '',
				catalog: a.catalog ? String(a.catalog) : '',
				inner: a.inner ? String(a.inner) : '',
				lamp: a.lamp ? String(a.lamp) : '',
				decoder: a.decoder ? String(a.decoder) : '',
				sparks: Math.max(0, Math.min(100, musNum(a.sparks, 30))),
				sound: a.sparksound ? String(a.sparksound) : '',
				volume: Math.max(0, Math.min(100, musNum(a.sparkvolume, 80))),
				// Эфир (шаг 7.3): белый шум и где он звучит, помехи и сколько их выпадает,
				// сообщение строки, сколько секунд держать точную настройку.
				noise: a.noise ? String(a.noise) : '',
				noiseVolume: Math.max(0, Math.min(100, musNum(a.noisevolume, 60))),
				noiseRanges: airRanges(a.noiseranges === undefined ? '88-108' : String(a.noiseranges)),
				jams: String(a.jam || '').split(';').map(function (part) {
					var f = part.split('|').map(function (x) {
						return x.trim();
					});

					return {
						src: f[0],
						width: Math.max(0.1, Math.min(20, musNum(f[1], 1))),
						volume: Math.max(0, Math.min(100, musNum(f[2], 80)))
					};
				}).filter(function (j) {
					return j.src;
				}),
				jamsMin: Math.max(0, Math.round(musNum(a.jamsmin, 4))),
				jamsMax: Math.max(0, Math.round(musNum(a.jamsmax, 5))),
				incoming: a.incoming === undefined ? 'ВХОДЯЩАЯ ПЕРЕДАЧА' : String(a.incoming),
				catchTime: Math.max(1, musNum(a['catch'], 10))
			};
		});
		return radioTable;
	}

	// «88-95, 101.5-108» → [[880, 950], [1015, 1080]] (десятые доли МГц).
	function airRanges(value) {
		var out = [];
		var re = /(\d+(?:\.\d+)?)\s*[-–—]\s*(\d+(?:\.\d+)?)/g;
		var m;

		while ((m = re.exec(value))) {
			if (Number(m[2]) > Number(m[1])) {
				out.push([Math.round(Number(m[1]) * 10), Math.round(Number(m[2]) * 10)]);
			}
		}
		return out;
	}

	function svgEl(tag, attrs, parent) {
		var node = document.createElementNS(svgNS, tag);

		Object.keys(attrs).forEach(function (key) {
			node.setAttribute(key, attrs[key]);
		});
		if (parent) {
			parent.appendChild(node);
		}
		return node;
	}

	// Каркас С2 в квадрате 1000×1000: рама с разошедшимся углом и щелью сверху,
	// трещина справа, перегородка с изломом, динамик справа сверху. Искры — в щели,
	// на конце трещины и на изломе перегородки.
	function radioFrame(view) {
		var svg = svgEl('svg', {viewBox: '0 0 1000 1000', 'class': 'sg-r-frame', 'aria-hidden': 'true'});
		var segs = [];
		var sparks = [];

		function seg(tag, attrs) {
			attrs['class'] = (attrs['class'] || 'sg-r-fr') + ' sg-r-seg';
			segs.push(svgEl(tag, attrs, svg));
		}

		seg('polyline', {points: '292,14 14,14 14,986 986,986 986,66'});
		seg('polyline', {points: '322,24 974,24 974,48'});
		seg('line', {x1: 292, y1: 14, x2: 306, y2: 27});
		seg('polyline', {points: '660,132 660,560 672,576 664,986', 'class': 'sg-r-thin'});
		seg('polyline', {points: '986,688 956,708 972,730 940,752', 'class': 'sg-r-crack'});

		var grille = svgEl('g', {'class': 'sg-r-grille'}, svg);

		svgEl('rect', {x: 686, y: 140, width: 276, height: 140, 'class': 'sg-r-thin'}, grille);
		for (var y = 156; y < 272; y += 15) {
			for (var x = 702; x < 952; x += 15) {
				svgEl('circle', {cx: x, cy: y, r: 2.6}, grille);
			}
		}
		if (view.label) {
			var text = svgEl('text', {x: 690, y: 968, 'class': 'sg-r-label'}, svg);

			text.textContent = view.label;
		}
		[[304, 20], [940, 752], [668, 568]].forEach(function (p) {
			var g = svgEl('g', {'class': 'sg-r-spark'}, svg);

			for (var a = 0; a < 6; a++) {
				var ang = a * 1.047 + 0.3;
				var len = 12 + (a % 2) * 12;

				svgEl('line', {x1: p[0], y1: p[1], x2: p[0] + Math.cos(ang) * len, y2: p[1] + Math.sin(ang) * len}, g);
			}
			svgEl('circle', {cx: p[0], cy: p[1], r: 4.5}, g);
			sparks.push(g);
		});
		return {svg: svg, segs: segs, sparks: sparks};
	}

	// Каркас Р2 (шаг 7.3) в квадрате 1000×1000: целая рама, под строкой — линия, под
	// шкалой частот — вторая; винты внизу по углам и заплатка между ними.
	function radioFrameFixed(view) {
		var svg = svgEl('svg', {viewBox: '0 0 1000 1000', 'class': 'sg-r-frame', 'aria-hidden': 'true'});

		svgEl('rect', {x: 14, y: 14, width: 972, height: 972, 'class': 'sg-r-fr'}, svg);
		svgEl('line', {x1: 14, y1: 136, x2: 986, y2: 136, 'class': 'sg-r-thin'}, svg);
		svgEl('line', {x1: 14, y1: 338, x2: 986, y2: 338, 'class': 'sg-r-thin'}, svg);
		[[40, 962], [960, 962]].forEach(function (p) {
			svgEl('circle', {cx: p[0], cy: p[1], r: 9, 'class': 'sg-r-fr'}, svg);
			svgEl('line', {x1: p[0] - 5, y1: p[1] - 5, x2: p[0] + 5, y2: p[1] + 5, 'class': 'sg-r-thin'}, svg);
			svgEl('line', {x1: p[0] - 5, y1: p[1] + 5, x2: p[0] + 5, y2: p[1] - 5, 'class': 'sg-r-thin'}, svg);
		});
		svgEl('rect', {x: 420, y: 950, width: 150, height: 24, 'class': 'sg-r-thin sg-r-patch'}, svg);
		[[428, 958], [562, 958], [428, 966], [562, 966]].forEach(function (p) {
			svgEl('circle', {cx: p[0], cy: p[1], r: 2.4, 'class': 'sg-r-rivet'}, svg);
		});
		if (view.label) {
			var text = svgEl('text', {x: 812, y: 90, 'class': 'sg-r-label'}, svg);

			text.textContent = view.label;
		}
		return {svg: svg, segs: [], sparks: []};
	}

	// Каркас В2 (шаг 7.4) в квадрате 1000×1000: целая рама, под строкой — линия; слева
	// сверху — окно с катушками (крутятся, пока трек играет, при реверсе — назад), под
	// ним и шкалами — вторая линия; винты внизу по углам.
	function radioFrameReverse(view) {
		var svg = svgEl('svg', {viewBox: '0 0 1000 1000', 'class': 'sg-r-frame', 'aria-hidden': 'true'});
		var reels = [];

		svgEl('rect', {x: 14, y: 14, width: 972, height: 972, 'class': 'sg-r-fr'}, svg);
		svgEl('line', {x1: 14, y1: 136, x2: 986, y2: 136, 'class': 'sg-r-thin'}, svg);
		svgEl('line', {x1: 14, y1: 350, x2: 986, y2: 350, 'class': 'sg-r-thin'}, svg);
		svgEl('rect', {x: 30, y: 152, width: 270, height: 184, rx: 14, 'class': 'sg-r-thin'}, svg);
		[106, 224].forEach(function (cx) {
			var cy = 236;

			svgEl('circle', {cx: cx, cy: cy, r: 52, 'class': 'sg-r-reelrim'}, svg);

			var g = svgEl('g', {'class': 'sg-r-reel'}, svg);

			svgEl('circle', {cx: cx, cy: cy, r: 18, 'class': 'sg-r-thin'}, g);
			for (var a = 0; a < 3; a++) {
				var ang = a * 2.094 - 1.571;

				svgEl('line', {x1: cx + Math.cos(ang) * 18, y1: cy + Math.sin(ang) * 18, x2: cx + Math.cos(ang) * 44, y2: cy + Math.sin(ang) * 44, 'class': 'sg-r-thin'}, g);
			}
			reels.push({g: g, cx: cx, cy: cy});
		});
		svgEl('line', {x1: 106, y1: 288, x2: 224, y2: 288, 'class': 'sg-r-thin'}, svg);
		[[40, 962], [960, 962]].forEach(function (p) {
			svgEl('circle', {cx: p[0], cy: p[1], r: 9, 'class': 'sg-r-fr'}, svg);
			svgEl('line', {x1: p[0] - 5, y1: p[1] - 5, x2: p[0] + 5, y2: p[1] + 5, 'class': 'sg-r-thin'}, svg);
			svgEl('line', {x1: p[0] - 5, y1: p[1] + 5, x2: p[0] + 5, y2: p[1] - 5, 'class': 'sg-r-thin'}, svg);
		});
		if (view.label) {
			// Надпись прижата к правому краю: «ОРБИТА-РЕВЕРС» длиннее «ОРБИТА-3М».
			var text = svgEl('text', {x: 966, y: 90, 'text-anchor': 'end', 'class': 'sg-r-label'}, svg);

			text.textContent = view.label;
		}
		return {svg: svg, segs: [], sparks: [], reels: reels};
	}

	// Каркас Д2 (сессия 30) в квадрате 1000×1000: целая рама, под строкой — линия, над
	// каталогом — вторая; справа — окно катушек; винты внизу справа (слева внизу — каталог).
	function radioFrameDecoder(view) {
		var svg = svgEl('svg', {viewBox: '0 0 1000 1000', 'class': 'sg-r-frame', 'aria-hidden': 'true'});
		var reels = [];

		svgEl('rect', {x: 14, y: 14, width: 972, height: 972, 'class': 'sg-r-fr'}, svg);
		svgEl('line', {x1: 14, y1: 136, x2: 986, y2: 136, 'class': 'sg-r-thin'}, svg);
		svgEl('line', {x1: 14, y1: 596, x2: 986, y2: 596, 'class': 'sg-r-thin'}, svg);
		svgEl('rect', {x: 770, y: 268, width: 194, height: 132, rx: 12, 'class': 'sg-r-thin'}, svg);
		[818, 916].forEach(function (cx) {
			var cy = 334;

			svgEl('circle', {cx: cx, cy: cy, r: 40, 'class': 'sg-r-reelrim'}, svg);

			var g = svgEl('g', {'class': 'sg-r-reel'}, svg);

			svgEl('circle', {cx: cx, cy: cy, r: 13, 'class': 'sg-r-thin'}, g);
			for (var a = 0; a < 3; a++) {
				var ang = a * 2.094 - 1.571;

				svgEl('line', {x1: cx + Math.cos(ang) * 13, y1: cy + Math.sin(ang) * 13, x2: cx + Math.cos(ang) * 33, y2: cy + Math.sin(ang) * 33, 'class': 'sg-r-thin'}, g);
			}
			reels.push({g: g, cx: cx, cy: cy});
		});
		svgEl('line', {x1: 818, y1: 374, x2: 916, y2: 374, 'class': 'sg-r-thin'}, svg);
		[[662, 962], [960, 962]].forEach(function (p) {
			svgEl('circle', {cx: p[0], cy: p[1], r: 9, 'class': 'sg-r-fr'}, svg);
			svgEl('line', {x1: p[0] - 5, y1: p[1] - 5, x2: p[0] + 5, y2: p[1] + 5, 'class': 'sg-r-thin'}, svg);
			svgEl('line', {x1: p[0] - 5, y1: p[1] + 5, x2: p[0] + 5, y2: p[1] - 5, 'class': 'sg-r-thin'}, svg);
		});
		if (view.label) {
			var text = svgEl('text', {x: 966, y: 90, 'text-anchor': 'end', 'class': 'sg-r-label'}, svg);

			text.textContent = view.label;
		}
		return {svg: svg, segs: [], sparks: [], reels: reels};
	}

	// Места частей радио в долях 1000: [x, y, ширина, высота].
	var radioPlaces = {
		// Сессия 30: у всех радио — полоса прогресса (prog) и «СЛУЧАЙНО» (shuffle).
		broken: {
			mq: [36, 40, 928, 82], cat: [36, 136, 600, 740], prog: [36, 890, 600, 60], cap: [686, 300, 276, 30],
			minus: [686, 340, 64, 84], digits: [762, 340, 124, 84], plus: [898, 340, 64, 84],
			play: [686, 470, 84, 84], pause: [782, 470, 84, 84], stop: [878, 470, 84, 84],
			auto: [686, 590, 276, 52], shuffle: [686, 654, 276, 52], power: [686, 760, 276, 150]
		},
		fixed: {
			mq: [36, 36, 760, 82], scan: [36, 152, 116, 172], scale: [164, 152, 594, 172],
			freq: [770, 152, 194, 84], fminus: [770, 248, 92, 76], fplus: [872, 248, 92, 76],
			cat: [36, 352, 600, 500], prog: [36, 868, 600, 60], cap: [686, 362, 276, 30],
			minus: [686, 400, 64, 84], digits: [762, 400, 124, 84], plus: [898, 400, 64, 84],
			play: [686, 520, 84, 84], pause: [782, 520, 84, 84], stop: [878, 520, 84, 84],
			auto: [686, 630, 276, 50], shuffle: [686, 690, 276, 50], power: [686, 766, 276, 150]
		},
		reverse: {
			mq: [36, 36, 712, 82], scan: [316, 152, 96, 110], scale: [424, 152, 360, 110],
			freq: [796, 152, 168, 60], fminus: [796, 218, 78, 44], fplus: [886, 218, 78, 44],
			prog: [316, 276, 648, 60],
			cat: [36, 366, 560, 576], cap: [620, 372, 344, 30],
			minus: [620, 406, 70, 80], digits: [702, 406, 180, 80], plus: [894, 406, 70, 80],
			play: [620, 504, 102, 80], pause: [741, 504, 102, 80], stop: [862, 504, 102, 80],
			rev: [620, 602, 344, 84], auto: [620, 706, 166, 58], shuffle: [798, 706, 166, 58], power: [620, 784, 344, 150]
		},
		// Сессия 30: радио с декодером (Д2) — окно картинки и ДЕКОД слева сверху.
		decoder: {
			mq: [36, 36, 712, 82], dec: [36, 152, 360, 360], decbtn: [36, 524, 360, 56],
			scan: [412, 152, 100, 104], scale: [524, 152, 440, 104],
			freq: [412, 268, 170, 60], fminus: [594, 268, 76, 60], fplus: [682, 268, 76, 60],
			prog: [412, 340, 346, 60], cap: [412, 416, 260, 28],
			minus: [412, 450, 72, 70], digits: [496, 450, 124, 70], plus: [632, 450, 72, 70],
			play: [720, 450, 74, 70], pause: [805, 450, 74, 70], stop: [890, 450, 74, 70],
			rev: [412, 524, 552, 56], cat: [36, 612, 590, 352],
			auto: [642, 612, 322, 50], shuffle: [642, 672, 322, 50], power: [642, 742, 322, 150]
		}
	};

	function radioAt(parent, tag, cls, place) {
		return radioBox(parent, tag, cls, place[0], place[1], place[2], place[3]);
	}

	// Элемент поверх каркаса: место и размер — в долях 1000 (var(--u) = сторона / 1000).
	function radioBox(parent, tag, cls, x, y, w, h) {
		var el = document.createElement(tag);

		el.className = cls;
		el.style.left = 'calc(var(--u) * ' + x + ')';
		el.style.top = 'calc(var(--u) * ' + y + ')';
		el.style.width = 'calc(var(--u) * ' + w + ')';
		if (h) {
			el.style.height = 'calc(var(--u) * ' + h + ')';
		}
		if (tag === 'button') {
			el.type = 'button';
		}
		parent.appendChild(el);
		return el;
	}

	function radioState() {
		return preview ? {playing: false, cur: '', auto: music().auto, vol: music().volume, pos: {}, last: {}, from: {}} : musState();
	}

	// Папки радио на уровне dir ('' — верхний), в которых есть что показать (ответ 1Б).
	function radioFolders(dir) {
		return music().folders.filter(function (f) {
			return f.section === 'radio' && f.parent === (dir || '') && musDeep(f);
		});
	}

	// Что играет — для бегущей строки радио и строки Атмосферы.
	function musNowText(ambient) {
		var st = radioState();
		var t = music().byId[st.cur];

		if (!t) {
			return ambient ? 'Тишина' : '■ ТИШИНА';
		}
		if (ambient) {
			return (st.playing ? 'Сейчас: ' : 'Пауза: ') + t.name + ' — ' + t.folder.name;
		}
		if (mus.rev && mus.rev.err) {
			return '◀◀ РЕВЕРС НЕДОСТУПЕН   ·   ' + t.name;
		}
		return (mus.rev ? '◀◀ РЕВЕРС: ' : st.playing ? '▶ СЕЙЧАС ИГРАЕТ: ' : '❚❚ ПАУЗА: ') + t.name + '   ·   ПАПКА «' + t.folder.name + '»';
	}

	// Каталог как файловая система старого терминала (ответ 3): папки → переход
	// внутрь, первая строка — «◄ ..» на уровень выше; всё прокручивается в своей
	// рамке и не выходит поверх других частей радио.
	function radioCatalog(item) {
		var st = radioState();
		var folder = item.dir ? musFolder(item.dir) : null;

		// Папки не стало или в ней пусто — на уровень выше, где есть что показать.
		while (item.dir && !(folder && folder.section === 'radio' && musDeep(folder))) {
			item.dir = folder ? folder.parent : '';
			folder = item.dir ? musFolder(item.dir) : null;
		}

		var folders = radioFolders(item.dir);
		var tracks = folder ? folder.tracks.filter(musVisible) : [];
		var key = [item.dir, st.cur, st.playing].concat(folders.map(function (f) { return f.name; }), tracks.map(function (t) { return t.id; })).join('|');

		if (key === item.catKey) {
			return;
		}
		item.catKey = key;
		item.path.textContent = 'КАТАЛОГ  /' + (item.dir ? item.dir + '/' : '');

		var list = item.list;

		$(list).empty();

		function line(mark, name, side, cls, action) {
			var b = document.createElement('button');
			var m = document.createElement('span');
			var n = document.createElement('span');
			var s = document.createElement('span');

			b.type = 'button';
			b.className = 'sg-r-line' + (cls ? ' ' + cls : '');
			m.className = 'sg-r-mark';
			m.textContent = mark;
			n.className = 'sg-r-name';
			n.textContent = name;
			s.className = 'sg-r-side';
			s.textContent = side;
			b.appendChild(m);
			b.appendChild(n);
			b.appendChild(s);
			$(b).on('click', action);
			list.appendChild(b);
			return b;
		}

		var cur = music().byId[st.cur];

		function dirLine(f) {
			var here = cur && (cur.folder === f || cur.folder.name.indexOf(f.name + '/') === 0);

			line(here ? (st.playing ? '▶' : '❚❚') : '▸', f.name.slice(f.name.lastIndexOf('/') + 1), '<DIR>', 'sg-r-dir', function () {
				item.dir = f.name;
				radioCatalog(item);
				list.scrollTop = 0;
			});
		}

		if (item.dir) {
			line('◄', '..', '', 'sg-r-up', function () {
				item.dir = folder.parent;
				radioCatalog(item);
				list.scrollTop = 0;
			});
			// Как в файловой системе: сначала папки, потом треки.
			folders.forEach(dirLine);
			tracks.forEach(function (t) {
				var cur = t.id === st.cur;

				line(cur ? (st.playing ? '▶' : '❚❚') : '', t.name, '', cur ? 'sg-r-cur' : '', function () {
					if (preview) {
						return;
					}

					var now = radioState();

					if (now.cur !== t.id || !now.playing) {
						musPlay(t.id);
					}
				});
			});
		} else if (folders.length) {
			folders.forEach(dirLine);
		} else {
			line('', '— ПУСТО —', '', 'sg-r-empty', function () {});
		}
		// Поймали передачу (сессия 29): каталог в её папке, строка трека видна.
		if (item.scrollCur) {
			item.scrollCur = false;

			var curLine = list.querySelector('.sg-r-cur');

			if (curLine) {
				list.scrollTop = Math.max(0, curLine.offsetTop - list.offsetTop - list.clientHeight / 3);
			}
		}
	}

	function radioMarquee(item) {
		var text = item.scale ? airMarquee(item) : musNowText(false);

		if (text === item.mqText && item.mqWidth === item.mq.clientWidth) {
			return;
		}
		item.mqText = text;
		item.mqWidth = item.mq.clientWidth;
		item.mqLine.textContent = text;
		item.mqLine.style.animation = 'none';
		item.mqLine.classList.remove('sg-r-run');

		var width = item.mqLine.scrollWidth;

		if (width > item.mq.clientWidth) {
			// Не помещается — бежит по кругу, как строка новостей.
			var gap = '\u00a0\u00a0\u00a0\u00a0✦\u00a0\u00a0\u00a0\u00a0';

			item.mqLine.textContent = text + gap + text + gap;
			item.mqLine.classList.add('sg-r-run');
			item.mqLine.style.animation = 'sg-r-run ' + Math.max(4, (item.mqLine.scrollWidth / 2) / (90 * item.unit)) + 's linear infinite';
		}
	}

	function radioDraw(item) {
		var st = radioState();
		var cur = music().byId[st.cur];
		var radioCur = cur && cur.folder.section === 'radio';

		radioCatalog(item);
		radioMarquee(item);
		if (item.scale) {
			airDraw(item);
			// Поиск включён, а эфир ещё не звучит (вернулись на экран) — запустить.
			if (!preview && !airTimer && st.scan) {
				airTick();
			}
		}
		item.play.classList.toggle('sg-r-lit', !!(st.playing && cur));
		item.pause.classList.toggle('sg-r-lit', !!(!st.playing && cur && radioCur));
		item.auto.classList.toggle('sg-r-lit', !!st.auto);
		item.shuffle.classList.toggle('sg-r-lit', !!st.rshuffle);
		progDraw(item);
		if (item.decBox) {
			decDraw(item);
		}
	}

	function radioDrawAll() {
		radioItems = radioItems.filter(function (item) {
			return item.el.isConnected || !item.placed;
		});
		radioItems.forEach(function (item) {
			if (item.el.isConnected) {
				item.placed = true;
				radioFit(item);
				radioDraw(item);
			}
		});
	}

	// Квадрат под поле игры (решение 125): сторона — меньшее из ширины и высоты
	// поля без отступов; size — своя сторона.
	function radioFit(item) {
		var side = item.size;

		if (!side) {
			var box = document.getElementById('passages');

			if (!box) {
				return;
			}

			var cs = getComputedStyle(box);
			var w = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
			var h = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);

			side = Math.max(300, Math.floor(Math.min(w, h)) - 4);
		}
		if (side !== item.side) {
			item.side = side;
			item.unit = side / 1000;
			item.el.style.width = side + 'px';
			item.el.style.height = side + 'px';
			item.el.style.setProperty('--u', side / 1000 + 'px');
			item.mqText = null;
		}
	}

	// Искры (ответ 2А): в случайный момент вспыхивает одна из искр, дрожит линия каркаса,
	// звучит звук искры. Частота — ползунок вида: 0 — нет, 100 — часто.
	function radioSpark(item) {
		if (item.view.type !== 'broken' || !item.view.sparks || !item.el.isConnected && item.placed) {
			return;
		}

		var mean = 12000 / (1 + item.view.sparks / 8);

		item.sparkTimer = setTimeout(function () {
			if (!item.el.isConnected) {
				if (item.placed) {
					return;
				}
				radioSpark(item);
				return;
			}

			var spark = item.frame.sparks[Math.floor(Math.random() * item.frame.sparks.length)];
			var seg = item.frame.segs[Math.floor(Math.random() * item.frame.segs.length)];

			[spark, seg].forEach(function (node, i) {
				var cls = i ? 'sg-r-jit' : 'sg-r-on';

				node.classList.remove(cls);
				void node.getBoundingClientRect();
				node.classList.add(cls);
			});
			if (item.view.sound && !preview) {
				signalPlay(item.view.sound, item.view.volume);
			}
			radioSpark(item);
		}, mean * (0.4 + Math.random() * 1.2));
	}

	/* ----- Эфир отремонтированного радио (шаг 7.3) ----- */

	// Шкала 88,0–108,0 МГц, шаг 0,1; частота хранится в десятых: $sgMusic.freq = 980.
	// Передачи — треки раздела «Эфир» окна «Музыка» (ответ 3А), помехи и белый шум — у вида
	// (ответ 6). При каждом входе на экран передачи и выпавшие помехи встают в случайные
	// места шкалы. Слышно в пределах своей ширины: чем ближе — тем громче, остальные и шум
	// тише; в ±0,1 МГц — только ближайшая (ответ 4А). Точная настройка, удержанная catch
	// секунд, — передача поймана: она в каталоге в своей папке и продолжает звучать уже
	// как трек каталога, на 10 тише, через 10 с плавно громче. «ПОИСК» ставит каталог на
	// паузу, выключенный — эфир молчит (ответ 7А).
	var airItems = [];
	var airTimer = null;
	var airLo = 880;
	var airHi = 1080;

	function airX(f10) {
		return 18 + (f10 - airLo) / (airHi - airLo) * 552;
	}

	function airFreq() {
		var st = radioState();
		var f = Math.round(Number(st.freq));

		return f >= airLo && f <= airHi ? f : 980;
	}

	function airText(f10) {
		return (f10 / 10).toFixed(1);
	}

	// Передачи, которые сейчас в эфире: условие верно, ещё не пойманы (помехи — всегда).
	function airTracks() {
		var caught = preview ? {} : musState().caught;

		return music().air.filter(function (t) {
			return (t.only || !caught[t.id]) && musCond(t);
		});
	}

	// Непойманные передачи, которые попадут в каталог: для сообщения строки (ответ 5А).
	function airPending() {
		return airTracks().filter(function (t) {
			return !t.only;
		});
	}

	// Свободное место на шкале: от 88,5 до 107,5, не ближе 0,6 МГц к другим точкам.
	function airSpot(taken) {
		var best = 0;

		for (var n = 0; n < 200; n++) {
			var c = 885 + Math.floor(Math.random() * 191);

			best = c;
			if (taken.every(function (x) {
				return Math.abs(x - c) >= 6;
			})) {
				break;
			}
		}
		taken.push(best);
		return best;
	}

	// Расстановка при входе на экран: передачи и случайный набор помех.
	// Сессия 30: какие помехи могут выпасть. mine — этого радио, fresh — ещё не пойманные этого
	// радио и радио выше в окне «Радио» (по порядку видов).
	function airJamPool(view) {
		var caught = preview ? {} : musState().caught;
		var byView = music().jamsByView;
		var order = radioOrder.filter(function (n) {
			return radioViews()[n].type !== 'broken';
		});
		var at = order.indexOf(view.name);
		var mine = (byView[view.name] || []).filter(musCond);
		var all = mine.slice();

		order.slice(0, Math.max(0, at)).forEach(function (n) {
			all = all.concat((byView[n] || []).filter(musCond));
		});
		return {
			caught: mine.filter(function (t) {
				return caught[t.id];
			}),
			fresh: all.filter(function (t) {
				return !caught[t.id];
			})
		};
	}

	function airTake(list) {
		return list.splice(Math.floor(Math.random() * list.length), 1)[0];
	}

	// Расстановка при входе на экран: передачи и случайный набор помех — одна уже пойманная
	// этого радио, остальные ещё не пойманные; не хватает — ещё пойманные этого радио.
	function airLayout(item) {
		var view = item.view;
		var taken = [];
		var pool = airJamPool(view);
		var lo = Math.min(view.jamsMin, view.jamsMax);
		var want = lo + Math.floor(Math.random() * (Math.abs(view.jamsMax - view.jamsMin) + 1));
		var picked = [];

		if (want > 0 && pool.caught.length) {
			picked.push(airTake(pool.caught));
		}
		while (picked.length < want && pool.fresh.length) {
			picked.push(airTake(pool.fresh));
		}
		while (picked.length < want && pool.caught.length) {
			picked.push(airTake(pool.caught));
		}
		item.srcs = [];
		airTracks().forEach(function (t) {
			item.srcs.push({kind: 'tx', t: t, c: airSpot(taken), w: t.width * 10, base: t.gain / 100});
		});
		picked.forEach(function (t) {
			item.srcs.push({kind: 'jam', t: t, src: t.src, c: airSpot(taken), w: t.width * 10, base: t.gain / 100});
		});
		item.taken = taken;
	}

	// Передача появилась (условие стало верным) или ушла — шкала следит сама.
	function airSync(item) {
		var now = airTracks();

		item.srcs = item.srcs.filter(function (s) {
			if (s.kind !== 'tx' || now.indexOf(s.t) !== -1) {
				return true;
			}
			airMute(s);
			return false;
		});
		now.forEach(function (t) {
			if (!item.srcs.some(function (s) {
				return s.t === t;
			})) {
				item.srcs.push({kind: 'tx', t: t, c: airSpot(item.taken), w: t.width * 10, base: t.gain / 100});
			}
		});
	}

	function airMute(s) {
		if (s.audio) {
			s.audio.pause();
			s.audio = null;
		}
	}

	function airStop() {
		airItems.forEach(function (item) {
			(item.srcs || []).forEach(airMute);
			airMute(item.noise || {});
			item.hold = null;
			if (item.lamp) {
				item.lamp.classList.remove('sg-r-lamp-on');
			}
		});
		if (airTimer) {
			clearInterval(airTimer);
			airTimer = null;
		}
	}

	function airAudio(s, src) {
		if (!s.audio) {
			s.audio = new Audio(src);
			s.audio.loop = true;
			s.audio.preload = 'auto';
			s.audio.volume = 0;
			s.audio.play().catch(function () {});
		}
		return s.audio;
	}

	// Слышимость точки на частоте f: 1 — на точке, 0 — за краем её ширины.
	function airNear(s, f) {
		return Math.max(0, 1 - Math.abs(f - s.c) / s.w);
	}

	// Белый шум: 1 внутри своих диапазонов, к краю — плавно за 0,3 МГц.
	function airNoiseAt(view, f) {
		var k = 0;

		view.noiseRanges.forEach(function (r) {
			var out = f < r[0] ? r[0] - f : f > r[1] ? f - r[1] : 0;

			k = Math.max(k, 1 - out / 3);
		});
		return k;
	}

	// Каждые 0,1 с, пока включён поиск: громкости, удержание точной настройки, поимка.
	function airTick() {
		if (preview) {
			return;
		}

		var st = musState();
		var live = airItems.filter(function (item) {
			return item.el.isConnected;
		});

		if (!st.scan || !live.length) {
			airStop();
			return;
		}
		if (!airTimer) {
			airTimer = setInterval(airTick, 100);
		}

		var master = st.vol / 99 * mus.duck;
		var f = airFreq();

		live.forEach(function (item) {
			var view = item.view;
			var top = null;
			var best = 0;
			var exact = null;

			airSync(item);
			item.srcs.forEach(function (s) {
				var k = airNear(s, f);

				if (k > best) {
					best = k;
					top = s;
				}
				if (Math.abs(f - s.c) <= 1 && (!exact || Math.abs(f - s.c) < Math.abs(f - exact.c))) {
					exact = s;
				}
			});
			item.srcs.forEach(function (s) {
				var k = airNear(s, f);
				var v = exact ? (s === exact ? 1 : 0) : s === top ? k : k * (1 - best);

				if (v > 0 || s.audio) {
					airAudio(s, s.kind === 'tx' ? s.t.src : s.src).volume = Math.max(0, Math.min(1, master * s.base * v));
				}
			});
			if (view.noise) {
				item.noise = item.noise || {};
				airAudio(item.noise, view.noise).volume = Math.max(0, Math.min(1, exact ? 0 : master * view.noiseVolume / 100 * airNoiseAt(view, f) * (1 - best)));
			}

			// Точная настройка на передачу, которая попадёт в каталог (ответ 4А), или на ещё не
			// пойманную помеху (сессия 30: помехи ловятся так же).
			var catchable = exact && (exact.kind === 'tx' ? !exact.t.only : !st.caught[exact.t.id]);
			var aim = catchable && f === exact.c ? exact : null;

			// Сессия 29: лампочка — точно на передаче и встали кнопками (не иглой).
			item.lamp.classList.toggle('sg-r-lamp-on', !!(aim && item.byButton));

			if (!aim) {
				item.hold = null;
			} else if (!item.hold || item.hold.s !== aim) {
				item.hold = {s: aim, since: Date.now()};
			} else if (Date.now() - item.hold.since >= view.catchTime * 1000) {
				airCatch(item, aim);
			}
		});
	}

	// Поймана: передача в каталоге и звучит дальше как трек каталога — на 10 тише,
	// через 10 с плавно до общей громкости (ТЗ, раздел 4).
	function airCatch(item, s) {
		var st = musState();
		var t = s.t;
		var audio = airAudio(s, t.src);

		s.audio = null;
		item.srcs.splice(item.srcs.indexOf(s), 1);
		st.caught[t.id] = 1;
		st.seen[t.id] = 1;
		st.scan = false;
		airStop();
		musHalt(true);
		audio.loop = false;
		audio.addEventListener('ended', function () {
			if (mus.audio === audio) {
				musEnded(t.id);
			}
		});
		mus.audio = audio;
		mus.id = t.id;
		st.cur = t.id;
		st.playing = true;
		st.last.radio = t.id;
		st.lastIn[t.folder.name] = t.id;

		// Сессия 29: на 10 тише, но не тише половины — при малой громкости (10 в шаблоне)
		// «на 10 тише» было тишиной, и казалось, что после поимки радио замолкло.
		var low = st.vol > 0 ? Math.max(st.vol - 10, st.vol / 2) / st.vol : 0;

		mus.mult = low;
		musApply();
		mus.timers.push(setTimeout(function () {
			if (mus.audio === audio) {
				mus.rise = musRamp(low, 1, 3, function (k) {
					mus.mult = k;
					musApply();
				}, function () {
					mus.rise = null;
				});
			}
		}, 10000));
		item.dir = t.folder.name;
		item.scrollCur = true;
		musChanged();
	}

	// byButton — частоту поменяли кнопками −/+ (для лампочки), а не иглой.
	function airTune(item, f10, byButton) {
		var f = Math.max(airLo, Math.min(airHi, Math.round(f10)));

		item.byButton = !!byButton;
		if (preview) {
			item.pfreq = f;
		} else {
			musState().freq = f;
			saveVars();
		}
		airDraw(item);
		airTick();
	}

	function airScan(item) {
		if (preview) {
			item.pscan = !item.pscan;
			airDraw(item);
			return;
		}

		var st = musState();

		st.scan = !st.scan;
		if (st.scan) {
			// Поиск включён — музыка каталога на паузе (ответ 7А).
			if (st.playing) {
				musPause();
			}
		}
		airTick();
		musChanged();
	}

	function airDraw(item) {
		var f = preview && item.pfreq ? item.pfreq : airFreq();
		var on = preview ? !!item.pscan : !!musState().scan;
		var text = airText(f);

		item.needle.setAttribute('transform', 'translate(' + airX(f).toFixed(2) + ' 0)');
		item.scale.classList.toggle('sg-r-scan', on);
		item.scanBtn.classList.toggle('sg-r-lit', on);
		if (text !== item.freqShown) {
			item.freqShown = text;
			var ch = ('   ' + text).slice(-5).split('');

			[0, 1, 2, 4].forEach(function (pos, i) {
				item.fcells[i].textContent = ch[pos] === ' ' ? '' : ch[pos];
			});
		}
	}

	// Строка: пока в эфире есть непойманная передача — сообщение (своё у передачи или вида),
	// за ним что играет; при поиске без передач — «ПОИСК».
	function airMarquee(item) {
		var now = musNowText(false);
		var st = radioState();
		var pending = preview ? [] : airPending();
		var own = pending.filter(function (t) {
			return t.text;
		})[0];

		if (pending.length) {
			return '◉ ' + (own ? own.text : item.view.incoming) + (st.playing ? '   ·   ' + now : '');
		}
		if (preview ? item.pscan : st.scan) {
			return '◉ ПОИСК' + (st.playing ? '   ·   ' + now : '');
		}
		return now;
	}

	function airBuild(item, el, P) {
		item.srcs = [];
		item.taken = [];

		// ПОИСК — подсветка шкалы, каталог на паузе.
		item.scanBtn = radioAt(el, 'button', 'sg-r-btn sg-r-scanbtn', P.scan);
		item.scanBtn.innerHTML = '<span>ПОИСК</span><span class="sg-r-dot"></span>';
		$(item.scanBtn).on('click', function () {
			airScan(item);
		});

		// Шкала: деления по 0,5 МГц, подписи через 2 МГц, игла тянется мышью.
		item.scale = radioAt(el, 'div', 'sg-r-box sg-r-scale', P.scale);

		var svg = svgEl('svg', {viewBox: '0 0 588 166', 'class': 'sg-r-dial', 'aria-hidden': 'true'}, item.scale);

		svgEl('rect', {x: 0, y: 0, width: 588, height: 166, 'class': 'sg-r-glass'}, svg);
		svgEl('text', {x: 14, y: 26, 'class': 'sg-r-unit'}, svg).textContent = 'МГц';
		for (var f = airLo; f <= airHi; f += 5) {
			var big = f % 10 === 0;
			var x = airX(f);

			svgEl('line', {x1: x, y1: 156, x2: x, y2: big ? 128 : 140, 'class': big ? 'sg-r-tick sg-r-big' : 'sg-r-tick'}, svg);
			if (f % 20 === 0) {
				svgEl('text', {x: x, y: 118, 'class': 'sg-r-num'}, svg).textContent = String(f / 10);
			}
		}
		item.needle = svgEl('g', {'class': 'sg-r-needle'}, svg);
		svgEl('line', {x1: 0, y1: 8, x2: 0, y2: 158}, item.needle);
		svgEl('polygon', {points: '-9,6 9,6 0,20'}, item.needle);
		// Лампочка (сессия 29): горит на точной частоте передачи, если встали на неё кнопками.
		item.lamp = svgEl('circle', {cx: 566, cy: 24, r: 10, 'class': 'sg-r-lamp'}, svg);

		var dragging = false;
		var at = function (ev) {
			var r = svg.getBoundingClientRect();
			var x = (ev.clientX - r.left) / r.width * 588;

			airTune(item, airLo + (x - 18) / 552 * (airHi - airLo), false);
		};

		$(item.scale).on('pointerdown', function (ev) {
			dragging = true;
			try {
				item.scale.setPointerCapture(ev.originalEvent.pointerId);
			} catch (e) {}
			at(ev.originalEvent);
			ev.preventDefault();
		}).on('pointermove', function (ev) {
			if (dragging) {
				at(ev.originalEvent);
			}
		}).on('pointerup pointercancel', function () {
			dragging = false;
		});

		// Окно частоты и −/+ на 0,1 МГц, не чаще раза в секунду (ответ 6А).
		var freq = radioAt(el, 'div', 'sg-r-box sg-r-digits sg-r-freq', P.freq);

		freq.style.fontFamily = timerFont(timerDefaults.font);
		item.fcells = [];
		for (var i = 0; i < 4; i++) {
			var cell = document.createElement('span');

			if (i === 3) {
				var dot = document.createElement('span');

				dot.className = 'sg-r-dotch';
				dot.textContent = '.';
				freq.appendChild(dot);
			}
			freq.appendChild(cell);
			item.fcells.push(cell);
		}

		var step = function (button, by) {
			button.textContent = by < 0 ? '−' : '+';
			button.setAttribute('aria-label', by < 0 ? 'Частота ниже' : 'Частота выше');
			$(button).on('click', function () {
				var now = Date.now();

				if (now - (item.stepAt || 0) < 1000) {
					return;
				}
				item.stepAt = now;
				[item.fminus, item.fplus].forEach(function (b) {
					b.classList.add('sg-r-wait');
				});
				setTimeout(function () {
					[item.fminus, item.fplus].forEach(function (b) {
						b.classList.remove('sg-r-wait');
					});
				}, 1000);
				airTune(item, (preview && item.pfreq ? item.pfreq : airFreq()) + by, true);
			});
		};

		item.fminus = radioAt(el, 'button', 'sg-r-btn sg-r-fbtn', P.fminus);
		item.fplus = radioAt(el, 'button', 'sg-r-btn sg-r-fbtn', P.fplus);
		step(item.fminus, -1);
		step(item.fplus, 1);
		airLayout(item);
		airDraw(item);
	}

	/* ----- Радио с реверсом (шаг 7.4): РЕВЕРС, прогресс трека, катушки ----- */

	var revItems = [];
	var revFrame = null;
	var revLast = 0;

	// Полоса прогресса без цифр времени (ответ 5Б; с сессии 30 — у всех радио).
	function progDraw(item) {
		var w = musWhere();
		var frac = preview ? (item.pfrac === undefined ? 0.35 : item.pfrac) : w && w.dur ? Math.max(0, Math.min(1, w.pos / w.dur)) : 0;
		var text = frac.toFixed(4);

		if (text !== item.progShown) {
			item.progShown = text;
			item.progFill.style.width = (frac * 100).toFixed(2) + '%';
			item.progThumb.style.left = 'calc(var(--u) * 14 + (100% - var(--u) * 28) * ' + text + ')';
		}
		item.prog.classList.toggle('sg-r-none', !preview && !w);
	}

	// Подсветка РЕВЕРСА и прогресс.
	function revDraw(item) {
		progDraw(item);
		item.revBtn.classList.toggle('sg-r-lit', preview ? !!item.pback : !!mus.rev);
	}

	// Прогресс трека: тянуть ползунок или щёлкнуть — туда; работает и на паузе.
	function progBuild(item, el, P) {
		var prog = radioAt(el, 'div', 'sg-r-prog', P.prog);
		var dragging = false;

		prog.innerHTML = '<span class="sg-r-prog-line"><span class="sg-r-prog-fill"></span></span><span class="sg-r-prog-thumb"></span>';
		item.prog = prog;
		item.progFill = prog.querySelector('.sg-r-prog-fill');
		item.progThumb = prog.querySelector('.sg-r-prog-thumb');

		var at = function (ev) {
			var r = prog.querySelector('.sg-r-prog-line').getBoundingClientRect();
			var frac = Math.max(0, Math.min(1, (ev.clientX - r.left) / Math.max(1, r.width)));

			if (preview) {
				item.pfrac = frac;
			} else {
				musSeek(frac);
			}
			item.progShown = null;
			progDraw(item);
		};

		$(prog).on('pointerdown', function (ev) {
			dragging = true;
			try {
				prog.setPointerCapture(ev.originalEvent.pointerId);
			} catch (e) {}
			at(ev.originalEvent);
			ev.preventDefault();
		}).on('pointermove', function (ev) {
			if (dragging) {
				at(ev.originalEvent);
			}
		}).on('pointerup pointercancel', function () {
			dragging = false;
		});
		progDraw(item);
	}

	// Катушки крутятся, пока трек играет; при реверсе — в обратную сторону; на паузе
	// стоят (ответ 6А). Покадрово, чтобы смена направления не дёргала рисунок.
	function revLoop(now) {
		revItems = revItems.filter(function (item) {
			return item.el.isConnected || !item.placed;
		});
		if (!revItems.length) {
			revFrame = null;
			revLast = 0;
			return;
		}

		var dt = revLast ? Math.min(0.1, (now - revLast) / 1000) : 0;
		var dir = 0;

		revLast = now;
		if (!preview) {
			if (mus.rev) {
				dir = mus.rev.ok && !mus.rev.audio.paused && !mus.rev.audio.ended ? -1 : 0;
			} else if (mus.audio && !mus.audio.paused) {
				dir = 1;
			}
		}
		revItems.forEach(function (item) {
			if (!item.el.isConnected) {
				return;
			}

			var d = preview ? (item.pback ? -1 : 0) : dir;

			if (d) {
				item.reelAngle = (item.reelAngle + d * 160 * dt + 360) % 360;
				item.frame.reels.forEach(function (rl) {
					rl.g.setAttribute('transform', 'rotate(' + item.reelAngle.toFixed(1) + ' ' + rl.cx + ' ' + rl.cy + ')');
				});
			}
			item.el.classList.toggle('sg-r-spin', !!d);
			revDraw(item);
		});
		revFrame = requestAnimationFrame(revLoop);
	}

	function revBuild(item, el, P) {
		// РЕВЕРС — держать нажатой (ответ 4А): звук нажатия — в начале.
		var btn = radioAt(el, 'button', 'sg-r-btn sg-r-revbtn', P.rev);
		var down = false;

		btn.innerHTML = '<span>◀◀ РЕВЕРС</span><small>держать нажатой</small>';
		btn.setAttribute('aria-label', 'Реверс — держать нажатой');

		var release = function () {
			if (!down) {
				return;
			}
			down = false;
			btn.classList.remove('sg-r-held');
			item.pback = false;
			revEnd();
		};

		$(btn).on('pointerdown', function (ev) {
			if (ev.originalEvent.button || down) {
				return;
			}
			down = true;
			btn.classList.add('sg-r-held');
			try {
				btn.setPointerCapture(ev.originalEvent.pointerId);
			} catch (e) {}
			uiClick(btn);
			item.pback = preview;
			revStart();
			ev.preventDefault();
		}).on('pointerup pointercancel lostpointercapture', release);
		item.revBtn = btn;
		item.reelAngle = 0;
		revItems.push(item);
		if (!revFrame) {
			revFrame = requestAnimationFrame(revLoop);
		}
		revDraw(item);
	}

	/* ----- Радио с декодером (сессия 30): ДЕКОД и окно картинки SSTV ----- */

	// Картинки SSTV программа достаёт из помех и передач при «Сохранить» в окне «Музыка»: файл
	// media/img/sstv/…png и строка <<sg-sstv "трек" stamp "…" img "…png" mode "Robot 36" at 4.911
	// line 0.15 rows 240 per 1 width 320 height 240>> в пассаже с тегом sg-sstv (игра из папки
	// прочитать звук своих файлов не может). Движок набирает картинку строка за строкой в такт
	// звуку: строка r видна, когда место трека ≥ at + (⌊r / per⌋ + 1) · line. Источник — играющий
	// трек каталога или самая слышная точка эфира с картинкой; настроились неточно — строки с
	// шумом пропорционально; звучит не SSTV — строки помех; тишина — набор стоит; трек начался
	// заново — новая картинка. Набранное живёт между экранами; сессия 33 (ответ автора 3Б): какая
	// картинка и сколько строк набрано — в автокопии ($sgMusic.decImg), после сбоя набранное
	// снова в окне, когда декодер включат (сам декодер после сбоя выключен, как раньше).
	var sstvCollect = null;
	var sstvTableCache = null;
	var decItems = [];
	var decFrame = null;
	var decLast = 0;
	var dec = {buf: null, key: '', drawn: 0, w: 320, h: 256, mode: '', gy: 0, acc: 0, noise: 0, ver: 0, state: 'idle', row: null, restored: false, pending: null, savedAt: 0};

	// Сессия 33 (3Б): набранное — в автокопию (не чаще раза в секунду и когда картинка готова).
	function decRemember(force) {
		var st = musState();
		var keep = dec.key && dec.key !== 'garbage' && dec.drawn > 0 ? {key: dec.key, drawn: dec.drawn} : null;
		var was = st.decImg || null;

		if (keep && was && was.key === keep.key && was.drawn === keep.drawn) {
			return;
		}
		if (!keep && !was) {
			return;
		}
		st.decImg = keep;

		var now = Date.now();

		if ((force || now - dec.savedAt > 1000) && setup.signaly.saveVars) {
			dec.savedAt = now;
			setup.signaly.saveVars();
		}
	}

	// После сбоя (новая страница): картинка из автокопии — до первой строки нового сигнала.
	function decRestore() {
		dec.restored = true;

		var keep = musState().decImg;

		if (!keep || typeof keep.key !== 'string') {
			return;
		}

		var at = keep.key.lastIndexOf('#');
		var list = at > 0 ? sstvFor(keep.key.slice(0, at)) : null;
		var e = list ? list[Number(keep.key.slice(at + 1))] : null;

		if (!e) {
			return;
		}
		decCanvas(e.w, e.h);
		dec.key = keep.key;
		dec.mode = e.mode;
		dec.drawn = 0;
		dec.state = 'done';
		dec.pending = {e: e, key: keep.key, drawn: Math.max(0, Math.min(e.h, Math.round(Number(keep.drawn) || 0)))};
	}

	function decPending() {
		var p = dec.pending;
		var img = p ? sstvImage(p.e) : null;

		if (!img) {
			return;
		}
		dec.pending = null;
		// Пока картинка грузилась, мог начаться новый сигнал — тогда она не нужна.
		if (dec.key !== p.key || dec.drawn > 0) {
			return;
		}
		if (p.drawn > 0) {
			sstvRows(dec.buf.getContext('2d'), img, p.e, 0, p.drawn);
		}
		dec.drawn = p.drawn;
		dec.ver++;
	}

	Macro.add('sg-sstv', {
		handler: function () {
			if (sstvCollect) {
				sstvCollect.push(blockArgs(this, ['src'], ['stamp', 'img', 'mode', 'at', 'line', 'rows', 'per', 'width', 'height', 'show'], ['none']));
			}
		}
	});

	function sstvClean(src) {
		return String(src || '').replace(/^\.\//, '');
	}

	function sstvTable() {
		if (sstvTableCache) {
			return sstvTableCache;
		}

		var list = [];

		sstvCollect = list;
		Story.filter(function (p) {
			return p.tags.indexOf('sg-sstv') !== -1;
		}).forEach(function (p) {
			try {
				new Wikifier(document.createDocumentFragment(), p.text);
			} catch (e) {
				console.error('СИГНАЛЫ: SSTV', e);
			}
		});
		sstvCollect = null;
		sstvTableCache = {};
		list.forEach(function (a) {
			if (a.none || !a.img) {
				return;
			}

			var key = sstvClean(a.src);
			var line = musNum(a.line, 0);

			if (!(line > 0)) {
				return;
			}
			(sstvTableCache[key] = sstvTableCache[key] || []).push({
				img: String(a.img),
				// Сессия 41 (движок 36, Т32-3 А, П-28): своя картинка для окна декодера вместо расшифрованной.
				show: a.show ? String(a.show) : '',
				mode: String(a.mode || 'SSTV'),
				at: musNum(a.at, 0),
				line: line,
				rows: Math.max(1, Math.round(musNum(a.rows, 1))),
				per: Math.max(1, Math.round(musNum(a.per, 1))),
				w: Math.max(1, Math.round(musNum(a.width, 320))),
				h: Math.max(1, Math.round(musNum(a.height, 256))),
				el: null
			});
		});
		Object.keys(sstvTableCache).forEach(function (key) {
			sstvTableCache[key].sort(function (x, y) {
				return x.at - y.at;
			});
		});
		return sstvTableCache;
	}

	function sstvFor(src) {
		return sstvTable()[sstvClean(src)] || null;
	}

	// Картинка загружена? Загружается при первом обращении.
	function sstvImage(e) {
		if (!e.el) {
			e.el = new Image();
			// своя картинка не загрузилась — расшифрованная из звука
			e.el.onerror = function () {
				if (e.show && e.el.getAttribute('src') !== e.img) {
					e.el.src = e.img;
				}
			};
			e.el.src = e.show || e.img;
		}
		return e.el.complete && e.el.naturalWidth > 0 ? e.el : null;
	}

	// Строки y…y+n картинки e в окно декодера: своя картинка другого размера — в размер передачи.
	function sstvRows(ctx, img, e, y, n) {
		var kx = img.naturalWidth / e.w;
		var ky = img.naturalHeight / e.h;

		ctx.drawImage(img, 0, y * ky, e.w * kx, n * ky, 0, y, e.w, n);
	}

	// Что сейчас слышно для декодера: {src, imgs, pos, noise}, {sound: true} (звучит не SSTV) или null.
	function decSource() {
		if (mus.rev) {
			return {sound: true};
		}
		if (mus.audio && !mus.audio.paused && !mus.audio.ended && mus.audio.volume > 0) {
			var t = music().byId[mus.id];
			var own = t ? sstvFor(t.src) : null;

			return own ? {src: t.src, imgs: own, pos: mus.audio.currentTime, noise: 0} : {sound: true};
		}

		var best = null;
		var any = false;
		var f = airFreq();

		airItems.forEach(function (item) {
			if (!item.el.isConnected) {
				return;
			}
			(item.srcs || []).forEach(function (s) {
				if (!s.audio || s.audio.paused || s.audio.volume <= 0.002) {
					return;
				}
				any = true;

				var imgs = sstvFor(s.kind === 'tx' ? s.t.src : s.src);

				if (imgs && (!best || s.audio.volume > best.vol)) {
					best = {src: s.kind === 'tx' ? s.t.src : s.src, imgs: imgs, pos: s.audio.currentTime, vol: s.audio.volume, noise: 1 - airNear(s, f)};
				}
			});
			if (item.noise && item.noise.audio && !item.noise.audio.paused && item.noise.audio.volume > 0.002) {
				any = true;
			}
		});
		if (best) {
			return {src: best.src, imgs: best.imgs, pos: best.pos, noise: Math.max(0, Math.min(1, best.noise))};
		}
		return any ? {sound: true} : null;
	}

	function decCanvas(w, h) {
		if (!dec.buf) {
			dec.buf = document.createElement('canvas');
		}
		dec.buf.width = w;
		dec.buf.height = h;
		dec.w = w;
		dec.h = h;

		var ctx = dec.buf.getContext('2d');

		ctx.fillStyle = '#000';
		ctx.fillRect(0, 0, w, h);
		dec.ver++;
	}

	// Строка шума: level — непрозрачность (0…1), garbage — строка помех (полосы и рябь).
	function decNoiseRow(y, level, garbage) {
		if (!dec.row || dec.row.width !== dec.w) {
			dec.row = document.createElement('canvas');
			dec.row.width = dec.w;
			dec.row.height = 1;
		}

		var rctx = dec.row.getContext('2d');
		var data = rctx.createImageData(dec.w, 1);
		var tint = garbage ? [Math.random() * 120, Math.random() * 120, Math.random() * 120] : [0, 0, 0];
		var band = garbage ? Math.random() * dec.w : -1;

		for (var x = 0; x < dec.w; x++) {
			var v = Math.random() * 255;
			var i = x * 4;
			var near = band >= 0 && Math.abs(x - band) < dec.w * 0.08;

			data.data[i] = near ? 255 : (v + tint[0]) % 256;
			data.data[i + 1] = near ? 255 : (v + tint[1]) % 256;
			data.data[i + 2] = near ? 255 : (v + tint[2]) % 256;
			data.data[i + 3] = 255;
		}
		rctx.putImageData(data, 0, 0);

		var ctx = dec.buf.getContext('2d');

		ctx.globalAlpha = Math.max(0, Math.min(1, level));
		ctx.drawImage(dec.row, 0, y);
		ctx.globalAlpha = 1;
	}

	function decStep(dt) {
		if (!dec.restored) {
			decRestore();
		}

		var src = decSource();

		if (!dec.buf) {
			decCanvas(320, 256);
		}
		if (dec.pending) {
			decPending();
		}
		if (!src) {
			dec.state = dec.state === 'image' || dec.state === 'done' ? 'done' : 'idle';
			return;
		}
		if (src.sound) {
			// Звучит не SSTV — строки помех, как у декодера без синхронизации (~7 строк в секунду).
			if (dec.key !== 'garbage') {
				dec.key = 'garbage';
				dec.gy = 0;
				dec.acc = 0;
				dec.pending = null;
				decRemember(true);
			}
			dec.state = 'garbage';
			dec.acc += dt * 7;
			while (dec.acc >= 1) {
				dec.acc -= 1;
				decNoiseRow(dec.gy, 1, true);
				dec.gy = (dec.gy + 1) % dec.h;
				dec.ver++;
			}
			return;
		}

		// Какая картинка трека сейчас: последняя, чей заголовок (≈1 с до первой строки) уже прозвучал.
		var index = -1;

		src.imgs.forEach(function (e, i) {
			if (src.pos >= e.at - 1) {
				index = i;
			}
		});
		if (index < 0) {
			// Тот же трек начался заново — экран чистый, ждём заголовок картинки.
			if (dec.key.indexOf(sstvClean(src.src) + '#') === 0 && dec.key !== sstvClean(src.src) + '#-1') {
				dec.key = sstvClean(src.src) + '#-1';
				dec.drawn = 0;
				dec.pending = null;
				decCanvas(dec.w, dec.h);
				decRemember(true);
			}
			dec.state = 'idle';
			return;
		}

		var e = src.imgs[index];
		var key = sstvClean(src.src) + '#' + index;
		var target = Math.max(0, Math.min(e.h, Math.floor((src.pos - e.at) / e.line) * e.per));

		// Новая картинка или трек начался заново — чистый экран.
		if (key !== dec.key || target < dec.drawn - e.per * 2) {
			dec.key = key;
			dec.drawn = 0;
			dec.mode = e.mode;
			dec.pending = null;
			decCanvas(e.w, e.h);
		}
		dec.noise = src.noise;
		dec.state = target >= e.h ? 'done' : 'image';

		var img = sstvImage(e);

		if (!img || target <= dec.drawn) {
			return;
		}

		var ctx = dec.buf.getContext('2d');

		sstvRows(ctx, img, e, dec.drawn, target - dec.drawn);
		if (src.noise > 0.01) {
			for (var y = dec.drawn; y < target; y++) {
				decNoiseRow(y, src.noise, false);
			}
		}
		dec.drawn = target;
		dec.ver++;
		decRemember(target >= e.h);
	}

	function decCaption() {
		if (dec.state === 'image') {
			return dec.mode.toUpperCase() + '  ·  ' + Math.round(dec.drawn / dec.h * 100) + '%';
		}
		if (dec.state === 'done') {
			return dec.mode.toUpperCase();
		}
		if (dec.state === 'garbage') {
			return 'НЕТ СИНХРОНИЗАЦИИ';
		}
		return 'ЖДУ СИГНАЛ';
	}

	// Предпросмотр: цветные полосы набраны наполовину, чтобы было видно окно.
	function decDemo(item) {
		var c = item.decCanvas;
		var ctx = c.getContext('2d');
		var colors = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'];

		c.width = 320;
		c.height = 256;
		ctx.fillStyle = '#000';
		ctx.fillRect(0, 0, 320, 256);
		colors.forEach(function (col, i) {
			ctx.fillStyle = col;
			ctx.fillRect(Math.round(i * 320 / 7), 0, Math.ceil(320 / 7), 150);
		});
	}

	function decDraw(item) {
		var on = preview ? !!item.pdec : !!musState().dec;

		item.decBtn.classList.toggle('sg-r-lit', on);
		item.decBox.classList.toggle('sg-r-dec-off', !on);
		if (preview) {
			item.decCap.textContent = on ? 'ПРЕДПРОСМОТР' : 'ДЕКОДЕР ВЫКЛЮЧЕН';
			return;
		}

		var cap = on ? decCaption() : 'ДЕКОДЕР ВЫКЛЮЧЕН';

		if (item.decCap.textContent !== cap) {
			item.decCap.textContent = cap;
		}
		if (dec.buf && item.decVer !== dec.ver) {
			item.decVer = dec.ver;
			if (item.decCanvas.width !== dec.w || item.decCanvas.height !== dec.h) {
				item.decCanvas.width = dec.w;
				item.decCanvas.height = dec.h;
			}
			item.decCanvas.getContext('2d').drawImage(dec.buf, 0, 0);
		}
	}

	function decLoop(now) {
		decItems = decItems.filter(function (item) {
			return item.el.isConnected || !item.placed;
		});
		if (!decItems.length) {
			decFrame = null;
			decLast = 0;
			return;
		}

		var dt = decLast ? Math.min(0.25, (now - decLast) / 1000) : 0;

		decLast = now;
		if (!preview && musState().dec) {
			decStep(dt);
		}
		decItems.forEach(function (item) {
			if (item.el.isConnected) {
				item.placed = true;
				decDraw(item);
				if (item.decFull) {
					decFit(item);
				}
			}
		});
		decFrame = requestAnimationFrame(decLoop);
	}

	// На весь терминал (щелчок по окну) и обратно.
	function decFit(item) {
		var box = document.getElementById('passages');
		var r = box ? box.getBoundingClientRect() : {left: 0, top: 0, width: window.innerWidth, height: window.innerHeight};
		var st = item.decBox.style;

		st.left = r.left + 'px';
		st.top = r.top + 'px';
		st.width = r.width + 'px';
		st.height = r.height + 'px';
	}

	function decToggleFull(item) {
		item.decFull = !item.decFull;
		item.decBox.classList.toggle('sg-r-dec-full', item.decFull);
		if (item.decFull) {
			decFit(item);
		} else {
			['left', 'top', 'width', 'height'].forEach(function (k) {
				item.decBox.style[k] = item.decPlace[k];
			});
		}
	}

	function decBuild(item, el, P) {
		var box = radioAt(el, 'div', 'sg-r-box sg-r-dec', P.dec);
		var canvas = document.createElement('canvas');
		var cap = document.createElement('span');

		canvas.width = 320;
		canvas.height = 256;
		cap.className = 'sg-r-dec-cap';
		box.appendChild(canvas);
		box.appendChild(cap);
		box.setAttribute('role', 'button');
		box.setAttribute('aria-label', 'Окно декодера — на весь терминал');
		item.decBox = box;
		item.decCanvas = canvas;
		item.decCap = cap;
		item.decVer = -1;
		item.decPlace = {left: box.style.left, top: box.style.top, width: box.style.width, height: box.style.height};
		$(box).on('click', function () {
			uiClick(box);
			decToggleFull(item);
		});

		item.decBtn = radioAt(el, 'button', 'sg-r-btn sg-r-decbtn', P.decbtn);
		item.decBtn.innerHTML = '<span class="sg-r-dot"></span>ДЕКОД';
		item.decBtn.setAttribute('aria-label', 'Декодер');
		$(item.decBtn).on('click', function () {
			if (preview) {
				item.pdec = !item.pdec;
			} else {
				musState().dec = !musState().dec;
				saveVars();
			}
			decDraw(item);
		});
		if (preview) {
			decDemo(item);
		} else {
			// Картинки — заранее, чтобы набор не ждал загрузки.
			var table = sstvTable();

			Object.keys(table).forEach(function (key) {
				table[key].forEach(sstvImage);
			});
		}
		decItems.push(item);
		if (!decFrame) {
			decFrame = requestAnimationFrame(decLoop);
		}
	}

	function decLeave() {
		decItems = [];
	}

	// Декодер — для проверок.
	setup.signaly.dec = function () {
		return {on: !preview && !!musState().dec, key: dec.key, drawn: dec.drawn, w: dec.w, h: dec.h, mode: dec.mode, state: dec.state, noise: dec.noise, gy: dec.gy, caption: decCaption(),
			pixel: function (x, y) {
				try {
					return Array.prototype.slice.call(dec.buf.getContext('2d').getImageData(x, y, 1, 1).data);
				} catch (e) {
					return null;
				}
			}};
	};

	Macro.add('sg-radio', {
		handler: function () {
			var a = blockArgs(this, ['view'], ['size'], []);
			var views = radioViews();
			var name = a.view === undefined ? '' : String(a.view);
			var view = views[name] || views[Object.keys(views)[0]] || {
				name: '', type: 'broken', frame: '#c9a24a', elements: '#39ff7a', label: 'ОРБИТА-3', sparks: 30, sound: '', volume: 80
			};
			var el = document.createElement('div');
			var fixed = view.type !== 'broken';
			var decoder = view.type === 'decoder';
			var reverse = view.type === 'reverse' || decoder;
			var P = radioPlaces[decoder ? 'decoder' : reverse ? 'reverse' : fixed ? 'fixed' : 'broken'];
			var frame = decoder ? radioFrameDecoder(view) : reverse ? radioFrameReverse(view) : fixed ? radioFrameFixed(view) : radioFrame(view);
			var item = {el: el, view: view, frame: frame, size: Math.max(0, musNum(a.size, 0)), side: 0, unit: 1, dir: '', catKey: null, mqText: null};
			var st = radioState();
			var here = State.passage;

			if (!views[name]) {
				console.warn('СИГНАЛЫ: вида радио «' + name + '» нет в пассаже «Радио»');
			}
			// Терминал-06 (06, 829): уровень ремонта радио для телефонов — самый старший вид с эфиром, который был на экране.
			if (!preview && fixed && views[name]) {
				radioMark(name);
			}
			el.className = 'sg-radio sg-radio-' + (fixed ? 'fixed' : 'broken') + (reverse ? ' sg-radio-reverse' : '') + (decoder ? ' sg-radio-decoder' : '');
			el.style.setProperty('--sg-rf', view.frame);
			el.style.setProperty('--sg-re', view.elements);
			// Сессия 29: свои цвета кнопок, выключателя, шкалы, каталога, внутреннего каркаса.
			el.style.setProperty('--sg-rb', view.buttons || view.elements);
			el.style.setProperty('--sg-rp', view.power || view.elements);
			el.style.setProperty('--sg-rs', view.scale || view.elements);
			el.style.setProperty('--sg-rc', view.catalog || view.elements);
			el.style.setProperty('--sg-ri', view.inner || view.frame);
			// Сессия 30, ответ 6Б: свой цвет лампочки; нет — как у шкалы.
			if (view.lamp) {
				el.style.setProperty('--sg-rl', view.lamp);
			}
			el.style.setProperty('--sg-rd', view.decoder || view.elements);
			el.style.setProperty('--u', '1px');
			el.appendChild(frame.svg);

			// Бегущая строка — во всю ширину сверху.
			item.mq = radioAt(el, 'div', 'sg-r-box sg-r-mq', P.mq);
			item.mqLine = document.createElement('span');
			item.mqLine.className = 'sg-r-mq-text';
			item.mq.appendChild(item.mqLine);

			// Каталог — крупно слева.
			var cat = radioAt(el, 'div', 'sg-r-box sg-r-cat', P.cat);

			item.path = document.createElement('div');
			item.path.className = 'sg-r-path';
			item.list = document.createElement('div');
			item.list.className = 'sg-r-list';
			cat.appendChild(item.path);
			cat.appendChild(item.list);

			// Громкость: «−», окошко 00–99, «+».
			radioAt(el, 'div', 'sg-r-cap', P.cap).textContent = 'ГРОМКОСТЬ';

			var minus = radioAt(el, 'button', 'sg-r-btn', P.minus);
			var digits = radioAt(el, 'div', 'sg-r-box sg-r-digits', P.digits);
			var plus = radioAt(el, 'button', 'sg-r-btn', P.plus);
			var vol = {target: null, chars: ['', ''], cells: [], stop: [0, 0], start: [0, 0], next: [0, 0]};

			minus.textContent = '−';
			plus.textContent = '+';
			digits.style.fontFamily = timerFont(timerDefaults.font);
			for (var i = 0; i < 2; i++) {
				var cell = document.createElement('span');

				cell.textContent = '0';
				digits.appendChild(cell);
				vol.cells.push(cell);
			}
			$(minus).on('click', function () {
				if (!preview) {
					musSetVolume(musState().vol - 5);
				}
			});
			$(plus).on('click', function () {
				if (!preview) {
					musSetVolume(musState().vol + 5);
				}
			});

			// ▶ ❚❚ ■ — играть, пауза (место запоминается), стоп (с начала).
			item.play = radioAt(el, 'button', 'sg-r-btn sg-r-play', P.play);
			item.pause = radioAt(el, 'button', 'sg-r-btn sg-r-pause', P.pause);
			item.stop = radioAt(el, 'button', 'sg-r-btn sg-r-stop', P.stop);
			item.play.textContent = '▶';
			item.pause.textContent = '❚❚';
			item.stop.textContent = '■';
			item.play.setAttribute('aria-label', 'Играть');
			item.pause.setAttribute('aria-label', 'Пауза');
			item.stop.setAttribute('aria-label', 'Стоп');
			$(item.play).on('click', function () {
				if (preview) {
					return;
				}

				var now = musState();
				var t = music().byId[now.cur];

				if (t && t.folder.section === 'radio') {
					if (!now.playing) {
						musPlay(now.cur);
					}
					return;
				}

				var folder = item.dir ? musFolder(item.dir) : null;
				var id = folder ? musFirst([folder]) : musSection('radio');

				if (id) {
					musPlay(id);
				}
			});
			$(item.pause).on('click', function () {
				if (!preview && musState().playing) {
					musPause();
				}
			});
			$(item.stop).on('click', function () {
				if (!preview) {
					musStop();
				}
			});

			// «АВТО» — следующий трек той же папки, когда кончился текущий.
			item.auto = radioAt(el, 'button', 'sg-r-btn sg-r-auto', P.auto);
			item.auto.innerHTML = '<span class="sg-r-dot"></span>АВТО ⟳';
			$(item.auto).on('click', function () {
				if (!preview) {
					musState().auto = !musState().auto;
					musChanged();
				}
			});

			// «СЛУЧАЙНО» (сессия 30) — следующий трек папки радио случайный, кроме текущего.
			item.shuffle = radioAt(el, 'button', 'sg-r-btn sg-r-auto sg-r-shuffle', P.shuffle);
			item.shuffle.innerHTML = '<span class="sg-r-dot"></span>СЛУЧАЙНО';
			$(item.shuffle).on('click', function () {
				if (!preview) {
					musState().rshuffle = !musState().rshuffle;
					musChanged();
				}
			});
			progBuild(item, el, P);

			// Выключатель — выход на экран, откуда пришли (ответ 4А); музыка играет дальше.
			var power = radioAt(el, 'button', 'sg-r-power', P.power);

			power.setAttribute('aria-label', 'Выключить радио');
			power.innerHTML = '<span class="sg-r-switch"><span class="sg-r-lever"></span><span class="sg-r-knob"></span></span>' +
				'<span class="sg-r-off-text">ВЫКЛ<small>выход</small></span>';
			if (!preview && !restoring && prevPassage && prevPassage !== here) {
				st.from[here] = prevPassage;
			}
			$(power).on('click', function () {
				if (power.classList.contains('sg-r-down')) {
					return;
				}
				power.classList.add('sg-r-down');

				var target = preview ? '' : musState().from[here] || Config.passages.start;

				setTimeout(function () {
					if (target && Story.has(target)) {
						goBack(target);
					} else {
						power.classList.remove('sg-r-down');
					}
				}, 260);
			});

			// Отремонтированное радио (шаг 7.3): шкала частот, игла, ПОИСК, частота −/+.
			if (fixed) {
				airBuild(item, el, P);
			}
			// Радио с реверсом (шаг 7.4): РЕВЕРС, катушки.
			if (reverse) {
				revBuild(item, el, P);
			}
			// Радио с декодером (сессия 30): ДЕКОД и окно картинки.
			if (decoder) {
				decBuild(item, el, P);
			}

			// Каталог открыт там, где играет радио.
			var cur = music().byId[st.cur];

			if (cur && cur.folder.section === 'radio' && musVisible(cur)) {
				item.dir = cur.folder.name;
			}
			if (preview) {
				el.setAttribute('data-sg-block', 'radio');
				el.setAttribute('data-sg-src', this.source);
			}
			this.output.appendChild(el);
			radioItems.push(item);
			if (fixed) {
				airItems.push(item);
			}
			volItems.push(vol);
			volDraw(vol, Date.now());
			if (!volTimer) {
				volTimer = setInterval(volDrawAll, 40);
			}
			if (!radioTimer) {
				radioTimer = setInterval(function () {
					radioDrawAll();
					ambDrawAll();
				}, 250);
				$(window).on('resize', radioDrawAll);
			}
			radioSpark(item);
			setTimeout(radioDrawAll, 0);
		}
	});

	$(document).on(':passageinit', function () {
		radioItems.forEach(function (item) {
			clearTimeout(item.sparkTimer);
		});
		radioItems = [];
		ambItems = [];
		airStop();
		airItems = [];
		revItems = [];
		decLeave();
	});
	$(document).on(':passagedisplay', function () {
		radioDrawAll();
		ambDrawAll();
	});

	// «Каталог Атмосферы» (ответ 6А): альбомы (папки раздела «Атмосфера») плиткой,
	// у каждого «прослушано N из M» и подсказка; «Случайно / По порядку», «Сбросить
	// прогресс»; щелчок по альбому — играть и открыть список треков. Прослушан —
	// доигран до конца хотя бы раз (ответ 7А); сброс стирает только отметки.
	function ambFolders() {
		return music().folders.filter(function (f) {
			return f.section === 'ambient' && f.tracks.some(musVisible);
		});
	}

	function ambCount(folder) {
		var st = radioState();
		var list = folder.tracks.filter(musVisible);

		return list.filter(function (t) {
			return st.done && st.done[t.id];
		}).length + ' из ' + list.length;
	}

	// Сброс — со вторым нажатием: случайный щелчок не стирает прогресс.
	function ambConfirm(control, label, action) {
		var timer = null;

		control.textContent = label;
		$(control).on('click', function () {
			if (preview) {
				return;
			}
			if (timer) {
				clearTimeout(timer);
				timer = null;
				control.textContent = label;
				action();
				return;
			}
			control.textContent = 'Нажмите ещё раз';
			timer = setTimeout(function () {
				timer = null;
				control.textContent = label;
			}, 3000);
		});
	}

	function ambOpen(folder) {
		var st = musState();
		var t = music().byId[st.cur];

		if (t && t.folder === folder && st.playing) {
			return;
		}

		var list = folder.tracks.filter(musVisible);
		var last = st.lastIn[folder.name];
		var id = last && music().byId[last] && musVisible(music().byId[last]) ? last : '';

		if (!id && list.length) {
			id = st.shuffle ? list[Math.floor(Math.random() * list.length)].id : list[0].id;
		}
		if (id) {
			musPlay(id);
		}
	}

	function ambDraw(item) {
		var st = radioState();
		var folders = ambFolders();
		var folder = item.dir ? musFolder(item.dir) : null;

		if (folder && folders.indexOf(folder) === -1) {
			item.dir = '';
			folder = null;
		}

		var tracks = folder ? folder.tracks.filter(musVisible) : [];
		var key = [item.dir, st.cur, st.playing, !!st.shuffle].concat(
			folders.map(function (f) { return f.name + ':' + ambCount(f); }),
			tracks.map(function (t) { return t.id + ':' + !!(st.done && st.done[t.id]); })
		).join('|');

		item.now.textContent = musNowText(true);
		item.shuffle.textContent = st.shuffle ? 'Случайно' : 'По порядку';
		if (key === item.key) {
			return;
		}
		item.key = key;
		$(item.body).empty();
		if (!folder) {
			var grid = document.createElement('div');

			grid.className = 'sg-amb-grid';
			grid.style.gridTemplateColumns = 'repeat(' + item.columns + ', minmax(0, 1fr))';
			folders.forEach(function (f) {
				var cell = document.createElement('div');
				var host = cell;

				cell.className = 'sg-amb-cell';
				if (f.tip) {
					// Подсказка — та же рамка, что у <<hovertip>> (вид — в «Оформлении терминала»).
					var n = ++ambTipCount;
					var box = document.createElement('span');

					host = document.createElement('span');
					host.id = 'hoverTip' + n;
					host.className = 'hoverTipTxt hoverTip sg-amb-tipped';
					box.id = 'hoverTipTxt' + n;
					box.className = 'hoverBox hoverTail';
					box.textContent = f.tip;
					$(host).on('mouseenter', function () {
						if (window.UpdateHoverTipTxt) {
							window.UpdateHoverTipTxt();
						}
					});
					cell.appendChild(host);
					host.appendChild(box);
				}

				var holder = document.createElement('span');
				var tile = actionControl(holder, f.name, false, function () {
					if (!preview) {
						item.dir = f.name;
						ambOpen(f);
						ambDraw(item);
					}
				});
				var here = music().byId[st.cur] && music().byId[st.cur].folder === f;

				tile.classList.add('sg-tile', 'sg-amb-tile');
				tile.classList.toggle('sg-amb-here', !!here);
				tile.innerHTML = '';
				tile.appendChild(Object.assign(document.createElement('span'), {className: 'sg-tile-name', textContent: (here ? (st.playing ? '▶ ' : '❚❚ ') : '') + f.name}));
				tile.appendChild(Object.assign(document.createElement('span'), {className: 'sg-tile-status', textContent: 'Прослушано: ' + ambCount(f)}));
				host.insertBefore(holder, host.firstChild);
				grid.appendChild(cell);
			});
			if (!folders.length) {
				grid.textContent = 'Альбомов пока нет.';
			}
			item.body.appendChild(grid);
			return;
		}

		var album = document.createElement('div');
		var head = document.createElement('div');

		album.className = 'sg-amb-album';
		head.className = 'sg-amb-head';
		actionControl(head, '◄ ..', false, function () {
			item.dir = '';
			ambDraw(item);
		}).classList.add('sg-amb-up');
		head.appendChild(Object.assign(document.createElement('span'), {className: 'sg-amb-title', textContent: folder.name + ' · прослушано ' + ambCount(folder)}));
		ambConfirm(actionControl(head, 'Сбросить альбом', item.asButton, function () {}), 'Сбросить альбом', function () {
			folder.tracks.forEach(function (t) {
				delete musState().done[t.id];
			});
			musChanged();
		});
		album.appendChild(head);
		tracks.forEach(function (t) {
			var row = document.createElement('div');
			var cur = t.id === st.cur;
			actionControl(row, t.name, false, function () {
				if (!preview && (musState().cur !== t.id || !musState().playing)) {
					musPlay(t.id);
				}
			});

			row.className = 'sg-amb-track' + (cur ? ' sg-amb-here' : '');
			row.insertBefore(Object.assign(document.createElement('span'), {
				className: 'sg-amb-mark',
				textContent: cur ? (st.playing ? '▶' : '❚❚') : st.done && st.done[t.id] ? '✓' : ''
			}), row.firstChild);
			album.appendChild(row);
		});
		item.body.appendChild(album);
	}

	function ambDrawAll() {
		ambItems.forEach(function (item) {
			if (item.el.isConnected) {
				ambDraw(item);
			}
		});
	}

	Macro.add('sg-ambient', {
		handler: function () {
			var a = blockArgs(this, [], ['columns', 'kind'], ['buttons']);
			var el = document.createElement('div');
			var inner = el;
			var bar = document.createElement('div');
			var item = {el: el, columns: Math.max(1, Math.min(6, Math.round(musNum(a.columns, 3)))), dir: '', key: null, asButton: !!a.buttons};

			el.className = 'sg-amb';
			if (a.kind) {
				inner = document.createElement('span');
				inner.className = String(a.kind);
				el.appendChild(inner);
			}
			bar.className = 'sg-amb-bar';
			item.now = document.createElement('span');
			item.now.className = 'sg-amb-now';
			bar.appendChild(item.now);
			item.shuffle = actionControl(bar, 'По порядку', item.asButton, function () {
				if (!preview) {
					musState().shuffle = !musState().shuffle;
					musChanged();
				}
			});
			ambConfirm(actionControl(bar, 'Сбросить прогресс', item.asButton, function () {}), 'Сбросить прогресс', function () {
				var st = musState();

				music().folders.forEach(function (f) {
					if (f.section === 'ambient') {
						f.tracks.forEach(function (t) {
							delete st.done[t.id];
						});
					}
				});
				musChanged();
			});
			item.body = document.createElement('div');
			item.body.className = 'sg-amb-body';
			inner.appendChild(bar);
			inner.appendChild(item.body);

			var st = radioState();
			var cur = music().byId[st.cur];

			if (cur && cur.folder.section === 'ambient' && st.playing) {
				item.dir = cur.folder.name;
			}
			if (preview) {
				el.setAttribute('data-sg-block', 'ambient');
				el.setAttribute('data-sg-src', this.source);
			}
			this.output.appendChild(el);
			ambItems.push(item);
			ambDraw(item);
			if (!radioTimer) {
				radioTimer = setInterval(function () {
					radioDrawAll();
					ambDrawAll();
				}, 250);
				$(window).on('resize', radioDrawAll);
			}
		}
	});

	engineStyle.textContent +=
		'.sg-radio { --sg-rf: #c9a24a; --sg-re: #39ff7a; color: var(--sg-re); display: block; margin: 0 auto; max-width: none; position: relative; ' +
		'font-size: calc(var(--u) * 30); line-height: 1.25; text-align: left; user-select: none; }\n' +
		'.sg-radio .sg-r-frame { height: 100%; left: 0; overflow: visible; position: absolute; top: 0; width: 100%; }\n' +
		'.sg-r-frame .sg-r-fr, .sg-r-frame .sg-r-thin, .sg-r-frame .sg-r-crack, .sg-r-frame .sg-r-reelrim { fill: none; stroke: var(--sg-rf); stroke-linejoin: round; }\n' +
		// Сессия 29: внутренний каркас (перегородки, решётка, заплатка, катушки) — свой цвет.
		'.sg-r-frame .sg-r-thin, .sg-r-frame .sg-r-reelrim { stroke: var(--sg-ri, var(--sg-rf)); }\n' +
		'.sg-r-frame .sg-r-reelrim { stroke-width: 4; }\n' +
		'.sg-r-frame .sg-r-fr { stroke-width: 4; }\n' +
		'.sg-r-frame .sg-r-thin { opacity: 0.75; stroke-width: 2; }\n' +
		'.sg-r-frame .sg-r-crack { stroke-width: 3; }\n' +
		'.sg-r-frame .sg-r-grille circle { fill: var(--sg-ri, var(--sg-rf)); opacity: 0.55; }\n' +
		'.sg-r-frame .sg-r-label { fill: var(--sg-rf); font-family: inherit; font-size: 20px; letter-spacing: 0.18em; }\n' +
		'.sg-r-frame .sg-r-spark { opacity: 0; }\n' +
		'.sg-r-frame .sg-r-spark line { stroke: #fff7c2; stroke-width: 2.6; }\n' +
		'.sg-r-frame .sg-r-spark circle { fill: #fffbe6; }\n' +
		'.sg-r-frame .sg-r-spark.sg-r-on { animation: sg-r-spark 0.5s steps(1) 1; }\n' +
		'@keyframes sg-r-spark { 0% { opacity: 1; } 18% { opacity: 0.15; } 30% { opacity: 1; } 46% { opacity: 0.4; } 58%, 100% { opacity: 0; } }\n' +
		'.sg-r-frame .sg-r-seg.sg-r-jit { animation: sg-r-jit 0.32s steps(1) 1; }\n' +
		'@keyframes sg-r-jit { 0% { opacity: 0.35; transform: translate(3px, -2px); } 30% { opacity: 1; transform: translate(-2px, 1px); } ' +
		'60% { opacity: 0.55; transform: translate(1px, 2px); } 100% { opacity: 1; transform: none; } }\n' +
		'.sg-radio .sg-r-box, .sg-radio .sg-r-cap, .sg-radio .sg-r-btn, .sg-radio .sg-r-power { box-sizing: border-box; position: absolute; }\n' +
		'.sg-radio .sg-r-box { border: calc(var(--u) * 3) solid var(--sg-re); }\n' +
		'.sg-radio .sg-r-cap { font-size: calc(var(--u) * 22); letter-spacing: 0.12em; opacity: 0.6; }\n' +
		'.sg-radio .sg-r-mq { align-items: center; display: flex; overflow: hidden; padding: 0 calc(var(--u) * 14); }\n' +
		'.sg-radio .sg-r-mq-text { filter: drop-shadow(0 0 calc(var(--u) * 3) var(--sg-re)); flex: none; font-size: calc(var(--u) * 40); letter-spacing: 0.06em; white-space: pre; }\n' +
		'@keyframes sg-r-run { from { transform: translateX(0); } to { transform: translateX(-50%); } }\n' +
		'.sg-radio .sg-r-cat { display: flex; flex-direction: column; padding: calc(var(--u) * 10); }\n' +
		'.sg-radio .sg-r-path { border-bottom: calc(var(--u) * 2) solid var(--sg-re); flex: none; font-size: calc(var(--u) * 22); letter-spacing: 0.1em; ' +
		'opacity: 0.7; overflow: hidden; padding: 0 calc(var(--u) * 6) calc(var(--u) * 8); text-overflow: ellipsis; white-space: nowrap; }\n' +
		'.sg-radio .sg-r-list { flex: 1 1 auto; min-height: 0; overflow-x: hidden; overflow-y: auto; scrollbar-color: var(--sg-re) transparent; scrollbar-width: thin; }\n' +
		'html body .sg-radio button { all: unset; box-sizing: border-box; color: var(--sg-re); cursor: pointer; font-family: inherit; position: absolute; }\n' +
		'html body .sg-radio .sg-r-list button.sg-r-line { align-items: baseline; display: flex; gap: calc(var(--u) * 10); padding: calc(var(--u) * 6) calc(var(--u) * 8); ' +
		'position: relative; width: 100%; }\n' +
		'.sg-radio .sg-r-line:hover, .sg-radio .sg-r-line:focus-visible, .sg-radio .sg-r-cur { background: rgba(255, 255, 255, 0.07); }\n' +
		'.sg-radio .sg-r-line:hover .sg-r-name, .sg-radio .sg-r-cur .sg-r-name { filter: drop-shadow(0 0 calc(var(--u) * 3) var(--sg-re)); }\n' +
		'.sg-radio .sg-r-mark { flex: none; text-align: center; width: 1.6em; }\n' +
		'.sg-radio .sg-r-name { flex: 1 1 auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n' +
		'.sg-radio .sg-r-side { flex: none; opacity: 0.55; }\n' +
		'.sg-radio .sg-r-up .sg-r-mark, .sg-radio .sg-r-up .sg-r-name { font-weight: bold; }\n' +
		'.sg-radio .sg-r-empty { cursor: default; opacity: 0.5; }\n' +
		'html body .sg-radio button.sg-r-btn { align-items: center; border: calc(var(--u) * 3) solid var(--sg-re); border-radius: calc(var(--u) * 6); display: flex; ' +
		'font-size: calc(var(--u) * 34); justify-content: center; }\n' +
		'.sg-radio .sg-r-btn::before { background: var(--sg-re); border-radius: inherit; content: ""; inset: calc(var(--u) * 5); opacity: 0; position: absolute; }\n' +
		'.sg-radio .sg-r-btn.sg-r-lit::before { opacity: 0.2; }\n' +
		'.sg-radio .sg-r-btn:hover::before, .sg-radio .sg-r-btn:focus-visible::before { opacity: 0.12; }\n' +
		'.sg-radio .sg-r-btn.sg-r-lit:hover::before { opacity: 0.3; }\n' +
		'.sg-radio .sg-r-btn:active { transform: translateY(calc(var(--u) * 2)); }\n' +
		'html body .sg-radio button.sg-r-auto { border-radius: calc(var(--u) * 29); font-size: calc(var(--u) * 28); gap: calc(var(--u) * 14); justify-content: flex-start; padding-left: calc(var(--u) * 16); }\n' +
		'.sg-radio .sg-r-dot { border: calc(var(--u) * 2) solid var(--sg-re); border-radius: 50%; height: calc(var(--u) * 14); width: calc(var(--u) * 14); }\n' +
		'.sg-radio .sg-r-auto.sg-r-lit .sg-r-dot { background: var(--sg-re); box-shadow: 0 0 calc(var(--u) * 6) var(--sg-re); }\n' +
		'.sg-radio .sg-r-digits { align-items: center; display: flex; font-size: calc(var(--u) * 56); justify-content: center; line-height: 1; }\n' +
		'.sg-radio .sg-r-digits span { display: inline-block; filter: drop-shadow(0 0 calc(var(--u) * 3) var(--sg-re)); text-align: center; width: 1ch; }\n' +
		// Шаг 7.3: шкала частот, игла, ПОИСК, окно частоты, каркас Р2.
		'.sg-radio .sg-r-freq { font-size: calc(var(--u) * 50); }\n' +
		'.sg-radio .sg-r-freq span.sg-r-dotch { width: 0.35ch; }\n' +
		'.sg-radio .sg-r-scale { cursor: ew-resize; overflow: hidden; touch-action: none; }\n' +
		'.sg-radio .sg-r-dial { display: block; height: 100%; width: 100%; }\n' +
		'.sg-radio .sg-r-dial .sg-r-glass { fill: var(--sg-re); opacity: 0.05; transition: opacity 0.3s; }\n' +
		'.sg-radio .sg-r-scan .sg-r-glass { opacity: 0.18; }\n' +
		'.sg-radio .sg-r-scan { box-shadow: 0 0 calc(var(--u) * 14) var(--sg-re); }\n' +
		'.sg-radio .sg-r-dial .sg-r-tick { stroke: var(--sg-re); stroke-width: 1.4; }\n' +
		'.sg-radio .sg-r-dial .sg-r-big { stroke-width: 2.4; }\n' +
		'.sg-radio .sg-r-dial .sg-r-num { fill: var(--sg-re); font-family: inherit; font-size: 20px; opacity: 0.75; text-anchor: middle; }\n' +
		'.sg-radio .sg-r-dial .sg-r-unit { fill: var(--sg-re); font-family: inherit; font-size: 16px; opacity: 0.55; }\n' +
		'.sg-radio .sg-r-needle line { stroke: var(--sg-re); stroke-width: 4; }\n' +
		'.sg-radio .sg-r-needle polygon { fill: var(--sg-re); }\n' +
		'.sg-radio .sg-r-needle { filter: drop-shadow(0 0 3px var(--sg-re)); }\n' +
		'html body .sg-radio button.sg-r-scanbtn { flex-direction: column; font-size: calc(var(--u) * 24); gap: calc(var(--u) * 16); letter-spacing: 0.06em; }\n' +
		'.sg-radio .sg-r-scanbtn.sg-r-lit .sg-r-dot { background: var(--sg-re); box-shadow: 0 0 calc(var(--u) * 6) var(--sg-re); }\n' +
		'html body .sg-radio button.sg-r-fbtn { font-size: calc(var(--u) * 44); }\n' +
		'.sg-radio .sg-r-fbtn.sg-r-wait { opacity: 0.45; }\n' +
		'.sg-r-frame .sg-r-patch { stroke-dasharray: 8 5; }\n' +
		'.sg-r-frame .sg-r-rivet { fill: var(--sg-ri, var(--sg-rf)); }\n' +
		'html body .sg-radio button.sg-r-power { align-items: center; display: flex; gap: calc(var(--u) * 24); }\n' +
		'.sg-radio .sg-r-switch { border: calc(var(--u) * 3) solid var(--sg-re); border-radius: calc(var(--u) * 8); flex: none; height: calc(var(--u) * 140); position: relative; width: calc(var(--u) * 72); }\n' +
		'.sg-radio .sg-r-lever { background: var(--sg-re); border-radius: calc(var(--u) * 6); height: calc(var(--u) * 64); left: calc(50% - var(--u) * 6); position: absolute; ' +
		'top: calc(var(--u) * 6); transform: rotate(18deg); transform-origin: 50% 100%; transition: transform 0.22s ease-in; width: calc(var(--u) * 12); }\n' +
		'.sg-radio .sg-r-knob { background: var(--sg-re); border-radius: 50%; height: calc(var(--u) * 20); left: calc(50% - var(--u) * 10); position: absolute; top: calc(var(--u) * 60); width: calc(var(--u) * 20); }\n' +
		'.sg-radio .sg-r-down .sg-r-lever { transform: rotate(162deg); }\n' +
		'.sg-radio .sg-r-power:hover .sg-r-switch { box-shadow: 0 0 calc(var(--u) * 8) var(--sg-re); }\n' +
		'.sg-radio .sg-r-off-text { display: flex; flex-direction: column; font-size: calc(var(--u) * 34); letter-spacing: 0.08em; }\n' +
		'.sg-radio .sg-r-off-text small { font-size: calc(var(--u) * 20); opacity: 0.6; }\n' +
		// Сессия 29: свои цвета частей — переменная элементов внутри части подменяется.
		'html body .sg-radio button.sg-r-btn { --sg-re: var(--sg-rb, #39ff7a); }\n' +
		'html body .sg-radio button.sg-r-power { --sg-re: var(--sg-rp, #39ff7a); }\n' +
		'.sg-radio .sg-r-cat { --sg-re: var(--sg-rc, #39ff7a); color: var(--sg-re); }\n' +
		'.sg-radio .sg-r-scale, .sg-radio .sg-r-freq, .sg-radio .sg-r-prog { --sg-re: var(--sg-rs, #39ff7a); color: var(--sg-re); }\n' +
		// Лампочка точной настройки: круг на шкале, горит — залит и светится.
		'.sg-radio .sg-r-dial .sg-r-lamp { fill: none; stroke: var(--sg-rl, var(--sg-re)); stroke-width: 2.4; opacity: 0.55; transition: fill 0.15s, opacity 0.15s; }\n' +
		'.sg-radio .sg-r-dial .sg-r-lamp.sg-r-lamp-on { fill: var(--sg-rl, var(--sg-re)); filter: drop-shadow(0 0 6px var(--sg-rl, var(--sg-re))); opacity: 1; }\n' +
		// Шаг 7.4: радио с реверсом — меньше окно частоты, РЕВЕРС, прогресс трека.
		'.sg-radio-reverse .sg-r-freq { font-size: calc(var(--u) * 40); }\n' +
		'html body .sg-radio-reverse button.sg-r-fbtn { font-size: calc(var(--u) * 36); }\n' +
		'html body .sg-radio button.sg-r-revbtn { flex-direction: column; font-size: calc(var(--u) * 34); gap: calc(var(--u) * 2); letter-spacing: 0.06em; touch-action: none; }\n' +
		'.sg-radio .sg-r-revbtn small { font-size: calc(var(--u) * 18); letter-spacing: 0.1em; opacity: 0.6; }\n' +
		'.sg-radio .sg-r-revbtn.sg-r-held { transform: translateY(calc(var(--u) * 2)); }\n' +
		'.sg-radio .sg-r-prog { box-sizing: border-box; cursor: pointer; position: absolute; touch-action: none; }\n' +
		'.sg-radio .sg-r-prog-line { background: color-mix(in srgb, var(--sg-re) 25%, transparent); height: calc(var(--u) * 6); left: calc(var(--u) * 14); ' +
		'position: absolute; right: calc(var(--u) * 14); top: calc(50% - var(--u) * 3); }\n' +
		'.sg-radio .sg-r-prog-fill { background: var(--sg-re); box-shadow: 0 0 calc(var(--u) * 6) var(--sg-re); display: block; height: 100%; width: 0; }\n' +
		'.sg-radio .sg-r-prog-thumb { background: var(--sg-re); border-radius: calc(var(--u) * 3); height: calc(var(--u) * 40); position: absolute; ' +
		'top: calc(50% - var(--u) * 20); transform: translateX(-50%); width: calc(var(--u) * 16); }\n' +
		'.sg-radio .sg-r-prog.sg-r-none { opacity: 0.35; }\n' +
		// Сессия 30: «СЛУЧАЙНО», радио с декодером — окно картинки и ДЕКОД.
		'html body .sg-radio-reverse:not(.sg-radio-decoder) button.sg-r-auto { font-size: calc(var(--u) * 24); gap: calc(var(--u) * 10); padding-left: calc(var(--u) * 12); }\n' +
		'.sg-radio .sg-r-dec { --sg-re: var(--sg-rd, #39ff7a); align-items: center; background: #000; color: var(--sg-re); cursor: zoom-in; display: flex; justify-content: center; overflow: hidden; }\n' +
		'.sg-radio .sg-r-dec canvas { display: block; height: 100%; image-rendering: pixelated; object-fit: contain; width: 100%; }\n' +
		'.sg-radio .sg-r-dec-cap { background: rgba(0, 0, 0, 0.65); bottom: 0; font-size: calc(var(--u) * 18); left: 0; letter-spacing: 0.1em; padding: calc(var(--u) * 4) calc(var(--u) * 10); position: absolute; right: 0; text-align: center; }\n' +
		'.sg-radio .sg-r-dec.sg-r-dec-off canvas { opacity: 0.25; }\n' +
		'.sg-radio .sg-r-dec.sg-r-dec-full { border-width: 3px; cursor: zoom-out; position: fixed; z-index: 1000; }\n' +
		'.sg-radio .sg-r-dec.sg-r-dec-full .sg-r-dec-cap { font-size: 22px; padding: 6px 12px; }\n' +
		'html body .sg-radio button.sg-r-decbtn { --sg-re: var(--sg-rd, #39ff7a); font-size: calc(var(--u) * 30); gap: calc(var(--u) * 14); letter-spacing: 0.08em; }\n' +
		'.sg-radio .sg-r-decbtn.sg-r-lit .sg-r-dot { background: var(--sg-re); box-shadow: 0 0 calc(var(--u) * 6) var(--sg-re); }\n' +
		'.sg-radio-decoder .sg-r-freq { font-size: calc(var(--u) * 40); }\n' +
		'html body .sg-radio-decoder button.sg-r-btn { font-size: calc(var(--u) * 30); }\n' +
		'html body .sg-radio-decoder button.sg-r-auto { font-size: calc(var(--u) * 26); }\n' +
		'html body .sg-radio-decoder button.sg-r-scanbtn { font-size: calc(var(--u) * 19); gap: calc(var(--u) * 10); }\n' +
		'html body .sg-radio-decoder button.sg-r-revbtn { flex-direction: row; font-size: calc(var(--u) * 30); gap: calc(var(--u) * 22); }\n' +
		'.sg-amb-bar { align-items: baseline; display: flex; flex-wrap: wrap; gap: 0.6em 1.5em; margin-bottom: 1em; }\n' +
		'.sg-amb-now { flex: 1 1 100%; }\n' +
		'.sg-amb-grid { display: grid; gap: 0.8em; }\n' +
		'.sg-amb-cell, .sg-amb-cell > .sg-amb-tipped { display: block; min-width: 0; }\n' +
		'html .sg-amb .sg-amb-tipped { border-bottom: 0; top: 0; }\n' +
		'.sg-amb-cell a.sg-tile { height: 100%; }\n' +
		'.sg-amb-cell .sg-amb-here { box-shadow: 0 0 8px currentColor; }\n' +
		'.sg-amb-head { align-items: baseline; display: flex; flex-wrap: wrap; gap: 0.6em 1.5em; margin-bottom: 0.8em; }\n' +
		'.sg-amb-title { font-weight: bold; }\n' +
		'.sg-amb-track { display: flex; gap: 0.6em; }\n' +
		'.sg-amb-mark { flex: none; text-align: center; width: 1.6em; }\n';

	// Для проверок и предпросмотра.
	setup.signaly.music = function () {
		var table = music();

		return {table: {folders: table.folders.map(function (f) { return f.name; }), ids: Object.keys(table.byId)}, state: preview ? null : musState(), playing: !!(mus.audio && !mus.audio.paused), src: mus.audio ? mus.audio.src : '', volume: mus.audio ? mus.audio.volume : null, pre: mus.pre ? mus.pre.src : ''};
	};

	// Эфир — для проверок: расстановка, громкости, удержание; airPlace — передвинуть точку.
	setup.signaly.air = function () {
		return {
			freq: airFreq(),
			items: airItems.filter(function (item) {
				return item.el.isConnected;
			}).map(function (item) {
				return {
					srcs: (item.srcs || []).map(function (s) {
						return {kind: s.kind, name: s.kind === 'tx' ? s.t.id : s.src, id: s.t ? s.t.id : '', c: s.c, w: s.w, vol: s.audio && !s.audio.paused ? s.audio.volume : 0};
					}),
					noise: item.noise && item.noise.audio && !item.noise.audio.paused ? item.noise.audio.volume : 0,
					hold: item.hold ? {name: item.hold.s.t.id, ms: Date.now() - item.hold.since} : null,
					lamp: !!(item.lamp && item.lamp.classList.contains('sg-r-lamp-on'))
				};
			})
		};
	};
	// Реверс (шаг 7.4) — для проверок: звучит ли задом наперёд, где трек, катушки.
	setup.signaly.rev = function () {
		var w = musWhere();

		return {
			rev: !!mus.rev,
			src: mus.rev ? mus.rev.audio.src : '',
			ok: !!(mus.rev && mus.rev.ok),
			revTime: mus.rev ? mus.rev.audio.currentTime : null,
			revPlaying: !!(mus.rev && !mus.rev.audio.paused && !mus.rev.audio.ended),
			pos: w ? w.pos : null,
			dur: w ? w.dur : null,
			reels: revItems.map(function (item) {
				return item.reelAngle;
			})
		};
	};
	setup.signaly.airPlace = function (name, c) {
		airItems.forEach(function (item) {
			(item.srcs || []).forEach(function (s) {
				if ((s.kind === 'tx' ? s.t.id : s.src) === name) {
					s.c = c;
				}
			});
		});
	};

	/* ----- Кнопка-перебор (этап 6, ответ 2А) ----- */

	// <<sg-pick var "$mode" [form button|image] [kind amber] [width N] [sound "x" volume N]>>
	// со строками <<sg-opt "Надпись" значение [img "media/img/x.jpg"]>>. Щелчок даёт следующее значение, значение лежит
	// в переменной. Его меняет и всё остальное в игре (код, клавиша мастера):
	// надпись следит сама, 4 раза в секунду.
	var pickItems = [];
	var pickTimer = null;

	function pickIndex(item) {
		var value = State.getVar(item.name);
		var text = value === false ? '0' : value === true ? '1' : String(value);

		for (var i = 0; i < item.options.length; i++) {
			if (String(item.options[i].value) === text) {
				return i;
			}
		}
		return -1;
	}

	function pickDraw(item) {
		var index = Math.max(0, pickIndex(item));

		if (index !== item.index) {
			item.index = index;
			if (item.image) {
				// Порция 2, ответ 3А: у значения своя картинка; нет своей — первая найденная.
				item.el.src = String(item.options[index].img || item.image);
				item.el.alt = String(item.options[index].label || '');
			} else {
				item.el.textContent = String(item.options[index].label || '—');
			}
		}
	}

	function pickTick() {
		pickItems.forEach(pickDraw);
	}

	function pickNext(item) {
		var now = State.getVar(item.name);
		var next = item.options[(Math.max(-1, pickIndex(item)) + 1) % item.options.length].value;

		// Да-нет остаётся да-нет, как у картинки-переключателя.
		State.setVar(item.name, typeof now === 'boolean' ? !!next : next);
		pickDraw(item);
	}

	$(document).on(':passageinit', function () {
		pickItems = [];
	});

	Macro.add('sg-pick', {
		tags: ['sg-opt'],
		handler: function () {
			var a = blockArgs(this, [], ['var', 'form', 'kind', 'width', 'sound', 'volume'], []);
			var options = this.payload.slice(1).map(function (part) {
				return blockArgs({args: part.args}, ['label', 'value'], ['img'], []);
			});
			var name = String(a['var'] || '');

			if (!name || !options.length) {
				return;
			}

			var item = {name: /^[$_]/.test(name) ? name : '$' + name, options: options, index: -1};
			var box = document.createElement('span');
			var inner = box;
			var tag = a.form === 'button' ? 'button' : 'link';

			box.className = 'sg-pick';
			if (a.kind) {
				inner = document.createElement('span');
				inner.className = String(a.kind);
				box.appendChild(inner);
			}
			// Переменная без значения получает первое: на экране и в условиях одно и то же.
			if (State.getVar(item.name) === undefined) {
				State.setVar(item.name, options[0].value);
			}
			if (a.form === 'image') {
				// Картинками (порция 2, ответ 3А): щелчок по картинке, свой звук щелчка.
				item.image = (options.filter(function (o) { return o.img; })[0] || {}).img || '';
				item.el = document.createElement('img');
				item.el.className = 'sg-toggle';
				if (Number(a.width) > 0) {
					item.el.width = Number(a.width);
				}
				inner.appendChild(item.el);
			} else {
				$(inner).wiki('<<' + tag + ' "—">><</' + tag + '>>');
				item.el = inner.querySelector('a, button');
			}
			pickDraw(item);
			$(item.el).on('click', function () {
				if (item.image && a.sound) {
					signalPlay(a.sound, a.volume);
				}
				pickNext(item);
			});
			pickItems.push(item);
			this.output.appendChild(box);
			if (!pickTimer) {
				pickTimer = setInterval(pickTick, 250);
			}
		}
	});

	/* ----- Живое значение (этап 6, ответ 1А) ----- */

	// <span class="sg-value">Глава: <<= $chapter>></span> — обычный SugarCube, текст
	// экрана тот же. Движок запоминает выражение команды <<=>> внутри такого блока
	// и 4 раза в секунду сверяет значение. Выражение лежит в атрибуте, а не в
	// памяти: <<type>> печатает копии узлов.
	var valueTimer;
	var valueMacro = Macro.get('=');
	var valuePrint = valueMacro.handler;

	function valueTick() {
		var items = document.querySelectorAll('.sg-value-now');

		for (var i = 0; i < items.length; i++) {
			var shown;

			try {
				shown = stringFrom(Scripting.evalJavaScript(items[i].getAttribute('data-sg-code')));
			} catch (ex) {
				continue;
			}
			if (String(shown) !== items[i].getAttribute('data-sg-shown')) {
				items[i].setAttribute('data-sg-shown', String(shown));
				items[i].textContent = '';
				if (shown !== null) {
					new Wikifier(items[i], shown);
				}
			}
		}
	}

	valueMacro.handler = function () {
		var output = this.output;
		var inside = output && output.closest && output.closest('.sg-value');
		var last = inside ? output.lastChild : null;
		var result = valuePrint.apply(this, arguments);
		var shown;

		if (!inside) {
			return result;
		}
		try {
			shown = stringFrom(Scripting.evalJavaScript(this.args.full));
		} catch (ex) {
			return result; // Ошибку уже показала сама команда.
		}

		var live = document.createElement('span');
		var node = last ? last.nextSibling : output.firstChild;

		live.className = 'sg-value-now';
		live.setAttribute('data-sg-code', this.args.full);
		live.setAttribute('data-sg-shown', String(shown));
		while (node) {
			var next = node.nextSibling;

			live.appendChild(node);
			node = next;
		}
		output.appendChild(live);
		if (!valueTimer) {
			valueTimer = setInterval(valueTick, 250);
		}
		return result;
	};

	/* ----- Раскрытие, которое запоминается (этап 6, ответ 2Б) ----- */

	// <<sg-reveal "sg-reveal1" "[РАСШИФРОВАТЬ]" [link] [kind "amber"]>>текст<</sg-reveal>>
	// Отметка — $sgRevealed = {"Экран|sg-reveal1": 1}: она в автокопии, «Новая игра»
	// её стирает. Уже раскрытое выводится сразу, поэтому работает внутри печати.
	Macro.add('sg-reveal', {
		tags: null,
		handler: function () {
			var a = blockArgs(this, ['id', 'label'], ['kind'], ['link']);
			var text = this.payload[0].contents;
			var key = State.passage + '|' + a.id;
			var box = document.createElement('span');
			var inner = box;
			var tag = a.link ? 'link' : 'button';

			box.id = String(a.id);
			this.output.appendChild(box);
			if (varObject('sgRevealed')[key]) {
				$(box).wiki(text);
				return;
			}
			if (a.kind) {
				inner = document.createElement('span');
				inner.className = String(a.kind);
				box.appendChild(inner);
			}
			$(inner).wiki('<<' + tag + ' ' + JSON.stringify(String(a.label)) + '>><</' + tag + '>>');
			$(inner.querySelector('a, button')).on('click', function () {
				varObject('sgRevealed')[key] = 1;
				saveVars();
				$(box).empty().wiki(text);
			});
		}
	});

	/* ----- Терминал взлома (шаг 5.2) ----- */

	// <<sg-hack слова>> с частями <<sg-hack-win>>, <<sg-hack-fail>>, <<sg-hack-miss>>
	// (действия как у ссылки). В каждой попытке слова одной длины; ключевое слово
	// случайное и не повторяет прошлое, если не задано явно. Попытки сбрасываются
	// при входе. $sgHack = {"Экран": {last, done, win}}: после успеха экран больше
	// не показывается, переход на него ведёт сразу на экран успеха.
	var hackDefaults = ${JSON.stringify(hackDefaults)};
	var hackKeys = ${JSON.stringify(hackKeys)};
	var hackLayers = [];
	var hackFrame = 0;

	function hackChars(text) {
		return Array.from(String(text));
	}

	function hackList(value) {
		var seen = {};

		return String(value === undefined ? '' : value)
			.split(/[\s,;]+/)
			.filter(function (word) {
				if (!word || seen[word]) {
					return false;
				}
				seen[word] = true;
				return true;
			});
	}

	function hackShuffle(list) {
		var next = list.slice();

		for (var i = next.length - 1; i > 0; i--) {
			var j = Math.floor(Math.random() * (i + 1));
			var keep = next[i];

			next[i] = next[j];
			next[j] = keep;
		}
		return next;
	}

	function hackNumber(value, fallback, min) {
		var n = Number(value);

		return value === undefined || value === '' || isNaN(n) ? fallback : Math.max(min, n);
	}

	// Слова этой попытки: ключевое и варианты той же длины.
	function hackPick(all, fixed, count, last) {
		var groups = {};
		var most = 0;

		all.forEach(function (word) {
			var size = hackChars(word).length;

			groups[size] = (groups[size] || []).concat([word]);
			most = Math.max(most, groups[size].length);
		});

		var key = fixed;

		if (!key) {
			// Длина выпадает только та, где слов хватает на все варианты.
			var enough = Math.min(count, most);
			var full = all.filter(function (word) {
				return groups[hackChars(word).length].length >= enough;
			});
			var fresh = full.filter(function (word) {
				return word !== last;
			});
			var from = fresh.length ? fresh : full;

			key = from[Math.floor(Math.random() * from.length)];
		}

		var others = (groups[hackChars(key).length] || []).filter(function (word) {
			return word !== key;
		});

		return {key: key, words: [key].concat(hackShuffle(others).slice(0, Math.max(0, count - 1)))};
	}

	// Куда поставить слова: по столбцам по очереди, не вплотную друг к другу.
	function hackPlace(words, rows, width, columns) {
		var lines = {};
		var shift = Math.floor(Math.random() * columns);

		function free(column, row, start, size) {
			return (lines[column + ':' + row] || []).every(function (spot) {
				return start > spot.to || start + size < spot.from;
			});
		}

		function put(word, column, row, start, size) {
			var id = column + ':' + row;

			lines[id] = (lines[id] || []).concat([{from: start, to: start + size, word: word}]);
		}

		words.forEach(function (word, index) {
			var size = hackChars(word).length;
			var column = (index + shift) % columns;
			var i;

			for (i = 0; i < 60; i++) {
				var row = Math.floor(Math.random() * rows);
				var start = Math.floor(Math.random() * (width - size + 1));

				if (free(column, row, start, size) && (i >= 30 || !lines[column + ':' + row])) {
					put(word, column, row, start, size);
					return;
				}
			}
			for (var c = 0; c < columns; c++) {
				for (var r = 0; r < rows; r++) {
					for (var s = 0; s <= width - size; s++) {
						if (free((column + c) % columns, r, s, size)) {
							put(word, (column + c) % columns, r, s, size);
							return;
						}
					}
				}
			}
		});
		return lines;
	}

	function hackDraw(run) {
		var a = run.a;
		var rows = hackNumber(a.rows, hackDefaults.rows, 1);
		var columns = hackNumber(a.columns, hackDefaults.columns, 1);
		var longest = run.words.reduce(function (max, word) {
			return Math.max(max, hackChars(word).length);
		}, 0);
		var width = Math.max(hackNumber(a.cols, hackDefaults.cols, 1), longest + 2);
		var chars = hackChars(a.chars === undefined || a.chars === '' ? hackDefaults.chars : a.chars);
		var lines = hackPlace(run.words, rows, width, columns);
		var field = run.field;

		field.textContent = '';
		field.style.gridTemplateColumns = 'repeat(' + columns + ', max-content)';
		field.style.columnGap = hackNumber(a.gap, hackDefaults.gap, 0) + 'ch';
		for (var c = 0; c < columns; c++) {
			var column = document.createElement('div');

			for (var r = 0; r < rows; r++) {
				var line = document.createElement('div');
				var spots = lines[c + ':' + r] || [];

				line.className = 'sg-hack-line';
				for (var x = 0; x < width; x++) {
					var spot = spots.filter(function (s) {
						return s.from === x;
					})[0];
					var span = document.createElement('span');

					if (spot) {
						span.className = 'sg-hack-word';
						span.textContent = spot.word;
						span.setAttribute('data-word', spot.word);
						x = spot.to - 1;
					} else {
						span.className = 'sg-hack-c';
						span.textContent = chars[Math.floor(Math.random() * chars.length)];
					}
					line.appendChild(span);
				}
				column.appendChild(line);
			}
			field.appendChild(column);
		}
	}

	function hackText(text, values) {
		return Object.keys(values).reduce(function (result, name) {
			return result.split('{' + name + '}').join(String(values[name]));
		}, String(text));
	}

	function hackOption(a, name) {
		return a[name] === undefined ? hackDefaults[name] : a[name];
	}

	function hackShowTries(run) {
		var a = run.a;
		var show = String(a.triesshow || 'text');
		var el = run.tries;

		el.textContent = '';
		if (show !== 'boxes') {
			var text = document.createElement('div');

			text.textContent = hackText(hackOption(a, 'triestext'), {'попытки': run.left});
			el.appendChild(text);
		}
		if (show !== 'text') {
			var boxes = document.createElement('div');

			boxes.className = 'sg-hack-boxes';
			for (var i = 0; i < run.attempts; i++) {
				var box = document.createElement('span');

				box.className = 'sg-hack-box' + (i < run.left ? ' sg-on' : '');
				boxes.appendChild(box);
			}
			el.appendChild(boxes);
		}
	}

	function hackRunCode(code) {
		if (code && !preview) {
			Wikifier.wikifyEval(code);
		}
	}

	function hackClear() {
		cancelAnimationFrame(hackFrame);
		hackLayers.forEach(function (el) {
			el.remove();
		});
		hackLayers = [];
	}

	function hackLayer(className, time, keep) {
		var win = document.getElementById('passages');
		var rect = win ? win.getBoundingClientRect() : {left: 0, top: 0, width: window.innerWidth, height: window.innerHeight};
		var el = document.createElement('div');

		el.className = className;
		el.style.left = rect.left + 'px';
		el.style.top = rect.top + 'px';
		el.style.width = rect.width + 'px';
		el.style.height = rect.height + 'px';
		document.body.appendChild(el);
		hackLayers.push(el);
		setTimeout(function () {
			el.remove();
			hackLayers = hackLayers.filter(function (other) {
				return other !== el;
			});
			if (keep) {
				keep();
			}
		}, time);
		return el;
	}

	// Рябь: тот же приём, что у помех первого посещения, но по всему окну
	// терминала и слоем сверху: фильтр на #passages сдвинул бы кнопки на экране.
	function hackRipple(time) {
		var ns = 'http://www.w3.org/2000/svg';
		var svg = document.createElementNS(ns, 'svg');
		var filter = document.createElementNS(ns, 'filter');
		var noise = document.createElementNS(ns, 'feTurbulence');
		var map = document.createElementNS(ns, 'feDisplacementMap');
		var layer = hackLayer('sg-hack-layer', time, function () {
			svg.remove();
		});
		var begin = performance.now();

		svg.setAttribute('width', '0');
		svg.setAttribute('height', '0');
		svg.style.position = 'absolute';
		filter.setAttribute('id', 'sg-hack-ripple');
		filter.setAttribute('color-interpolation-filters', 'sRGB');
		noise.setAttribute('type', 'fractalNoise');
		noise.setAttribute('baseFrequency', '0.004 0.2');
		noise.setAttribute('numOctaves', '2');
		noise.setAttribute('result', 'n');
		map.setAttribute('in', 'SourceGraphic');
		map.setAttribute('in2', 'n');
		map.setAttribute('xChannelSelector', 'R');
		map.setAttribute('yChannelSelector', 'G');
		filter.appendChild(noise);
		filter.appendChild(map);
		svg.appendChild(filter);
		document.body.appendChild(svg);
		hackLayers.push(svg);
		layer.style.backdropFilter = 'url(#sg-hack-ripple)';
		(function step(now) {
			var part = Math.min(1, (now - begin) / time);

			noise.setAttribute('seed', String(Math.floor(now / 50) % 100));
			map.setAttribute('scale', String(70 * (1 - part)));
			if (part < 1 && layer.isConnected) {
				hackFrame = requestAnimationFrame(step);
			}
		})(begin);
	}

	function hackReact(run) {
		var a = run.a;
		var time = hackNumber(a.misstime, hackDefaults.misstime, 0.1) * 1000;
		var color = String(hackOption(a, 'misscolor'));
		var fx = String(a.missfx || '');
		var flash = String(hackOption(a, 'fxcolor'));

		// В предпросмотре <<sg-sound>> нет: он объявлен после границы предпросмотра.
		if (a.misssound && !preview) {
			Wikifier.wikifyEval('<<sg-sound ' + JSON.stringify(String(a.misssound)) + ' volume ' + hackNumber(a.missvolume, hackDefaults.missvolume, 0) + '>>');
		}
		if (fx === 'flash' || fx === 'flicker') {
			var layer = hackLayer('sg-hack-layer', time);

			layer.style.backgroundColor = flash;
			layer.style.opacity = '0';
			layer.style.animation = 'sg-hack-' + fx + ' ' + time + 'ms linear';
		} else if (fx === 'ripple') {
			hackRipple(time);
		}
		if (a.missplace === 'over') {
			var over = hackLayer('sg-hack-over', time);

			over.style.color = color;
			over.style.fontSize = hackNumber(a.misssize, hackDefaults.missover, 1) + 'px';
			over.textContent = String(hackOption(a, 'misslabel'));
		} else if (run.label) {
			run.label.classList.add('sg-on');
			clearTimeout(run.labelTimer);
			run.labelTimer = setTimeout(function () {
				run.label.classList.remove('sg-on');
			}, time);
		}
	}

	/* Экспресс Т28 (движок 62; 06, 196): время и помощь коллеги. time 90 — секунд на взлом (нет — без счёта), timeby "7: 120, 3: 60" — своё
	   у того, кто сейчас у терминала ($sgBusy — задание «нужен терминал»). help 30 helpcode "КОД" [helpevent "событие"] [helpchance 50]
	   [helpwho "3, 5"] — с этим шансом в свой момент появляется маленький QR, над ним — чей телефон нужен; его скан прибавляет время,
	   раз за взлом. Код — из пакета телефонов, с действием «событие терминалу»: по нему видно, кто сканировал. */
	var hackRuns = [];

	function hackAtDesk() {
		return String(((State.variables.sgBusy || {}).now || {}).num || '').split(',')[0].trim();
	}

	function hackSeconds(a) {
		var me = hackAtDesk();
		var sec = hackNumber(a.time, 0, 0);

		String(a.timeby || '').split(/[,;]+/).forEach(function (part) {
			var pair = part.split(':');

			if (me && pair.length === 2 && pair[0].trim().replace(/^#/, '') === me && Number(pair[1]) > 0) {
				sec = Number(pair[1]);
			}
		});
		return sec;
	}

	// Кого звать: из helpwho или любой с телефоном, но не тот, кто у терминала, и не в авторежиме.
	function hackMate(a) {
		var only = String(a.helpwho || '').split(/[,;]+/).map(function (x) {
			return x.trim().replace(/^#/, '');
		}).filter(Boolean);
		var st = netState();
		var me = hackAtDesk();
		var pool = codes().people.filter(function (p) {
			return p.app && p.id && (!only.length || only.indexOf(p.id) !== -1) && p.id !== me && !st['auto:' + p.app];
		});

		return pool[Math.floor(Math.random() * pool.length)] || null;
	}

	function hackClock(run) {
		var s = Math.max(0, Math.ceil(run.ms / 1000));

		run.clock.textContent = hackText(hackOption(run.a, 'timetext'), {'время': Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2)});
		run.clock.style.color = s <= 10 ? String(hackOption(run.a, 'misscolor')) : '';
	}

	function hackCalls(run, who) {
		return setup.phone('event', String(hackOption(run.a, 'helpevent')), who);
	}

	function hackTimeStart(run) {
		var a = run.a;
		var sec = hackSeconds(a);
		var help = hackNumber(a.help, 0, 0);

		if (!sec) {
			return;
		}
		run.ms = sec * 1000;
		run.at = Date.now();
		run.clock = document.createElement('div');
		run.clock.className = 'sg-hack-clock';
		run.tries.parentNode.insertBefore(run.clock, run.tries.nextSibling);
		hackClock(run);

		var mate = null;

		if (help && a.helpcode) {
			// предпросмотр — всегда на месте, чтобы видеть, куда встанет
			mate = preview ? {id: '', prof: 'КОЛЛЕГА'} : Math.random() * 100 < hackNumber(a.helpchance, hackDefaults.helpchance, 0) ? hackMate(a) : null;
		}
		if (mate) {
			run.mate = mate;
			run.sec = help;
			run.show = run.ms * (0.4 + Math.random() * 0.35);
			run.help = document.createElement('div');
			run.help.className = 'sg-hack-help' + (preview ? ' sg-on' : '');
			$('<div class="sg-hack-help-name"></div>').text(String(mate.prof || mate.name || mate.id).toUpperCase()).appendTo(run.help);
			$('<div></div>').html(qrSvg(String(a.helpcode))).appendTo(run.help);
			run.box.querySelector('.sg-hack-' + (['top', 'left', 'bottom'].indexOf(String(a.helpplace)) === -1 ? 'right' : String(a.helpplace))).appendChild(run.help);
		}
		if (!preview) {
			hackRuns.push(run);
		}
	}

	// Весь экран закрыт — время стоит.
	function hackHold() {
		return Dialog.isOpen() || !!thanksLayer || !!dayLayer || !!shameLayer || !!document.querySelector('.sg-qr-show, .sg-rec-overlay, .sg-say-big');
	}

	function hackTick() {
		hackRuns = hackRuns.filter(function (run) {
			return !run.over && run.box.isConnected;
		});
		hackRuns.forEach(function (run) {
			var now = Date.now();

			if (!hackHold()) {
				run.ms -= now - run.at;
			}
			run.at = now;
			if (run.help && !run.help.classList.contains('sg-on') && run.ms <= run.show && window.SgTermNet && window.SgTermNet.on) {
				run.help.classList.add('sg-on');
				run.was = {mine: hackCalls(run, run.mate.id), all: hackCalls(run, '')};
			} else if (run.was && hackCalls(run, run.mate.id) > run.was.mine) {
				run.ms += run.sec * 1000;
				run.help.classList.remove('sg-on');
				run.help = run.was = null;
				run.clock.setAttribute('data-helped', run.mate.id);
			} else if (run.was && hackCalls(run, '') > run.was.all) {
				// сканировал не тот — имя мигает
				run.was.all = hackCalls(run, '');
				run.help.classList.remove('sg-wrong');
				void run.help.offsetWidth;
				run.help.classList.add('sg-wrong');
			}
			hackClock(run);
			if (run.ms <= 0) {
				hackFail(run, String(hackOption(run.a, 'timeout')));
			}
		});
	}

	setInterval(hackTick, 200);

	function hackFail(run, text) {
		hackRunCode(run.code.fail);
		run.hint.textContent = '';
		hackFinal(run, text);
		saveVars();
		hackLeave(run, run.a.fail);
	}

	function hackFinal(run, text) {
		var field = run.field;

		run.over = true;
		if (run.clock) {
			run.clock.textContent = '';
		}
		if (run.help) {
			run.help.remove();
		}
		if (field.isConnected) {
			field.style.minHeight = field.offsetHeight + 'px';
			field.style.minWidth = field.offsetWidth + 'px';
			field.style.boxSizing = 'border-box';
		}
		field.style.gridTemplateColumns = '';
		field.classList.add('sg-hack-final');
		field.textContent = text;
	}

	function hackLeave(run, to) {
		var box = run.box;

		if (!to || preview) {
			return;
		}
		setTimeout(function () {
			if (box.isConnected && Story.has(String(to))) {
				accessGo(String(to), 'auto', 'hack:' + run.screen);
			}
		}, hackNumber(run.a.delay, hackDefaults.delay, 0) * 1000);
	}

	function hackChoose(run, word) {
		var a = run.a;
		var guess = word.getAttribute('data-word');

		run.left--;
		word.classList.add('sg-hack-used');
		if (a.usedglitch) {
			word.classList.add('glitchy');
			word.setAttribute('data-text', guess);
		}
		if (guess === run.key) {
			if (!preview) {
				var memo = varObject('sgHack')[run.screen];

				memo.done = 1;
				if (a.win && Story.has(String(a.win))) {
					memo.win = String(a.win);
				}
			}
			hackRunCode(run.code.win);
			run.hint.textContent = '';
			run.tries.textContent = String(hackOption(a, 'winnote'));
			hackFinal(run, hackText(hackOption(a, 'wintext'), {'слово': run.key}));
			saveVars();
			hackLeave(run, a.win);
			return;
		}

		var key = hackChars(run.key);
		var same = hackChars(guess).filter(function (ch, i) {
			return ch === key[i];
		}).length;

		// Ошибка считается всегда, в том числе последняя.
		hackRunCode(run.code.miss);
		run.hint.textContent = hackText(hackOption(a, 'hinttext'), {'совпало': same, 'всего': key.length, 'слово': guess});
		hackShowTries(run);
		if (run.left > 0) {
			hackReact(run);
			return;
		}
		hackFail(run, String(hackOption(a, 'failtext')));
	}

	Macro.add('sg-hack', {
		tags: ['sg-hack-win', 'sg-hack-fail', 'sg-hack-miss'],
		handler: function () {
			var a = blockArgs(this, [], hackKeys, ['frame', 'usedglitch']);
			var screen = State.passage;
			var store = varObject('sgHack');
			var memo = store[screen] || (store[screen] = {});
			var run = {a: a, code: {}, screen: screen, over: false};
			var box = document.createElement('div');
			var slots = {};

			this.payload.slice(1).forEach(function (part) {
				run.code[part.name.slice('sg-hack-'.length)] = trimContent(part.contents);
			});
			['top', 'left', 'right', 'bottom'].forEach(function (place) {
				slots[place] = document.createElement('div');
				slots[place].className = 'sg-hack-slot sg-hack-' + place;
				box.appendChild(slots[place]);
			});
			box.className = 'sg-hack' + (a.frame ? ' sg-hack-framed' : '');
			if (a.size) {
				box.style.fontSize = Number(a.size) + 'px';
			}
			if (a.light) {
				box.style.setProperty('--sg-hack-light', String(a.light));
			}
			run.box = box;
			run.field = document.createElement('div');
			run.field.className = 'sg-hack-field';
			run.hint = document.createElement('div');
			run.hint.className = 'sg-hack-hint';
			run.tries = document.createElement('div');
			run.tries.className = 'sg-hack-tries';
			box.appendChild(run.field);
			(slots[String(a.hint)] || slots.bottom).appendChild(run.hint);
			(slots[String(a.tries)] || slots.bottom).appendChild(run.tries);
			if (a.missplace && slots[String(a.missplace)]) {
				run.label = document.createElement('div');
				run.label.className = 'sg-hack-label';
				run.label.style.color = String(hackOption(a, 'misscolor'));
				run.label.style.fontSize = hackNumber(a.misssize, hackDefaults.misssize, 1) + 'px';
				run.label.textContent = String(hackOption(a, 'misslabel'));
				slots[String(a.missplace)].appendChild(run.label);
			}
			this.output.appendChild(box);

			// Экран взломан, а показан всё равно (например, после сбоя): ведём дальше.
			if (memo.done && !preview) {
				run.key = memo.last;
				hackFinal(run, hackText(hackOption(a, 'wintext'), {'слово': memo.last || ''}));
				run.tries.textContent = String(hackOption(a, 'winnote'));
				if (memo.win) {
					setTimeout(function () {
						if (box.isConnected) {
							accessGo(memo.win, 'auto', 'hack:' + screen);
						}
					}, Engine.DOM_DELAY);
				}
				return;
			}

			if (a.misssound && !preview) {
				signalFor(String(a.misssound));
			}

			var all = hackList(a.words);
			var fixed = a.key === undefined ? '' : String(a.key).trim();
			var count = hackNumber(a.count, hackDefaults.count, 1);

			if (fixed && all.indexOf(fixed) === -1) {
				all.push(fixed);
			}
			if (!all.length) {
				return;
			}

			var picked = hackPick(all, fixed, count, memo.last);

			run.key = picked.key;
			run.words = hackShuffle(picked.words.slice(1));
			run.words.unshift(picked.key);
			run.attempts = hackNumber(a.attempts, hackDefaults.attempts, 1);
			run.left = run.attempts;
			memo.last = picked.key;
			hackDraw(run);
			hackShowTries(run);
			hackTimeStart(run);
			run.field.addEventListener('click', function (ev) {
				var word = ev.target.closest ? ev.target.closest('.sg-hack-word') : null;

				if (word && !run.over && !word.classList.contains('sg-hack-used')) {
					uiClick(word);
					hackChoose(run, word);
				}
			});
		}
	});

	$(document).on(':passageinit', hackClear);

	/* ----- Замок по порядку (Конструктор-01) ----- */

	// <<sg-order ok "Щелчок." bad "Сначала." [form button] [kind amber] [columns 2]>> со строками
	// <<sg-order-row "Надпись" номер>>: номер — какой по счёту её нажимают, 0 — лишняя кнопка. Кнопки
	// стоят в том порядке, в каком записаны. Нажали последнюю верную — <<sg-order-done>>действия,
	// ошиблись — <<sg-order-slip>>действия, и всё сначала. Счёт живёт, пока экран открыт: зашли
	// заново — сначала. В предпросмотре нажатия считаются, но действия не выполняются.
	Macro.add('sg-order', {
		tags: ['sg-order-row', 'sg-order-done', 'sg-order-slip'],
		handler: function () {
			var a = blockArgs(this, [], ['ok', 'bad', 'form', 'kind', 'columns'], []);
			var code = {};
			var rows = [];
			var tag = a.form === 'button' ? 'button' : 'link';
			var columns = Math.max(1, Math.round(Number(a.columns)) || 1);
			var box = document.createElement('span');
			var list = document.createElement('span');
			var note = document.createElement('span');
			var step = 0;

			this.payload.slice(1).forEach(function (part) {
				if (part.name === 'sg-order-row') {
					rows.push({label: String(part.args[0] === undefined ? '' : part.args[0]), step: Math.round(Number(part.args[1])) || 0});
				} else {
					code[part.name.slice('sg-order-'.length)] = trimContent(part.contents);
				}
			});

			var steps = rows.map(function (r) {
				return r.step;
			}).filter(function (n) {
				return n > 0;
			}).sort(function (x, y) {
				return x - y;
			});

			if (!steps.length) {
				return;
			}
			box.className = 'sg-order';
			list.className = 'sg-order-list' + (a.kind ? ' ' + String(a.kind) : '');
			note.className = 'sg-order-note';
			note.setAttribute('aria-live', 'polite');
			if (columns > 1) {
				list.style.cssText = 'display:inline-grid;gap:0.2em 1.5em;grid-template-columns:repeat(' + columns + ',auto)';
			}
			rows.forEach(function (row, i) {
				var cell = document.createElement('span');

				$(cell).wiki('<<' + tag + ' "—">><</' + tag + '>>');

				var el = cell.querySelector('a, button');

				el.textContent = row.label;
				$(el).on('click', function () {
					if (row.step !== steps[step]) {
						step = 0;
						note.textContent = a.bad === undefined ? '' : String(a.bad);
						hackRunCode(code.slip);
						return;
					}
					step++;
					if (step < steps.length) {
						note.textContent = a.ok === undefined ? '' : String(a.ok);
						return;
					}
					step = 0;
					note.textContent = '';
					hackRunCode(code.done);
				});
				if (i && columns < 2) {
					list.appendChild(document.createElement('br'));
				}
				list.appendChild(cell);
			});
			box.appendChild(list);
			box.appendChild(document.createElement('br'));
			box.appendChild(document.createElement('br'));
			box.appendChild(note);
			this.output.appendChild(box);
		}
	});

	/* ----- Закрытые экраны (шаг 4.3) ----- */

	// Экран с тегом sg-access: <<sg-access слова>>условие<<sg-rule …>><</sg-access>>.
	// Условие верно — экран открыт. Пока оно ложно, каждый источник (ссылка,
	// код, клавиша мастера, событие, таймер, тревога, цепочка видео) ведёт себя,
	// как задано: hide, off, block, pass, wrong, denied, stay. Общий пассаж
	// блокировки — пассаж с тегом sg-lock.
	var accessCollect = null;
	var accessTable = null;
	var accessSkip = false;
	var accessLink = null;

	Macro.add('sg-access', {
		tags: ['sg-rule'],
		handler: function () {
			if (!accessCollect) {
				return;
			}

			var a = blockArgs(this, [], ['lock', 'links', 'codes', 'keys', 'events', 'auto'], []);
			var rec = {
				name: accessCollect.name,
				expr: this.payload[0].contents.trim(),
				lock: a.lock === undefined ? '' : String(a.lock),
				groups: {
					link: a.links || 'hide',
					code: a.codes || 'block',
					key: a.keys || 'pass',
					event: a.events || 'pass',
					auto: a.auto || 'pass'
				},
				rules: {}
			};

			this.payload.slice(1).forEach(function (part) {
				var kind = String(part.args[0]);
				var o = blockArgs({args: part.args.slice(2)}, [], ['from', 'do', 'to'], []);
				var id = String(part.args[1]);

				if (kind === 'link') {
					id = String(o.from) + '\n' + id;
				} else if (kind === 'key') {
					id = comboName(id);
				}
				rec.rules[kind + '\n' + id] = {action: String(o['do']), to: o.to === undefined ? '' : String(o.to)};
			});
			accessCollect.table[rec.name] = rec;
		}
	});

	function access() {
		if (accessTable) {
			return accessTable;
		}
		accessTable = {};
		Story.filter(function (p) {
			return p.tags.indexOf('sg-access') !== -1;
		}).forEach(function (p) {
			var open = p.text.indexOf('<<sg-access');
			var close = p.text.indexOf('<</sg-access>>', open);

			if (open === -1 || close === -1) {
				return;
			}
			accessCollect = {name: p.title, table: accessTable};
			try {
				new Wikifier(document.createDocumentFragment(), p.text.slice(open, close + '<</sg-access>>'.length));
			} catch (e) {
				console.error('СИГНАЛЫ: доступ к экрану «' + p.title + '»', e);
			}
			accessCollect = null;
		});
		return accessTable;
	}

	function accessClosed(title) {
		var rec = access()[title];

		if (!rec || rec.expr === '') {
			return false;
		}
		try {
			return !Scripting.evalTwineScript(rec.expr);
		} catch (e) {
			if (!rec.failed) {
				rec.failed = true;
				console.error('СИГНАЛЫ: условие доступа к экрану «' + title + '»', e);
			}
			return false;
		}
	}

	function accessRule(title, kind, id) {
		var rec = access()[title];

		return rec.rules[kind + '\n' + id] || {action: rec.groups[kind] || 'pass', to: ''};
	}

	// Куда уводит блокировка: свой пассаж источника, экрана, общий.
	function accessLock(title, rule) {
		var rec = access()[title];
		var shared = Story.filter(function (p) {
			return p.tags.indexOf('sg-lock') !== -1;
		});
		var to = rule.to || rec.lock || (shared.length ? shared[0].title : '');

		return to && to !== title && Story.has(to) ? to : '';
	}

	// Куда на самом деле вести; null — остаться на месте.
	function accessRoute(dest, kind, id) {
		var from = State.passage;

		if (preview || restoring || !from || dest === from || !accessClosed(dest)) {
			return dest;
		}

		var rule = accessRule(dest, kind, id);

		if (rule.action === 'pass') {
			return dest;
		}
		if (rule.action === 'stay') {
			return null;
		}

		var lock = accessLock(dest, rule);

		if (!lock || lock === from) {
			return null;
		}
		// «Вернуться на экран, где были» ведёт туда, откуда пришли (ответ 5А).
		State.variables.sgEventFrom = from;
		return lock;
	}

	function accessGo(dest, kind, id) {
		var to = accessRoute(dest, kind, id);

		if (to === null) {
			return false;
		}
		accessSkip = true;
		try {
			Engine.play(to);
		} finally {
			accessSkip = false;
		}
		return true;
	}

	// Код ведёт на закрытый экран: true — код не принят (действия не выполнены,
	// одноразовый не потрачен).
	function accessEarly(dest, code, refuse) {
		if (preview || !dest || !Story.has(dest) || dest === State.passage || !accessClosed(dest)) {
			return false;
		}

		var rule = accessRule(dest, 'code', code);

		if (rule.action === 'pass') {
			return false;
		}
		if (rule.action === 'denied') {
			refuse.denied();
			return true;
		}
		if (rule.action === 'block' && accessLock(dest, rule) && accessGo(dest, 'code', code)) {
			return true;
		}
		refuse.wrong();
		return true;
	}

	// Событие на закрытый экран с поведением «ждать».
	function accessWaits(name) {
		return !!access()[name] && accessClosed(name) && accessRule(name, 'event', '').action === 'stay';
	}

	function accessLinkId(el) {
		var label = el.getAttribute('data-sg-label');

		return State.passage + '\n' + (label === null ? el.textContent : label).replace(/\s+/g, ' ').trim();
	}

	// Поведение ссылки: своё правило или общее. Пока надпись печатается, она
	// совпадает с правилом только началом.
	function accessLinkRule(title, el) {
		var rec = access()[title];
		var id = accessLinkId(el);
		var key = 'link\n' + id;

		if (rec.rules[key]) {
			return rec.rules[key];
		}
		if (el.closest('.macro-type:not(.macro-type-done):not(.macro-type-target)')) {
			var keys = Object.keys(rec.rules);

			for (var i = 0; i < keys.length; i++) {
				if (keys[i].indexOf(key) === 0) {
					return rec.rules[keys[i]];
				}
			}
		}
		return {action: rec.groups.link || 'hide', to: ''};
	}

	function accessLineEdge(node, side) {
		var next = node[side];

		while (
			next &&
			((next.nodeType === 3 && next.nodeValue.trim() === '') ||
				(next.nodeType === 1 && next.classList.contains('sg-acc-hide')))
		) {
			next = next[side];
		}
		return next;
	}

	// В обёртке нет ничего, кроме node и уже скрытого.
	function accessOnly(span, node) {
		for (var c = span.firstChild; c; c = c.nextSibling) {
			var empty =
				c === node ||
				(c.nodeType === 3 && c.nodeValue.trim() === '') ||
				(c.nodeType === 1 && (c.tagName === 'BR' || c.classList.contains('sg-acc-hide')));

			if (!empty) {
				return false;
			}
		}
		return true;
	}

	function isBr(node) {
		return !!node && node.nodeType === 1 && node.tagName === 'BR';
	}

	// Ответ 4А: ссылка исчезает вместе с обёрткой вида и переводом строки, если
	// в строке больше ничего нет; кнопка на экране исчезает целиком.
	function accessHide(el) {
		var top = el.closest('.sg-place, .sg-art-item, .sg-list-item');

		if (top) {
			top.classList.add('sg-acc-hide');
			return;
		}
		top = el;
		while (top.parentNode.tagName === 'SPAN' && accessOnly(top.parentNode, top)) {
			top = top.parentNode;
		}
		top.classList.add('sg-acc-hide');

		var before = accessLineEdge(top, 'previousSibling');
		var after = accessLineEdge(top, 'nextSibling');

		if ((before && !isBr(before)) || (after && !isBr(after))) {
			return;
		}
		if (isBr(after)) {
			after.classList.add('sg-acc-hide');
		} else if (isBr(before)) {
			before.classList.add('sg-acc-hide');
		}
	}

	function accessScan() {
		var marked = document.querySelectorAll('.sg-acc-hide, .sg-acc-off');

		for (var i = 0; i < marked.length; i++) {
			var el = marked[i];

			el.classList.remove('sg-acc-hide');
			if (el.classList.contains('sg-acc-off')) {
				el.classList.remove('sg-acc-off');
				el.removeAttribute('aria-disabled');
				el.setAttribute('tabindex', '0');
			}
		}

		var links = document.querySelectorAll('a[data-passage], button[data-passage]');

		for (var j = 0; j < links.length; j++) {
			var link = links[j];
			var title = link.getAttribute('data-passage');

			if (!access()[title] || title === State.passage || !accessClosed(title)) {
				continue;
			}

			var rule = accessLinkRule(title, link);
			var action = rule.action;

			// Некуда вести — ссылка просто не нажимается.
			if (action === 'block' && !accessLock(title, rule)) {
				action = 'off';
			}
			if (action === 'hide') {
				accessHide(link);
			} else if (action === 'off') {
				link.classList.add('sg-acc-off');
				link.setAttribute('aria-disabled', 'true');
				link.setAttribute('tabindex', '-1');
			}
		}

		// Шаг 4.4: раздел, в котором все статьи скрыты, исчезает с заголовком.
		var sections = document.querySelectorAll('.sg-art-section');

		for (var k = 0; k < sections.length; k++) {
			if (!sections[k].querySelector('.sg-art-item:not(.sg-acc-hide)')) {
				sections[k].classList.add('sg-acc-hide');
			}
		}
	}

	/* ----- Строка событий и цикл (шаг 4.1) ----- */

	// Настройки — пассаж с тегом sg-ticker: <<sg-ticker>>, <<sg-cycle>>,
	// <<sg-cycle-at>>, <<sg-news>>. Строка стоит на главном экране (screen) и, если
	// отмечено (движок 58; 06, 686), на статьях (articles) и экранах sg-ticker-also;
	// условия и смена цикла проверяются всё время, на любом экране.
	// $sgTicker = {msgs: {имя: {at, shown}}, cycle, seen}: когда сообщение
	// включилось и сколько раз показано; цикл сейчас; цикл, который видели.
	var tickerCollect = null;
	var tickerTable = null;
	var tickerStrip = null;
	var tickerLine = null;
	var tickerNum = null;
	var tickerSpin = null;
	var tk = {phase: 'idle', at: 0, cur: null, old: null, round: {}, active: [], live: {}, general: null};

	engineStyle.textContent +=
		'#sg-ticker { position: sticky; top: calc(-1 * var(--sg-win-padding, 20px)); z-index: 10; display: flex; gap: 6px; box-sizing: border-box; ' +
		'padding: 4px; margin: calc(-1 * var(--sg-win-padding, 20px)) calc(-1 * var(--sg-win-padding, 20px)) 8px; ' +
		'background: var(--sg-win-bg, #000); line-height: 1.2; }\n' +
		'.sg-tk-box { box-sizing: border-box; background: var(--sg-win-bg, #000); ' +
		'border: var(--sg-border-width, 2px) solid var(--sg-border-color, currentColor); ' +
		'box-shadow: 0 0 var(--sg-glow-size, 0) var(--sg-glow-color, transparent); }\n' +
		'.sg-tk-line { flex: 1 1 auto; min-width: 0; position: relative; overflow: hidden; }\n' +
		'.sg-tk-msg { position: absolute; left: 10px; top: 50%; white-space: nowrap; will-change: transform, opacity; }\n' +
		'.sg-tk-cycle { flex: 0 0 auto; display: flex; align-items: center; gap: 0.5em; padding: 0 12px; white-space: nowrap; }\n' +
		'.sg-tk-num span { display: inline-block; width: 1ch; text-align: center; }\n';

	Macro.add('sg-ticker', {
		handler: function () {
			if (tickerCollect) {
				tickerCollect.line = blockArgs(this, [], ['screen', 'height', 'size', 'font', 'speed', 'pause', 'hold', 'change', 'mode', 'order', 'home'], ['articles']);
			}
		}
	});

	// <<sg-ticker-also passage "Экран">> — строка и цикл ещё и на этом экране (движок 58; 06, 686).
	Macro.add('sg-ticker-also', {
		handler: function () {
			if (tickerCollect) {
				(tickerCollect.also = tickerCollect.also || []).push(String(blockArgs(this, [], ['passage'], []).passage || ''));
			}
		}
	});

	// Терминал-11: сообщения с телефонов — <<sg-phones wait "ЖДЁМ:" thanks "…" title "…" music "…" musicvolume 100 voice "…"
	// voicevolume 100 font "…" [nowait] [nothanks]>>; команды нет — оба сообщения с надписями по умолчанию.
	// Терминал-12: signal "…" signalvolume 100 (сигнал при появлении «Благодарности») и phrase "…" (под снимком).
	Macro.add('sg-phones', {
		handler: function () {
			if (tickerCollect) {
				tickerCollect.phones = blockArgs(this, [], ['wait', 'thanks', 'title', 'music', 'musicvolume', 'voice', 'voicevolume', 'font', 'close', 'signal', 'signalvolume', 'phrase', 'photo', 'late', 'duty', 'dutynames', 'interimg', 'daymusic', 'dayvolume', 'chapsound', 'chapvolume', 'chapsec', 'after1', 'after2', 'issue', 'shame', 'shamesec', 'shamesound', 'shamevolume', 'scenemusic', 'scenevolume', 'busymin'], ['nowait', 'noduty', 'noday', 'nothanks', 'norooms', 'noissue', 'noshame', 'nobusyask']);
			}
		}
	});

	Macro.add('sg-cycle', {
		handler: function () {
			if (tickerCollect) {
				tickerCollect.cycle = blockArgs(this, [], ['var', 'spin', 'gap', 'from', 'to', 'rate', 'sound', 'volume', 'font'], []);
			}
		}
	});

	Macro.add('sg-cycle-at', {
		handler: function () {
			if (tickerCollect) {
				var a = blockArgs(this, ['progress', 'value'], [], []);

				tickerCollect.rows.push({progress: Number(a.progress) || 0, value: String(a.value === undefined ? '' : a.value)});
			}
		}
	});

	Macro.add('sg-news', {
		tags: ['sg-text'],
		handler: function () {
			if (!tickerCollect) {
				return;
			}

			var a = blockArgs(this, ['name'], ['priority', 'minutes', 'times', 'color', 'effect'], ['general', 'bold', 'italic']);

			a.name = String(a.name === undefined ? '' : a.name);
			a.expr = this.payload[0].contents.trim();
			a.text = this.payload[1] ? this.payload[1].contents.trim() : '';
			a.priority = Number(a.priority) || 0;
			a.minutes = Number(a.minutes) || 0;
			a.times = Number(a.times) || 0;
			a.index = tickerCollect.news.length;
			tickerCollect.news.push(a);
		}
	});

	function ticker() {
		if (tickerTable !== null) {
			return tickerTable;
		}

		var t = {line: null, cycle: null, rows: [], news: []};

		tickerCollect = t;
		Story.filter(function (p) {
			return p.tags.indexOf('sg-ticker') !== -1;
		}).forEach(function (p) {
			try {
				new Wikifier(document.createDocumentFragment(), p.text);
			} catch (e) {
				console.error('СИГНАЛЫ: строка событий', e);
			}
		});
		tickerCollect = null;
		if (!t.line) {
			tickerTable = false;
			return false;
		}

		var a = t.line;
		var number = function (value, fallback) {
			var n = Number(value);

			return value === undefined || isNaN(n) ? fallback : n;
		};

		t.line = {
			screen: String(a.screen || ''),
			height: number(a.height, 48),
			size: number(a.size, 22),
			font: String(a.font || ''),
			speed: Math.max(1, number(a.speed, 60)),
			pause: number(a.pause, 2),
			hold: number(a.hold, 8),
			change: number(a.change, 1.5),
			mode: a.mode === 'scroll' ? 'scroll' : 'fade',
			order: String(a.order || 'new,general,seen').split(','),
			articles: !!a.articles,
			also: t.also || [],
			home: Math.max(0, number(a.home, 0))
		};
		if (t.cycle) {
			t.cycle.name = String(t.cycle['var'] || '').replace(/^\$/, '');
			t.cycle.spin = number(t.cycle.spin, 10);
			t.cycle.gap = Math.max(0, number(t.cycle.gap, 0.5));
			// rate — запись сборок до сессии 15: одна скорость в начале на все цифры.
			var firstRate = number(t.cycle.rate, 20);

			t.cycle.from = digitRates(t.cycle.from, firstRate);
			t.cycle.to = digitRates(t.cycle.to, t.cycle.rate === undefined ? 2 : Math.max(1, Math.round(firstRate / 15)));
			t.cycle.volume = number(t.cycle.volume, 100);
			// Сессия 26: цифры цикла — шрифтом табло (DSEG7), 'none' — как у строки.
			t.cycle.font = t.cycle.font === undefined ? timerDefaults.font : String(t.cycle.font);
			if (!preview && t.cycle.sound) {
				signalFor(String(t.cycle.sound));
			}
			t.rows.sort(function (x, y) {
				return x.progress - y.progress;
			});
		}
		tickerPhones(t);
		tickerTable = t;
		return t;
	}

	// Скорости пяти цифр слева направо: «20,20,20,20,20», смен в секунду.
	function digitRates(list, fallback) {
		var words = String(list === undefined ? '' : list).split(',');
		var rates = [];

		for (var i = 0; i < 5; i++) {
			var rate = Number(words[i]);

			rates.push(words[i] !== undefined && words[i] !== '' && rate > 0 ? rate : Math.max(0.1, fallback));
		}
		return rates;
	}

	function padCycle(value, length) {
		return String(value).padStart(length, '0');
	}

	// Цикл — строка таблицы с наибольшим прогрессом, не больше текущего.
	function cycleTarget(t) {
		if (!t.cycle || !t.cycle.name) {
			return null;
		}

		var progress = Number(State.variables[t.cycle.name]) || 0;
		var value = '00000';

		t.rows.forEach(function (row) {
			if (row.progress <= progress) {
				value = row.value;
			}
		});
		// 859: конец дня — +1 (пока прогресс тот же)
		var plus = preview ? null : varObject('sgTicker').plus;

		return padCycle(plus && plus.p === progress ? String((Number(value) || 0) + plus.n) : value, 5);
	}

	function showCycle(value) {
		if (!tickerNum) {
			return;
		}
		tickerNum.textContent = '';
		String(value).split('').forEach(function (digit) {
			var cell = document.createElement('span');

			cell.textContent = digit;
			tickerNum.appendChild(cell);
		});
	}

	// Меняются только разряды, начиная с первого изменившегося слева. Самая
	// правая цифра останавливается через spin секунд, каждая следующая левее —
	// ещё через gap секунд. Скорость цифры идёт от from к to за всё её время.
	function startSpin(from, to, t) {
		var length = Math.max(from.length, to.length);
		var a = padCycle(from, length);
		var b = padCycle(to, length);
		var first = 0;
		var cells = [];
		var duration = Math.max(0, t.cycle.spin) * 1000;
		var gap = t.cycle.gap * 1000;

		while (first < length && a.charAt(first) === b.charAt(first)) {
			first++;
		}
		for (var i = first; i < length; i++) {
			var slot = i - length + 5;

			cells.push({
				index: i,
				stop: duration + (length - 1 - i) * gap,
				from: t.cycle.from[slot],
				to: t.cycle.to[slot],
				next: 0
			});
		}
		tickerSpin = {to: b, digits: a.split(''), cells: cells, start: performance.now()};
		showCycle(a);
	}

	function spinFrame(now) {
		var spin = tickerSpin;

		if (!spin) {
			return;
		}

		var elapsed = now - spin.start;
		var left = 0;
		var changed = false;

		spin.cells.forEach(function (cell) {
			if (cell.done) {
				return;
			}
			if (elapsed >= cell.stop) {
				cell.done = true;
				spin.digits[cell.index] = spin.to.charAt(cell.index);
				changed = true;
				return;
			}
			left++;
			if (now < cell.next) {
				return;
			}

			var digit = Math.floor(Math.random() * 9);

			spin.digits[cell.index] = String(digit >= Number(spin.digits[cell.index]) ? digit + 1 : digit);
			cell.next = now + 1000 / (cell.from + (cell.to - cell.from) * (elapsed / cell.stop));
			changed = true;
		});
		if (changed) {
			showCycle(spin.digits.join(''));
		}
		if (left === 0) {
			tickerSpin = null;
			showCycle(spin.to);
			varObject('sgTicker').seen = spin.to;
			saveVars();
		}
	}

	/* ----- Сообщения с телефонов (Терминал-11, движок 40) ----- */

	// Состояние центра (docs/06_NETWORK.md приложения): dayend:<персонаж> = {ch, at} — удержал кнопку конца дня,
	// daydone:<глава> = true — завершили все, auto:<персонаж> — авторежим (считается завершившим; на терминале не
	// показывается — Т72-44 б); thanks = {acc, name, num, closed, shot, shown}, thanksimg — снимок (data:image…).
	/* ----- Очередь у терминала (Экспресс Т25, движок 54; 06, 352, 886; app/05, П-165) ----- */

	// Задание с отметкой «нужен терминал» (needTerm, окно «Задания») открыто и назначено — терминал занимает его исполнитель:
	// ключ центра termbusy = {acc, num, at, until}, у остальных телефонов — строка «ТЕРМИНАЛ ЗАНЯТ: N». Кто первым открыл, тот и у
	// терминала; следующий ждёт, а назначающему («Капитан решает») приходит запрос — пустить ли его вперёд. Освобождается, когда
	// задание закрыто или вышло время. <<sg-phones busymin 10 [nobusyask]>>. Всё — в $sgBusy: переживает перезагрузку.
	function busyEntries() {
		var st = netState();
		var people = codes().people.filter(function (p) {
			return p.app;
		});
		var out = [];
		var shut = function (v) {
			return v === true || !!(v && (v.st === 'done' || v.st === 'drop'));
		};

		dutyTasks().forEach(function (t) {
			if (!t.needTerm || systemTask(t) !== 'open') {
				return;
			}

			var can = people.filter(function (p) {
				return (!(t.who || []).length || t.who.map(String).indexOf(String(p.app)) !== -1) && !st['auto:' + p.app];
			}).map(function (p) {
				return String(p.app);
			});
			var asg = st['taskasg:' + t.id];
			var mine = asg ? [].concat(asg.accs && asg.accs.length ? asg.accs : asg.acc || []).map(String) : [];
			var add = function (key, accs) {
				if (accs.length) {
					out.push({key: key, task: String(t.title || ''), accs: accs, each: t.mode === 'each', num: people.filter(function (p) {
						return accs.indexOf(String(p.app)) !== -1;
					}).map(function (p) {
						return p.id;
					}).join(', ')});
				}
			};

			if (t.mode === 'each') {
				can.forEach(function (id) {
					if (!shut(st['task:' + t.id + '@' + id])) {
						add(t.id + '@' + id, [id]);
					}
				});
			} else if (t.mode === 'team') {
				add(String(t.id), can);
			} else {
				// общее и ещё никому не назначенное — пока ничьё
				add(String(t.id), mine.length ? mine : can.length <= Math.max(1, Number(t.picks) || 1) ? can : []);
			}
		});
		return out;
	}

	var busySent = 0;

	function busyTell(store) {
		var N = window.SgTermNet;
		var now = store.now;

		busySent = Date.now();
		N.set('termbusy', now ? {acc: now.accs[0], num: now.num, at: now.at, until: now.until} : null);
	}

	function busyTick() {
		var N = window.SgTermNet;

		if (preview || !started || restoring || !N || !State.passage || !netState().chapter || !dutyTasks().some(function (t) {
			return t.needTerm;
		})) {
			return;
		}

		var t = ticker();
		var minutes = t && t.phones ? t.phones.busyMin : 10;
		var askOn = !t || !t.phones || t.phones.busyAsk;
		var boss = String(packGeneral().taskBoss || '');
		var store = varObject('sgBusy');
		var list = busyEntries();
		var time = N.now();
		var was = JSON.stringify(store);
		var find = function (key) {
			return list.filter(function (x) {
				return x.key === key;
			})[0];
		};
		var take = function (x) {
			// вытесненный ждёт дальше
			store.now = {key: x.key, accs: x.accs, num: x.num, task: x.task, at: time, until: time + minutes * 60000};
			busyTell(store);
		};

		store.seen = store.seen || {};
		store.used = store.used || {};
		store.asked = store.asked || {};
		// закрытое и назначенное заново — с начала
		['seen', 'used', 'asked'].forEach(function (k) {
			Object.keys(store[k]).forEach(function (key) {
				if (!find(key)) {
					delete store[k][key];
				}
			});
		});
		list.forEach(function (x) {
			store.seen[x.key] = store.seen[x.key] || time;
		});
		if (store.now) {
			var same = find(store.now.key);

			if (!same || time >= store.now.until) {
				if (same) {
					store.used[store.now.key] = 1;
				}
				store.now = null;
				busyTell(store);
			} else if (same.num !== store.now.num) {
				store.now.accs = same.accs;
				store.now.num = same.num;
				busyTell(store);
			}
		}

		var wait = list.filter(function (x) {
			return !store.used[x.key] && (!store.now || store.now.key !== x.key);
		}).sort(function (x, y) {
			return store.seen[x.key] - store.seen[y.key];
		});
		var first = wait.filter(function (x) {
			return store.asked[x.key] !== undefined && cascadeCount('term-first:' + x.key) > store.asked[x.key];
		})[0];

		if (first) {
			// назначающий пустил вперёд
			store.asked[first.key] = cascadeCount('term-first:' + first.key);
			take(first);
		} else if (!store.now && wait.length) {
			take(wait[0]);
		} else if (store.now && askOn && boss && !netState()['auto:' + boss]) {
			var x = wait.filter(function (y) {
				return !y.each && store.asked[y.key] === undefined;
			})[0];

			if (x) {
				store.asked[x.key] = cascadeCount('term-first:' + x.key);
				N.msg(['acc:' + boss], 'ask', {
					id: 'term-first-' + x.key + '-' + time,
					title: 'ТЕРМИНАЛ ЗАНЯТ: ' + store.now.num,
					text: '№' + x.num + ' ждёт: «' + x.task + '». Пустить вперёд?',
					yes: '',
					no: '',
					evYes: 'term-first:' + x.key,
					evNo: ''
				});
			}
		}
		// центр начали заново — сказать ещё раз
		var said = netState().termbusy;

		if (store.now && N.on && Date.now() - busySent > 5000 && (!said || said.at !== store.now.at)) {
			busyTell(store);
		}
		if (JSON.stringify(store) !== was) {
			saveVars();
		}
	}

	setup.signaly.busyTick = busyTick;
	// Мастеру: терминал свободен — кнопкой или клавишей.
	setup.signaly.busyFree = function () {
		var store = varObject('sgBusy');

		if (store.now) {
			store.now.until = 0;
			busyTick();
		}
	};
	setInterval(busyTick, 1000);

	function tickerPhones(t) {
		var a = t.phones || {};
		var word = function (v, d) {
			return v === undefined ? d : String(v);
		};
		var level = function (v) {
			var n = Number(v);

			return v === undefined || isNaN(n) ? 1 : Math.max(0, Math.min(1, n / 100));
		};

		t.phones = {
			wait: word(a.wait, 'ЖДЁМ:'),
			thanks: word(a.thanks, 'ОСОБАЯ БЛАГОДАРНОСТЬ'),
			title: word(a.title, 'БЛАГОДАРНОСТЬ'),
			close: word(a.close, 'ЗАКРЫТЬ'),
			music: word(a.music, ''),
			musicVolume: level(a.musicvolume),
			voice: word(a.voice, ''),
			voiceVolume: level(a.voicevolume),
			font: word(a.font, ''),
			signal: word(a.signal, ''),
			signalVolume: level(a.signalvolume),
			phrase: word(a.phrase, ''),
			color: a.photo === 'color',
			late: a.late === undefined || !(Number(a.late) >= 0) ? 60 : Number(a.late),
			day: !a.noday,
			interImg: word(a.interimg, ''),
			dayMusic: word(a.daymusic, ''),
			dayVolume: level(a.dayvolume),
			chapSound: word(a.chapsound, ''),
			chapVolume: a.chapvolume === undefined ? 100 : Number(a.chapvolume),
			chapSec: Math.max(1, Number(a.chapsec) || 7),
			after: {1: word(a.after1, ''), 2: word(a.after2, '')},
			duty: !a.noduty,
			issue: word(a.issue, 'ВЫДАНО:'),
			shameOn: !a.noshame,
			shame: word(a.shame, 'НАРУШИТЕЛЬ'),
			shameSec: Math.max(5, Number(a.shamesec) || 60),
			shameSound: word(a.shamesound, ''),
			shameVolume: a.shamevolume === undefined ? 100 : Number(a.shamevolume),
			sceneMusic: word(a.scenemusic, ''),
			sceneVolume: level(a.scenevolume),
			busyMin: Math.max(1, Number(a.busymin) || 10),
			busyAsk: !a.nobusyask,
			dutyTitle: word(a.duty, 'СВОДКА ГЛАВЫ'),
			dutyNames: a.dutynames === 'name' ? 'name' : 'prof',
			on: !a.nothanks
		};
		// «Благодарность» висит, пока не откроют; «кого ждём» — по очереди с остальными сообщениями.
		if (!a.nothanks) {
			t.news.push({name: 'sg:thanks', net: 'thanks', pin: true, text: t.phones.thanks, expr: '', priority: 0, minutes: 0, times: 0, bold: true, index: t.news.length});
		}
		// Экспресс Т16: пауза после конца дня и интерлюдия — надпись вместо остальных сообщений.
		if (!a.noday) {
			t.news.push({name: 'sg:day', net: 'day', pin: true, text: '', expr: '', priority: 0, minutes: 0, times: 0, index: t.news.length});
		}
		if (!a.noissue) {
			t.news.push({name: 'sg:issue', net: 'issue', text: '', expr: '', priority: 0, minutes: 0, times: 3, index: t.news.length});
		}
		// Экспресс Т18 (874): отсек открылся — строкой, трижды за 10 минут.
		if (!a.norooms) {
			roomList().forEach(function (r) {
				t.news.push({name: 'sg:room:' + r.id, net: 'room', room: r, text: dayText('roomOpen', 'ОТКРЫТ ОТСЕК') + ': ' + String(r.name || ''), expr: '', priority: 0, minutes: 10, times: 3, index: t.news.length});
			});
		}
		if (!a.nowait) {
			t.news.push({name: 'sg:wait', net: 'wait', text: '', expr: '', priority: 0, minutes: 0, times: 0, index: t.news.length});
		}
	}

	function netState() {
		var N = window.SgTermNet;

		return !preview && N && N.state ? N.state : {};
	}

	// Номера тех, кто ещё не завершил день (Т83-14 б — только номера); никто не завершил или завершили все — пусто.
	function dayWait() {
		var st = netState();
		var ch = revealChapter();
		var pressed = 0;
		var left = [];
		var list = [].concat(st.accs || []);

		if (st['daydone:' + ch]) {
			return [];
		}
		if (!list.length) {
			list = codes().people.filter(function (p) {
				return p.app;
			}).map(function (p) {
				return {id: p.app, num: p.id};
			});
		}
		list.forEach(function (p) {
			var v = st['dayend:' + p.id];

			if (v && Number(v.ch) === ch) {
				pressed++;
			} else if (!st['auto:' + p.id]) {
				left.push(String(p.num || '?'));
			}
		});
		return pressed ? left.sort(function (x, y) {
			return (Number(x) || 1e9) - (Number(y) || 1e9);
		}) : [];
	}

	function thanksWaits() {
		var v = netState().thanks;

		return !!(v && v.closed && !v.shown);
	}

	function netNews(n) {
		if (n.net === 'thanks') {
			return thanksWaits();
		}
		if (n.net === 'issue') {
			var is = varObject('sgTicker').issue;
			var fresh = !preview && !!is && Date.now() - is.at < 180000;

			if (fresh && n.at !== is.at) {
				// выдали ещё раз — строка новая, показов снова три
				n.at = is.at;
				n.text = (tickerTable && tickerTable.phones ? tickerTable.phones.issue + ' ' : '') + is.text;
				delete (varObject('sgTicker').msgs || {})[n.name];
			}
			return fresh;
		}
		if (n.net === 'room') {
			// открыт с начала игры — не новость
			return !preview && roomRankOf(n.room.status || 'open') < 2 && roomRankOf(roomStatus(n.room)) >= 2;
		}
		if (n.net === 'day') {
			var line = preview ? '' : dayLine();

			n.text = line || n.text;
			return !!line;
		}

		var nums = dayWait();
		var text = tickerTable && tickerTable.phones ? (tickerTable.phones.wait + ' ' + nums.join(' ')).trim() : '';

		if (nums.length && n.text !== text) {
			n.text = text;
			// завершил ещё один — список на строке меняется сразу
			if (tk.cur && tk.cur.news === n) {
				tk.cur.el.firstChild.textContent = text;
				tk.cur.width = tk.cur.el.getBoundingClientRect().width;
			}
		}
		return nums.length > 0;
	}

	engineStyle.textContent +=
		'.sg-tk-open { cursor: pointer; text-decoration: underline; }\n' +
		'.sg-thanks { align-items: center; background: var(--sg-win-bg, #000); box-sizing: border-box; display: flex; flex-direction: column; gap: 3vh; inset: 0; ' +
		'justify-content: center; padding: 4vh; position: fixed; text-align: center; z-index: 2147482000; }\n' +
		'.sg-thanks-title { font-family: "Times New Roman", "Georgia", serif; font-size: 9vh; font-weight: bold; letter-spacing: 0.12em; line-height: 1.1; animation: sg-thanks-in 3s ease-out; }\n' +
		'.sg-thanks-img { border: var(--sg-border-width, 2px) solid var(--sg-border-color, currentColor); box-shadow: 0 0 3vh var(--sg-glow-color, currentColor); max-height: 58vh; max-width: calc(var(--sg-in-w) - 40px); object-fit: contain; animation: sg-thanks-in 5s ease-out; }\n' +
		// Т87-5 в: чёрно-белый портрет в рамке, как на доске почёта
		'.sg-thanks-img.sg-thanks-mono { background: #e9e9e9; border: 1.4vh double #8a8a8a; box-sizing: border-box; filter: grayscale(1) contrast(1.15); padding: 1.8vh; }\n' +
		'.sg-thanks-img[hidden] { display: none; }\n' +
		'.sg-thanks-name { font-family: "Times New Roman", "Georgia", serif; font-size: 5vh; }\n' +
		'.sg-thanks-phrase { font-family: "Times New Roman", "Georgia", serif; font-size: 3.6vh; font-style: italic; }\n' +
		'.sg-thanks > * { box-sizing: border-box; max-width: calc(var(--sg-in-w) - 40px); }\n' +
		'button.sg-thanks-close[disabled] { visibility: hidden; }\n' +
		'button.sg-thanks-close { background: none; border: var(--sg-border-width, 2px) solid var(--sg-border-color, currentColor); color: inherit; cursor: pointer; font: inherit; padding: 0.4em 1.2em; }\n' +
		'button.sg-thanks-close:hover { box-shadow: 0 0 1em var(--sg-glow-color, currentColor); }\n' +
		'@keyframes sg-thanks-in { from { opacity: 0; } to { opacity: 1; } }\n';

	// Окно «Благодарности» (06, 417, 927): музыка и голос играют раз, остальные звуки терминала на это время молчат.
	// Открыли — центру thanks.shown; закрыли — снимок стёрт у центра и на экране (Т84-19 а: снова не открыть).
	var thanksLayer = null;

	// Т87-6 б: закрыли окно — музыка и голос затихают за 3 с (остальные звуки терминала возвращаются, когда они замолчали).
	var thanksFading = null;

	function thanksFadeStop() {
		if (thanksFading) {
			clearInterval(thanksFading.timer);
			thanksFading.list.forEach(function (x) {
				x.audio.pause();
			});
			thanksFading = null;
		}
	}

	function thanksFade(p) {
		var from = Date.now();

		thanksFadeStop();

		var list = [p.music, p.voice].filter(Boolean).map(function (src) {
			var audio = signalFor(src);

			return {audio: audio, volume: audio.volume};
		}).filter(function (x) {
			return !x.audio.paused && !x.audio.ended;
		});

		if (!list.length) {
			return;
		}
		thanksFading = {list: list, timer: setInterval(function () {
			var left = 1 - (Date.now() - from) / 3000;

			if (left <= 0) {
				thanksFadeStop();
				return;
			}
			list.forEach(function (x) {
				x.audio.volume = Math.min(1, x.volume * left);
			});
		}, 50)};
	}

	function thanksSounds(p) {
		thanksFadeStop();
		[[p.music, p.musicVolume], [p.voice, p.voiceVolume]].forEach(function (x) {
			if (!x[0]) {
				return;
			}

			var audio = signalFor(x[0]);

			audio.volume = x[1];
			audio.currentTime = 0;
			audio.play().then(function () {
				duckStart(x[0], ':playing', 0);
			}).catch(function (e) {
				console.error('СИГНАЛЫ: звук «Благодарности»', e);
			});
		});
	}

	// Т85-18 б: появилась «Благодарность» — сигнал на любом экране, один раз (и после перезагрузки терминала не повторяется).
	function thanksSignal(p) {
		var audio = signalFor(p.signal);

		audio.volume = p.signalVolume;
		audio.currentTime = 0;
		audio.play().then(function () {
			duckStart(p.signal, ':playing', 0);
		}).catch(function (e) {
			console.error('СИГНАЛЫ: сигнал «Благодарности»', e);
		});
	}

	// Т85-19 б: кнопка — когда голос дочитал; файл не читается или стоит на месте 8 с — тоже (окно не должно остаться навсегда).
	function thanksHold(layer, button, src) {
		var audio = signalFor(src);
		var last = -1;
		var moved = Date.now();
		var timer = setInterval(function () {
			var now = Date.now();

			if (audio.currentTime !== last) {
				last = audio.currentTime;
				moved = now;
			}
			if (thanksLayer !== layer) {
				clearInterval(timer);
			} else if (audio.ended || audio.error || now - moved > 8000) {
				clearInterval(timer);
				button.disabled = false;
			}
		}, 250);

		button.disabled = true;
	}

	// Проверка вместе со строкой событий (любой экран): сигнал; Т85-22 б — день завершён, а её никто не открыл: открывается сама.
	function thanksWatch(t, store) {
		if (preview || !t.phones.on || thanksLayer || !thanksWaits()) {
			return;
		}

		var st = netState();
		var ch = revealChapter();
		var got = Number(st.thanks.ch) || 0;
		var key = String(st.thanks.at || st.thanks.closed);

		if (st['daydone:' + ch]) {
			thanksOpen(false);
			return;
		}
		// Т87-4 б: глава сменилась, а окно не открыли, — не сразу, чтобы не перебить экран новой главы.
		if (got && got < ch) {
			var now = Date.now();

			if (!store.thanksLate || store.thanksLate.key !== key || store.thanksLate.at > now) {
				store.thanksLate = {key: key, at: now};
				saveVars();
			}
			if (now - store.thanksLate.at >= t.phones.late * 1000) {
				thanksOpen(false);
			}
			return;
		}
		if (store.thanksRang !== key) {
			store.thanksRang = key;
			saveVars();
			if (t.phones.signal) {
				thanksSignal(t.phones);
			}
		}
	}

	function thanksImage() {
		var src = String(netState().thanksimg || '');

		return /^data:image\//.test(src) ? src : '';
	}

	function thanksClose() {
		var N = window.SgTermNet;
		var layer = thanksLayer;

		if (!layer) {
			return;
		}
		thanksLayer = null;
		thanksFade(layer.sgPhones);
		layer.parentNode && layer.parentNode.removeChild(layer);
		if (!preview && N) {
			N.set('thanksimg', '');
		}
	}

	function thanksOpen(demo) {
		var t = ticker();
		var N = window.SgTermNet;
		var v = netState().thanks || {};

		if (!t || thanksLayer || (!demo && !thanksWaits())) {
			return;
		}

		var p = t.phones;
		var font = tickerFont(p.font);
		var layer = document.createElement('div');
		var part = function (tag, cls, text) {
			var el = document.createElement(tag);

			el.className = cls;
			if (text) {
				el.textContent = text;
			}
			layer.appendChild(el);
			return el;
		};

		layer.className = 'sg-thanks';
		layer.sgPhones = p;
		part('div', 'sg-thanks-title', p.title).style.fontFamily = font;

		var img = part('img', 'sg-thanks-img' + (p.color ? '' : ' sg-thanks-mono'));

		img.hidden = true;
		if (thanksImage()) {
			img.src = thanksImage();
			img.hidden = false;
		}
		part('div', 'sg-thanks-name', demo ? '…' : String(v.name || '')).style.fontFamily = font;

		if (p.phrase) {
			part('div', 'sg-thanks-phrase', p.phrase).style.fontFamily = font;
		}

		var button = part('button', 'sg-thanks-close', p.close);

		button.type = 'button';
		button.addEventListener('click', thanksClose);
		thanksLayer = layer;
		document.body.appendChild(layer);
		wordsFit(layer);
		if (!preview) {
			if (p.signal) {
				signalFor(p.signal).pause();
			}
			thanksSounds(p);
			if (p.voice) {
				if (p.voice) {
					speakHold(signalFor(p.voice));
				}
				thanksHold(layer, button, p.voice);
			}
		}
		if (!demo && N) {
			var sent = {};

			Object.keys(v).forEach(function (k) {
				sent[k] = v[k];
			});
			sent.shown = N.now();
			// у себя — сразу: строка больше не зовёт, даже если связи нет (модуль отправит, когда появится)
			N.state.thanks = sent;
			N.set('thanks', sent);
			tickerCheck();
		}
	}

	setup.signaly.thanksOpen = thanksOpen;
	setup.signaly.thanksDemo = function () {
		thanksClose();
		thanksOpen(true);
	};
	setup.signaly.dayWait = dayWait;

	// Снимок остался от прошлого запуска (терминал перезагрузили, пока окно было открыто) — стереть; снимок пришёл позже
	// события — показать в открытом окне. Модуль сети ниже: слушать — с первой проверки строки (14, ошибка 47).
	var thanksHeard = false;

	function thanksListen() {
		var N = window.SgTermNet;

		if (thanksHeard || preview || !N) {
			return;
		}
		thanksHeard = true;

		var tidy = function () {
			var st = netState();

			if (!thanksLayer && st.thanks && st.thanks.shown && st.thanksimg) {
				N.state.thanksimg = '';
				N.set('thanksimg', '');
			}
		};

		N.listen(function (type, o) {
			if (type === 'status' && o && o.t === 'welcome') {
				setTimeout(tidy, 0);
			} else if (type === 'state' && o && o.key === 'thanksimg' && thanksLayer && thanksImage()) {
				var img = thanksLayer.querySelector('.sg-thanks-img');

				img.src = thanksImage();
				img.hidden = false;
			}
		});
		tidy();
	}

	/* ----- Ход главы: конец дня, интерлюдия, экран главы (Экспресс Т16, движок 46; 06, 627, 632, 687, 859, 887) ----- */

	// Настройки главы — из пассажа «Приложение» (те же, что у телефонов): pause, endTitle, endText, screen, sub, inter; надписи — texts.
	// Ключи центра: chapter {n, at}, daydone:<глава>, inter {n, at}, interready:<персонаж> {n}, interdone:<глава>.
	// Пауза — надпись на строке событий, серый вид, цикл +1, сообщение (после «Благодарности» и открытых окон), тихая музыка; интерлюдия —
	// экран с заголовком, потом картинка; кончилась — экран after<глава>; новая глава — её экран на весь терминал.
	var dayTable = null;
	var dayColors = {white: '#f4f4f0', black: '#000000', red: '#b3121d', blue: '#0d2a6b'};
	var dayLayer = null;
	var dayAudio = null;

	function dayData() {
		if (!dayTable) {
			dayTable = {chapters: [], texts: {}};
			Story.filter(function (p) {
				return p.tags.indexOf('app-settings') !== -1;
			}).forEach(function (p) {
				var re = /<<app-(chapter|general)>>(.*?)<<\/app-\1>>/g;
				var m;

				while ((m = re.exec(p.text))) {
					try {
						var x = JSON.parse(m[2]);

						if (m[1] === 'chapter') {
							dayTable.chapters.push(x || {});
						} else {
							dayTable.texts = (x && x.texts) || {};
						}
					} catch (e) {
						/* нет */
					}
				}
			});
		}
		return dayTable;
	}

	// Номер горячей линии — из пакета приложения (game.line): звонить можно только с телефона.
	var lineNumber = null;

	function lineCode(value) {
		if (lineNumber === null) {
			lineNumber = '';
			Story.filter(function (p) {
				return p.tags.indexOf('app-settings') !== -1;
			}).forEach(function (p) {
				var m = /<<app-general>>(.*?)<<\/app-general>>/.exec(p.text);

				try {
					var line = m && JSON.parse(m[1]).line;

					if (line && line.on) {
						lineNumber = netNorm(line.code);
					}
				} catch (e) {
					/* нет */
				}
			});
		}
		return lineNumber !== '' && netNorm(value) === lineNumber;
	}

	function dayText(key, def) {
		return String(dayData().texts[key] || def);
	}

	// Что сейчас: pause, inter, after (интерлюдия окончена, новой главы ещё нет) или null.
	function dayMode() {
		var st = netState();
		var ch = revealChapter();
		var list = dayData().chapters;
		var c = list[ch - 1];

		if (!c) {
			return null;
		}

		var x = c.inter && typeof c.inter === 'object' ? c.inter : {};
		var run = st.inter && Number(st.inter.n) === ch;
		var over = !!st['interdone:' + ch];

		if (run && !over) {
			return {kind: 'inter', ch: ch, c: c, inter: x, at: Number(st.inter.at) || 0};
		}
		if (over) {
			return {kind: 'after', ch: ch, c: c, inter: x, at: 0};
		}
		return st['daydone:' + ch] && (c.pause === undefined || c.pause === null ? ch < list.length : c.pause) ? {kind: 'pause', ch: ch, c: c, inter: x, at: 0} : null;
	}

	function dayLine() {
		var m = dayMode();

		return !m || m.kind === 'after' ? '' : (m.kind === 'inter' && String(m.inter.title || '')) || dayText('pauseLine', 'ДЕНЬ ОКОНЧЕН');
	}

	function dayClose() {
		if (dayLayer) {
			clearTimeout(dayLayer.sgTimer);
			$(dayLayer).remove();
			dayLayer = null;
		}
	}

	function dayColor(name) {
		var bg = dayColors[name] || (/^#[0-9a-f]{6}$/i.test(String(name)) ? String(name) : '');

		if (!bg) {
			return null;
		}

		var n = parseInt(bg.slice(1), 16);
		var light = (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 110;

		return {bg: bg, text: light || name === 'red' ? '#000000' : '#ffffff'};
	}

	// Экран на весь терминал: цвет, заголовок, вторая строка; через sec секунд или по щелчку — дальше.
	function dayScreen(kind, color, title, text, sec, next) {
		dayClose();

		var c = dayColor(color) || {bg: '#000000', text: '#ffffff'};
		var layer = $('<div class="sg-day"><div class="sg-day-title"></div><div class="sg-day-sub"></div><div class="sg-day-wait"></div></div>').attr('data-kind', kind).css({background: c.bg, color: c.text}).appendTo(document.body)[0];
		var done = false;
		var go = function () {
			if (!done && dayLayer === layer) {
				done = true;
				next(layer);
			}
		};

		layer.querySelector('.sg-day-title').textContent = title;
		layer.querySelector('.sg-day-sub').textContent = text;
		dayLayer = layer;
		wordsFit(layer);
		layer.sgTimer = setTimeout(go, sec * 1000);
		$(layer).on('click', go);
		return layer;
	}

	function dayMessage(m, p) {
		var title = String(m.c.endTitle || '');
		var text = String(m.c.endText || '');

		if (!title && !text.trim()) {
			return;
		}
		dayClose();
		dayLayer = $('<div class="sg-day sg-day-msg" data-kind="msg"><div class="sg-day-title"></div><div class="sg-day-text"></div></div>').appendTo(document.body)[0];
		dayLayer.querySelector('.sg-day-title').textContent = title || dayText('pauseLine', 'ДЕНЬ ОКОНЧЕН');
		$(dayLayer).find('.sg-day-text').html(revMarkup(text));
		$('<button type="button" class="sg-thanks-close"></button>').text(p.close).appendTo(dayLayer).on('click', dayClose);
		wordsFit(dayLayer);
	}

	function dayInter(m, p) {
		dayScreen('inter', m.inter.screen === undefined ? 'black' : m.inter.screen || 'black', String(m.inter.title || '') || dayText('pauseLine', 'ДЕНЬ ОКОНЧЕН'), String(m.inter.sub || ''), p.chapSec, function (layer) {
			if (p.interImg) {
				$(layer).addClass('sg-day-img').css('backgroundImage', 'url(' + JSON.stringify(p.interImg) + ')');
			}
		});
	}

	// Кого ждём в интерлюдии — номера; кнопка на телефонах появляется через btnMin минут.
	function dayInterWait(m) {
		var st = netState();
		var N = window.SgTermNet;
		var min = m.inter.btnMin === undefined || m.inter.btnMin === '' || m.inter.btnMin === null ? 10 : Number(m.inter.btnMin) || 0;

		if (!N || N.now() - m.at < min * 60000) {
			return '';
		}

		var nums = [].concat(st.accs || []).filter(function (a) {
			var v = st['interready:' + a.id];

			return !st['auto:' + a.id] && !(v && Number(v.n) === m.ch);
		}).map(function (a) {
			return String(a.num || '?');
		}).sort(function (x, y) {
			return (Number(x) || 1e9) - (Number(y) || 1e9);
		});

		return nums.length ? dayText('interWait', 'ЖДЁМ:') + ' ' + nums.join(' ') : '';
	}

	function dayMusic(p, on) {
		var src = on ? p.dayMusic : '';

		if (dayAudio && dayAudio.sgSrc !== src && !dayAudio.sgOff) {
			var old = dayAudio;
			var from = old.volume;
			var start = Date.now();

			// затихает за 3 с, как музыка «Благодарности»
			old.sgOff = setInterval(function () {
				var left = 1 - (Date.now() - start) / 3000;

				if (left <= 0) {
					clearInterval(old.sgOff);
					old.pause();
				} else {
					old.volume = from * left;
				}
			}, 100);
			dayAudio = null;
		}
		if (src && !dayAudio) {
			dayAudio = new Audio(src);
			dayAudio.sgSrc = src;
			dayAudio.loop = true;
			dayAudio.volume = p.dayVolume;
			dayAudio.play().catch(function () {});
		}
	}

	// Проверка вместе со строкой событий. Возвращает true, если изменилось сохраняемое.
	function dayCheck(t, store) {
		var p = t.phones;
		var st = netState();
		var N = window.SgTermNet;
		var changed = false;

		if (preview || !p.day || !N || !dayData().chapters.length) {
			return false;
		}

		var m = dayMode();
		var ch = revealChapter();
		var quiet = !!m && m.kind !== 'after';
		var free = !dayLayer && !thanksLayer && !Dialog.isOpen() && !document.querySelector('.sg-posters, .sg-qr-show, .sg-rec-overlay');

		document.documentElement.classList.toggle('sg-day-grey', quiet);
		dayMusic(p, quiet);
		// 859: цикл +1; прогресс сменился — счёт снова по его строкам
		if (st['daydone:' + ch] && !(store.dayDone || {})[ch]) {
			var progress = t.cycle && t.cycle.name ? Number(State.variables[t.cycle.name]) || 0 : 0;

			store.dayDone = store.dayDone || {};
			store.dayDone[ch] = 1;
			store.plus = {p: progress, n: (store.plus && store.plus.p === progress ? store.plus.n : 0) + 1};
			changed = true;
		}
		// новая глава — её экран; терминал подключился посреди главы — молча
		if (st.chapter && Number(st.chapter.n) && store.dayCh !== ch) {
			store.dayCh = ch;
			changed = true;
			dayClose();
			if (dayColor(String(dayData().chapters[ch - 1] && dayData().chapters[ch - 1].screen)) && N.now() - (Number(st.chapter.at) || 0) < 60000) {
				var c = dayData().chapters[ch - 1];

				if (p.chapSound) {
					signalPlay(p.chapSound, p.chapVolume);
				}
				dayScreen('chapter', c.screen, String(c.name || ''), String(c.sub || ''), p.chapSec, dayClose);
			}
			return changed;
		}
		if (m && m.kind === 'inter') {
			if (store.dayInter !== m.at) {
				store.dayInter = m.at;
				changed = true;
				dayInter(m, p);
			} else if (!dayLayer && !dayHidden) {
				// терминал перезагрузили посреди интерлюдии — сразу картинка
				dayInter(m, p);
				$(dayLayer).trigger('click');
			}
			if (dayLayer && dayLayer.getAttribute('data-kind') === 'inter') {
				dayLayer.querySelector('.sg-day-wait').textContent = dayInterWait(m);
			}
		} else {
			dayHidden = false;
			if (dayLayer && dayLayer.getAttribute('data-kind') === 'inter') {
				dayClose();
			}
			if (m && m.kind === 'after' && !(store.dayAfter || {})[m.ch]) {
				store.dayAfter = store.dayAfter || {};
				store.dayAfter[m.ch] = 1;
				changed = true;
				if (p.after[m.ch] && Story.has(p.after[m.ch])) {
					setTimeout(function () {
						Engine.play(p.after[m.ch]);
					}, 0);
				}
			} else if (m && m.kind === 'pause' && free && !(store.dayMsg || {})[m.ch]) {
				store.dayMsg = store.dayMsg || {};
				store.dayMsg[m.ch] = 1;
				changed = true;
				dayMessage(m, p);
			}
		}
		return changed;
	}

	// Мастеру: Esc на картинке интерлюдии — убрать её с терминала до конца интерлюдии.
	var dayHidden = false;

	$(document).on('keydown.sgDay', function (e) {
		if (e.key === 'Escape' && dayLayer) {
			dayHidden = dayLayer.getAttribute('data-kind') === 'inter';
			dayClose();
		}
	});
	setup.signaly.dayMode = dayMode;
	engineStyle.textContent +=
		'html.sg-day-grey body::after { backdrop-filter: grayscale(1) brightness(0.85); content: ""; inset: 0; pointer-events: none; position: fixed; z-index: 2147470000; }\n' +
		'.sg-day { align-items: center; background-position: center; background-size: cover; box-sizing: border-box; cursor: pointer; display: flex; flex-direction: column; font-family: "Times New Roman", "Georgia", serif; gap: 4vh; inset: 0; justify-content: center; padding: calc(var(--sg-in-y) + 4vh) calc(var(--sg-in-x) + 2vh); position: fixed; text-align: center; z-index: 2147482500; animation: sg-thanks-in 1.5s ease-out; }\n' +
		'.sg-day > * { box-sizing: border-box; max-width: 100%; }\n' +
		'.sg-day-img { background-origin: content-box !important; background-position: center !important; background-repeat: no-repeat !important; background-size: contain !important; padding: var(--sg-in-y) var(--sg-in-x); }\n' +
		'.sg-day-title { font-size: 14vh; font-weight: bold; letter-spacing: 0.08em; line-height: 1.1; }\n' +
		'.sg-day-sub { font-size: 5vh; }\n' +
		'.sg-day-wait { bottom: 4vh; font-size: 3vh; position: absolute; }\n' +
		'.sg-day-img .sg-day-title, .sg-day-img .sg-day-sub { display: none; }\n' +
		'.sg-day-img .sg-day-wait { background: rgba(0, 0, 0, 0.5); color: #ffffff; padding: 0.2em 0.8em; }\n' +
		'.sg-day-wait:empty { display: none; }\n' +
		'.sg-day-msg { background: #000000; color: #d8d8d8; cursor: default; }\n' +
		'.sg-day-msg .sg-day-title { font-size: 8vh; }\n' +
		'.sg-day-text { font-size: 3.4vh; line-height: 1.5; max-height: 60vh; overflow: auto; }\n';

	/* ----- Сводка главы: щелчок по циклу (Экспресс Т14, движок 43; 06, 891, 918) ----- */

	// По персонажам — сколько процентов личных заданий и сюжетных файлов главы сделано и прочитано; в каждой главе — с 0 %.
	// Осталось — от телефона (dayleft:<персонаж> = {ch, t, f}), закрытые задания — ключи task:…, всего файлов — из блоков истории.
	var dutyTaskTable = null;
	var packGeneralTable = null;

	// Общие настройки пакета телефонов из экрана «Приложение» (<<app-general>>).
	function packGeneral() {
		if (!packGeneralTable) {
			packGeneralTable = {};
			Story.filter(function (p) {
				return p.tags.indexOf('app-settings') !== -1;
			}).forEach(function (p) {
				var m = /<<app-general>>([\s\S]*?)<<\/app-general>>/.exec(p.text);

				if (m) {
					try {
						packGeneralTable = JSON.parse(m[1]) || {};
					} catch (e) {
						/* нет */
					}
				}
			});
		}
		return packGeneralTable;
	}

	function dutyTasks() {
		if (!dutyTaskTable) {
			dutyTaskTable = [];
			Story.filter(function (p) {
				return p.tags.indexOf('app-settings') !== -1;
			}).forEach(function (p) {
				var re = /<<app-task>>(.*?)<<\/app-task>>/g;
				var m;

				while ((m = re.exec(p.text))) {
					try {
						dutyTaskTable.push(JSON.parse(m[1]));
					} catch (e) {
						/* нет */
					}
				}
			});
		}
		return dutyTaskTable;
	}

	function dutyRows() {
		var st = netState();
		var ch = revealChapter();
		var table = revealBlocks();
		var people = codes().people.filter(function (p) {
			return p.app;
		});
		var byApp = {};
		var ids = people.map(function (p) {
			byApp[p.app] = p;
			return p.app;
		});
		var allowed = function (list, id) {
			return !list || !list.length || list.indexOf(id) !== -1;
		};
		var chapterOf = function (x) {
			return Math.max(1, parseInt(x, 10) || 1);
		};
		var isDone = function (v) {
			return v === true || !!(v && v.st === 'done');
		};
		var filesOf = function (p) {
			return Object.keys(table).filter(function (id) {
				var b = table[id];
				var pair = b.more.mOf ? table[b.more.mOf] : null;
				var who = b.all.length ? b.all : pair ? pair.all : [];
				var at = Math.max(b.ch, b.garble || 0, pair ? pair.ch : 0, pair ? pair.garble || 0 : 0);

				return b.more.story && !b.more.opt && b.ch !== 0 && at === ch && allowed(who, String(p.id));
			}).length;
		};
		var doneOf = function (id) {
			return dutyTasks().filter(function (t) {
				var first = chapterOf(t.chapter);
				var last = Math.max(first, parseInt(t.till, 10) || 0);

				if (first > ch || last < ch || !allowed((t.who || []).map(String), id)) {
					return false;
				}

				var v = st['task:' + t.id + (t.mode === 'each' ? '@' + id : '')];

				if (!isDone(v) || t.mode === 'each' || t.mode === 'team') {
					return isDone(v);
				}

				var asg = st['taskasg:' + t.id];
				var mine = asg ? [].concat(asg.accs && asg.accs.length ? asg.accs : asg.acc || []) : [];
				var can = ids.filter(function (x) {
					return allowed((t.who || []).map(String), x);
				});

				return mine.indexOf(id) !== -1 || v.acc === id || (!mine.length && can.length <= Math.max(1, Number(t.picks) || 1));
			}).length;
		};

		return ids.map(function (id) {
			var p = byApp[id];
			var left = st['dayleft:' + id];
			var files = filesOf(p);
			var pct = 0;

			// телефон ещё не сообщил об этой главе — 0 %
			if (left && Number(left.ch) === ch) {
				var t = Math.max(0, Number(left.t) || 0);
				var f = Math.max(0, Number(left.f) || 0);
				var done = doneOf(id);
				var all = done + t + Math.max(files, f);

				pct = all ? Math.floor((100 * (done + Math.max(0, files - f))) / all) : 100;
			}
			return {num: p.id, name: p.name, prof: p.prof, pct: pct};
		}).sort(function (x, y) {
			return (Number(x.num) || 1e9) - (Number(y.num) || 1e9);
		});
	}

	function dutyOpen() {
		var t = ticker();
		var p = t ? t.phones : null;
		var rows = dutyRows();
		var last = '';

		if (!p || !p.duty || !rows.length) {
			return;
		}
		Dialog.create(p.dutyTitle, 'sg-duty-dialog');

		var body = Dialog.body();
		var draw = function () {
			var now = JSON.stringify(dutyRows());

			if (now === last) {
				return;
			}
			last = now;
			body.innerHTML = '';
			dutyRows().forEach(function (r) {
				var row = $('<div class="sg-duty-row"></div>').attr('data-num', r.num).appendTo(body);

				$('<span class="sg-duty-name"></span>').text((p.dutyNames === 'name' ? r.name : r.prof || r.name) || '№' + r.num).appendTo(row);
				$('<span class="sg-duty-dots"></span>').text(Array(200).join('.')).appendTo(row);
				$('<span class="sg-duty-pct"></span>').text(r.pct + '%').appendTo(row);
			});
		};
		var timer = setInterval(function () {
			if (document.body.contains(body) && $(body).find('.sg-duty-row').length) {
				draw();
			} else {
				clearInterval(timer);
			}
		}, 1000);

		draw();
		Dialog.open();
	}

	setup.signaly.dutyRows = dutyRows;
	setup.signaly.dutyOpen = dutyOpen;
	engineStyle.textContent +=
		'.sg-tk-cycle.sg-duty-on { cursor: pointer; }\n' +
		'.sg-tk-cycle.sg-duty-on:hover { filter: brightness(1.35); }\n' +
		'.sg-duty-row { align-items: baseline; display: flex; gap: 0.3em; min-width: min(34em, calc(var(--sg-in-w) - 6em)); }\n' +
		'.sg-duty-dots { flex: 1 1 0; min-width: 3em; opacity: 0.6; overflow: hidden; white-space: nowrap; }\n' +
		'.sg-duty-pct { min-width: 3.2em; text-align: right; }\n';

	function newsTrue(n) {
		if (n.net) {
			return netNews(n);
		}
		if (n.expr === '') {
			return true;
		}
		try {
			return !!Scripting.evalTwineScript(n.expr);
		} catch (e) {
			if (!n.failed) {
				n.failed = true;
				console.error('СИГНАЛЫ: условие сообщения «' + n.name + '»', e);
			}
			return false;
		}
	}

	// Какие сообщения можно показывать: из общих — только включившееся последним
	// (новое общее сменяет старое).
	function tickerRefresh(t, marks, now) {
		var live = {};
		var fresh = [];
		var general = null;

		t.news.forEach(function (n) {
			var m = marks[n.name];

			if (!m || (n.minutes > 0 && now >= m.at + n.minutes * 60000)) {
				return;
			}
			live[n.name] = true;
			if (n.times > 0 && m.shown >= n.times) {
				return;
			}
			if (n.general && (!general || m.at >= marks[general.name].at)) {
				general = n;
			}
			fresh.push(n);
		});
		tk.live = live;
		tk.general = general;
		tk.active = fresh.filter(function (n) {
			return !n.general || n === general;
		});
	}

	function tickerCheck() {
		if (restoring || !State.passage || (!preview && !started) || (Engine.isIdle && !Engine.isIdle())) {
			return;
		}

		var t = ticker();

		if (!t) {
			return;
		}

		thanksListen();

		var store = varObject('sgTicker');
		var marks = store.msgs || (store.msgs = {});
		var now = Date.now();
		var changed = false;

		t.news.forEach(function (n) {
			var on = newsTrue(n);

			if (on && !marks[n.name]) {
				marks[n.name] = {at: now, shown: 0};
				changed = true;
			} else if (!on && marks[n.name]) {
				delete marks[n.name];
				delete tk.round[n.name];
				changed = true;
			}
		});
		tickerRefresh(t, marks, now);
		thanksWatch(t, store);
		changed = dayCheck(t, store) || changed;
		changed = shameCheck(t.phones, store) || changed;
		sceneMusic(t.phones);

		var target = cycleTarget(t);

		if (target !== null) {
			assistCycle(target);
			if (store.cycle === undefined) {
				store.cycle = target;
				store.seen = target;
				changed = true;
			} else if (store.cycle !== target) {
				store.cycle = target;
				changed = true;
			}
			if (tickerStrip && tickerStrip.isConnected) {
				if (store.seen !== target && (!tickerSpin || tickerSpin.to !== target)) {
					startSpin(tickerSpin ? tickerNum.textContent : store.seen, target, t);
					// Звук — когда игроки видят счётчик (ответ 7б, сессия 15).
					if (!preview && t.cycle.sound) {
						var audio = signalFor(String(t.cycle.sound));

						audio.volume = Math.max(0, Math.min(1, t.cycle.volume / 100));
						audio.currentTime = 0;
						audio.play().catch(function () {});
					}
				} else if (store.seen === target && !tickerSpin && tickerNum.textContent !== target) {
					showCycle(target);
				}
			}
		}
		if (changed) {
			saveVars();
		}
	}

	function tickerFont(font) {
		return !font ? '' : /[\/\\]/.test(font) ? timerFont(font) : '"' + font + '", monospace';
	}

	function buildTicker(t) {
		var strip = document.createElement('div');

		strip.id = 'sg-ticker';
		strip.style.fontSize = t.line.size + 'px';
		strip.style.fontFamily = tickerFont(t.line.font);
		tickerLine = document.createElement('div');
		tickerLine.className = 'sg-tk-box sg-tk-line';
		tickerLine.style.height = t.line.height + 'px';
		strip.appendChild(tickerLine);
		if (t.cycle) {
			var cycle = document.createElement('div');

			cycle.className = 'sg-tk-box sg-tk-cycle';
			cycle.style.height = t.line.height + 'px';
			cycle.textContent = 'Цикл';
			// 06, 891: щелчок по циклу — сводка главы по персонажам приложения
			if (t.phones.duty && dutyRows().length) {
				cycle.classList.add('sg-duty-on');
				cycle.setAttribute('role', 'button');
				cycle.addEventListener('click', dutyOpen);
			}
			tickerNum = document.createElement('span');
			tickerNum.className = 'sg-tk-num';
			tickerNum.style.fontFamily = timerFont(t.cycle.font);
			cycle.appendChild(tickerNum);
			strip.appendChild(cycle);
		}
		tickerStrip = strip;
	}

	function tickerClear() {
		tk.phase = 'idle';
		tk.cur = null;
		tk.old = null;
		tickerSpin = null;
		if (tickerLine) {
			tickerLine.textContent = '';
		}
	}

	function tickerHere(t) {
		var p = Story.get(State.passage);

		return State.passage === t.line.screen || t.line.also.indexOf(State.passage) !== -1 ||
			(t.line.articles && !!p && (p.tags.indexOf('sg-article') !== -1 || /<<sg-articles(?=[\s>])/.test(p.text)));
	}

	function placeTicker() {
		var t = ticker();

		if (!t) {
			return;
		}

		var root = document.documentElement;
		var passages = document.getElementById('passages');

		if (!tickerHere(t)) {
			if (tickerStrip && tickerStrip.parentNode) {
				tickerStrip.parentNode.removeChild(tickerStrip);
			}
			tickerClear();
			root.style.removeProperty('--sg-place-shift');
			return;
		}
		if (!tickerStrip) {
			buildTicker(t);
		}

		var fresh = !tickerStrip.isConnected && tk.phase === 'idle';

		passages.insertBefore(tickerStrip, passages.firstChild);
		root.style.setProperty('--sg-place-shift', t.line.height + 12 + 'px');

		if (fresh && t.cycle) {
			var store = varObject('sgTicker');

			showCycle(store.seen !== undefined ? store.seen : cycleTarget(t));
		}
	}

	function msgPlace(item, x, opacity) {
		item.el.style.transform = 'translate(' + x + 'px, -50%)';
		item.el.style.opacity = opacity;
	}

	function buildMsg(n) {
		var el = document.createElement('span');
		var inner = document.createElement('span');

		el.className = 'sg-tk-msg';
		if (n.color) {
			inner.style.color = String(n.color);
		}
		if (n.bold) {
			inner.style.fontWeight = 'bold';
		}
		if (n.italic) {
			inner.style.fontStyle = 'italic';
		}
		if (n.net) {
			inner.textContent = n.text;
			if (n.net === 'thanks') {
				inner.className = 'sg-tk-open';
				inner.setAttribute('role', 'button');
				inner.tabIndex = 0;
				inner.addEventListener('click', function () {
					thanksOpen(false);
				});
			}
		} else {
			$(inner).wiki(n.text);
		}
		if (n.effect === 'blink') {
			inner.className = 'sg-blink';
		} else if (n.effect === 'glitch') {
			inner.className = 'glitchy';
			inner.setAttribute('data-text', inner.textContent);
		}
		el.appendChild(inner);
		tickerLine.appendChild(el);
		return {news: n, el: el, width: el.getBoundingClientRect().width, x: 0};
	}

	function tickerPick(t) {
		if (!tk.active.length) {
			return null;
		}

		// Терминал-11: «Благодарность» висит одна, пока не откроют.
		var pin = tk.active.filter(function (n) {
			return n.pin;
		})[0];

		if (pin) {
			return pin;
		}

		var marks = varObject('sgTicker').msgs || {};
		var rank = function (n) {
			var name = !(marks[n.name] && marks[n.name].shown) ? 'new' : n.general ? 'general' : 'seen';

			return t.line.order.indexOf(name);
		};
		var list = tk.active.slice().sort(function (x, y) {
			return rank(x) - rank(y) || y.priority - x.priority || x.index - y.index;
		});

		for (var i = 0; i < list.length; i++) {
			if (!tk.round[list[i].name]) {
				return list[i];
			}
		}
		tk.round = {};
		return list[0];
	}

	function countShow(t, n) {
		var marks = varObject('sgTicker').msgs || {};

		tk.round[n.name] = 1;
		if (marks[n.name]) {
			marks[n.name].shown = (marks[n.name].shown || 0) + 1;
			tickerRefresh(t, marks, Date.now());
			saveVars();
		}
	}

	function tickerEnter(t, n, now) {
		tk.cur = buildMsg(n);
		countShow(t, n);
		tk.phase = 'in';
		tk.at = now;
		msgPlace(tk.cur, t.line.mode === 'scroll' ? tickerLine.clientWidth : 0, t.line.mode === 'scroll' ? 1 : 0);
	}

	function tickerDrop(item) {
		if (item && item.el.parentNode) {
			item.el.parentNode.removeChild(item.el);
		}
	}

	// Текущее сообщение отстояло или его пора убрать: следующее — через смену.
	function tickerNext(t, now) {
		var n = tickerPick(t);

		if (n && tk.cur && n === tk.cur.news && tk.cur.x === 0) {
			countShow(t, n);
			tickerDrop(tk.cur);
			tk.cur = buildMsg(n);
			msgPlace(tk.cur, 0, 1);
			tk.phase = 'hold';
			tk.at = now;
			return;
		}
		if (t.line.mode === 'scroll' && n) {
			tk.old = tk.cur;
			tickerEnter(t, n, now);
			return;
		}
		tk.phase = 'out';
		tk.at = now;
	}

	function tickerFrame(now) {
		requestAnimationFrame(tickerFrame);

		var t = tickerTable;

		if (!t || !tickerStrip || !tickerStrip.isConnected) {
			return;
		}
		spinFrame(now);

		var line = t.line;
		var width = tickerLine.clientWidth - 20;
		var half = (line.change * 1000) / 2 || 1;
		var full = line.change * 1000 || 1;
		var cur = tk.cur;

		if (tk.phase === 'idle') {
			var n = tickerPick(t);

			if (n) {
				tickerEnter(t, n, now);
			}
			return;
		}
		if (cur && (tk.phase === 'hold' || tk.phase === 'run')) {
			var pin = tk.active.some(function (n) {
				return n.pin;
			});
			var gone = !tk.live[cur.news.name] || (cur.news.general && tk.general && tk.general !== cur.news) || (pin && !cur.news.pin);

			if (gone) {
				tickerNext(t, now);
				return;
			}
		}
		if (tk.phase === 'in') {
			var enter = (now - tk.at) / (line.mode === 'scroll' ? full : half);

			if (enter >= 1) {
				tickerDrop(tk.old);
				tk.old = null;
				msgPlace(cur, 0, 1);
				tk.phase = 'hold';
				tk.at = now;
			} else if (line.mode === 'scroll') {
				msgPlace(cur, (1 - enter) * tickerLine.clientWidth, 1);
				if (tk.old) {
					msgPlace(tk.old, tk.old.x - enter * tickerLine.clientWidth, 1);
				}
			} else {
				msgPlace(cur, 0, enter);
			}
		} else if (tk.phase === 'hold') {
			var over = cur.width > width;

			if (cur.news.pin && !over) {
				return;
			}
			if (now - tk.at >= (over ? line.pause : line.hold) * 1000) {
				if (over) {
					tk.phase = 'run';
					tk.at = now;
				} else {
					tickerNext(t, now);
				}
			}
		} else if (tk.phase === 'run') {
			cur.x = -((now - tk.at) / 1000) * line.speed;
			if (cur.x <= -(cur.width + 10)) {
				tickerDrop(cur);
				tk.cur = null;
				tk.phase = 'idle';
			} else {
				msgPlace(cur, cur.x, 1);
			}
		} else if (tk.phase === 'out') {
			var leave = (now - tk.at) / half;

			if (leave >= 1 || !cur) {
				tickerDrop(cur);
				tk.cur = null;
				tk.phase = 'idle';
			} else {
				msgPlace(cur, cur.x, 1 - leave);
			}
		}
	}

	setup.signaly.tickerCheck = tickerCheck;
	// Предпросмотр окна «Строка событий»: показать смену цикла.
	setup.signaly.cycleDemo = function () {
		var t = ticker();

		if (!t || !t.cycle || !tickerNum) {
			return;
		}

		var to = cycleTarget(t);
		var list = t.rows.map(function (row) {
			return padCycle(row.value, 5);
		});
		var at = list.indexOf(to);
		var other = list[at - 1] || list[at + 1];

		startSpin(other && other !== to ? other : padCycle((Number(to) + 25) % 100000, 5), to, t);
	};
	$(document).on(':passagedisplay', placeTicker);

	/* Возврат на главный экран (движок 58; 06, 686): <<sg-ticker … home 120>> — столько секунд никто не трогал мышь и клавиши.
	   Не уходит: пока главный ни разу не открывали (пролог); с экрана, который терминал открыл сам, — важное не прерывается (594);
	   с экрана, где мини-игра, QR, видео, поле ввода или таймер, и с тегом sg-stay; пока открыто окно, идёт объявление, запись или сцена после выстрела. */
	var homeAt = Date.now();
	var homeTouch = 0;
	var homeOwn = false;
	var homeMouse = '';
	var homeKeep = '.sg-hack, .sg-cascade, .sg-finale, .sg-decision, .sg-letters-run, .sg-ink, .sg-synth, .sg-radio, .sg-camera, .sg-chain, .sg-timer[data-sg-timer], ' +
		'video, iframe, textarea, input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="button"]), ' +
		'svg[shape-rendering="crispEdges"], img[src*="qr" i]';

	function homeBusy() {
		var p = Story.get(State.passage);
		var scene = netState().scene;

		return sayBusy() || (!!scene && !!scene.st && scene.st !== 'end') || !!document.querySelector('.sg-posters, .sg-alarm') || (!!p && p.tags.indexOf('sg-stay') !== -1) ||
			Array.prototype.some.call(document.querySelectorAll(homeKeep), function (el) {
				return el.getClientRects().length > 0;
			});
	}

	function homeCheck() {
		var t = ticker();
		var now = Date.now();

		if (preview || !t || !t.line.home || !Story.has(t.line.screen) || !started || restoring || !State.passage || (Engine.isIdle && !Engine.isIdle())) {
			homeAt = now;
			return;
		}

		var store = varObject('sgTicker');

		if (State.passage === t.line.screen && !store.home) {
			store.home = 1;
			saveVars();
		}
		if (State.passage === t.line.screen || !store.home || homeOwn || homeBusy()) {
			homeAt = now;
		} else if (now - homeAt >= t.line.home * 1000) {
			homeAt = now;
			accessGo(t.line.screen, 'auto', 'home');
		}
	}

	['mousemove', 'mousedown', 'wheel', 'keydown', 'touchstart', 'click'].forEach(function (kind) {
		document.addEventListener(kind, function (e) {
			// Chrome сам присылает mousemove, когда под неподвижной мышью меняется экран.
			if (kind === 'mousemove') {
				var at = e.screenX + ' ' + e.screenY;

				if (at === homeMouse) {
					return;
				}
				homeMouse = at;
			} else if (kind === 'click' || kind === 'keydown') {
				homeTouch = Date.now();
			}
			homeAt = Date.now();
		}, {capture: true, passive: true});
	});
	$(document).on(':passagestart', function () {
		homeAt = Date.now();
		// щелчок сам открыл экран — игрок; секундой раньше щёлкнул по другому — терминал
		homeOwn = homeAt - homeTouch > 400;
	});
	setInterval(homeCheck, 1000);
	$(document).on(':passageend', function () {
		setTimeout(tickerCheck, 0);
	});
	setInterval(tickerCheck, 250);
	requestAnimationFrame(tickerFrame);

	/* ----- Первое посещение (шаг 4.5): элементы экрана возникают постепенно, из
	   белого шума, сквозь помехи или через глитч. Способы — переменные
	   --sg-first-<id> блока оформления, на экране — тег sg-first-<id>. Только при
	   самом первом заходе; после сбоя экран не показывается так заново. */

	var fvPrefix = 'sg-first-';
	var fvNow = null;
	var fvRestored = false;
	// Нельзя переносить или накрывать обёрткой: видео сбросится, фиксированное
	// место собьётся из-за фильтра на родителе.
	var fvKeep = '.sg-place, .sg-alarm, .sg-chain, .sg-camera, video, iframe, [style*="position: fixed"]';
	var fvOwn = fvKeep + ', img, canvas, svg, input, textarea, select, .sg-timer';

	function fvParse(value) {
		var w = String(value || '').trim().split(/\s+/);

		function part(i) {
			return w[i] && w[i] !== '-' ? w[i] : w[0];
		}

		if (w.length < 7) {
			return null;
		}
		return {
			mode: w[0],
			time: Math.max(0.001, Number(w[1]) || 0) * 1000,
			step: Math.max(0, Number(w[2]) || 0) * 1000,
			delay: Math.max(0, Number(w[3]) || 0) * 1000,
			power: Math.max(0, Number(w[4]) || 0),
			color: w[5],
			skip: w[6] === '1',
			parts: {text: part(7), links: part(8), media: part(9), fields: part(10)},
			// Шаг 5.4: громкость и файл (имя закодировано: в нём бывают пробелы).
			volume: w[11] === undefined ? 100 : Number(w[11]),
			sound: w[12] ? decodeURIComponent(w[12]) : ''
		};
	}

	function fvWay(tags) {
		var tag = tags.filter(function (name) {
			return name.indexOf(fvPrefix) === 0;
		})[0];

		return tag ? fvParse(rootStyle.getPropertyValue('--' + tag)) : null;
	}

	function fvKind(el) {
		function has(selector) {
			return el.matches(selector) || !!el.querySelector(selector);
		}

		if (has('img, video, canvas, iframe, svg, .sg-chain')) {
			return 'media';
		}
		if (has('input, textarea, select, .sg-timer')) {
			return 'fields';
		}
		return has('a, button') ? 'links' : 'text';
	}

	function fvItem(el, kind, wrap) {
		var look = getComputedStyle(el);

		return {
			el: el,
			kind: kind,
			wrap: !!wrap,
			style: el.getAttribute('style'),
			inline: look.display === 'inline',
			fixed: look.position === 'fixed',
			staticBox: look.position === 'static',
			bare:
				look.display === 'block' &&
				/^(text|links)$/.test(kind) &&
				look.backgroundColor === 'rgba(0, 0, 0, 0)' &&
				parseFloat(look.borderTopWidth) === 0,
			next: 0
		};
	}

	// Элементы экрана по порядку сверху вниз. Текст одной строки — один элемент,
	// ссылки, кнопки, картинки, поля и блоки — отдельные.
	function fvScan(box, items) {
		var run = [];

		function flush() {
			var visible = run.some(function (node) {
				return /\S/.test(node.textContent);
			});

			if (visible) {
				var wrap = document.createElement('span');

				wrap.className = 'sg-fv';
				run[0].parentNode.insertBefore(wrap, run[0]);
				run.forEach(function (node) {
					wrap.appendChild(node);
				});
				items.push(fvItem(wrap, 'text', true));
			}
			run = [];
		}

		Array.prototype.slice.call(box.childNodes).forEach(function (node) {
			if (node.nodeType === 3) {
				run.push(node);
				return;
			}
			if (node.nodeType !== 1) {
				return;
			}
			if (/^(BR|STYLE|SCRIPT)$/.test(node.tagName) || node.matches('.sg-alarm')) {
				flush();
				return;
			}

			var display = getComputedStyle(node).display;

			if (display === 'none') {
				return;
			}
			if (node.matches(fvOwn)) {
				flush();
				if (node.getClientRects().length) {
					items.push(fvItem(node, fvKind(node)));
				}
			} else if (node.querySelector(fvKeep) || node.matches('.sg-art-list, .sg-art-section, .sg-art-grid, .sg-list-grid')) {
				flush();
				fvScan(node, items);
			} else if (display !== 'inline' || node.matches('a, button') || node.querySelector('a, button')) {
				flush();
				if (node.getClientRects().length && /\S/.test(node.textContent + (node.querySelector('img, svg, canvas') ? 'x' : ''))) {
					items.push(fvItem(node, fvKind(node)));
				}
			} else {
				run.push(node);
			}
		});
		flush();
	}

	function fvRestore(item) {
		if (item.style === null) {
			item.el.removeAttribute('style');
		} else {
			item.el.setAttribute('style', item.style);
		}
	}

	function fvRelease(item) {
		fvRestore(item);
		if (item.wrap && item.el.parentNode) {
			while (item.el.firstChild) {
				item.el.parentNode.insertBefore(item.el.firstChild, item.el);
			}
			item.el.parentNode.removeChild(item.el);
		}
	}

	function fvEnd() {
		if (!fvNow) {
			return;
		}
		fvNow.items.forEach(fvRelease);
		[fvNow.canvas, fvNow.svg].forEach(function (el) {
			if (el.parentNode) {
				el.parentNode.removeChild(el);
			}
		});
		fvNow = null;
	}

	function fvRgb(color) {
		var hex = String(color).replace('#', '');

		return [0, 2, 4].map(function (i) {
			var n = parseInt(hex.substr(i, 2), 16);

			return isNaN(n) ? 255 : n;
		});
	}

	// Узор шума: level — плотность, от 1 (редкие точки) до 8 (сплошной).
	function fvTile(level) {
		var key = level + '-' + Math.floor(Math.random() * 3);

		if (fvNow.tiles[key]) {
			return fvNow.tiles[key];
		}

		var size = 128;
		var tile = document.createElement('canvas');
		var rgb = fvRgb(fvNow.way.color);

		tile.width = size;
		tile.height = size;

		var tileCtx = tile.getContext('2d');
		var image = tileCtx.createImageData(size, size);

		for (var i = 0; i < image.data.length; i += 4) {
			var bright = 0.3 + Math.random() * 0.7;

			image.data[i] = rgb[0] * bright;
			image.data[i + 1] = rgb[1] * bright;
			image.data[i + 2] = rgb[2] * bright;
			image.data[i + 3] = Math.random() < level / 8 ? 255 : 0;
		}
		tileCtx.putImageData(image, 0, 0);
		fvNow.tiles[key] = fvNow.ctx.createPattern(tile, 'repeat');
		return fvNow.tiles[key];
	}

	function fvRects(item) {
		var box = fvNow.box;
		var source = item.el;

		// Блок без своего фона и рамки: шум — по тексту, а не во всю ширину строки.
		if (item.bare) {
			source = document.createRange();
			source.selectNodeContents(item.el);
		}
		return Array.prototype.slice.call(source.getClientRects()).map(function (r) {
			if (item.fixed || !box) {
				return r;
			}

			var top = Math.max(r.top, box.top);
			var bottom = Math.min(r.bottom, box.bottom);

			return {left: r.left, top: top, width: r.width, height: bottom - top};
		}).filter(function (r) {
			return r.width > 0 && r.height > 0;
		});
	}

	function fvNoise(item, level) {
		var ctx = fvNow.ctx;
		var rects = fvRects(item);
		var density = Math.ceil(level * 8);

		if (!rects.length || density < 1) {
			return;
		}
		ctx.save();
		ctx.beginPath();
		rects.forEach(function (r) {
			ctx.rect(r.left, r.top, r.width, r.height);
		});
		ctx.clip();
		ctx.imageSmoothingEnabled = false;
		ctx.translate(Math.floor(Math.random() * 128), Math.floor(Math.random() * 128));
		ctx.scale(2, 2);
		ctx.fillStyle = fvTile(density);
		ctx.fillRect(-128, -128, fvNow.canvas.width, fvNow.canvas.height);
		ctx.restore();
	}

	function fvBands(item, level) {
		var ctx = fvNow.ctx;
		var rgb = fvRgb(fvNow.way.color);

		fvRects(item).forEach(function (r) {
			var count = 1 + Math.floor(Math.random() * 3);

			for (var i = 0; i < count; i++) {
				ctx.fillStyle = 'rgba(' + rgb.join(',') + ',' + level * 0.6 + ')';
				ctx.fillRect(r.left, r.top + Math.random() * r.height, r.width, 1 + Math.random() * 2);
			}
		});
	}

	function fvMove(item, dx) {
		if (item.inline) {
			if (item.staticBox) {
				item.el.style.position = 'relative';
			}
			item.el.style.left = dx + 'px';
		} else {
			item.el.style.translate = dx + 'px 0';
		}
	}

	function fvFilter(item) {
		var ns = 'http://www.w3.org/2000/svg';
		var filter = document.createElementNS(ns, 'filter');
		var noise = document.createElementNS(ns, 'feTurbulence');
		var map = document.createElementNS(ns, 'feDisplacementMap');
		var id = 'sg-fv-f' + fvNow.filters++;

		filter.setAttribute('id', id);
		filter.setAttribute('x', '-30%');
		filter.setAttribute('y', '-10%');
		filter.setAttribute('width', '160%');
		filter.setAttribute('height', '120%');
		filter.setAttribute('color-interpolation-filters', 'sRGB');
		noise.setAttribute('type', 'fractalNoise');
		noise.setAttribute('baseFrequency', '0.003 0.25');
		noise.setAttribute('numOctaves', '2');
		noise.setAttribute('result', 'n');
		map.setAttribute('in', 'SourceGraphic');
		map.setAttribute('in2', 'n');
		map.setAttribute('xChannelSelector', 'R');
		map.setAttribute('yChannelSelector', 'A');
		filter.appendChild(noise);
		filter.appendChild(map);
		fvNow.svg.appendChild(filter);
		item.noise = noise;
		item.map = map;
		item.el.style.filter = 'url(#' + id + ')';
	}

	function fvPaint(item, t, now) {
		var way = fvNow.way;
		var left = 1 - t;
		var power = way.power / 100;
		var s = item.el.style;

		s.pointerEvents = '';
		if (item.mode === 'fade') {
			s.opacity = t;
		} else if (item.mode === 'noise') {
			s.opacity = Math.min(1, t * 1.5);
			fvNoise(item, power * left);
		} else if (item.mode === 'wave') {
			if (!item.map) {
				fvFilter(item);
			}
			if (now >= item.next) {
				item.next = now + 50;
				item.noise.setAttribute('seed', Math.floor(Math.random() * 1000));
				item.map.setAttribute('scale', way.power * 1.6 * left * left);
				s.opacity = Math.random() < 0.3 * left ? 0.3 : Math.min(1, 0.3 + t * 2);
			}
			fvBands(item, power * left);
		} else {
			if (now >= item.next) {
				var shift = Math.round((way.power / 4) * left);
				var edge = Math.max(1, shift / 2);

				item.next = now + 60;
				fvMove(item, Math.round((Math.random() * 2 - 1) * shift));
				s.filter =
					'drop-shadow(' + edge + 'px 0 0 ' + fvNow.shadow1 + ') drop-shadow(' + -edge + 'px 0 0 ' + fvNow.shadow2 + ')';
				s.clipPath = '';
				if (Math.random() < left * 0.7) {
					var top = Math.random() * 60;

					s.clipPath = 'inset(' + top + '% 0 ' + Math.random() * (80 - top) + '% 0)';
				}
				s.opacity = Math.random() < left * 0.25 ? 0.25 : 1;
			}
		}
	}

	function fvFrame(now) {
		if (!fvNow) {
			return;
		}

		var run = fvNow;
		var alive = false;
		var boxEl = document.getElementById('passages');

		run.box = boxEl ? boxEl.getBoundingClientRect() : null;
		run.ctx.clearRect(0, 0, run.canvas.width, run.canvas.height);
		// Шаг 5.4 (ответ 1А): один раз, с начала эффекта и до конца файла. Уход с
		// экрана и щелчок показывают всё сразу, но звук не обрывают.
		if (!run.sounded && now - run.start >= run.way.delay) {
			run.sounded = true;
			signalPlay(run.way.sound, run.way.volume);
		}
		run.items.forEach(function (item) {
			var t = (now - run.start - item.at) / run.way.time;

			if (item.over) {
				return;
			}
			if (t >= 1) {
				item.over = true;
				fvRestore(item);
				return;
			}
			alive = true;
			if (t >= 0) {
				fvPaint(item, t, now);
			}
		});
		if (alive) {
			requestAnimationFrame(fvFrame);
		} else {
			fvEnd();
		}
	}

	function fvStart(way) {
		fvEnd();

		var found = [];
		var items = [];
		var at = way.delay;

		$('#passages').children().not('#sg-ticker').each(function () {
			fvScan(this, found);
		});
		found.forEach(function (item) {
			item.mode = way.parts[item.kind];
			if (item.mode === 'now') {
				fvRelease(item);
				return;
			}
			item.at = at;
			at += way.step;
			item.el.style.opacity = '0';
			item.el.style.pointerEvents = 'none';
			items.push(item);
		});
		if (!items.length) {
			return;
		}

		var canvas = document.createElement('canvas');
		var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');

		canvas.id = 'sg-fv-canvas';
		canvas.width = window.innerWidth;
		canvas.height = window.innerHeight;
		canvas.style.cssText = 'position: fixed; left: 0; top: 0; z-index: 1001; pointer-events: none;';
		svg.setAttribute('width', '0');
		svg.setAttribute('height', '0');
		svg.style.position = 'absolute';
		document.body.appendChild(svg);
		document.body.appendChild(canvas);
		fvNow = {
			way: way,
			items: items,
			canvas: canvas,
			svg: svg,
			ctx: canvas.getContext('2d'),
			tiles: {},
			filters: 0,
			box: null,
			shadow1: rootStyle.getPropertyValue('--sg-fvs-1').trim() || '#0000ff',
			shadow2: rootStyle.getPropertyValue('--sg-fvs-2').trim() || '#ff0000',
			start: performance.now()
		};
		requestAnimationFrame(fvFrame);
	}

	document.addEventListener('click', function () {
		if (fvNow && fvNow.way.skip) {
			fvEnd();
		}
	}, true);

	$(document).on(':passageinit', fvEnd);
	$(document).on(':passagestart', function () {
		fvRestored = restoring;
	});
	// После обработчика окна KR2: он перекладывает элементы экрана в свои зоны.
	$(document).one(':passageinit', function () {
		$(document).on(':passageend', function (ev) {
			var way = preview || fvRestored ? null : fvWay(ev.passage.tags);

			if (way && setup.visits(ev.passage.title) === 1) {
				fvStart(way);
			}
		});
	});
	// Предпросмотр программы: показать появление на открытом экране.
	setup.signaly.firstDemo = function (value) {
		var way = value ? fvParse(value) : fvWay(Story.get(State.passage).tags);

		if (way) {
			fvStart(way);
		}
	};

	if (preview) {
		// Сессия 41 (движок 36, замечание автора: «Радио» → «Добавить вид» — «macro <<sg-shared>> does not exist»):
		// сеть и личные переменные — только в игре (ниже), а StoryInit и экраны их уже содержат. В предпросмотре —
		// заглушки: макросы ничего не делают, функции условий — личное значение 0 (за N мин — 0).
		['sg-shared', 'sg-personal', 'sg-personal-add', 'sg-personal-set'].forEach(function (name) {
			if (!Macro.has(name)) {
				Macro.add(name, {handler: function () {}});
			}
		});
		window.sgPersonal = setup.signaly.sgPersonal = function () {
			return 0;
		};
		window.sgPersonalWin = setup.signaly.sgPersonalWin = function () {
			return 0;
		};
		// Всегда с выбранного экрана, а не с того, что был в прошлый раз.
		State.reset();
		if (preview === 'start') {
			LoadScreen.lock();
			showStartScreen(function () {});
		}
		return;
	}

	/* ----- Сеть с телефонами игроков (сессия 31): модуль signaly-app, только в игре ----- */

	// Огонёк в углу — только если сеть есть в истории (или терминал уже подключали).
	window.SG_TERM_NET_QUIET = !Story.filter(function (p) {
		return /<<sg-net[\s>]|setup\.phone\(/.test(p.text);
	}).length;
	// QR «СЕТЬ» камерой ноутбука (сессия 32): в Chrome для Windows нет BarcodeDetector — своя jsQR (Apache-2.0).
	if (!window.jsQR) {
		(function () {
			var module = {exports: {}};
			var exports = module.exports;
			var define;

			${signalyJsQR}
			window.jsQR = module.exports;
		})();
	}
	${signalyNetModule}

	var netPending = [];

	// Пришло с телефона или с пульта: переменные, итог голосования, коды, фразы и события ($sgNet.got).
	function netApply(o) {
		var b = o.body || {};
		var V = State.variables;

		function put(set) {
			Object.keys(set).forEach(function (k) {
				V[k.replace(/^\$/, '')] = set[k];
			});
		}
		if (o.kind === 'term' && (b.set || b.add)) {
			if (b.set) {
				put(b.set);
			}
			if (b.add) {
				put(window.SgTermNet.added(b.add, V));
			}
		} else if (o.kind === 'vote-close' && b.term) {
			put(window.SgTermNet.voteResult(b));
		} else if (o.kind === 'issue') {
			// Экспресс Т19 (06, 862): из шкафчика выдали — строкой событий
			varObject('sgTicker').issue = {text: (b.num ? '№' + b.num + ' — ' : '') + String(b.name || ''), at: Date.now()};
		} else if (o.kind === 'code' || o.kind === 'event') {
			var store = V.sgNet || (V.sgNet = {});
			var got = store.got || (store.got = {});
			var who = netNorm(b.num || (o.from && o.from.num) || '');
			var names = o.kind === 'event' ? [b.name] : [b.code, b.phrase, b.label];
			var seen = {};

			names.forEach(function (n) {
				n = netNorm(n);
				if (!n || seen[n]) {
					return;
				}
				seen[n] = 1;
				got[o.kind + '|' + n + '|'] = (got[o.kind + '|' + n + '|'] || 0) + 1;
				if (who) {
					got[o.kind + '|' + n + '|' + who] = (got[o.kind + '|' + n + '|' + who] || 0) + 1;
				}
			});
		} else {
			return false;
		}
		return true;
	}

	function netFlush() {
		if (!started || restoring || !State.passage || !netPending.length) {
			return;
		}

		var list = netPending;
		var changed = false;

		netPending = [];
		list.forEach(function (o) {
			try {
				changed = netApply(o) || changed;
			} catch (e) {
				console.error('СИГНАЛЫ: сеть', e);
			}
		});
		if (changed) {
			saveVars();
			setTimeout(checkEvents, 0);
		}
	}

	/* Сессия 35 (Т4-3): общие с телефонами переменные. Значение хранит центр («var:имя»): терминал
	   шлёт свои изменения, берёт чужие (телефоны, правила, пульт). $sgNet.shared — что уже отправлено
	   или взято: при новой связи своё изменение (без связи) уходит центру, иначе берётся значение центра. */
	var shareNames = {};
	var shareWelcome = false;
	var shareIn = [];

	setup.signaly.shared = shareNames;
	Macro.add('sg-shared', {
		handler: function () {
			this.args.forEach(function (n) {
				shareNames[String(n).replace(/^\$/, '')] = 1;
			});
		}
	});

	function shareJson(v) {
		return v === undefined ? undefined : JSON.stringify(v);
	}

	function shareSync() {
		var N = window.SgTermNet;
		var names = Object.keys(shareNames);

		if (!N || !names.length || !started || restoring || !State.passage) {
			return;
		}

		var V = State.variables;
		var store = V.sgNet || (V.sgNet = {});
		var sent = store.shared || (store.shared = {});
		var changed = false;
		var took = false;
		var welcome = shareWelcome && N.on;

		if (welcome) {
			shareWelcome = false;
		}
		shareIn.splice(0).forEach(function (o) {
			var n = o.key.slice(4);

			if (shareNames[n] && o.value !== null && o.value !== undefined) {
				V[n] = o.value;
				sent[n] = shareJson(o.value);
				changed = took = true;
			}
		});
		names.forEach(function (n) {
			var key = 'var:' + n;
			var local = shareJson(V[n]);

			if (local === undefined) {
				return;
			}
			if (welcome) {
				var has = Object.prototype.hasOwnProperty.call(N.state, key) && N.state[key] !== null;
				var center = has ? shareJson(N.state[key]) : undefined;

				if (sent[n] !== undefined && local !== sent[n]) {
					N.set(key, V[n]);
					sent[n] = local;
				} else if (has && center !== local) {
					V[n] = N.state[key];
					sent[n] = center;
					took = true;
				} else {
					if (!has) {
						N.set(key, V[n]);
					}
					sent[n] = local;
				}
				changed = true;
			} else if (N.on && local !== sent[n]) {
				N.set(key, V[n]);
				sent[n] = local;
				changed = true;
			}
		});
		if (changed) {
			saveVars();
		}
		if (took) {
			setTimeout(checkEvents, 0);
		}
	}

	if (window.SgTermNet) {
		window.SgTermNet.ownVars = true;
		window.SgTermNet.listen(function (type, o) {
			if (type === 'msg' && o && /^(term|vote-close|code|event|issue)$/.test(o.kind)) {
				netPending.push(o);
				netFlush();
			} else if ((type === 'status' && o && o.t === 'welcome') || type === 'reset') {
				shareWelcome = true;
				shareSync();
			} else if (type === 'state' && o && /^var:/.test(o.key) && o.by !== window.SgTermNet.dev) {
				shareIn.push(o);
				shareSync();
			}
		});
		setInterval(function () {
			netFlush();
			shareSync();
		}, 500);
	}

	/* Терминал-06 (06, 829; ответ Т64-2 — app/05, П-128; twine2/05, 24): радио телефонов. Содержимое шкалы — в пакете
	   телефона (game.radio, Twine), по сети — только ключ состояния центра «radio»: {level, view, tx, jams}. level — уровень
	   ремонта: место самого старшего вида с эфиром, который уже был на экране (по порядку окна «Радио»; 0 — не было,
	   «НЕТ СИГНАЛА»; до новой игры не убывает — $sgMusic.radioTop); view — его имя; tx — весь пул передач, доступных сейчас
	   (условие верно, не пойманы; не текущий экран); jams — помехи, которые могут выпасть на шкале этого вида (свои с верным
	   условием и ещё не пойманные видов выше). Шлётся, когда значение изменилось (проверка раз в секунду), и заново
	   при подключении к центру. */
	var radioSent = '';

	function radioAirOrder() {
		var views = radioViews();

		return radioOrder.filter(function (n) {
			return views[n] && views[n].type !== 'broken';
		});
	}

	function radioMark(name) {
		var st = musState();
		var order = radioAirOrder();

		if (order.indexOf(name) > order.indexOf(st.radioTop === undefined ? '' : String(st.radioTop))) {
			st.radioTop = name;
		}
	}

	function radioReport(force) {
		var N = window.SgTermNet;

		if (!N || preview || !started || restoring || !State.passage) {
			return;
		}

		var st = musState();
		var order = radioAirOrder();
		var at = order.indexOf(st.radioTop === undefined ? '' : String(st.radioTop));
		var v = {level: at + 1, view: at === -1 ? '' : order[at], tx: [], jams: []};

		if (at !== -1) {
			var pool = airJamPool(radioViews()[order[at]]);
			var seen = {};

			v.tx = airTracks().map(function (t) {
				return t.id;
			});
			pool.caught.concat(pool.fresh).forEach(function (t) {
				if (!seen[t.id]) {
					seen[t.id] = 1;
					v.jams.push(t.id);
				}
			});
		}

		var json = JSON.stringify(v);

		if (json !== radioSent || force) {
			radioSent = json;
			N.set('radio', v);
		}
	}

	setup.signaly.radioReport = radioReport;
	if (window.SgTermNet) {
		window.SgTermNet.listen(function (type, o) {
			if ((type === 'status' && o && o.t === 'welcome') || type === 'reset') {
				setTimeout(function () {
					radioReport(true);
				}, 0);
			}
		});
		setInterval(function () {
			radioReport(false);
		}, 1000);
	}

	/* Сессия 40 (движок 35, Т31-1…Т31-3): личные переменные «у каждого своя». Значение у каждого персонажа
	   своё — состояние центра «var:имя@id» (id персонажа приложения — из phone '{…}' сотрудника «Кодов»,
	   иначе «@#номер» — id найдёт центр). Строка <<sg-personal "имя" by '{…}' max '{…}'>> в StoryInit: начальное
	   у персонажа (by), иначе $имя из StoryInit. Своё изменение видно здесь сразу, до ответа центра, и без связи
	   (pvPending — по ключу список [время, прибавка, записать]; ответ центра на своё изменение снимает первое);
	   «за N мин» — состояние центра «win:…», а если центр это окно не считает — по прибавкам, которые видел
	   терминал (pvHist). */
	var pvNames = {};
	var pvPending = {};
	var pvHist = {};
	var pvSeen = {};
	var PV_KEEP = 720 * 60000;

	setup.signaly.personal = pvNames;
	try {
		pvPending = JSON.parse(localStorage.getItem('sg-pv-pending') || '{}') || {};
		pvHist = JSON.parse(localStorage.getItem('sg-pv-hist') || '{}') || {};
	} catch (e) {
		pvPending = {};
		pvHist = {};
	}

	function pvSave() {
		try {
			localStorage.setItem('sg-pv-pending', JSON.stringify(pvPending));
			localStorage.setItem('sg-pv-hist', JSON.stringify(pvHist));
		} catch (e) {
			// память браузера недоступна — без запаса
		}
	}

	Macro.add('sg-personal', {
		handler: function () {
			var n = String(this.args[0] || '').replace(/^\$/, '');
			var o = {by: {}, max: {}, init: State.variables[n]};

			for (var i = 1; i < this.args.length - 1; i += 2) {
				var w = String(this.args[i]);

				if (w === 'by' || w === 'max') {
					try {
						var v = JSON.parse(String(this.args[i + 1]));

						if (v && typeof v === 'object') {
							o[w] = v;
						}
					} catch (e) {
						console.error('СИГНАЛЫ: <<sg-personal>> — не читается', this.args[i + 1]);
					}
				}
			}
			if (n) {
				pvNames[n] = o;
			}
		}
	});

	// Сотрудник (номер «3», «#3», id персонажа или имя) → id персонажа приложения.
	function pvId(who) {
		var w = String(who === undefined || who === null ? '' : who).trim();
		var num = w.replace(/^#/, '');
		var people = codes().people;
		var p = people.filter(function (x) {
			return x.id === num;
		})[0] || people.filter(function (x) {
			return x.app && x.app === w;
		})[0];
		var N = window.SgTermNet;

		if (p && p.app) {
			return p.app;
		}
		return N && N.accOf ? N.accOf(w) : '';
	}

	// Сессия 41 (движок 36): номер сотрудника → id персонажа телефона по таблице кодов истории (<<sg-person … phone>>) —
	// модулю сети, чтобы к адресу «num:N» добавить «acc:<id>» (телефон узнаёт только свой id). Без таблицы — по «accs» центра.
	window.SgAccHint = function (num) {
		var n = String(num === undefined || num === null ? '' : num).trim().replace(/^#/, '');
		var p = codes().people.filter(function (x) {
			return x.id === n && x.app;
		})[0];

		return p ? p.app : '';
	};

	function pvKey(name, who) {
		var n = String(name).replace(/^\$/, '');
		var id = pvId(who);
		var w = String(who === undefined || who === null ? '' : who).trim().replace(/^#/, '');

		return 'var:' + n + '@' + (id || (/^\d+$/.test(w) ? '#' + w : w));
	}

	function pvInit(name, id) {
		var o = pvNames[name];

		if (o && id && o.by && o.by[id] !== undefined && o.by[id] !== '') {
			return o.by[id];
		}
		return o && o.init !== undefined ? o.init : 0;
	}

	function pvPrune(t) {
		Object.keys(pvHist).forEach(function (k) {
			pvHist[k] = pvHist[k].filter(function (e) {
				return e[0] >= t - PV_KEEP;
			});
			if (!pvHist[k].length) {
				delete pvHist[k];
			}
		});
	}

	function pvRecord(key, n) {
		if (n > 0) {
			var t = Date.now();

			(pvHist[key] = pvHist[key] || []).push([t, n]);
			pvPrune(t);
		}
	}

	// Свои изменения, на которые центр ещё не ответил: при связи — не дольше 30 с (центр мог не принять).
	function pvWaiting(key) {
		var N = window.SgTermNet;
		var list = Array.isArray(pvPending[key]) ? pvPending[key] : [];
		var t = Date.now();

		if (N && N.on) {
			list = list.filter(function (e) {
				return e[0] >= t - 30000;
			});
		}
		if (list.length) {
			pvPending[key] = list;
		} else {
			delete pvPending[key];
		}
		return list;
	}

	window.sgPersonal = setup.signaly.sgPersonal = function (name, who) {
		var N = window.SgTermNet;
		var n = String(name).replace(/^\$/, '');
		var key = pvKey(n, who);
		var v = N && N.state ? N.state[key] : undefined;

		if (v === undefined || v === null) {
			v = pvInit(n, key.slice(key.indexOf('@') + 1));
		}
		pvWaiting(key).forEach(function (e) {
			v = e[2] !== undefined ? e[2] : (Number(v) || 0) + e[1];
		});
		return v;
	};

	window.sgPersonalWin = setup.signaly.sgPersonalWin = function (name, who, min) {
		var N = window.SgTermNet;
		var n = String(name).replace(/^\$/, '');
		var key = pvKey(n, who);
		var m = Number(min) || 0;
		var wk = 'win:' + key.slice(4) + ':' + m;
		var t = Date.now();

		if (m <= 0) {
			return 0;
		}
		if (N && N.state && typeof N.state[wk] === 'number') {
			return pvWaiting(key).reduce(function (s, e) {
				return e[1] > 0 && e[0] >= t - m * 60000 ? s + e[1] : s;
			}, N.state[wk]);
		}
		return (pvHist[key] || []).reduce(function (s, e) {
			return e[0] >= t - m * 60000 ? s + e[1] : s;
		}, 0);
	};

	// Кому: пусто — тот, кто ввёл код; «all» — все персонажи; иначе номер сотрудника.
	function pvWho(who) {
		var w = String(who === undefined || who === null ? '' : who).trim();

		if (w === '' || w === 'self') {
			var me = codePerson ? codePerson.id : State.temporary.who;

			return me ? [String(me)] : null;
		}
		if (w === 'all' || w === '*') {
			var ids = codes()
				.people.map(function (p) {
					return p.app;
				})
				.filter(Boolean);
			var N = window.SgTermNet;

			if (!ids.length && N && N.state && Array.isArray(N.state.accs)) {
				ids = N.state.accs.map(function (x) {
					return x.id;
				});
			}
			return ids;
		}
		return [w];
	}

	function pvChange(args, set) {
		var N = window.SgTermNet;
		var n = String(args[0] || '').replace(/^\$/, '');
		var list = pvWho(args[2]);

		if (preview || !N || !n) {
			return;
		}
		if (list === null) {
			console.warn('СИГНАЛЫ: «у того, кто ввёл код» — неизвестно, кто ввёл; личная переменная не изменена');
			return;
		}
		list.forEach(function (who) {
			var key = pvKey(n, who);

			var list = pvWaiting(key);

			if (set) {
				N.send({t: 'set', key: key, value: args[1] === undefined ? null : args[1]});
				list.push([Date.now(), 0, args[1] === undefined ? null : args[1]]);
			} else {
				var d = Number(args[1]);

				d = isFinite(d) ? d : 1;
				N.send({t: 'set', key: key, add: d, base: Number(pvInit(n, key.slice(key.indexOf('@') + 1))) || 0});
				pvRecord(key, d);
				list.push([Date.now(), d]);
			}
			pvPending[key] = list;
		});
		pvSave();
		setTimeout(checkEvents, 0);
	}

	Macro.add('sg-personal-add', {
		handler: function () {
			pvChange(this.args.length > 1 ? this.args : [this.args[0], 1, this.args[2]], false);
		}
	});
	Macro.add('sg-personal-set', {
		handler: function () {
			pvChange(this.args, true);
		}
	});

	if (window.SgTermNet) {
		window.SgTermNet.listen(function (type, o) {
			var N = window.SgTermNet;

			if (type === 'status' && o && o.t === 'welcome') {
				// очередь модуля ушла центру — её изменения ждут ответа (время — с этой минуты); что уже есть у центра — не прибавки
				Object.keys(pvPending).forEach(function (k) {
					if (!Array.isArray(pvPending[k])) {
						delete pvPending[k];
						return;
					}
					pvPending[k].forEach(function (e) {
						e[0] = Date.now();
					});
				});
				Object.keys(N.state || {}).forEach(function (k) {
					if (/^var:[^@]+@/.test(k)) {
						pvSeen[k] = N.state[k];
					}
				});
				pvSave();
			} else if (type === 'state' && o && /^var:[^@]+@/.test(o.key)) {
				var was = pvSeen[o.key];

				if (o.by !== N.dev && typeof was === 'number' && typeof o.value === 'number' && o.value > was) {
					pvRecord(o.key, o.value - was);
					pvSave();
				}
				// ответ центра на своё изменение — снять первое ожидающее
				if (o.by === N.dev && Array.isArray(pvPending[o.key])) {
					pvPending[o.key].shift();
					if (!pvPending[o.key].length) {
						delete pvPending[o.key];
					}
					pvSave();
				}
				pvSeen[o.key] = o.value;
				setTimeout(checkEvents, 0);
			}
		});
	}

	/* ----- Предзагрузка картинок (этап 6, ответ 6А) ----- */

	// Все картинки из текста экранов загружаются при запуске, пока горит
	// стартовый экран. Запуск их не ждёт. Берутся только файлы из media/ (решение 11),
	// поэтому пути с переменными не загружаются. Ссылки на картинки хранятся, иначе браузер их выбросит.
	var imageExt = 'jpe?g|png|gif|webp|bmp|svg|avif';
	var imageLoaded = {};

	function imageRes() {
		return [
			new RegExp('(["\'])((?:(?!\\1)[^\\n<>])+?\\.(?:' + imageExt + '))\\1', 'gi'),
			new RegExp('\\[img\\[(?:[^\\]|]*\\|)?()([^\\]|]+?\\.(?:' + imageExt + '))\\]', 'gi'),
			new RegExp('url\\(\\s*()([^"\')]+?\\.(?:' + imageExt + '))\\s*\\)', 'gi')
		];
	}

	function imagesPreload() {
		Story.filter(function () {
			return true;
		}).forEach(function (p) {
			imageRes().forEach(function (re) {
				var m;

				while ((m = re.exec(p.text))) {
					var src = m[2].trim();

					if (!imageLoaded[src] && src.indexOf('media/') === 0) {
						imageLoaded[src] = new Image();
						imageLoaded[src].src = src;
					}
				}
			});
		});
	}

	imagesPreload();

	/* ----- Полный экран и звук запуска ----- */

	function requestFullscreen() {
		var root = document.documentElement;

		if (document.fullscreenElement || !root.requestFullscreen) {
			return;
		}
		root.requestFullscreen().catch(function () {});
	}

	function playStartSound() {
		if (!settings.startSound) {
			return;
		}
		try {
			var sound = new Audio(settings.startSound);

			sound.volume = Math.max(0, Math.min(1, settings.startVolume));
			sound.play().catch(function () {});
		} catch (e) {
			console.error('СИГНАЛЫ: звук запуска', e);
		}
	}

	/* ----- Защита экрана ----- */

	if (settings.noContextMenu) {
		document.addEventListener('contextmenu', function (ev) {
			ev.preventDefault();
		});
	}

	if (settings.noZoom) {
		document.addEventListener(
			'wheel',
			function (ev) {
				if (ev.ctrlKey) {
					ev.preventDefault();
				}
			},
			{passive: false}
		);
	}

	if (settings.hideCursorAfter > 0) {
		var cursorTimer = null;
		var showCursor = function () {
			document.documentElement.classList.remove('sg-cursor-hidden');
			clearTimeout(cursorTimer);
			cursorTimer = setTimeout(function () {
				document.documentElement.classList.add('sg-cursor-hidden');
			}, settings.hideCursorAfter * 1000);
		};

		document.addEventListener('mousemove', showCursor);
		document.addEventListener('mousedown', showCursor);
		showCursor();
	}

	/* ----- Автокопия прогресса ----- */

	// В режиме «Тестировать» автокопии нет: проверка всегда начинается заново.
	var autocopyOn = Config.debug !== true;
	var fileName = decodeURIComponent(location.pathname.split('/').pop() || 'index.html');
	// У каждого файла игры своя автокопия.
	var storageKey = 'СИГНАЛЫ/автокопия/' + Story.ifId + '/' + fileName;
	var serial = typeof Serial !== 'undefined' ? Serial : JSON;
	var record = null;
	var stopped = false;
	var started = false;
	var navCount = 0;

	function readCopy() {
		try {
			var raw = localStorage.getItem(storageKey);

			return raw ? JSON.parse(raw) : null;
		} catch (e) {
			return null;
		}
	}

	function writeCopy() {
		if (!autocopyOn || stopped || !record) {
			return;
		}
		try {
			localStorage.setItem(storageKey, JSON.stringify(record));
		} catch (e) {
			console.error('СИГНАЛЫ: автокопия не записана', e);
		}
	}

	function saveEntry() {
		// Состояние на входе в экран — как его запоминает сам SugarCube.
		record = {
			v: 1,
			passage: State.passage,
			vars: serial.stringify(State.variables),
			seen: Object.keys(seen).concat(State.passage),
			time: Date.now()
		};
		writeCopy();
	}

	function afterAction() {
		var turn = navCount;

		setTimeout(function () {
			// Если действие сменило экран, копию уже записал вход в экран.
			if (turn !== navCount || !record) {
				return;
			}
			record.vars = serial.stringify(State.variables);
			record.time = Date.now();
			writeCopy();
		}, 50);
	}

	function startAutocopy() {
		// Сессия 33: переменные без перехода и без щелчка (набранная картинка декодера, 3Б).
		setup.signaly.saveVars = function () {
			if (!record) {
				return;
			}
			record.vars = serial.stringify(State.variables);
			record.time = Date.now();
			writeCopy();
		};
		// Шаг 2.3: таймеры меняются не только при переходе — пишем их отдельно.
		setup.signaly.saveTimers = function () {
			if (!record) {
				return;
			}
			try {
				record.timers = JSON.parse(JSON.stringify(State.variables.sgTimers || {}));
			} catch (e) {
				record.timers = {};
			}
			writeCopy();
		};
		$(document).on(':passageinit', function () {
			navCount++;
		});
		$(document).on(':passagestart', saveEntry);
		document.addEventListener('click', afterAction, true);
		document.addEventListener('change', afterAction, true);
		document.addEventListener(
			'keyup',
			function (ev) {
				if (ev.key === 'Enter') {
					afterAction();
				}
			},
			true
		);
	}

	function prepareRestore(copy) {
		// Сеанс вкладки забываем — продолжаем по автокопии.
		State.reset();
		Config.passages.start = copy.passage;
		(copy.seen || []).forEach(function (title) {
			seen[title] = true;
		});
		$(document).one(':passageinit', function () {
			var variables = State.variables;

			Object.keys(variables).forEach(function (name) {
				delete variables[name];
			});
			try {
				Object.assign(variables, serial.parse(copy.vars));
			} catch (e) {
				console.error('СИГНАЛЫ: переменные не восстановлены', e);
			}
			// Таймеры — как были в момент сбоя: идущий таймер не начинается
			// заново, а продолжает по времени окончания.
			if (copy.timers) {
				variables.sgTimers = copy.timers;
			}
			restoring = true;
		});
		$(document).one(':passagedisplay', function () {
			restoring = false;
		});
	}

	/* ----- Новая игра: Shift+Z+N (клавиши можно поменять, шаг 3.3) ----- */

	function newGame() {
		stopped = true;
		try {
			localStorage.removeItem(storageKey);
		} catch (e) {
			console.error('СИГНАЛЫ: автокопия не стёрта', e);
		}
		Engine.restart();
	}

	function askNewGame() {
		if (!started) {
			return;
		}
		Dialog.create('Новая игра');

		var body = $(Dialog.body());

		$('<p></p>').text('Начать новую игру? Текущий прогресс будет стёрт.').appendTo(body);
		$('<button type="button" class="sg-new-game-yes"></button>')
			.text('Да')
			.on('click', newGame)
			.appendTo(body);
		body.append(' ');
		$('<button type="button" class="sg-new-game-no"></button>')
			.text('Нет')
			.on('click', function () {
				Dialog.close();
			})
			.appendTo(body);
		Dialog.open();
	}

	/* ----- Горячие клавиши мастера (шаг 3.3) ----- */

	// Таблица — пассаж с тегом sg-keys («Горячие клавиши»):
	//   <<sg-key "Shift+Z+A" "Подпись" [goto "Экран"] [ask]>>действия<</sg-key>>
	//   <<sg-key "Shift+Z+N" "Новая игра" builtin newgame>><</sg-key>>
	// Удерживать Z и нажать Shift + букву или цифру. Встроенные «новая игра»
	// (Shift+Z+N) и «закрыть тревогу» (Shift+Z+X) можно перевести на другие
	// клавиши (ответ 6Б). Комбинация срабатывает и в поле ввода, а Z и буква в
	// поле не попадают (ответ 5Б).
	var keyTable = null;
	var keyCollect = null;

	Macro.add('sg-key', {
		tags: null,
		handler: function () {
			if (!keyCollect) {
				return;
			}

			var a = blockArgs(this, ['combo', 'label'], ['goto', 'builtin'], ['ask']);

			keyCollect.push({
				combo: comboName(a.combo),
				label: a.label === undefined ? '' : String(a.label),
				goto: a.goto === undefined ? '' : String(a.goto),
				builtin: a.builtin === undefined ? '' : String(a.builtin),
				ask: a.ask === true,
				code: this.payload[0].contents
			});
		}
	});

	function comboName(combo) {
		return String(combo || '').replace(/\s+/g, '').toUpperCase();
	}

	function keys() {
		if (keyTable) {
			return keyTable;
		}
		keyTable = [];
		keyCollect = keyTable;
		Story.filter(function (p) {
			return p.tags.indexOf('sg-keys') !== -1;
		}).forEach(function (p) {
			try {
				new Wikifier(document.createDocumentFragment(), p.text);
			} catch (e) {
				console.error('СИГНАЛЫ: горячие клавиши', e);
			}
		});
		keyCollect = null;

		var builtins = {newgame: 'SHIFT+Z+N', alarm: 'SHIFT+Z+X'};

		keyTable.forEach(function (k) {
			if (builtins[k.builtin]) {
				builtins[k.builtin] = '';
			}
		});
		// Встроенных нет в таблице — они на своих местах.
		Object.keys(builtins).forEach(function (name) {
			if (builtins[name]) {
				keyTable.push({combo: builtins[name], builtin: name, code: ''});
			}
		});
		return keyTable;
	}

	function confirmKey(label, then) {
		Dialog.create(label || 'Горячая клавиша');

		var body = $(Dialog.body());

		$('<p></p>')
			.text('Выполнить «' + (label || 'горячая клавиша') + '»?')
			.appendTo(body);
		$('<button type="button" class="sg-key-yes"></button>')
			.text('Да')
			.on('click', function () {
				Dialog.close();
				then();
			})
			.appendTo(body);
		body.append(' ');
		$('<button type="button" class="sg-key-no"></button>')
			.text('Нет')
			.on('click', function () {
				Dialog.close();
			})
			.appendTo(body);
		Dialog.open();
	}

	function runKey(k) {
		if (k.builtin === 'newgame') {
			askNewGame();
			return;
		}
		if (k.builtin === 'alarm') {
			setup.signaly.closeAlarm();
			return;
		}

		var run = function () {
			try {
				if (k.code.trim() !== '') {
					Wikifier.wikifyEval(k.code);
				}
			} catch (e) {
				console.error('СИГНАЛЫ: горячая клавиша ' + k.combo, e);
			}
			if (!k.goto || !accessGo(k.goto, 'key', k.combo)) {
				afterAction();
			}
		};

		if (k.ask) {
			confirmKey(k.label, run);
		} else {
			run();
		}
	}

	var zDown = false;
	var zInput = null;

	function editable(el) {
		return (
			el &&
			(el.tagName === 'TEXTAREA' ||
				(el.tagName === 'INPUT' && /^(text|password|search|email|url|tel|number|)$/i.test(el.type || '')))
		);
	}

	// Что было в поле до нажатия Z: если Z окажется частью комбинации, поле
	// возвращается к этому виду (и переменная поля тоже).
	function restoreInput() {
		var snap = zInput;

		zInput = null;
		if (!snap || !snap.el.isConnected || snap.el.value === snap.value) {
			return;
		}
		snap.el.value = snap.value;
		try {
			snap.el.setSelectionRange(snap.start, snap.end);
		} catch (e) {
			/* У поля нет выделения. */
		}
		snap.el.dispatchEvent(new Event('input', {bubbles: true}));
	}

	document.addEventListener(
		'keydown',
		function (ev) {
			if (ev.code === 'KeyZ') {
				if (!zDown && editable(ev.target)) {
					zInput = {
						el: ev.target,
						value: ev.target.value,
						start: ev.target.selectionStart,
						end: ev.target.selectionEnd
					};
				}
				zDown = true;
				return;
			}
			if (!zDown || !ev.shiftKey || ev.ctrlKey || ev.altKey || ev.metaKey) {
				return;
			}

			var m = /^(?:Key([A-Z])|Digit([0-9]))$/.exec(ev.code);

			if (!m) {
				return;
			}

			var combo = 'SHIFT+Z+' + (m[1] || m[2]);
			var found = null;

			keys().forEach(function (k) {
				if (!found && k.combo === combo) {
					found = k;
				}
			});
			if (!found) {
				return;
			}
			ev.preventDefault();
			ev.stopPropagation();
			restoreInput();
			if (ev.repeat || !started) {
				return;
			}
			runKey(found);
		},
		true
	);
	document.addEventListener('keyup', function (ev) {
		if (ev.code === 'KeyZ') {
			zDown = false;
			zInput = null;
		}
	});
	window.addEventListener('blur', function () {
		zDown = false;
		zInput = null;
	});

	/* ----- Звук-сигнал (шаг 3.3, ответ 3А) ----- */

	// <<sg-sound "media/audio/x.wav" volume 100 [keep] [duck ":AMBIENT" to 30]>> —
	// звук-сигнал, keep — не начинать заново, если ещё звучит.
	//
	// Этап 6 (ответ 5А): duck — что приглушить на время файла, to — до скольких
	// процентов. Своя громкость дорожек не меняется: дорожка умножается на
	// множитель, поэтому кнопки A–E и плавные смены громкости работают и во время
	// приглушения, а по окончании громкость та, что выставил мастер.
	var duckFade = 500;
	var duckList = [];
	var duckNow = new Map();
	var duckTimer = null;
	var duckLast = 0;

	function duckApply(track, factor) {
		if (!track.sgDuckBase) {
			track.sgDuckBase = track._updateAudioVolume;
			track._updateAudioVolume = function () {
				track.sgDuckBase.call(track);
				if (track.sgDuck < 1) {
					track.audio.volume *= track.sgDuck;
				}
			};
		}
		track.sgDuck = factor;
		track._updateAudioVolume();
	}

	function duckTracks(who, wanted, level) {
		SimpleAudio.select(who).trackIds.forEach(function (id) {
			var track = SimpleAudio.tracks.get(id);

			if (track) {
				wanted.set(track, Math.min(level, wanted.has(track) ? wanted.get(track) : 1));
			}
		});
	}

	function duckTick() {
		var now = Date.now();
		var step = (now - duckLast) / duckFade;
		var wanted = new Map();

		duckLast = now;
		duckList = duckList.filter(function (d) {
			return !d.audio.paused && !d.audio.ended;
		});
		var musWanted = 1;

		duckList.forEach(function (d) {
			// Сессия 30: «Всё, что играет» и «Музыка» приглушают и общий плеер (музыка, радио, эфир).
			if (d.who === ':playing' || d.who === ':music') {
				musWanted = Math.min(musWanted, d.level);
			}
			if (d.who !== ':music') {
				duckTracks(d.who, wanted, d.level);
			}
		});
		if (mus.duck !== musWanted) {
			mus.duck = mus.duck < musWanted ? Math.min(musWanted, mus.duck + step) : Math.max(musWanted, mus.duck - step);
			musApply();
		}
		wanted.forEach(function (level, track) {
			if (!duckNow.has(track)) {
				duckNow.set(track, 1);
			}
		});
		duckNow.forEach(function (factor, track) {
			var goal = wanted.has(track) ? wanted.get(track) : 1;
			var next = factor < goal ? Math.min(goal, factor + step) : Math.max(goal, factor - step);

			duckApply(track, next);
			if (next === 1 && !wanted.has(track)) {
				duckNow.delete(track);
			} else {
				duckNow.set(track, next);
			}
		});
		if (!duckList.length && !duckNow.size && mus.duck === 1) {
			clearInterval(duckTimer);
			duckTimer = null;
		}
	}

	function duckStart(src, who, percent) {
		duckWith(signalFor(String(src)), who, percent);
	}

	function duckWith(audio, who, percent) {
		var level = Number(percent);

		duckList = duckList.filter(function (d) {
			return d.audio !== audio;
		});
		duckList.push({audio: audio, who: String(who), level: Math.max(0, Math.min(1, (isNaN(level) ? 30 : level) / 100))});
		if (!duckTimer) {
			duckLast = Date.now();
			duckTimer = setInterval(duckTick, 30);
		}
	}

	Macro.add('sg-sound', {
		handler: function () {
			var a = blockArgs(this, ['src'], ['volume', 'duck', 'to'], ['keep']);

			signalPlay(a.src, a.volume, a.keep);
			if (a.src && a.duck) {
				duckStart(a.src, a.duck, a.to);
			}
		}
	});

	// Файлы звуков-сигналов загружаются заранее, как в коде шаблона; с шага 5.4 —
	// и звуки первого посещения.
	$(document).one(':passagestart', function () {
		var re = /<<sg-sound\s+(["'])((?:\\.|(?!\1).)*)\1/g;

		Story.filter(function () {
			return true;
		}).forEach(function (p) {
			var m;
			var way = fvWay(p.tags);

			re.lastIndex = 0;
			while ((m = re.exec(p.text))) {
				signalFor(m[2]);
			}
			if (way && way.sound) {
				signalFor(way.sound);
			}
		});
	});

	/* ----- События: проверка и переход (шаг 3.5) ----- */

	// Ответы автора: проверка сразу после любого изменения; по умолчанию один
	// раз (repeat — снова, когда условие было ложным и стало верным); delay N —
	// через N секунд после того, как условие стало верным (отсчёт в фоне,
	// переживает смену экрана и сбой; условие снова ложно — отсчёт отменяется);
	// несколько готовых событий — по очереди, по важности; с экрана события
	// терминал не уводит — следующее событие ждёт, пока игроки уйдут с него.
	var eventList = null;
	var eventBusy = false;

	function macroEnd(text, from) {
		var quote = '';

		for (var i = from; i < text.length - 1; i++) {
			var ch = text.charAt(i);

			if (quote) {
				if (ch === '\\') {
					i++;
				} else if (ch === quote) {
					quote = '';
				}
			} else if (ch === '"' || ch === "'") {
				quote = ch;
			} else if (ch === '>' && text.charAt(i + 1) === '>') {
				return i;
			}
		}
		return -1;
	}

	function eventArgs(args) {
		var rest = args.trim();
		var a = {repeat: false, stay: false, popup: false, title: '', ack: false, delay: 0, priority: 0};
		var m;
		var t;

		for (;;) {
			// Сессия 37 (движок 33, Т6-2 Б): title "…" — заголовок окна-сообщения, ack — закрыть только «Принято».
			t = /^title\s+"((?:[^"\\]|\\.)*)"(?:\s+|$)/.exec(rest);
			if (t) {
				a.title = t[1].replace(/\\(.)/g, '$1');
				rest = rest.slice(t[0].length);
				continue;
			}
			m = /^(repeat|stay|popup|ack|delay|priority)(?:\s+(-?\d+(?:[.,]\d+)?))?(?:\s+|$)/.exec(rest);
			if (!m || (m[1] !== 'repeat' && m[1] !== 'stay' && m[1] !== 'popup' && m[1] !== 'ack' && m[2] === undefined)) {
				break;
			}
			if (m[1] === 'repeat') {
				a.repeat = true;
			} else if (m[1] === 'ack') {
				a.ack = true;
			} else if (m[1] === 'stay') {
				a.stay = true;
			} else if (m[1] === 'popup') {
				a.popup = true;
			} else if (m[1] === 'delay') {
				a.delay = Math.max(0, Number(m[2].replace(',', '.')) || 0);
			} else {
				a.priority = Number(m[2].replace(',', '.')) || 0;
			}
			rest = rest.slice(m[0].length);
		}
		a.expr = rest.trim();
		// Конструктор-02: «каждый раз заново» — само по себе повтор.
		if (/\bsetup\.phoneNew\s*\(/.test(a.expr)) {
			a.repeat = true;
		}
		return a;
	}

	function events() {
		if (eventList) {
			return eventList;
		}
		eventList = [];
		Story.filter(function (p) {
			return p.tags.indexOf('sg-event') !== -1;
		}).forEach(function (p) {
			var m = /<<sg-event(?=[\s>])/.exec(p.text);
			var end = m ? macroEnd(p.text, m.index + 2) : -1;

			if (end === -1) {
				return;
			}

			var a = eventArgs(p.text.slice(m.index + '<<sg-event'.length, end));

			if (a.expr !== '') {
				var run = /<<sg-event-do>>([\s\S]*?)<<\/sg-event-do>>/.exec(p.text);

				a.run = run ? run[1] : '';
				a.name = p.title;
				eventList.push(a);
			}
		});
		eventList.sort(function (x, y) {
			return y.priority - x.priority || (x.name < y.name ? -1 : x.name > y.name ? 1 : 0);
		});
		return eventList;
	}

	// Сессия 35 (Т4-4): действия события (<<sg-event-do>>) — один раз, когда событие сработало.
	function eventRun(ev) {
		phoneSeen(ev);
		if (!ev.run || !/\S/.test(ev.run)) {
			return;
		}
		try {
			Wikifier.wikifyEval(ev.run);
		} catch (e) {
			console.error('СИГНАЛЫ: действия события «' + ev.name + '»', e);
		}
	}

	function eventTrue(ev) {
		phoneBy = ev.name;
		try {
			return !!Scripting.evalTwineScript(ev.expr);
		} catch (e) {
			if (!ev.failed) {
				ev.failed = true;
				console.error('СИГНАЛЫ: условие события «' + ev.name + '»', e);
			}
			return false;
		} finally {
			phoneBy = '';
		}
	}

	function saveVars() {
		if (!record) {
			return;
		}
		record.vars = serial.stringify(State.variables);
		record.time = Date.now();
		writeCopy();
	}

	function checkEvents() {
		if (!started || restoring || eventBusy || !State.passage || (Engine.isIdle && !Engine.isIdle())) {
			return;
		}

		var list = events();

		if (!list.length) {
			return;
		}

		var marks = varObject('sgEvents');
		var now = Date.now();
		var changed = false;

		list.forEach(function (ev) {
			var m = marks[ev.name] || {};
			var before = JSON.stringify(m);

			if (m.done && !ev.repeat) {
				return;
			}
			if (!eventTrue(ev) || accessWaits(ev.name)) {
				delete m.due;
				delete m.was;
			} else if (!m.ready && !m.was) {
				if (ev.delay > 0 && !m.due) {
					m.due = now + ev.delay * 1000;
				}
				if (!m.due || now >= m.due) {
					delete m.due;
					m.ready = 1;
					if (ev.repeat) {
						m.was = 1;
					}
				}
			}
			if (JSON.stringify(m) !== before) {
				changed = true;
				if (Object.keys(m).length) {
					marks[ev.name] = m;
				} else {
					delete marks[ev.name];
				}
			}
		});

		var current = State.passage;
		var here = Story.has(current) && Story.get(current).tags.indexOf('sg-event') !== -1;
		var next = null;
		var pop = null;
		var ran = [];

		list.forEach(function (ev) {
			var m = marks[ev.name];

			if (!m || !m.ready) {
				return;
			}
			if (ev.popup && !ev.stay && ev.name !== current) {
				// Сессия 36 (Т4-8 Б): окно-сообщение поверх экрана — по одному, когда другое окно закрыто.
				if (!pop) {
					pop = ev;
				}
			} else if (ev.stay || ev.name === current) {
				// Сессия 35: «не переходить на экран» — только действия; или игроки уже на экране события.
				delete m.ready;
				if (!ev.repeat) {
					m.done = 1;
				}
				changed = true;
				ran.push(ev);
			} else if (!next && !here) {
				next = ev;
			}
		});
		ran.forEach(eventRun);

		if (pop && !Dialog.isOpen()) {
			var pm = marks[pop.name];

			delete pm.ready;
			if (!pop.repeat) {
				pm.done = 1;
			}
			changed = true;
			eventRun(pop);
			try {
				setup.signaly.openDialog({title: pop.title || pop.name, passage: pop.name, close: pop.ack ? 'ok' : ''});
			} catch (e) {
				console.error('СИГНАЛЫ: окно события «' + pop.name + '»', e);
			}
		}

		if (!next) {
			if (changed) {
				saveVars();
			}
			return;
		}

		// Ответ 2А (сессия 14): открытое окно-сообщение успевают прочитать —
		// событие ждёт, пока окно закроют; тревога и поле ввода его не держат.
		if (Dialog.isOpen()) {
			if (changed) {
				saveVars();
			}
			return;
		}

		var mark = marks[next.name];

		delete mark.ready;
		if (!next.repeat) {
			mark.done = 1;
		}
		State.variables.sgEventFrom = current;
		eventBusy = true;
		try {
			eventRun(next);
			accessGo(next.name, 'event', '');
		} finally {
			eventBusy = false;
		}
	}

	setup.signaly.checkEvents = checkEvents;
	setInterval(checkEvents, 250);
	$(document).on(':passageend', function () {
		setTimeout(checkEvents, 0);
	});
	['click', 'change', 'keyup'].forEach(function (type) {
		document.addEventListener(
			type,
			function () {
				setTimeout(checkEvents, 60);
			},
			true
		);
	});

	/* ----- Закрытые экраны в игре (шаг 4.3) ----- */

	if (
		Story.filter(function (p) {
			return p.tags.indexOf('sg-access') !== -1;
		}).length
	) {
		// Какую ссылку нажали: переход SugarCube сделает уже после щелчка.
		document.addEventListener(
			'click',
			function (ev) {
				var el = ev.target.closest ? ev.target.closest('a[data-passage], button[data-passage]') : null;

				accessLink = el;
			},
			true
		);
		Config.navigation.override = function (title) {
			var el = accessLink;

			accessLink = null;
			if (accessSkip || !access()[title]) {
				return title;
			}

			var to = accessRoute(title, 'link', el ? accessLinkId(el) : '');

			return to === null ? State.passage : to;
		};
		$(document).on(':passagedisplay', accessScan);
		setInterval(accessScan, 250);
		new MutationObserver(accessScan).observe(document.body, {childList: true, subtree: true, characterData: true});
	}

	// Шаг 5.2: экран, взломанный раньше, не показывается: переход ведёт сразу
	// на экран успеха. Стоит после «Доступа» и получает уже его ответ.
	if (Story.filter(function (p) { return p.text.indexOf('<<sg-hack') !== -1; }).length) {
		var hackPrior = Config.navigation.override;

		Config.navigation.override = function (title) {
			var to = hackPrior ? hackPrior(title) : title;
			var store = State.variables.sgHack;

			for (var i = 0; store && i < 8; i++) {
				var memo = store[to];

				if (!memo || !memo.done || !memo.win) {
					break;
				}

				var next = accessRoute(memo.win, 'auto', 'hack:' + to);

				to = next === null ? State.passage : next;
			}
			return to;
		};
	}

	/* ----- Стартовый экран ----- */

	// SugarCube ждёт, пока экран загрузки не будет отпущен, — до клика игра не
	// запускается, и звуки первого экрана не теряются.
	var lockId = LoadScreen.lock();

	showStartScreen(function (screen) {
		if (started) {
			return;
		}
		started = true;
		requestFullscreen();
		playStartSound();
		screen.parentNode.removeChild(screen);

		try {
			var copy = autocopyOn ? readCopy() : null;

			if (copy && copy.passage && Story.has(copy.passage)) {
				prepareRestore(copy);
			}
			if (autocopyOn) {
				startAutocopy();
			}
		} catch (e) {
			console.error('СИГНАЛЫ: автокопия', e);
		}

		LoadScreen.unlock(lockId);
	});
})();`;

/** Блок движка целиком, вместе с метками. */
export function signalyEngineBlock() {
	return `${signalyEngineStart}\n${engineBody}\n${signalyEngineEnd}`;
}
