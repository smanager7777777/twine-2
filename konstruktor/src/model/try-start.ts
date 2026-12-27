// Конструктор СИГНАЛЫ (КН-07): «Попробовать» у задания, QR-кода и события — терминал и телефон сразу в том состоянии,
// где это работает: нужная глава, прежние задания выполнены, условия верны, на терминале — экран, который с этим связан.

import type {AppGame} from '../../../src/util/signaly/signaly-app';
import {badgeCode, baseTools} from '../../../src/util/signaly/signaly-app-model';
import {roomStart} from '../../../src/util/signaly/signaly-app-rooms';
import {ruleChapter, taskChapter} from './phone-phrases';
import {sendersOf, Way, waysToTask} from './phone-side';
import type {Story} from '../../../src/store/stories';
import {parseCond} from './cond';
import {announceChapter, announceEvents, exprChapter} from './event-chapter';
import {parseParts} from './parts';
import {deskScreens} from './home';
import {emptySetup, satisfy, Setup, setupFor} from './satisfy';
import {announceService, eventsOf, musicService, radioService, Service, tickerService, withoutTurn} from './services';
import {partOf, RecordKind, ServiceKind, Use, UseIndex, usesOf} from './uses';

export interface TryStart {
	/** Чей телефон открыть. */
	acc?: string;
	chapter: number;
	/** Задания, которые к этому моменту уже выполнены. */
	done: string[];
	/** Задание, которое сейчас на телефоне. */
	task?: {id: string; title: string};
	/** Отсеки, которые должны быть открыты: id → статус. */
	rooms: Record<string, string>;
	/** Чем продолжить: коды, слова, события. */
	ways: Way[];
	/** Заголовок над ними: «Как выполнить». */
	title: string;
	/** Как ещё, словами: осмотр, особое задание. */
	note?: string;
	/** Слова, на которые телефон отзывается сам (голосовой код). */
	say?: string;
	/** Событие, которое пробуют. */
	send?: string;
	/** КН-08: что проба делает сама, когда обе стороны на связи, — и ещё раз по кнопке. */
	act?: {id: string; kind: 'alarm' | 'dep' | 'file' | 'game' | 'glitch' | 'item' | 'notice' | 'psy' | 'res' | 'rule' | 'terminal'; label: string; /** КН-11: кого спрашивают в тесте — код его бейджа. */ of?: string; title: string; /** КН-09: что делает сам терминал. */ run?: string};
}

export interface StartTrial {
	screen: string;
	setup: Setup;
	start: TryStart;
	/** КН-09: терминал пробы — с другой копией истории (в строке — одно это сообщение). */
	terminal?: Story;
}

const list = (v: unknown): AppGame[] => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);
const ids = (v: unknown): string[] => (Array.isArray(v) ? v.map(String).filter(Boolean) : []);

/** Экран терминала, который с этим связан; своего нет — главный. Пульт мастера и события не подходят. */
function screenFor(uses: Use[], home: string, skip: string[] = []) {
	const found = uses.find(u => u.what === 'Экран' && u.place.kind === 'screen' && !/делает вид/.test(u.how) && !skip.includes(u.place.name));

	return found?.place.kind === 'screen' ? found.place.name : home;
}

/** Условие телефона «переменная — значение»: какое поставить, чтобы было верно. */
function meet(w: AppGame, setup: Setup, game: AppGame, acc: string) {
	const n = Number(w.value);
	const raw: string | number = w.value === '' || !isFinite(n) ? String(w.value ?? '') : n;
	const value = typeof raw === 'number' ? (w.op === '>' || w.op === '!=' ? raw + 1 : w.op === '<' ? raw - 1 : raw) : w.op === '!=' ? `${raw}?` : raw;

	if (!w.var) {
		return;
	}
	if (list(game.shared).some(v => v.name === w.var && v.personal)) {
		(setup.personal = setup.personal ?? []).push({acc: String(w.acc || acc), name: String(w.var), value: Number(value) || 0});
	} else {
		setup.vars[String(w.var)] = value;
	}
}

export function taskTrial(ix: UseIndex, id: string, home: string): StartTrial | undefined {
	const {game} = ix;
	const task = list(game.tasks).find(t => String(t.id) === id);

	if (!task) {
		return undefined;
	}

	// Всё, что должно быть сделано раньше, — и то, чего ждут они сами.
	const done = new Set<string>();
	const before = (t: AppGame) =>
		ids(t.after).forEach(x => {
			const other = x !== id && !done.has(x) && list(game.tasks).find(y => String(y.id) === x);

			if (other) {
				done.add(x);
				before(other);
			}
		});

	before(task);

	const setup = emptySetup();
	const uses = [...(task.doneEvent ? usesOf(ix, {kind: 'event', name: task.doneEvent}) : []), ...usesOf(ix, {id, kind: 'task'})];

	if (task.open === 'event' && task.openEvent) {
		setup.got[`event|${task.openEvent}|`] = 1;
	}
	return {
		// На терминале нужнее экран, который задание ждёт, чем плитка на главном.
		screen: screenFor(uses, home, deskScreens(ix.passages)),
		setup,
		start: {
			acc: ids(task.who)[0] ?? (list(game.accounts)[0]?.id as string | undefined),
			chapter: taskChapter(task),
			done: [...done],
			note: task.examApp
				? `На телефоне прибором «${list(game.apps).find(a => a.id === task.examApp)?.name ?? task.examApp}» сканируют бейджи: «Скан» внизу, бейджи — в списке кодов.`
				: task.perf
				? 'Ведёт само приложение: откройте задание на телефоне.'
				: undefined,
			rooms: {},
			task: {id, title: String(task.title || id)},
			title: 'Как выполнить',
			ways: waysToTask(game, id, 'done')
		}
	};
}

export function codeTrial(ix: UseIndex, id: string, home: string): StartTrial | undefined {
	const {game} = ix;
	const code = list(game.codes).find(c => String(c.id) === id);

	if (!code) {
		return undefined;
	}

	const variants = list(code.variants);
	const own = variants.find(v => ids(v.who).length);
	const acc = ids(code.who)[0] ?? (own ? ids(own.who)[0] : undefined) ?? (list(game.accounts)[0]?.id as string | undefined);
	const setup = emptySetup();
	const room = list(game.rooms).find(r => r.id === code.room);
	const title = String(code.note || (/^\s*черновик агента/i.test(code.comment ?? '') ? '' : code.comment) || code.qrName || code.label || code.code || code.voice || '');

	list(code.when).forEach(w => meet(w, setup, game, acc ?? ''));
	return {
		// Экран, который только упоминает код (каскад, находки), сам начал бы свою сцену — он не нужен.
		screen: screenFor(usesOf(ix, {code: String(code.code ?? ''), id, kind: 'code'}).filter(u => /показывает|взломе/.test(u.how)), home, deskScreens(ix.passages)),
		setup,
		start: {
			acc,
			chapter: Math.max(1, Number(code.chapter) || 1, ...(code.who?.length ? [] : own && Number(own.chapter) ? [Number(own.chapter)] : [])),
			done: [],
			rooms: room ? {[room.id]: String(code.roomSt || 'open')} : {},
			say: String(code.voice || '').trim() || undefined,
			title: 'Этот QR-код',
			ways: code.code ? [{app: String(code.app ?? ''), code: String(code.code), kind: 'code', title, who: ids(code.who)}] : []
		}
	};
}

/** Событие: терминал — там, где его ждут; прислать его можно так, как в игре, или сразу. */
export function eventStart(ix: UseIndex, name: string, home: string): StartTrial {
	const ways = sendersOf(ix.game, name);
	const chapters = list(ix.game.chapters).length || 1;
	const fromTask = list(ix.game.tasks).find(t => [t.doneEvent, t.openEvent].some(e => e && String(e).toLowerCase() === name.toLowerCase()));
	const uses = usesOf(ix, {kind: 'event', name});
	const guess = /глава (\d)/i.exec(uses.map(u => u.title).join(' '));

	return {
		screen: screenFor(uses.filter(u => !u.sends), home, deskScreens(ix.passages)),
		setup: emptySetup(),
		start: {
			acc: ways.flatMap(w => w.who)[0],
			chapter: Math.min(chapters, fromTask ? taskChapter(fromTask) : guess ? Number(guess[1]) : 1),
			done: [],
			rooms: {},
			note: ways.length ? undefined : 'С телефонов его не присылают: это делает терминал или само приложение.',
			send: name,
			title: 'Кто его присылает',
			ways
		}
	};
}

export type NamedTrial = StartTrial & {title: string};

/* ----- Файл, персонаж, предмет, отсек, правило, мини-игра (КН-08) ----- */

const codeName = (c: AppGame) => String(c.note || c.qrName || c.label || c.code || '');
const codeWay = (c: AppGame): Way => ({app: String(c.app ?? ''), code: String(c.code), kind: 'code', title: codeName(c), who: ids(c.who)});

export function recordTrial(ix: UseIndex, kind: RecordKind, id: string, home: string): NamedTrial | undefined {
	const {game} = ix;
	const person = (who: unknown) => ids(who)[0] ?? (list(game.accounts)[0]?.id as string | undefined);
	const by = (key: string) => list(game[key]).find(x => String(x.id) === id);
	const make = (title: string, start: Partial<TryStart>, screen = home): StartTrial & {title: string} => ({
		screen,
		setup: emptySetup(),
		start: {chapter: 1, done: [], rooms: {}, title: '', ways: [], ...start},
		title
	});
	const chapters = list(game.chapters).length || 1;
	const near = (n: unknown) => Math.min(chapters, Math.max(1, Number(n) || 1));

	switch (kind) {
		case 'dep': {
			const x = by('deps');

			return (
				x &&
				make(`зависимость «${x.name || id}»`, {
					acc: x.acc || person([]),
					act: {id, kind, label: 'Начать тягу', title: String(x.name || id)},
					chapter: near(x.fromCh),
					note: `Начинается сама. В пробе минута — две секунды.${ids(x.res).length ? ' Вещество уже есть: предметы, два штуки.' : ''}`,
					title: 'Эта зависимость'
				})
			);
		}
		case 'res': {
			const x = by('res');
			const own = list(game.deps).find(d => ids(d.res).includes(id));

			return (
				x &&
				make(`вещество «${x.name || id}»`, {
					acc: own?.acc || person([]),
					act: {id, kind, label: 'Достать', title: String(x.name || id)},
					chapter: 1,
					note: 'Открывается само. Принять — отсканировать свой бейдж.',
					title: 'Это вещество',
					ways: list(game.accounts).filter(a => a.id === (own?.acc || person([]))).map(a => ({code: badgeCode(a), kind: 'code' as const, title: 'свой бейдж', who: [String(a.id)]}))
				})
			);
		}
		case 'box': {
			const x = by('boxes');

			return x && make(`лоток «${x.name || id}»`, {chapter: 1, title: 'Этот лоток', ways: x.code ? [{code: String(x.code), kind: 'code', title: String(x.name || 'лоток'), who: []}] : []});
		}
		case 'psy': {
			const x = by('psy');
			const asked = list(game.accounts).find(a => a.id !== x?.by && (!ids(x?.who).length || ids(x?.who).includes(String(a.id))));

			return (
				x &&
				make(`тест «${x.title || id}»`, {
					acc: x.by || person([]),
					act: {id, kind, label: 'Начать тест', of: asked && badgeCode(asked), title: String(x.title || id)},
					chapter: near(x.ch),
					note: 'Бейдж уже отсканирован: это телефон ведущего. Второй телефон в пробе не открыть.',
					title: 'Этот тест'
				})
			);
		}
		case 'alarm':
		case 'glitch':
		case 'notice': {
			const x = by(kind === 'alarm' ? 'alarms' : kind === 'glitch' ? 'glitches' : 'notices');
			const name = String(x?.name || x?.title || id);
			const who = usesOf(ix, {id, kind}).filter(u => !/^(убирает|снимает)/.test(u.how));
			const code = who.map(u => u.place.kind === 'code' && list(game.codes).find(c => String(c.id) === (u.place as {id: string}).id)).find(Boolean);

			return (
				x &&
				make(`${kind === 'alarm' ? 'авария' : kind === 'glitch' ? 'сбой' : 'уведомление'} «${name}»`, {
					acc: person(ids(x.to).length ? x.to : x.who),
					act: {id, kind, label: kind === 'notice' ? 'Прислать' : 'Включить', title: name},
					chapter: near(x.chapter || (code && code.chapter)),
					note: kind === 'glitch' && x.fix && x.fix !== 'time' ? 'Приходит сам. Снять — так, как снимают в игре.' : 'Приходит само — как в игре.',
					title: kind === 'alarm' ? 'Эта авария' : kind === 'glitch' ? 'Этот сбой' : 'Это уведомление'
				})
			);
		}
		case 'file': {
			const b = by('blocks');

			return (
				b &&
				make(`файл «${b.title || id}»`, {
					acc: person(b.who),
					act: {id, kind, label: 'Открыть файл', title: String(b.title || id)},
					chapter: near(b.chapter),
					note: 'Открывается сам. Прочитанный второй раз — без вспышки и без «Прочтено».',
					title: 'Этот файл'
				})
			);
		}
		case 'game': {
			const g = by('games');
			const alone = ids(g?.partners).length;

			return (
				g &&
				make(`мини-игра «${g.name || g.title || id}»`, {
					acc: person(g.partners),
					act: {id, kind, label: 'Запустить игру', title: String(g.name || g.title || id)},
					chapter: near(/глава (\d)/i.exec(String(g.name ?? ''))?.[1] ?? gameChapter(game, id)),
					note: alone ? 'Игра не на одного: второй телефон в пробе не открыть, поэтому она начнётся, но до конца её не пройти.' : 'Запускается сама. Победа и провал делают то же, что в игре.',
					title: 'Эта мини-игра'
				})
			);
		}
		case 'item': {
			const base = baseTools.find(t => t.id === id);
			const a = base ? {id, name: base.name} : by('apps');

			return (
				a &&
				make(`предмет «${a.name || id}»`, {
					acc: person(a.who),
					act: {id, kind, label: 'Достать предмет', title: String(a.name || id)},
					chapter: near(a.chapter),
					title: 'Что им сканируют',
					ways: list(game.codes)
						.filter(c => String(c.app ?? '') === id && c.code && Number(c.chapter || 1) <= near(a.chapter))
						.map(codeWay)
				})
			);
		}
		case 'person': {
			const a = by('accounts');

			return (
				a &&
				make(`телефон: ${a.name || id}`, {
					acc: id,
					note: `Бейдж этого персонажа — ${badgeCode(a)}: его сканируют другие.`,
					title: 'QR-коды только для него',
					ways: list(game.codes)
						.filter(c => ids(c.who).length === 1 && ids(c.who)[0] === id && c.code)
						.sort((x, y) => Number(x.chapter || 1) - Number(y.chapter || 1))
						.map(codeWay)
				})
			);
		}
		case 'room': {
			const r = by('rooms');

			if (!r) {
				return undefined;
			}

			// Глава, в которой в отсек уже можно войти; такой нет — открыть для пробы.
			const inside = (n: number) => ['better', 'open', 'truth'].includes(roomStart(r, n));
			const at = Array.from({length: chapters}, (_, i) => i + 1).find(inside);
			const points = list(game.codes).filter(c => c.room === id && c.code);

			return make(`отсек «${r.name || id}»`, {
				acc: person([]),
				chapter: at ?? 1,
				note: at ? undefined : 'С начала глав он закрыт — для пробы открыт.',
				rooms: at ? {} : {[id]: 'open'},
				title: 'QR отсека и того, что внутри',
				ways: [...(r.code ? [{app: '', code: String(r.code), kind: 'code' as const, title: `Дверь: ${r.name || id}`, who: []}] : []), ...points.map(codeWay)]
			});
		}
		default: {
			const r = by('rules');

			if (!r) {
				return undefined;
			}

			const first = list(r.actions).flatMap(a => ids(a.to === 'self' || a.to === 'hit' || a.to === 'hands' ? [] : a.to))[0];
			const named = /глава (\d)/i.exec(String(r.name ?? ''))?.[1];
			// На терминале — экран, который ждёт того, что пришлёт правило.
			const sent = list(r.actions).filter(a => a.type === 'event' && a.name).flatMap(a => usesOf(ix, {kind: 'event', name: String(a.name)}).filter(u => !u.sends));

			return make(
				`правило «${r.name || id}»`,
				{
					acc: r.acc || (list(game.accounts).some(a => a.id === first) ? first : person(r.who)),
					act: {id, kind: 'rule', label: 'Сработать', title: String(r.name || id)},
					chapter: near(ruleChapter(r) || named),
					note: 'Срабатывает само, без своего условия: видно, что оно делает.',
					title: 'Это правило'
				},
				screenFor(sent, home, deskScreens(ix.passages))
			);
		}
	}
}

/** Глава мини-игры — самая ранняя из тех, где её запускают. */
function gameChapter(game: AppGame, id: string) {
	const inside = (x: unknown): boolean => (Array.isArray(x) ? x.some(inside) : !!x && typeof x === 'object' && (((x as AppGame).type === 'game' && String((x as AppGame).game) === id) || Object.values(x).some(inside)));

	return Math.min(3, ...list(game.codes).filter(inside).map(c => Number(c.chapter) || 1), ...list(game.rules).filter(inside).map(r => ruleChapter(r) || 1));
}

/* ----- Музыка, радио, объявление, сообщение строки событий (КН-09): звучит и видно сразу, на терминале ----- */

export function serviceTrial(ix: UseIndex, kind: ServiceKind, id: string, home: string, story: Story): NamedTrial | undefined {
	const {game} = ix;
	const chapters = list(game.chapters).length || 1;
	const near = (n: unknown) => Math.min(chapters, Math.max(1, Number(n) || 1));
	const first = list(game.accounts)[0]?.id as string | undefined;
	const read = <T>(service: Service<T>) => service.read(story.passages.find(p => p.tags.includes(service.tag))?.text ?? '');
	const ways = (events: string[]) => events.flatMap(e => sendersOf(game, e));
	const make = (title: string, start: Partial<TryStart>, more: Partial<StartTrial> = {}): NamedTrial => ({
		screen: home,
		setup: emptySetup(),
		title,
		...more,
		start: {acc: first, chapter: 1, done: [], rooms: {}, title: '', ways: [], ...start}
	});
	/** Экран, на котором стоит это радио, — сразу там, где оно видно. */
	const radioAt = (name: string): Partial<StartTrial> => {
		const place = usesOf(ix, {kind: 'radio', name}).find(u => u.place.kind === 'screen')?.place;
		const passage = place?.kind === 'screen' ? story.passages.find(p => p.name === place.name) : undefined;

		if (!passage || place?.kind !== 'screen') {
			// Ни на одном экране его нет — на своём.
			const alone = 'Проба радио';

			return {screen: alone, terminal: {...story, passages: [...story.passages, {...story.passages[0], id: 'kk-try-radio', name: alone, tags: [], text: `<<sg-radio ${JSON.stringify(name)}>>`}]}};
		}

		const path = partOf(passage.text, place.at);

		return {screen: passage.name, setup: path === undefined ? emptySetup() : setupFor(parseParts(passage.text), path, passage.text)};
	};

	switch (kind) {
		case 'announce': {
			const a = read(announceService).list.find(x => x.name === id);
			const from = a && ways(announceEvents(a));

			return (
				a &&
				make(`объявление «${id}»`, {
					acc: from!.flatMap(w => w.who)[0] ?? first,
					act: {id, kind: 'terminal', label: 'Объявить', run: `<<sg-say ${JSON.stringify(id)}>>`, title: id},
					chapter: near(announceChapter(ix, a)),
					note: 'Звучит само, не дожидаясь своего часа. Второй раз подряд короткое — уже без голоса, как в игре.',
					title: from!.length ? 'Кто его вызывает' : 'Это объявление',
					ways: from
				})
			);
		}
		case 'news': {
			const service = tickerService(story.passages.find(p => p.id === story.startPassage)?.name ?? '');
			const data = read(service);
			const n = data.news.find(x => x.name === id);

			if (!n) {
				return undefined;
			}

			const expr = withoutTurn(n.expr);
			const setup = expr.trim() ? satisfy(parseCond(expr), true, emptySetup()) : emptySetup();
			const from = ways(eventsOf(expr));

			return make(
				`строка «${id}»`,
				{
					acc: from.flatMap(w => w.who)[0] ?? first,
					chapter: near(setup.chapter ?? exprChapter(ix, expr)),
					note: 'В строке — только это сообщение: остальные в пробе молчат.',
					title: from.length ? 'После чего оно появляется' : 'Это сообщение',
					ways: from
				},
				{
					screen: data.line.screen || home,
					setup,
					terminal: {...story, passages: story.passages.map(p => (p.tags.includes(service.tag) ? {...p, text: service.write(p.text, {...data, news: [{...n, expr}], phones: {...data.phones, issueOn: false, roomsOn: false, waitOn: false}})} : p))}
				}
			);
		}
		case 'radio':
			return make(`радио «${id}»`, {note: 'Крутите ручки, как игроки: каталог, шкала, громкость.', title: 'Это радио'}, radioAt(id));
		default: {
			const {folders} = read(musicService);
			const own = folders.find(f => f.name === id);
			const folder = own ?? folders.find(f => id.startsWith(`${f.name}/`) && f.tracks.some(t => `${f.name}/${t.name}` === id));
			const track = own ? undefined : folder?.tracks.find(t => `${folder.name}/${t.name}` === id);

			if (!folder) {
				return undefined;
			}

			const views = read(radioService).filter(v => v.type !== 'broken');
			const view = folder.section === 'jam' ? views.find(v => v.name === folder.name) : folder.section === 'ambient' ? undefined : views[0];
			const at: Partial<StartTrial> = view ? radioAt(view.name) : {};
			const expr = track?.when ?? folder.tracks[0]?.when ?? '';
			const setup = expr.trim() ? satisfy(parseCond(expr), true, at.setup ?? emptySetup()) : at.setup ?? emptySetup();
			const plays = folder.section === 'ambient' || folder.section === 'radio';

			return make(
				track ? `трек «${track.name}»` : `папка «${folder.name}»`,
				{
					act: plays ? {id, kind: 'terminal', label: 'Включить', run: track ? `<<sg-mus play track ${JSON.stringify(id)}>>` : `<<sg-mus play folder ${JSON.stringify(folder.name)}>>`, title: track?.name ?? folder.name} : undefined,
					chapter: near(setup.chapter ?? exprChapter(ix, expr)),
					note: plays ? 'Включается само.' : 'Ловится шкалой: крутите ручку настройки на радио.',
					title: track ? 'Этот трек' : 'Эта папка'
				},
				{...at, setup}
			);
		}
	}
}
