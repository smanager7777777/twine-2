// «Twine СИГНАЛЫ»: общая «Проверка истории» с данными приложения (сессия 34, ответ Т3-8 А) —
// то же, что вкладка «Проверка» редактора приложения (`SG.problems` в signaly-app, MIT):
// пустые и повторяющиеся коды, коды входа, коды на удалённые блоки и приборы, закрытые блоки
// и приборы, которые ничего не открывает, главы без кода, файлы профиля и блоков.

import {AppGame, StoryPassage, storyToGame} from './signaly-app';
import {gameCo, gameQr, normBtn, normGame, spyKindKeys, spyKindsOf} from './signaly-app-games';
import {normFlow} from './signaly-app-flow';
import {needFiles, needProblems} from './signaly-app-needs';
import {roomProblems} from './signaly-app-rooms';
import {cascadeMismatch, cascadeRowsOf, lateFiles, lateProblems, lateScreens} from './signaly-app-late';
import {lightProblems, lightScreens} from './signaly-app-light';
import {sceneFiles, sceneProblems} from './signaly-app-scenes';
import {badgeCode, blockEntries, toolOf, voiceNorm} from './signaly-app-model';
import {packWays} from './signaly-app-ways';
import {hasModule, moduleOwners, normHack, normSpy, normWave} from './signaly-app-spyhack';
import {dayProblems, normIdeo, taskProblems} from './signaly-app-tasks';
import {readTicker} from './signaly-ticker';
import {chapterVoices, docSecDefaults, docSecNameless, docSecOf, looksLikeM, mPairOf, mTwin, remindVoices, storyDocSec} from './signaly-app-story';
import {each, problemAt, ProblemRef} from './signaly-problem-at';

export interface AppProblem {
	level: 'error' | 'warn';
	text: string;
	/** Где поправить: пассаж «Коды», «Приложение» или блок (имя пассажа). */
	where: 'codes' | 'settings' | string;
	/** КН-11: у какой записи нашлось — для перехода к ней. */
	ref?: ProblemRef;
}

const arr = (x: unknown): AppGame[] => (Array.isArray(x) ? x : []);
const norm = (s: unknown) => String(s ?? '').replace(/\s+/g, '').toUpperCase();

/**
 * Ошибки и предупреждения данных приложения. files — файлы пакета (имена как в game.json,
 * «plan.png»); undefined — папка игры не выбрана, файлы не проверяются.
 */
export function appProblems(
	game: AppGame,
	files?: Set<string>,
	blockPassage: (id: string) => string = () => 'settings',
	/** Т29: блоки, которые открывает экран терминала: редактор приложения истории не видит, а Twine — видит. */
	opened: Set<string> = new Set()
): AppProblem[] {
	const out: AppProblem[] = [];
	const seen = new Map<string, string>();
	const add = (level: AppProblem['level'], text: string, where: string) => out.push({level, text, where, ...(problemAt() ? {ref: problemAt()} : {})});
	const err = (text: string, where = 'codes') => add('error', text, where);
	const warn = (text: string, where = 'codes') => add('warn', text, where);
	/** cond — у кода есть условие и «как неверный»: такие же коды с условиями — не повтор (Сверка-3, как SG.problems). */
	const claim = (code: unknown, what: string, where: string, app?: string, cond = false) => {
		const c = (app ? app + '|' : '') + norm(code);

		if (!norm(code)) {
			return;
		}
		if (cond && !seen.get(c)) {
			seen.set(c, '');
		} else if (seen.get(c)) {
			err(`Код «${code}» повторяется: ${seen.get(c)} и ${what}`, where);
		} else {
			seen.set(c, what);
		}
	};
	const chapters = arr(game.chapters);
	const accounts = arr(game.accounts);
	const codes = arr(game.codes);
	const blocks = arr(game.blocks);
	const apps = arr(game.apps);
	const rules = arr(game.rules);

	if (!norm(game.masterCode)) {
		err('Не задан мастерский код', 'settings');
	} else if (norm(game.masterCode).length < 6) {
		warn('Мастерский код короче 6 знаков: игроки могут подобрать его случайно', 'settings');
	}
	claim(game.masterCode, 'мастерский код', 'settings');
	claim(game.settingsCode ?? '0000', 'код настроек игрока', 'settings');
	each('chapters', chapters, (c, i) => {
		const name = String(c.name ?? `Глава ${i + 1}`);

		if (i > 0 && !norm(c.code)) {
			warn(`У главы «${name}» нет кода перехода`, 'settings');
		}
		claim(c.code, `переход в «${name}»`, 'settings');
	});
	if (!accounts.length) {
		warn('Нет ни одного персонажа приложения (окно «Коды» → «Сотрудники» → «Персонаж приложения на телефоне»)');
	}
	each('accounts', accounts, a => {
		if (!norm(a.login)) {
			err(`У персонажа «${a.name || '?'}» нет кода входа`);
		}
		claim(a.login, `вход «${a.name || '?'}»`, 'codes');
	});
	// Терминал-11 (П-142; как SG.problems): код бейджа ни с чем не совпадает.
	each('accounts', accounts, a => claim(badgeCode(a), `бейдж «${a.name || '?'}»`, 'codes'));
	// Терминал-05 (П40): голос проверки звука — меньше трёх записей приложение не берёт (синтез речи).
	const checkRec = (Array.isArray(game.soundCheck) ? game.soundCheck : []).slice(0, 9).filter(f => norm(f)).length;

	if (checkRec > 0 && checkRec < 3) {
		warn(`Голос проверки звука: записей ${checkRec} из 9 — меньше трёх приложение не берёт, числа скажет синтез речи`, 'settings');
	}
	// Терминал-05 (06, 791; как SG.problems build-118): свои коды настроек и «до главы N» не действуют.
	if (Number(game.settingsCodeTo) > 0 || accounts.some(a => norm(a.settingsCode))) {
		warn(
			'Свои коды настроек персонажей и «общий код до главы N» больше не действуют: код настроек один у всех, во всех главах («Код настроек игрока»).',
			'settings'
		);
	}

	const voiceSeen = new Set<string>();

	each('codes', codes, c => {
		const label = String(c.note || c.comment || c.code || (c.voice ? `«${c.voice}»` : '?'));
		const vn = voiceNorm(String(c.voice ?? ''));
		// Терминал-13 (К4-а): «прибор» — и три основных предмета ИНВ (look, use, spec)
		const app = toolOf(apps, c.app);

		if (vn && voiceSeen.has(vn)) {
			warn(`Фраза голосом «${c.voice}» повторяется: срабатывает первый код из подходящих персонажу`);
		}
		if (vn) {
			voiceSeen.add(vn);
		}
		if (c.app && !app) {
			err(`Код «${label}»: прибор удалён`);
		}
		if (!norm(c.code) && !vn) {
			err(`Пустой код телефона${c.comment ? ` («${c.comment}»)` : ''}`);
		}
		if (c.voice && c.app) {
			warn(`Код «${label}»: фраза голосом у прибора не срабатывает`);
		}
		claim(c.code, `код «${label}»${app ? ` (прибор «${app.name}»)` : ''}`, 'codes', c.app || (c.room && c.roomSt) ? `${c.app || ''}${c.room && c.roomSt ? `|${c.roomSt}` : ''}` : undefined, arr(c.when).length > 0 && c.whenMode === 'wrong');
		// Терминал-01 (К0, П-107): кнопки у кода — как SG.problems приложения.
		arr(c.buttons).forEach((raw, bi) => {
			const b = normBtn(raw);
			const bl = `Код «${label}», кнопка ${b.label ? `«${b.label}»` : bi + 1}`;

			if (!b.label) {
				warn(`${bl}: без подписи`);
			}
			b.steps.forEach((st: AppGame, si: number) => {
				const sl = bl + (b.steps.length > 1 ? `, шаг ${si + 1}` : '');

				if (st.game && !arr(game.games).some(x => x.id === st.game)) {
					err(`${sl}: мини-игра удалена`);
				}
				if (!st.game && !st.text && !st.opens.length && !st.actions.length) {
					warn(`${sl}: ничего не делает`);
				}
				st.opens.forEach((id: string) => {
					if (!blocks.some(x => x.id === id)) {
						err(`${sl}: открывает удалённый блок`);
					}
				});
				if (st.chapter > chapters.length) {
					err(`${sl}: глава ${st.chapter} не существует`);
				}
			});
		});
		if (!arr(c.opens).length && !c.answer && !arr(c.actions).length && !arr(c.variants).length && !c.term && !arr(c.buttons).length) {
			warn(`Код «${label}» ничего не открывает, без ответа и действий`);
		}
		[...arr(c.opens), ...arr(c.deniedOpens)].forEach(id => {
			if (!blocks.some(b => b.id === id)) {
				err(`Код «${label}» открывает удалённый блок`);
			}
		});
		if (Number(c.chapter) > chapters.length) {
			err(`Код «${label}»: глава ${c.chapter} не существует`);
		}
	});

	// Экспресс Т29: выдать предмет, открыть файл, выполнить задание может что угодно в пакете — тот же обход, что у приложения (П75).
	const ways = packWays(game);

	// Сессия 35 (Т4-3): правило «общая переменная» без такой переменной (как SG.problems приложения).
	const shared = arr(game.shared);

	each('rules', rules, r => {
		if (r.on === 'var' && !shared.some(v => v.name === String(r.var ?? '').replace(/^\$/, ''))) {
			err(`Правило «${r.name || r.var || '?'}»: общей переменной «${r.var ?? ''}» нет`, 'settings');
		}
	});
	// Сессия 36: условие «когда» у кода (Т4-5) и показатели шапки (Т4-6) — без такой переменной.
	const hasShared = (name: unknown) => shared.some(v => v.name === String(name ?? '').replace(/^\$/, ''));

	each('codes', codes, c =>
		arr(c.when).forEach(w => {
			if (!hasShared(w.var)) {
				err(`Код «${c.note || c.code || c.voice || '?'}»: в условии «когда» общей переменной «${w.var ?? ''}» нет`, 'codes');
			}
		})
	);
	arr(game.header?.items).forEach((it, i) => {
		if (!hasShared(it.var)) {
			err(`Шапка, показатель ${i + 1}${it.label ? ` «${it.label}»` : ''}: общей переменной «${it.var ?? ''}» нет`, 'settings');
		}
	});
	// Сессия 37 (П15): пределы общих переменных и правило «упёрлась в предел».
	// Сессия 38 (П16): предел даёт и шкала со слоями (деления × слои).
	const limitOk = (name: unknown) =>
		arr(game.limits).some(x => x.var === String(name ?? '').replace(/^\$/, '') && ((x.min !== '' && x.min !== undefined) || (x.max !== '' && x.max !== undefined))) ||
		arr(game.header?.items).some(it => it.var === String(name ?? '').replace(/^\$/, '') && it.show === 'cells' && Number(it.max) > 0 && arr(it.layers).length > 0);
	// Сессия 38 (П16, Т6-8 Б): по нажатию на часть шапки открывается блок, которого нет.
	const tapBlock = (t: AppGame | undefined, where: string) => {
		if (t && t.kind === 'block' && !blocks.some(b => String(b.id) === String(t.block ?? ''))) {
			err(`Шапка, ${where}: по нажатию открывается блок, которого нет`, 'settings');
		}
	};

	tapBlock(game.header?.taps?.who, 'имя');
	tapBlock(game.header?.taps?.chapter, 'глава');
	arr(game.header?.items).forEach((it, i) => tapBlock(it.tap, `показатель ${i + 1}`));

	arr(game.limits).forEach(x => {
		if (!hasShared(x.var)) {
			err(`Предел общей переменной «${x.var ?? ''}»: такой общей переменной нет`, 'settings');
		} else if (typeof x.min === 'number' && typeof x.max === 'number' && x.min > x.max) {
			err(`Предел общей переменной «${x.var}»: наименьшее больше наибольшего`, 'settings');
		}
	});
	each('rules', rules, r => {
		if (r.on !== 'limit') {
			return;
		}
		if (!hasShared(r.var)) {
			err(`Правило «${r.name || r.var || '?'}»: общей переменной «${r.var ?? ''}» нет`, 'settings');
		} else if (!limitOk(r.var)) {
			warn(`Правило «${r.name || r.var || '?'}»: у переменной «${r.var}» нет предела — правило не сработает`, 'settings');
		}
	});
	if (arr(game.menu).length && ['data', 'code', 'scan', 'chat', 'apps', 'photo', 'notes'].every(t => arr(game.menu).some(m => m.tab === t && m.hidden))) {
		err('Меню: скрыты все вкладки', 'settings');
	}
	const varsIn = (text: unknown, owner: string, where: string) => {
		for (const m of String(text ?? '').matchAll(/\{\{\s*\$?([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g)) {
			if (!shared.some(v => v.name === m[1])) {
				warn(`${owner}: {{${m[1]}}} — нет такой общей переменной (окно «Переменные», галочка «общая»)`, where);
			}
		}
	};

	each('blocks', blocks, b => arr(b.items).forEach(it => it.type === 'text' && varsIn(it.text, `Блок «${b.title || '?'}»`, blockPassage(String(b.id)))));
	each('codes', codes, c => {
		const label = String(c.comment || c.note || c.code || c.voice || '?');

		[c.answer, c.whenText, ...arr(c.answers), ...arr(c.variants).map(v => v.answer)].forEach(t => varsIn(t, `Код «${label}»`, 'codes'));
	});
	[game.header?.title, game.header?.sub, game.header?.infoTitle].forEach(t => varsIn(t, 'Шапка', 'settings'));
	arr(game.header?.chapters).forEach(c => [c.title, c.sub, c.infoTitle].forEach(t => varsIn(t, `Шапка главы ${c.chapter ?? 1}`, 'settings')));
	arr(game.header?.info).forEach(s => varsIn(`${s.title ?? ''} ${s.text ?? ''}`, `Шапка, раздел «${s.title || '?'}»`, 'settings'));
	const revTarget = (id: string) => blocks.some(x => String(x.id) === id) || arr(game.notices).some(x => String(x.id) === id);

	each('notices', arr(game.notices), n => {
		if (n.revOf && (String(n.revOf) === String(n.id) || !revTarget(String(n.revOf)))) {
			err(`Уведомление «${n.name || n.title || '?'}»: «редакция того же» — нет блока или события ${n.revOf}`, 'settings');
		}
	});
	each('notices', arr(game.notices), n => varsIn(`${n.title ?? ''} ${n.text ?? ''}`, `Уведомление «${n.name || n.title || '?'}»`, 'settings'));
	each('blocks', blocks, b => {
		const name = String(b.title || '(без названия)');
		const where = blockPassage(String(b.id));

		if (!b.title) {
			warn('Блок без названия', where);
		}
		if (Number(b.chapter) > chapters.length) {
			err(`Блок «${name}»: глава ${b.chapter} не существует`, where);
		}
		// Терминал-02 (К2): пара «М» — только по полю (06, 646); остальное — как SG.problems приложения (П32).
		const mp = mPairOf(blocks, b);

		if (!b.start && !b.share && !mp && !ways.block.has(String(b.id)) && !opened.has(String(b.id))) {
			warn(`Блок «${name}» закрыт, но ни один код его не открывает — и ни задание, ни правило, ни другой файл, ни срок «не позже».`, where);
		}
		if (b.mOf && !mp) {
			err(`Файл «${name}»: пары для «М» нет (блок удалён)`, where);
		}
		// Терминал-07 (Т68-У17; как SG.problems build-122): «редакция того же» — на себя или на то, чего нет.
		if (b.revOf && (String(b.revOf) === String(b.id) || !revTarget(String(b.revOf)))) {
			err(`Блок «${name}»: «редакция того же» — нет блока или события ${b.revOf}`, where);
		}
		// Терминал-07 (06, 833): «ОпубСраз» у файла без «кому» — опубликует первый прочитавший (владельца нет) [вывод].
		if (b.story && b.pub === 'now' && !b.mOf && !arr(b.who).length) {
			warn(`Сюжетный файл «${name}»: «ОпубСраз» у файла для всех — на терминале его опубликует первый, кто прочтёт`, where);
		}
		([['audio', 'запись'], ['flash', 'вспышка (видео)']] as const).forEach(([k, what]) => {
			if (b[k] && files && !files.has(String(b[k]))) {
				err(`Файл «${name}», ${what}: нет файла ${b[k]}`, where);
			}
		});
		if (b.story && b.share) {
			warn(`Сюжетный файл «${name}»: передать по QR нельзя — «Передавать» не действует`, where);
		}
		if ((b.audio || b.flash || arr(b.readActions).length) && !b.story) {
			warn(`Блок «${name}»: запись, вспышка и «после прочтения» работают только у сюжетного файла`, where);
		}
		arr(b.readActions).forEach(a => {
			if (a.type === 'open') {
				arr(a.blocks).forEach(id => {
					if (!blocks.some(x => x.id === (id as unknown))) {
						err(`Файл «${name}», после «Прочтено»: открывает удалённый блок`, where);
					}
				});
			}
		});
		// Только в Twine: «…М» без пары — подсказка автору (пару по названию приложение искать не будет);
		// Т49-3 б — только если в пакете есть одноимённый файл без «М» («3-2-1000М» и «3-2-1000»).
		if (b.story && !b.mOf && looksLikeM(b.title) && mTwin(blocks, b)) {
			warn(`Сюжетный файл «${name}»: название кончается на «М», а поле «Пара для „М“» пусто — файл выдаётся сам по себе, не как пара`, where);
		}
		// Терминал-08 (06, 860): раздел — номер 1…9; иное — файл ляжет в раздел по умолчанию.
		if (b.story && String(b.docSec ?? '').trim() && !docSecOf(b)) {
			warn(`Сюжетный файл «${name}»: раздела ${b.docSec} нет (1–${docSecDefaults.length}) — файл будет в разделе по умолчанию`, where);
		}
	});
	// Терминал-08 (06, 838, 860): у публикуемых файлов — имя на экранах без номера персонажа; без него видно название блока.
	const unnamed = blocks.filter(b => b.story && (b.mOf || b.pub !== 'no') && !String(b.showName ?? '').trim());

	// Терминал-08: у девятого раздела название по умолчанию нейтральное (репозиторий открытый) — настоящее задаёт автор.
	const last = docSecNameless;

	if (!String(arr(game.story?.docSecNames)[last - 1] ?? '').trim() && blocks.some(b => b.story && storyDocSec(b, String(b.title ?? '')) === last)) {
		warn(`Разделы файлов: у раздела ${last} нет своего названия («${docSecDefaults[last - 1]}») — вкладка «Сюжетные файлы»`, 'settings');
	}
	if (unnamed.length) {
		warn(
			`Сюжетные файлы без «Имени на экранах»: ${unnamed.length} (${unnamed
				.slice(0, 3)
				.map(b => `«${b.title || b.id}»`)
				.join(', ')}${unnamed.length > 3 ? ', …' : ''}) — на терминале и у других они под названием блока (860: имя без номера персонажа)`,
			'settings'
		);
	}
	remindVoices(game.story ?? {}).forEach((f, i) => {
		if (files && !files.has(f)) {
			err(`Сюжетные файлы, голосовое напоминание${i ? ` (запись ${i + 1})` : ''}: нет файла ${f}`, 'settings');
		}
	});
	// Терминал-03 (поля П35, Т51-5): записи у глав; общие записи — прежнее место (голос — только из записей главы).
	each('chapters', chapters, (c, n) => {
		chapterVoices(c).forEach((f, i) => {
			if (files && !files.has(f)) {
				err(`Глава «${c.name || n + 1}», голосовое напоминание${i ? ` (запись ${i + 1})` : ''}: нет файла ${f}`, 'settings');
			}
		});
	});
	if (remindVoices(game.story ?? {}).length) {
		warn('Сюжетные файлы: общие записи голосового напоминания — голос звучит только из записей главы; «Раздать главам» во вкладке «Сюжетные файлы»', 'settings');
	}
	each('apps', apps, a => {
		if (!a.start && !ways.app.has(String(a.id))) {
			warn(`Прибор «${a.name}» закрыт, но ни один код его не открывает — и ни задание, ни правило, ни прочитанный файл не выдаёт.`, 'settings');
		}
	});

	const items = (list: unknown, owner: string, where: string) =>
		arr(list).forEach(it => {
			if ((it.type === 'image' || it.type === 'audio') && it.file && files && !files.has(String(it.file))) {
				err(`${owner}: нет файла media/app/${it.file}`, where);
			}
			if ((it.type === 'image' || it.type === 'audio') && !it.file) {
				warn(`${owner}: не выбран файл`, where);
			}
		});

	each('accounts', accounts, a => items(a.items, `Профиль «${a.name || '?'}»`, 'codes'));

	// Терминал-01 (К0, П25, П29, П30): мини-игры — как SG.problems приложения (окно «Мини-игры»).
	each('games', arr(game.games), raw => {
		const x = normGame(raw);
		const name = `Мини-игра «${x.name}»`;
		const pairs = arr(x.pairs).filter(p => p.ok && p.no);

		if (gameQr(x) && !x.qrList.length && !Object.keys(x.qrBy).length) {
			warn(`${name} (камера на QR): годится любой QR — лучше указать свои`, 'settings');
		}
		// Экспресс Т27 (П-171): «камеры вместе».
		if (x.kind === 'qrall' && Object.keys(x.qrBy).length && arr(x.partners).some(a => !x.qrBy[String(a)])) {
			warn(`${name}: свой QR указан не у всех участников`, 'settings');
		}
		if (gameCo(x) && !x.partners.length) {
			err(`${name} (вдвоём и больше): не отмечен ни один участник`, 'settings');
		}
		arr(x.forks).forEach((f, i) => {
			const fn = `${name}, развилка ${i + 1}`;

			if (arr(f.branches).length < 2) {
				warn(`${fn}: меньше двух исходов — выбора не будет`, 'settings');
			}
			arr(f.branches).forEach((b, j) => {
				if (!String(b.name).trim()) {
					err(`${fn}, исход ${j + 1}: нет названия (кнопки)`, 'settings');
				}
			});
			if (f.var && !shared.some(v => String(v.name).replace(/^\$/, '') === f.var)) {
				warn(`${fn}: переменной «${f.var}» нет в общих — выбор получит только терминал`, 'settings');
			}
			if (f.by === 'each' && !gameCo(x)) {
				warn(`${fn}: «каждый сам себе» действует только вдвоём и больше`, 'settings');
			}
		});
		// Экспресс Т27 (П-170; 06, 615): вопрос и четыре варианта.
		if (x.kind === 'quiz') {
			const asked = arr(x.pairs).filter(p => p.q && p.ok && p.no);

			if (!asked.length) {
				err(`${name}: нет ни одного вопроса с верным и неверным ответом`, 'settings');
			} else if (asked.length < x.stages) {
				warn(`${name}: этапов ${x.stages}, а вопросов ${asked.length} — вопросы будут повторяться`, 'settings');
			}
			arr(x.pairs).forEach((p, i) => {
				const answers = [p.ok, p.no, p.no2, p.no3].filter(Boolean).map(t => String(t).trim().toUpperCase());

				if (new Set(answers).size < answers.length) {
					err(`${name}, вопрос ${i + 1}: одинаковые ответы`, 'settings');
				} else if (p.q && answers.length < 4) {
					warn(`${name}, вопрос ${i + 1}: ответов ${answers.length}, а не четыре`, 'settings');
				}
			});
		}
		if (x.kind !== 'voice2') {
			if (x.kind === 'wires' && !x.partners.length) {
				warn(`${name} (провода): нет напарника — схема будет на том же экране`, 'settings');
			}
			return;
		}
		if (!pairs.length) {
			err(`${name}: нет ни одной пары вариантов`, 'settings');
		} else if (pairs.length < x.stages) {
			warn(`${name}: этапов ${x.stages}, а пар ${pairs.length} — пары будут повторяться`, 'settings');
		}
		arr(x.pairs).forEach((p, i) => {
			if ((p.ok || p.no) && !(p.ok && p.no)) {
				warn(`${name}, пара ${i + 1}: нужны оба варианта`, 'settings');
			}
			if (p.ok && p.no && voiceNorm(p.ok) === voiceNorm(p.no)) {
				err(`${name}, пара ${i + 1}: варианты одинаковые`, 'settings');
			}
			[p.ok, p.no].forEach(t => {
				if (t && !voiceNorm(t)) {
					warn(`${name}: вариант «${t}» нельзя сказать (нет слов)`, 'settings');
				}
			});
		});
		if (!x.stageSec && !x.totalSec && !x.buttonsAfter) {
			warn(`${name}: без времени и без кнопок — если телефон не расслышит, игра не кончится`, 'settings');
		}
	});

	// Терминал-03 (остаток К0-б, Т46-37 а): взлом и шкала «ловля волны» — как SG.problems приложения.
	if (hasModule(game, 'hack')) {
		const hk = normHack(game.hack);

		claim(hk.defendCode, 'защита от взлома', 'settings');
		if (!hk.shakes && !hk.defendCode) {
			warn('Взлом: жертва не может защититься (нет ни встряхиваний, ни кода)', 'settings');
		}
		if (normWave(game.wave).real === 0 && hk.mode === 'wave') {
			err('Взлом: на шкале нет настоящих каналов', 'settings');
		}
	}
	// Терминал-01 (К0, П25, П28): коды прослушки и виды перехвата — как SG.problems приложения.
	if (hasModule(game, 'spy')) {
		const own = moduleOwners(game, 'spy').who;
		const spykind = JSON.stringify([...codes, ...rules]).includes('"spykind"');

		each('accounts', accounts, a => {
			claim(a.spyCode, `код прослушки «${a.name || '?'}»`, 'codes');
			arr(a.spyCodes).forEach(xc => {
				const kinds = spyKindKeys.filter(k => xc[k]);

				claim(xc.code, `код прослушки «${a.name || '?'}» (${kinds.length ? kinds.join(', ') : 'ничего'})`, 'codes');
				if (String(xc.code ?? '').trim() && !kinds.length) {
					warn(`Шпионаж: у кода прослушки «${xc.code}» не отмечен ни один вид — подключиться можно, но ничего не будет`);
				}
			});
			if (own.includes(String(a.id)) && !spyKindKeys.some(k => spyKindsOf(a, game.spy)[k]) && !spykind) {
				warn(`Шпионаж: у «${a.name || '?'}» нет ни одного вида перехвата и нет действия «Вид перехвата» — слушать нечем`);
			}
		});

		// Терминал-03 (остаток К0-б, Т46-37 а): общие настройки шпионажа — как SG.problems приложения.
		const sp = normSpy(game.spy);

		claim(sp.checkCode, 'проверка линии (шпионаж)', 'settings');
		claim(sp.breakCode, 'прервать прослушку (шпионаж)', 'settings');
		if (sp.mode === 'code' && !accounts.some(a => String(a.spyCode ?? '').trim())) {
			warn('Шпионаж: режим «по коду», но ни у одного персонажа нет кода прослушки — слушать некого', 'settings');
		}
		if (!sp.breakCode && !sp.breakShakes) {
			warn('Шпионаж: жертва не может прервать прослушку (нет ни кода, ни встряхиваний)', 'settings');
		}
		if (!sp.checkCode && !sp.checkSettings) {
			warn('Шпионаж: жертве негде проверить линию (нет кода и строки в настройках)', 'settings');
		}
	}
	if (files && game.wave) {
		normWave(game.wave).music.forEach((m: string) => {
			if (!files.has(m)) {
				warn(`Шкала «ловля волны»: файла «${m}» нет в «Медиа».`, 'settings');
			}
		});
	}
	each('blocks', blocks, b => items(b.items, `Блок «${b.title || '?'}»`, blockPassage(String(b.id))));
	// Терминал-09 (К6-а): задания — как taskProblems приложения (П47).
	taskProblems(game, text => err(text, 'settings'), text => warn(text, 'settings'));
	// Терминал-11 (П-143, П-144): «конец дня», номера, особые задания и «Благодарность».
	const refWhere = (ref?: {block?: string}) => (ref?.block ? blockPassage(ref.block) : 'settings');

	// Экспресс Т16 (П53, П54): ход главы и награда на двоих — как problems приложения.
	each('chapters', chapters, (raw, i) => {
		const f = normFlow(raw, i, chapters.length);
		const nm = `Глава «${raw.name || i + 1}»`;

		if (f.limit > 0) {
			each('tasks', arr(game.tasks), t => (Number(t.chapter) || 1) === i + 1 && Number(t.openMin) > f.limit && err(`${nm}: «не позже» у задания «${t.title}» (${t.openMin} мин) — после предела главы (${f.limit} мин).`, 'tasks'));
			each('blocks', blocks, b => b.story && b.chapter !== 0 && (Number(b.chapter) || 1) === i + 1 && Number(b.openMin) > f.limit && err(`${nm}: «не позже» у файла «${b.title || '?'}» — после предела главы.`, 'blocks'));
		}
		if (f.inter.on && !f.pause) {
			warn(`${nm}: интерлюдия есть, а паузы после дня нет — начинать её придётся сразу после «день завершён».`, 'chapters');
		}
		if (f.inter.on && f.inter.autoMin > 0 && f.inter.autoMin < f.inter.btnMin) {
			warn(`${nm}, интерлюдия: сама кончается (${f.inter.autoMin} мин) раньше, чем появится кнопка (${f.inter.btnMin} мин).`, 'chapters');
		}
		if (f.inter.on && !f.inter.topics.length && !accounts.some(a => (f.inter.who[a.id] ?? []).length)) {
			warn(`${nm}, интерлюдия: нет ни одной темы для разговора.`, 'chapters');
		}
	});
	each('tasks', arr(game.tasks), t =>
		arr(t.actions).forEach(a => {
			if (!a.cmp) {
				return;
			}
			if (!arr(game.shared).some(v => v.name === a.cmpVar && v.personal)) {
				err(`Задание «${t.title}», награда: «у кого меньше / остальным» — нужна личная переменная${a.cmpVar ? ` («${a.cmpVar}» — не личная)` : ''}.`, 'tasks');
			} else if (t.mode === 'each') {
				warn(`Задание «${t.title}», награда: «у кого меньше / остальным» у задания «каждому своё» не действует — действие получит каждый.`, 'tasks');
			}
		})
	);
	// Экспресс Т18 (П55–П57): отсеки, ловушки, предметы.
	roomProblems(game, err, warn);
	// Экспресс Т19 (П58–П60): вещества, шкафчик, ящики, зависимости, фильтр, особые задания.
	needProblems(game, err, warn);
	// Экспресс Т22 (П64–П66): сцены.
	sceneProblems(game, err, warn);
	// Экспресс Т25 (П68–П70): планшеты, каскад, предмет на бейдж другого.
	lateProblems(game, err, warn, blockPassage);
	lightProblems(game, err, warn);
	[...needFiles(game), ...sceneFiles(game), ...lateFiles(game)].forEach(f => files && !files.has(f.file) && err(`${f.what}: нет файла ${f.file}`, 'settings'));
	dayProblems(game, (text, ref) => err(text, refWhere(ref)), (text, ref) => warn(text, refWhere(ref)));
	// П49 (как SG.problems): перекос влияния считают телефоны, только когда есть назначающий.
	each('rules', rules, r => {
		if (r.on === 'skew' && !game.taskBoss) {
			warn(`Правило «${r.name || '?'}» (перекос влияния): в «Задания» не выбран назначающий — влияние не считается, правило не сработает`, 'settings');
		}
		if (r.on === 'skew' && r.acc && !accounts.some(a => String(a.id) === String(r.acc))) {
			err(`Правило «${r.name || '?'}»: персонажа нет`, 'settings');
		}
	});
	return out;
}

/** Проблемы данных приложения в истории: имя пассажа, где поправить, и текст. */
/** Блоки из команд <<sg-net open "Блок 1, Блок 2" …>> всех экранов: по id или названию. */
function terminalOpens(passages: StoryPassage[], blocks: AppGame[]): Set<string> {
	const names = new Set(
		passages
			.filter(p => !p.tags.includes('app-settings') && !p.tags.includes('sg-codes'))
			.flatMap(p => [...p.text.matchAll(/<<sg-net\s+"?open"?\s+"((?:[^"\\]|\\.)*)"/g)])
			.flatMap(m => m[1].split(','))
			.map(x => x.trim().toLowerCase())
	);

	return new Set(blocks.filter(b => names.has(String(b.id).toLowerCase()) || names.has(String(b.title ?? '').trim().toLowerCase())).map(b => String(b.id)));
}

export function storyAppProblems(passages: StoryPassage[], appFiles?: string[], gameFiles?: string[]) {
	// Терминал-06: gameFiles — файлы папки игры; есть — звуки радио телефона без mp3 предупреждаются (П-128).
	const built = storyToGame(passages, [], gameFiles);
	const names = new Map(blockEntries(passages).map(b => [b.id, b.passage.name]));
	const settings = passages.find(p => p.tags.includes('app-settings'))?.name ?? 'Приложение';
	const codes = passages.find(p => p.tags.includes('sg-codes'))?.name ?? 'Коды';
	const files = appFiles ? new Set(appFiles.filter(f => f.startsWith('media/app/')).map(f => f.slice('media/app/'.length))) : undefined;
	const list = appProblems(built.game, files, id => names.get(id) ?? settings, terminalOpens(passages, arr(built.game.blocks))).map(p => ({
		level: p.level,
		text: p.text,
		...(p.ref ? {ref: p.ref} : {}),
		passage: p.where === 'codes' ? codes : p.where === 'settings' ? settings : p.where
	}));

	// Экспресс Т25: каскад — строки блока терминала и вкладки «Сцены» → «Каскад поломок» совпадают.
	passages.forEach(p => {
		if (/<<sg-cascade[\s>]/.test(p.text)) {
			cascadeMismatch(built.game, cascadeRowsOf(p.text)).forEach(text => list.push({level: 'warn' as const, text: `Каскад поломок: ${text}.`, passage: p.name}));
		}
	});

	// Экспресс Т27: письма, «цвета» и личное «после» — экраны терминала рядом с пакетом телефонов.
	lightScreens(built.game, passages).forEach(p => list.push({level: 'warn' as const, text: p.text, passage: p.passage || settings}));
	lateScreens(built.game, passages).forEach(p => list.push({level: 'warn' as const, text: p.text, passage: p.passage || settings}));

	const music = passages.find(p => p.tags.includes('sg-music'))?.name ?? 'Музыка';
	// Терминал-11 (06, 417, 927): «Благодарность» терминал показывает на строке событий.
	const strip = passages.find(p => p.tags.includes('sg-ticker') && /<<sg-ticker[\s>]/.test(p.text));

	if (normIdeo(built.game.ideo).thanks.on && (!strip || /<<sg-phones [^>]*\bnothanks\b/.test(strip.text))) {
		list.push({
			level: 'warn' as const,
			text: strip
				? '«Благодарность» включена, а на терминале её показ снят (окно «Строка событий» → «С телефонов»).'
				: '«Благодарность» включена, а строки событий на терминале нет (окно «Строка событий») — показать её негде.',
			passage: strip?.name ?? settings
		});
	}

	// Терминал-12 (Т85-18 б): строка событий видна только на главном экране — без сигнала появления не заметят.
	if (normIdeo(built.game.ideo).thanks.on && strip && !/<<sg-phones [^>]*\bnothanks\b/.test(strip.text) && !readTicker(strip.text, '').phones.signal) {
		list.push({
			level: 'warn' as const,
			text: '«Благодарность»: не выбран звук-сигнал появления (окно «Строка событий» → «С телефонов») — на других экранах её не заметят.',
			passage: strip.name
		});
	}

	return [
		...built.problems.map(text => ({level: 'error' as const, text, passage: settings})),
		...built.warnings.map(text => ({level: 'warn' as const, text, passage: music})),
		...built.airErrors.map(text => ({level: 'error' as const, text, passage: music})),
		...list
	];
}
