// Конструктор СИГНАЛЫ: «Попробовать» — настоящий терминал и настоящий телефон игрока рядом (КН-06).
// Терминал — игра с выбранного экрана, телефон — приложение signaly-app с пакетом из этой же истории; между ними — центр
// сети с телефона мастера, но внутри программы (try-net.ts). Ничего из пробы в файл истории и в сеть игры не попадает.

import * as React from 'react';
import {loadAppLogic} from '../../src/dialogs/signaly-busy/signaly-app-logic';
import {Story} from '../../src/store/stories';
import {formatWithNameAndVersion, loadFormatProperties, useStoryFormatsContext} from '../../src/store/story-formats';
import {publishStoryWithFormat} from '../../src/util/publish';
import type {AppGame} from '../../src/util/signaly/signaly-app';
import {qrList} from '../../src/util/signaly/signaly-app-qr';
import type {AppLogic} from '../../src/util/signaly/signaly-app-run';
import {codesTag, readCodes} from '../../src/util/signaly/signaly-codes';
import {parseAction} from '../../src/util/signaly/signaly-actions';
import {findEvent, parseEventArgs} from '../../src/util/signaly/signaly-events';
import {bridge} from './bridge';
import {useDict} from './dict';
import {screenHeight, screenWidth} from './live-screen';
import {parseCond} from './model/cond';
import {actionPhrase} from './model/names';
import {chapterNumber, phoneSide, sendersOf, Way} from './model/phone-side';
import {eventSetups, Setup} from './model/satisfy';
import {TryStart} from './model/try-start';
import {isEvent} from './model/story-file';
import {startName, tryStory} from './model/try-story';
import {goodName, terminalHears, wireNames} from './model/wire';
import {closePhone, headScript, preparePhone, Side, TryCamera, TryNet, TryRow, tryUrl} from './try-net';
import {tryPack} from './try-pack';

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Размер экрана телефона, точек. */
export const phoneWidth = 360;
export const phoneHeight = 740;

export interface Trial {
	/** Глава слева, из которой экран: «Глава 2». */
	chapter?: string;
	/** Пробуют событие: его имя и что для него должно случиться. */
	event?: {name: string; setup: Setup};
	/** Чья это проба: «Замок по порядку» или пусто — весь экран. */
	part: string;
	screen: string;
	setup: Setup;
	/** КН-09: копия истории только для терминала. */
	terminal?: Story;
	/** КН-11: пробуют главу — она начинается сразу, как с пульта мастера. */
	fresh?: boolean;
	/** КН-07: пробуют задание, QR-код или событие телефонов. */
	start?: TryStart;
	story: Story;
	/** Запись детали (или всего экрана): по ней выбирается телефон. */
	text: string;
}

export interface Loaded {
	data: Uint8Array;
	/** Пакет с умолчаниями — как его видит телефон. */
	game: AppGame;
	logic: AppLogic;
	missing: string[];
	player: string;
}

let packCache: {folder?: string; loaded: Promise<Loaded>; story: Story} | undefined;

/** Собранное для этой истории — до следующей правки. */
export function load(story: Story, folder?: string) {
	if (packCache?.story !== story || packCache.folder !== folder) {
		const make = async (): Promise<Loaded> => {
			const [logic, player, pack] = await Promise.all([loadAppLogic(), bridge().player(), tryPack(story, folder)]);

			return {data: pack.data, game: logic.normalize(JSON.parse(JSON.stringify(pack.game))), logic, missing: pack.missing, player};
		};

		packCache = {folder, loaded: make(), story};
		packCache.loaded.catch(() => (packCache = undefined));
	}
	return packCache!.loaded;
}

/** Кто был на телефоне в прошлой пробе. */
let lastWho = '';
let slots = 0;

const sideNames: Record<Side, string> = {center: 'Правила', phone: 'Телефон', terminal: 'Терминал', you: 'Вы'};
const wayNames: Record<Way['kind'], string> = {code: 'QR-код', file: 'прочитать файл', game: 'мини-игра', psy: 'психотест', rule: 'правило', task: 'задание', trip: 'экспедиция'};

export const TryPanel: React.FC<Trial & {baseUrl?: string; folder?: string; onClose: () => void; onHelp?: () => void}> = props => {
	const {baseUrl, chapter: chapterName, event, folder, onClose, onHelp, part, screen, setup, start, story, terminal: ownStory, text} = props;
	const dict = useDict();
	const {dispatch, formats} = useStoryFormatsContext();
	const terminal = React.useRef<HTMLIFrameElement>(null);
	const phone = React.useRef<HTMLIFrameElement>(null);
	const holder = React.useRef<HTMLDivElement>(null);
	const phoneHolder = React.useRef<HTMLDivElement>(null);
	const [scale, setScale] = React.useState(0.5);
	const [phoneScale, setPhoneScale] = React.useState(0.8);
	const [loaded, setLoaded] = React.useState<Loaded>();
	const [error, setError] = React.useState('');
	const [chapter, setChapter] = React.useState<number>();
	const [who, setWho] = React.useState<string>();
	const [run, setRun] = React.useState({fresh: !!props.fresh, n: 0});
	const [session, setSession] = React.useState<{camera: TryCamera; html: string; net: TryNet}>();
	const [phoneHtml, setPhoneHtml] = React.useState('');
	const [log, setLog] = React.useState<TryRow[]>([]);
	const [links, setLinks] = React.useState({phone: '', terminal: false});
	const [now, setNow] = React.useState('');
	const [qr, setQr] = React.useState('');
	const [code, setCode] = React.useState('');
	const [name, setName] = React.useState('');
	const [sound, setSound] = React.useState(true);
	/** Что сделать, когда телефон этого персонажа выйдет на связь. */
	const later = React.useRef<{acc: string; run: () => void}>();
	const fired = React.useRef<TryNet>();

	/* ----- Что нужно для пробы ----- */

	React.useEffect(() => {
		let cancelled = false;

		load(story, folder).then(
			next => !cancelled && setLoaded(next),
			e => !cancelled && setError(`Проба не собралась: ${(e as Error).message}`)
		);
		return () => {
			cancelled = true;
		};
	}, [folder, story]);

	const game = loaded?.game;
	const accounts: AppGame[] = React.useMemo(() => (game?.accounts ?? []).filter((a: AppGame) => a.id), [game]);
	const chapters: AppGame[] = game?.chapters ?? [];
	const names = React.useMemo(() => game && wireNames(game, dict), [dict, game]);
	const need = React.useMemo(() => game && phoneSide(text, event?.setup ?? setup, game), [event, game, setup, text]);
	const waits = React.useMemo(() => (game && need ? need.waits.map(w => ({name: w, ways: sendersOf(game, w)})) : []), [game, need]);
	const screens = React.useMemo(() => story.passages.filter(p => !/^(app-|sg-(?!event|stay|solo))/.test(p.tags.join(' ')) && p.name !== 'StoryInit').map(p => p.text), [story]);
	const codes = React.useMemo(
		() => (game && names ? qrList(game, readCodes(story.passages.find(p => p.tags.includes(codesTag))?.text ?? '')).map(c => ({...c, label: goodName(c.label) || names.code(c.code)})) : []),
		[game, names, story]
	);

	React.useEffect(() => {
		if (!game) {
			return;
		}
		setChapter(old => old ?? start?.chapter ?? (event?.setup ?? setup).chapter ?? chapterNumber(chapterName, Math.max(1, chapters.length)));
		setWho(old => old ?? start?.acc ?? need?.acc ?? (accounts.some(a => a.id === lastWho) ? lastWho : String(accounts[0]?.id ?? '')));
	}, [game]); // eslint-disable-line

	React.useEffect(() => {
		bridge().mute(!sound);
		return () => bridge().mute(false);
	}, [sound]);

	/* ----- Терминал и сеть ----- */

	const onRow = React.useCallback(
		(row: TryRow) =>
			setLog(rows => {
				const [top] = rows;

				// Одно и то же нескольким подряд («авария» каждому) — одной строкой.
				return top && top.from === row.from && top.text === row.text && top.at === row.at
					? [{...top, whom: top.whom.split(', ').includes(row.whom) ? top.whom : `${top.whom}, ${row.whom}`}, ...rows.slice(1)]
					: [row, ...rows].slice(0, 200);
			}),
		[]
	);

	React.useEffect(() => {
		if (!loaded || !names || chapter === undefined) {
			return;
		}

		let cancelled = false;
		let made: TryNet | undefined;
		let camera: TryCamera | undefined;

		setLog([]);
		setLinks({phone: '', terminal: false});
		setNow('');
		(async () => {
			try {
				const properties = await loadFormatProperties(formatWithNameAndVersion(formats, story.storyFormat, story.storyFormatVersion))(dispatch);

				if (cancelled) {
					return;
				}

				const net: TryNet = new TryNet(loaded.game, loaded.logic, {chapter: run.fresh ? chapter - 1 : chapter, done: chapter, setup, start: run.fresh ? undefined : start}, names, onRow, () =>
					setLinks({phone: net.phoneOn, terminal: net.terminalOn})
				);

				made = net;
				camera = new TryCamera(() => terminalCode(terminal.current));

				const copy = tryStory(ownStory ?? story, {event: event?.name, net: {state: net.center.state(), url: tryUrl}, screen, setup});
				const page = publishStoryWithFormat(copy, properties!.source, {name: 'Конструктор СИГНАЛЫ', version: ''}, {startId: 'kk-try'});
				const base = baseUrl ? `<base href="${baseUrl.replace(/"/g, '&quot;')}">` : '';

				setSession({camera, html: page.replace(/<head[^>]*>/i, m => `${m}${base}${headScript(net.page('terminal'))}`), net});
			} catch (e) {
				setError(`Проба не собралась: ${(e as Error).message}`);
			}
		})();
		return () => {
			cancelled = true;
			made?.stop();
			camera?.close();
			setSession(undefined);
			setPhoneHtml('');
		};
	}, [baseUrl, chapter, event, loaded, names, run, screen, setup, start, story]); // eslint-disable-line

	/* ----- Телефон ----- */

	React.useEffect(() => {
		if (!session || !loaded || !who) {
			return;
		}

		let cancelled = false;
		const slot = `kk${++slots}`;

		lastWho = who === 'master' ? lastWho : who;
		session.camera.close();
		setPhoneHtml('');
		(async () => {
			try {
				await preparePhone(slot, loaded.data, who, session.net);
				if (!cancelled) {
					setPhoneHtml(loaded.player.replace('<head>', m => `${m}${headScript(session.net.page('phone', session.camera.open), slot)}`));
				}
			} catch (e) {
				setError(`Телефон не открылся: ${(e as Error).message}`);
			}
		})();
		return () => {
			cancelled = true;
			closePhone(slot);
		};
	}, [loaded, session, who]);

	const player = () => (phone.current?.contentWindow as any)?.sgPlayer;

	React.useEffect(() => {
		if (!session || !links.phone) {
			return;
		}
		if (links.phone === 'master') {
			player()?.P?.console?.();
		} else if (start?.task) {
			// Задание видно сразу: вкладка заданий.
			setTimeout(() => player()?.P?.setTab?.('tasks'), 900);
		}
		if (later.current && later.current.acc === links.phone) {
			const {run: act} = later.current;

			later.current = undefined;
			setTimeout(act, 700);
		}
	}, [links, session]);

	/** Две дозы вещества — тому, чей телефон открыт. */
	const stock = (id: string) => {
		const name = game?.res?.find((r: AppGame) => r.id === id)?.var;

		name && session?.net.set(`var:${String(name).replace(/^\$/, '')}@${who}`, 2);
	};

	/** Окна, которые телефон показал сам («НОВОЕ ЗАДАНИЕ»), — закрыть: пробуемое ждало бы за ними. Вопросы игроку не трогаем. */
	const clearPhone = async () => {
		for (let i = 0; i < 6; i++) {
			const buttons = [...(phone.current?.contentDocument?.querySelectorAll('#dlg.on .dlg-btns .btn') ?? [])] as HTMLElement[];
			const last = buttons[buttons.length - 1];

			if (!last || !/^(ЗАКРЫТЬ|ПОНЯТНО)$/i.test(last.textContent!.trim())) {
				return;
			}
			last.click();
			// Кнопка окна срабатывает через 30 мс, следующее окно — следом.
			await new Promise(done => setTimeout(done, 150));
		}
	};

	/** КН-08: открыть файл, запустить игру, достать предмет, сработать правилу. */
	const act = async () => {
		const a = start?.act;
		const p = player();

		if (!a || !session) {
			return;
		}
		if (a.kind === 'rule') {
			session.net.fireRule();
			return;
		}
		if (a.kind === 'terminal') {
			session.net.row('terminal', {text: `«${a.title}»`, whom: 'у себя'});
			(terminal.current?.contentWindow as any)?.SugarCube?.Wikifier?.wikifyEval(a.run);
			return;
		}
		if (!p?.P || who === 'master') {
			return;
		}
		await clearPhone();
		if (a.kind === 'alarm' || a.kind === 'glitch' || a.kind === 'notice') {
			p.P.doActions([a.kind === 'alarm' ? {alarm: a.id, on: true, type: 'alarm'} : a.kind === 'glitch' ? {glitch: a.id, to: 'self', type: 'glitch'} : {notice: a.id, to: 'self', type: 'notify'}]);
			return;
		}
		if (a.kind === 'dep') {
			// Минута тяги — две секунды: иначе первого напоминания ждать четверть часа.
			(phone.current!.contentWindow as any).SG_DEP_MIN = 2;
			(p.game().deps.find((d: AppGame) => d.id === a.id)?.res ?? []).forEach((r: string) => stock(r));
			session.net.row('phone', {text: `началась зависимость «${a.title}»`, whom: 'у себя'});
			p.P.doActions([{dep: a.id, op: 'start', to: 'self', type: 'dep'}]);
			return;
		}
		if (a.kind === 'psy') {
			session.net.row('phone', {text: `начат тест «${a.title}»`, whom: 'у себя'});
			p.P.psyScan(a.id, a.of ?? '');
			return;
		}
		if (a.kind === 'res') {
			stock(a.id);
			session.net.row('phone', {text: `в руках «${a.title}»`, whom: 'у себя'});
			setTimeout(() => p.P.resOpen(a.id), 400);
			return;
		}
		session.net.row('phone', {text: `${a.kind === 'file' ? 'открыт файл' : a.kind === 'game' ? 'запущена мини-игра' : 'в руках предмет'} «${a.title}»`, whom: 'у себя'});
		if (a.kind === 'file') {
			const file = p.game().blocks.find((b: AppGame) => b.id === a.id);

			file && p.P.openBlock(file);
		} else if (a.kind === 'game') {
			p.P.doActions([{game: a.id, to: 'self', type: 'game'}]);
		} else {
			const item = p.game().apps.find((x: AppGame) => x.id === a.id);

			if (item) {
				p.P.openApp(item);
			} else {
				p.P.useTool(a.id);
			}
		}
	};

	/* ----- Обе стороны на связи: глава начинается, событие случается ----- */

	const ready = links.terminal && !!now && (!!links.phone || !accounts.length);

	React.useEffect(() => {
		if (!ready || !session || fired.current === session.net || (!event && !run.fresh && !start?.act)) {
			return;
		}

		const {net} = session;
		const timer = setTimeout(() => {
			fired.current = net;
			if (run.fresh) {
				net.startChapter(chapter!);
			}
			if (start?.act && !run.fresh) {
				act();
			}
			if (event) {
				const vars = (terminal.current?.contentWindow as any)?.SugarCube?.State?.variables;
				const shared = new Set((net.game.shared ?? []).map((v: AppGame) => v.name));

				Object.entries(event.setup.vars).forEach(([key, value]) => (shared.has(key) ? net.set(`var:${key}`, value) : vars && (vars[key] = value)));
				if (event.setup.trip) {
					net.trip(event.setup.trip);
				}
				Object.keys(event.setup.got).forEach(key => {
					const [kind, what, num] = key.split('|');

					if (kind === 'event' && event.setup.got[key] > 0) {
						net.event(what, num);
					}
				});
			}
		}, 1200);

		return () => clearTimeout(timer);
	}, [chapter, event, ready, run, session]);

	/* ----- Терминал: запуск, что открыто, свои действия ----- */

	const attach = () => {
		const frame = terminal.current;
		const win = frame?.contentWindow as any;
		const net = session?.net;
		let dialog = '';
		let open = '';
		const wait = () => {
			if (!win || !net || win !== terminal.current?.contentWindow || !win.document?.documentElement?.isConnected) {
				return;
			}

			// То, что терминал делает сам у себя и по сети не видно.
			for (const macroName of ['sg-got', 'sg-mark', 'sg-say']) {
				const macro = win.SugarCube?.Macro?.get?.(macroName);

				if (!macro || macro.kkLog) {
					continue;
				}

				const handler = macro.handler;

				macro.kkLog = true;
				macro.handler = function (...args: unknown[]) {
					const phrase = actionPhrase(parseAction(`<<${macroName} ${this.args.raw}>>`), dict);

					net.row('terminal', {text: phrase.what, whom: 'у себя'});
					return handler.apply(this, args);
				};
			}
			win.document.getElementById('sg-start')?.click();

			const title = win.SugarCube?.State?.passage;

			if (title && title !== startName && title !== open) {
				if (open) {
					net.row('terminal', {text: story.passages.some(p => p.name === title && isEvent(p)) ? `случилось событие «${title}»` : `открыт экран «${title}»`, whom: 'у себя'});
				}
				open = title;
				setNow(title);
			}

			// Окно поверх экрана (<<sg-open>>, объявление): открытого экрана оно не меняет.
			const box = win.document.querySelector('#ui-dialog.open') ? String(win.document.getElementById('ui-dialog-title')?.textContent || 'без заголовка') : '';

			if (box && box !== dialog) {
				net.row('terminal', {text: `открыто окно «${box}»`, whom: 'у себя'});
			}
			dialog = box;
			setQr(terminalCode(terminal.current));
			setTimeout(wait, title ? 300 : 50);
		};

		wait();
	};

	/* ----- Размеры, клавиши ----- */

	React.useEffect(() => {
		const el = holder.current!;
		const side = phoneHolder.current!;
		const observer = new ResizeObserver(() => {
			setScale(Math.max(0.1, Math.min(el.clientWidth / screenWidth, el.clientHeight / screenHeight)));
			setPhoneScale(Math.max(0.3, Math.min(side.clientWidth / phoneWidth, side.clientHeight / phoneHeight, 1.15)));
		});

		observer.observe(el);
		observer.observe(side);
		return () => observer.disconnect();
	}, []);

	React.useEffect(() => {
		const close = (e: KeyboardEvent) => e.key === 'Escape' && onClose();

		window.addEventListener('keydown', close);
		return () => window.removeEventListener('keydown', close);
	}, [onClose]);

	/* ----- Что можно сделать на телефоне отсюда ----- */

	/** Телефон этого персонажа; сейчас другой — сначала сменить. */
	const as = (acc: string | undefined, act: () => void) => {
		if (!acc || acc === who) {
			return act();
		}
		later.current = {acc, run: act};
		setWho(acc);
	};
	const scan = (value: string, app = '') => {
		const typed = value.trim();
		// В поле — код или подпись из списка.
		const found = codes.find(c => c.code === typed || `${c.label} — ${c.code}` === typed || c.label === typed)?.code ?? typed;

		if (!found || !player()) {
			return;
		}
		session?.net.row('phone', {text: `отсканирован QR «${names?.code(found)}»`, whom: 'у себя'});
		if (phone.current?.contentDocument?.querySelector('.scanning')) {
			// Сканер на телефоне открыт (обычный или прибор): код — перед камерой, прочтёт сам.
			session?.camera.show(found);
		} else if (app) {
			player().enter(found, 'scan', app);
		} else {
			player().found(found);
		}
	};
	/** Сказать телефону вслух: на ноутбуке он не слушает (распознавание — в самом телефоне), слова отдаются ему готовыми. */
	const say = (value: string) => {
		if (value.trim() && player()?.P?.voiceHeard) {
			session?.net.row('phone', {text: `услышал: «${value.trim()}»`, whom: 'у себя'});
			player().P.voiceHeard(value.trim(), false);
		}
	};
	const send = (value: string) => {
		if (!value.trim()) {
			return;
		}
		if (links.phone && links.phone !== 'master' && player()?.P?.doActions) {
			player().P.doActions([{name: value.trim(), type: 'event'}]);
		} else {
			session?.net.event(value.trim());
		}
	};
	/** Чем это вызывают: код — кнопкой, остальное — словами. */
	const wayRow = (way: Way, i: number) => {
		const mine = !way.who.length || (who !== undefined && way.who.includes(who));

		return way.kind === 'code' ? (
			<button className="kk-link" key={i} onClick={() => as(mine ? undefined : way.who[0], () => scan(way.code!, way.app))} type="button">
				Отсканировать «{start && way.title ? way.title : names?.code(way.code) || way.title}»{mine ? '' : ` — ${accName(way.who[0])}`}
			</button>
		) : (
			<span className="kk-where" key={i}>
				{wayNames[way.kind]} «{way.title}»{way.who.length ? ` — ${way.who.map(accName).join(', ')}` : ''}
			</span>
		);
	};
	const accName = (id: string) => String(accounts.find(a => a.id === id)?.name ?? id);
	const caption = terminal.current?.contentDocument?.querySelector('.sg-qr-show .sg-qr-name')?.textContent;
	const hears = (row: TryRow) => {
		const m = row.from !== 'terminal' && /^событие «([^»]+)»/.exec(row.text);

		return !m || !/терминал/.test(row.whom) || terminalHears(screens, m[1]);
	};

	return (
		<div aria-label="Попробовать" aria-modal="true" className="kk-try" role="dialog">
			<div className="kk-dialog-head">
				<h2>Проба: {start ? part : event ? `событие «${event.name}»` : part ? `${part} — «${screen}»` : `«${screen}»`}</h2>
				{now && now !== screen && <span className="kk-where">сейчас открыт «{now}»</span>}
				<button className="kk-button" onClick={() => setRun({fresh: !!props.fresh, n: run.n + 1})} type="button">
					Сначала
				</button>
				<button
					className="kk-button"
					disabled={!chapter}
					onClick={() => setRun({fresh: true, n: run.n + 1})}
					title="Как с пульта мастера: тревога, первые задания — всё, что бывает в начале главы"
					type="button"
				>
					Начать главу с начала
				</button>
				<label className="kk-check">
					<input checked={sound} onChange={e => setSound(e.target.checked)} type="checkbox" /> со звуком
				</label>
				{onHelp && (
					<button aria-label="Справка о пробе" className="kk-button" onClick={onHelp} title="Справка о пробе" type="button">
						?
					</button>
				)}
				<button className="kk-button kk-main" onClick={onClose} type="button">
					Вернуться к правке
				</button>
			</div>
			<div className="kk-try-body">
				<div className="kk-try-left">
					<div className="kk-live" ref={holder}>
						<div className="kk-live-screen" style={{height: screenHeight * scale, width: screenWidth * scale}}>
							{session && (
								<iframe
									allow="autoplay *; camera *; microphone *; display-capture *"
									key={session.html.length + run.n * 1e9}
									onLoad={attach}
									ref={terminal}
									srcDoc={session.html}
									style={{height: screenHeight, transform: `scale(${scale})`, width: screenWidth}}
									title="Проба терминала"
								/>
							)}
							{(error || !session) && <div className="kk-live-wait">{error || 'Собираю терминал и телефон…'}</div>}
						</div>
					</div>
					<div className="kk-try-below">
						<section aria-label="Ждёт с телефона" className="kk-try-waits">
							{start && (
								<div className="kk-wait kk-start" data-task={start.task?.id}>
									<h3>{start.title}</h3>
									{start.ways.slice(0, 8).map(wayRow)}
									{start.say && (
										<button className="kk-link" onClick={() => say(start.say!)} type="button">
											Сказать «{start.say}»
										</button>
									)}
									{start.note && <span className="kk-where">{start.note}</span>}
									{start.act && (
										<button className="kk-button" onClick={act} type="button">
											{start.act.label} ещё раз
										</button>
									)}
									{!start.ways.length && !start.say && !start.note && !start.act && <span className="kk-where">Пока ничем: ни код, ни игра, ни правило этого не делают.</span>}
									{start.task && (
										<button
											className="kk-button"
											onClick={() => session?.net.finishTask(start.task!.id, false, who === 'master' ? '' : who)}
											title="Как с пульта мастера: награда выдаётся"
											type="button"
										>
											Отметить выполненным
										</button>
									)}
									{start.send && (
										<button className="kk-button" onClick={() => send(start.send!)} title="Как будто это уже сделано на телефоне" type="button">
											Прислать сразу
										</button>
									)}
								</div>
							)}
							<h3>{waits.length ? 'Ждёт с телефона' : 'Прислать с телефона'}</h3>
							{waits.slice(0, 12).map(w => (
								<div className="kk-wait" key={w.name}>
									<b title={w.name}>{goodName(dict.events[w.name]) || w.name}</b>
									<button className="kk-button" onClick={() => send(w.name)} title="Как будто это уже сделано на телефоне" type="button">
										Прислать
									</button>
									{w.ways.slice(0, 3).map(wayRow)}
								</div>
							))}
							<div className="kk-row">
								<input
									aria-label="Событие с телефона"
									className="kk-input"
									list="kk-try-events"
									onChange={e => setName(e.target.value)}
									onKeyDown={e => e.key === 'Enter' && send(name)}
									placeholder={waits.length ? 'другое событие' : 'событие'}
									value={name}
								/>
								<datalist id="kk-try-events">
									{Object.entries(dict.events).map(([v, label]) => (
										<option key={v} label={label} value={v} />
									))}
								</datalist>
								<button className="kk-button" onClick={() => send(name)} type="button">
									Прислать
								</button>
							</div>
							{setup.unknown.length > 0 && <p className="kk-notice">Не удалось подготовить: {setup.unknown.join('; ')}. Деталь может быть не видна.</p>}
						</section>
						<section aria-label="Журнал" className="kk-try-log">
							<h3>Что произошло</h3>
							{log.length === 0 && <p className="kk-empty">Пока ничего. Нажимайте на терминале и на телефоне — здесь видно, что одна сторона прислала другой.</p>}
							<ol className="kk-log">
								{log.map(row => (
									<li className={`kk-from-${row.from}`} key={row.id}>
										<time>{row.at}</time> <b>{sideNames[row.from]}</b> <span>→ {row.whom}:</span> {row.text}
										{!hears(row) && <span> — терминал его не ждёт</span>}
									</li>
								))}
							</ol>
						</section>
					</div>
				</div>
				<div className="kk-try-right">
					<div className="kk-try-who">
						<label>
							Телефон
							<select aria-label="Чей телефон" className="kk-input" onChange={e => setWho(e.target.value)} value={who ?? ''}>
								{accounts.map(a => (
									<option key={a.id} value={a.id}>
										{[a.num, a.name].filter(Boolean).join(' · ')}
									</option>
								))}
								<option value="master">Пульт мастера</option>
							</select>
						</label>
						<label>
							Глава
							<select aria-label="Глава пробы" className="kk-input" onChange={e => setChapter(Number(e.target.value))} value={chapter ?? 1}>
								<option value={0}>До начала игры</option>
								{chapters.map((c, i) => (
									<option key={i} value={i + 1}>
										{/^глава/i.test(c.name ?? '') ? c.name : `${i + 1}. ${c.name ?? ''}`}
									</option>
								))}
							</select>
						</label>
					</div>
					<div className="kk-phone" ref={phoneHolder}>
						{game && !accounts.length ? (
							<p className="kk-empty">В этой истории нет персонажей — телефон открыть не за кого. Они — вверху, «Персонажи».</p>
						) : (
							<div className="kk-phone-screen" style={{height: phoneHeight * phoneScale, width: phoneWidth * phoneScale}}>
								{phoneHtml && (
									<iframe
										allow="autoplay *; camera *; microphone *"
										key={phoneHtml.length + slots * 1e8}
										ref={phone}
										srcDoc={phoneHtml}
										style={{height: phoneHeight, transform: `scale(${phoneScale})`, width: phoneWidth}}
										title="Проба телефона"
									/>
								)}
							</div>
						)}
					</div>
					<div className="kk-try-scan">
						<button className="kk-button kk-main" disabled={!qr} onClick={() => scan(qr)} type="button">
							{qr ? `Отсканировать с терминала: ${caption || names?.code(qr) || qr}` : 'На терминале сейчас нет QR-кода'}
						</button>
						<div className="kk-row">
							<input
								aria-label="QR-код или слова для телефона"
								className="kk-input"
								list="kk-try-codes"
								onChange={e => setCode(e.target.value)}
								onKeyDown={e => e.key === 'Enter' && scan(code)}
								placeholder="QR-код или слова вслух"
								value={code}
							/>
							<datalist id="kk-try-codes">
								{codes.map(c => (
									<option key={c.key} value={`${c.label} — ${c.code}`} />
								))}
							</datalist>
							<button className="kk-button" onClick={() => scan(code)} title="Как будто телефон навели на этот QR-код" type="button">
								Скан
							</button>
							<button className="kk-button" onClick={() => say(code)} title="Как будто игрок сказал это вслух телефону" type="button">
								Сказать
							</button>
						</div>
						{!!loaded?.missing.length && (
							<p className="kk-where" title={loaded.missing.join('\n')}>
								Нет файлов в папке игры: {loaded.missing.length}
							</p>
						)}
					</div>
				</div>
			</div>
		</div>
	);
};

/** QR-код, который сейчас на терминале. */
export function terminalCode(frame: HTMLIFrameElement | null) {
	return frame?.contentDocument?.querySelector('.sg-qr-show')?.getAttribute('data-code') ?? '';
}

/** Проба события: экран, на котором его ждут, что было до него и что для него должно случиться. homes — откуда смотреть, если экран не назван. */
export function eventTrial(story: Story, passage: {name: string; text: string}, homes: string[]): Pick<Trial, 'event' | 'screen' | 'setup'> {
	const head = findEvent(passage.text);
	const {after, before} = eventSetups(parseCond(head ? parseEventArgs(passage.text.slice(head.from + '<<sg-event'.length, head.to - 2)).expr : ''));
	const named = after.screen && story.passages.some(p => p.name === after.screen && !isEvent(p)) ? after.screen : undefined;

	return {
		event: {name: passage.name, setup: after},
		// Событие само открывает экран — смотреть с другого: иначе перемены не видно.
		screen: named ?? homes.find(name => !passage.text.includes(`<<goto ${JSON.stringify(name)}>>`)) ?? homes[0] ?? passage.name,
		setup: before
	};
}
