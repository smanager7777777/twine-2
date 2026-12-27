// Конструктор СИГНАЛЫ (КН-11): «Прогнать главу». Сначала главу проходят виртуальные игроки — тот же прогон, что в «Карте занятости»
// (signaly-app-run.ts); по его следам программа делает всё это на настоящем терминале и настоящем телефоне: один игрок — на телефоне
// рядом, остальные — сообщениями в сеть, терминал — его же действиями. Не пришло, не открылось, не видно — остановка с местом.

import type {AppGame} from '../../src/util/signaly/signaly-app';
import {ChapterRun, clock as clockWords, PlanRow, RunAct, RunStep, RunWay} from '../../src/util/signaly/signaly-app-run';
import {parseCond} from './model/cond';
import {pathAt} from './model/edit';
import {condPhrase, Dict, partName} from './model/names';
import {codeBits, linkOf, Part, partAt, parseParts, rawOf} from './model/parts';
import {normName} from './model/phone-side';
import {isEvent} from './model/story-file';
import {Place, UseIndex, usesOf} from './model/uses';
import {goodName} from './model/wire';
import type {RunClock} from './run-clock';
import type {TryNet} from './try-net';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface RunStop {
	/** Минута главы. */
	at: number;
	/** Что пробовали и что вышло. */
	title: string;
	text: string;
	place?: Place;
}

export interface RunLine {
	at: number;
	id: number;
	who: 'others' | 'phone' | 'program' | 'terminal';
	text: string;
}

export interface DriverProps {
	/** Кто на телефоне рядом. */
	acc: string;
	acts: RunAct[];
	clock: RunClock;
	dict: Dict;
	/** Главный экран терминала. */
	home: string;
	ix: UseIndex;
	/** Как зовут персонажа. */
	person: (acc: string) => string;
	length: number;
	net: TryNet;
	/** События, которые терминал или телефоны уже прислали в этой главе. */
	heard: Set<string>;
	onLine: (line: RunLine) => void;
	onMinute: (minute: number) => void;
	/** Остановка: дальше — когда обещание исполнится. */
	onStop: (stop: RunStop) => Promise<void>;
	passages: Array<{name: string; tags: string[]; text: string}>;
	phone: () => any;
	terminal: () => any;
}

const minute = 60000;
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/** Чего глава не дождётся по расчёту: файлы, задания, события — ещё до прогона вживую. */
export function runFindings(run: ChapterRun, ix: UseIndex, person: (acc: string) => string, lost: (event: string) => boolean): RunStop[] {
	const why = {closed: 'так и не открылось: нечему его открыть', nobody: 'открылось, но достаться некому', time: 'не успели выполнить до конца главы'};

	return [
		...run.lost.map((x): RunStop => ({at: run.length, place: x.id ? {id: x.id, kind: 'file'} : undefined, text: x.who.length ? `не дошёл: ${x.who.map(person).join(', ')}` : 'не дошёл ни до кого', title: `Файл «${x.title}»`})),
		...run.undone.map((x): RunStop => ({at: run.length, place: x.id ? {id: x.id, kind: 'task'} : undefined, text: why[x.why], title: `Задание «${x.title}»`})),
		...run.outer.filter(lost).map((name): RunStop => ({at: run.length, place: {id: name, kind: 'event'}, text: 'этого события глава ждёт, а присылать его некому', title: `Событие «${name}»`})),
		...run.planLeft.map((row): RunStop => ({at: run.length, place: {kind: 'window', name: 'busy'}, text: 'строка «Карты занятости» не случилась: не было того, после чего она', title: row}))
	];
}

export class ChapterDriver {
	private stopped = false;
	private lines = 0;
	private from = 0;
	private paused: Promise<void> | undefined;
	private resume: (() => void) | undefined;
	private seenErrors = new Set<string>();
	private robot: ReturnType<typeof setInterval> | undefined;
	private busy = false;

	constructor(private p: DriverProps) {}

	/* ----- Ход ----- */

	get at() {
		return Math.max(0, (this.p.clock.now() - this.from) / minute);
	}

	pause(on: boolean) {
		if (on && !this.paused) {
			this.paused = new Promise(r => (this.resume = r));
			this.p.clock.hold('pause', true);
		} else if (!on && this.paused) {
			this.p.clock.hold('pause', false);
			this.paused = undefined;
			this.resume?.();
		}
	}

	stop() {
		this.stopped = true;
		clearInterval(this.robot);
		this.pause(false);
	}

	private say(who: RunLine['who'], text: string) {
		this.p.onLine({at: this.at, id: ++this.lines, text, who});
	}

	private async halt(stop: Omit<RunStop, 'at'>) {
		if (this.stopped) {
			return;
		}
		this.say('program', `остановка: ${stop.title} — ${stop.text}`);
		this.p.clock.hold('stop', true);
		await this.p.onStop({...stop, at: Math.round(this.at)});
		this.p.clock.hold('stop', false);
	}

	/** Ждать до минуты главы (по расчёту). */
	private async until(at: number) {
		while (!this.stopped) {
			await this.paused;

			const left = (this.from + at * minute - this.p.clock.now()) / this.p.clock.speed;

			this.p.onMinute(this.at);
			if (left <= 0) {
				return;
			}
			await sleep(Math.min(left, 100));
		}
	}

	/**
	 * Дождаться. Сначала страницам — полторы секунды при стоящих часах: пока они рисуют, время игры не идёт, иначе то, что приходит
	 * по часам, случилось бы раньше сделанного руками. Потом — не дольше min минут игры.
	 */
	private async wait(test: () => unknown, min: number): Promise<boolean> {
		const {clock} = this.p;
		const until = async (going: () => boolean) => {
			let ok = false;

			while (!this.stopped && !(ok = !!this.safe(test)) && going()) {
				await sleep(40);
				await this.paused;
			}
			return ok;
		};
		const real = Date.now() + 1500;

		clock.hold('page', true);

		const quick = await until(() => Date.now() < real);

		clock.hold('page', false);
		if (quick || !min) {
			return quick;
		}

		const end = clock.now() + min * minute;

		return until(() => clock.now() < end);
	}

	private safe<T>(run: () => T): T | undefined {
		try {
			return run();
		} catch {
			return undefined;
		}
	}

	async play(): Promise<void> {
		const queue = this.p.acts.slice();

		this.from = this.p.clock.now();
		this.robot = setInterval(() => this.clear(), 250);
		this.p.net.startChapter(this.p.net.base.chapter + 1);
		while (queue.length && !this.stopped) {
			const act = queue.shift()!;

			await this.until(act.at);
			if (this.stopped) {
				return;
			}
			// Задержанное сообщение — на своё место в очереди.
			if (act.kind === 'send' && Number(act.msg.delay) > 0) {
				const at = act.at + Number(act.msg.delay) / minute;
				const i = queue.findIndex(x => x.at > at);

				queue.splice(i < 0 ? queue.length : i, 0, {...act, at, msg: {...act.msg, delay: 0}});
				continue;
			}
			await this.run(act);
			await this.errors();
		}
		await this.until(this.p.length);
		clearInterval(this.robot);
	}

	private run(act: RunAct) {
		switch (act.kind) {
			case 'plan':
				return this.plan(act.row);
			case 'send':
				return act.acc === this.p.acc ? undefined : this.others(act.acc, act.msg);
			case 'begin':
				return act.acc === this.p.acc ? this.begin(act.step) : undefined;
			default:
				return act.acc === this.p.acc ? this.end(act.step, act.way ?? (act.code ? {code: act.code} : {})) : undefined;
		}
	}

	/* ----- Остальные игроки ----- */

	private async others(acc: string, msg: AppGame) {
		const event = msg.t === 'msg' && msg.kind === 'event' ? String(msg.body?.name ?? '') : '';

		if (event) {
			await this.happen(event, acc, msg);
			return;
		}
		this.p.net.relay(msg);

		const task = /^task:([^@]+)/.exec(String(msg.key ?? ''))?.[1];

		if (task && msg.value?.st === 'done') {
			this.say('others', `${this.p.person(acc)}: выполнено «${this.p.ix.game.tasks?.find((t: AppGame) => t.id === task)?.title ?? task}»`);
		}
	}

	/* ----- Событие: на терминале — его же действием, иначе — сообщением ----- */

	private async plan(row: PlanRow) {
		if (row.title) {
			this.say('program', `сцена: ${row.title}`);
		}
		if (row.event) {
			await this.happen(row.event, '');
		}
	}

	private isHeard(name: string) {
		return this.p.heard.has(normName(name));
	}

	private async happen(name: string, acc: string, msg?: AppGame) {
		const senders = usesOf(this.p.ix, {kind: 'event', name}).filter(u => u.sends);
		const screens = senders.flatMap(u => (u.place.kind === 'screen' ? [{master: /^делает вид/.test(u.how), place: u.place}] : []));
		const byHand = screens.filter(s => !isEvent(this.passage(s.place.name) ?? {tags: []}));
		const itself = screens.length > byHand.length || senders.some(u => u.place.kind === 'announce');
		// Телефон мог прислать его и без терминала — тогда терминал ни при чём.
		const phones = senders.some(u => u.place.kind !== 'screen');
		const players = byHand.filter(s => !s.master);

		// Телефоны шлют одно и то же каждый от себя — терминал их считает.
		if (acc && !players.length) {
			this.tell(name, acc, msg);
			return;
		}
		// Терминал пришлёт сам: после своего события, объявления или видео.
		if (this.isHeard(name) || (itself && !byHand.length && !acc && (await this.wait(() => this.isHeard(name), 4)))) {
			return;
		}

		let trouble: Omit<RunStop, 'at'> | undefined;

		// Кнопка «как будто пришло» на пульте мастера — только если больше негде.
		for (const {place} of players.length ? players : phones ? [] : byHand) {
			const found = await this.perform(place, name);

			if (!found || this.stopped) {
				return;
			}
			trouble = trouble ?? found;
		}
		if (trouble && !phones) {
			await this.halt(trouble);
		}
		if (!this.isHeard(name)) {
			this.tell(name, acc, msg);
		}
	}

	private tell(name: string, acc: string, msg?: AppGame) {
		const num = this.p.ix.game.accounts?.find((a: AppGame) => a.id === acc)?.num;

		this.say(acc ? 'others' : 'program', `${acc ? `${this.p.person(acc)}: ` : ''}событие «${goodName(this.p.dict.events[name]) || name}»`);
		this.p.net.relay({kind: 'event', t: 'msg', to: ['all'], ...msg, body: {name, ...(num ? {num: String(num)} : {}), ...msg?.body}});
		this.p.heard.add(normName(name));
	}

	private passage(name: string) {
		return this.p.passages.find(p => p.name === name);
	}

	private evaluate(expr: string): boolean {
		return !!this.safe(() => this.p.terminal().SugarCube.Scripting.evalTwineScript(expr));
	}

	/** Чего ждёт деталь: первое неверное условие над ней. */
	private waits(parts: Part[], path: string): string | undefined {
		const steps = path.split('.');

		for (let i = 1; i < steps.length; i += 2) {
			const owner = partAt(parts, steps.slice(0, i).join('.'));

			if (owner?.type !== 'variants') {
				continue;
			}
			for (const slot of owner.slots ?? []) {
				const yes = slot.expr === undefined || this.evaluate(slot.expr);
				const mine = (slot.key || '_') === steps[i];

				if (mine && !yes) {
					return condPhrase(parseCond(slot.expr!), this.p.dict);
				}
				if (!mine && yes) {
					return `пока не будет: ${slot.expr === undefined ? 'остальное' : condPhrase(parseCond(slot.expr), this.p.dict)}`;
				}
				if (mine) {
					break;
				}
			}
		}
		return undefined;
	}

	/** Сделать на терминале то, что присылает событие. Не вышло — что помешало. */
	private async perform(place: Extract<Place, {kind: 'screen'}>, event: string): Promise<Omit<RunStop, 'at'> | undefined> {
		const text = this.passage(place.name)?.text ?? '';
		const parts = parseParts(text);
		const path = pathAt(text, place.at);
		const own = path === undefined ? undefined : partAt(parts, path);
		const label = own?.type === 'link' ? linkOf(text, own)?.label : '';
		const about = own ? `${label ? `Кнопка «${label}»` : `«${partName(own)}»`} на экране «${place.name}»` : `экран «${place.name}»`;
		const win = () => this.p.terminal();
		const state = () => win().SugarCube.State;

		this.busy = true;
		this.p.clock.hold('terminal', true);
		try {
			for (let i = 0; i < 3 && this.safe(() => state().passage) !== place.name && !this.stopped; i++) {
				this.close();
				this.safe(() => win().SugarCube.Engine.play(place.name));
				await this.wait(() => state().passage === place.name, 0);
				await sleep(120);
			}
			if (this.stopped) {
				return undefined;
			}
			if (this.safe(() => state().passage) !== place.name) {
				return {place, text: `не открылся: терминал остался на «${this.safe(() => state().passage) ?? '?'}»`, title: `Экран «${place.name}»`};
			}
			this.p.clock.hold('terminal', false);
			if (path !== undefined && this.waits(parts, path) !== undefined && !(await this.wait(() => this.waits(parts, path) === undefined, 4))) {
				return {place, text: `игроки его ещё не видят. Ждёт: ${(this.waits(parts, path) ?? '').replace(/\$(\w+)/g, '«$1»')}`, title: about};
			}
			this.p.clock.hold('terminal', true);
			await sleep(350);
			if (this.isHeard(event)) {
				return undefined;
			}
			this.say('terminal', `${about}: сделано`);
			this.act(own, text, event);
			if (await this.wait(() => this.isHeard(event), 1)) {
				return undefined;
			}
			// Действие стоит внутри блока (итог, ответ): его команда — отдельно.
			this.safe(() => win().SugarCube.Wikifier.wikifyEval(`<<sg-net event ${JSON.stringify(event)}>>`));
			return (await this.wait(() => this.isHeard(event), 1)) ? undefined : {place, text: `событие «${event}» телефонам не ушло`, title: about};
		} finally {
			this.p.clock.hold('terminal', false);
			this.busy = false;
		}
	}

	private act(part: Part | undefined, text: string, event: string) {
		const win = this.p.terminal();
		const run = (code: string) => this.safe(() => win.SugarCube.Wikifier.wikifyEval(code));

		if (part?.type === 'link') {
			const label = linkOf(text, part)?.label ?? '';
			const link = [...win.document.querySelectorAll('#passages a, #passages button')].find((a: any) => label && a.textContent.trim() === label.trim()) as HTMLElement | undefined;

			if (link) {
				link.click();
				return;
			}
		}
		run(part?.type === 'do' ? rawOf(text, part) : `<<sg-net event ${JSON.stringify(event)}>>`);
	}

	/* ----- Телефон рядом ----- */

	private player() {
		return this.p.phone()?.sgPlayer;
	}

	private has(id: string) {
		const P = this.player().P;

		return this.p.phone().SG.visibleBlocks(P.game, P.flatState()).some((b: AppGame) => b.id === id);
	}

	/** Файл пришёл сломанным планшетом. */
	private tablet(id: string) {
		const P = this.player().P;
		const {SG} = this.p.phone();

		return SG.visibleBlocks(P.game, P.flatState(), true).some((b: AppGame) => b.id === id);
	}

	private taskState(id: string) {
		const {P, net} = this.player();
		const t = P.game.tasks.find((x: AppGame) => x.id === id);

		return this.p.phone().SG.taskStatus(P.game, this.p.phone().SG.taskNorm(t), this.p.acc, net.state, P.state.chapter || 1);
	}

	private async begin(step: RunStep) {
		const who = this.p.person(this.p.acc);

		if (step.kind === 'file') {
			const came = await this.wait(() => this.has(step.id) || this.tablet(step.id), 5);

			// Чинить планшет — дело другого игрока: по расчёту он уже починен.
			if (came && !this.safe(() => this.has(step.id))) {
				this.say('others', `планшет с файлом «${step.title}» починен`);
				this.safe(() => {
					const {net, P} = this.player();

					P.mine().tabOpen[step.id] = net.now();
				});
			}
			if (!came) {
				await this.halt({place: {id: step.id, kind: 'file'}, text: `не пришёл на телефон: ${who}. По расчёту — к ${clockWords(step.from)} от начала главы`, title: `Файл «${step.title}»`});
				this.p.net.relay({body: {blocks: [step.id]}, kind: 'open', t: 'msg', to: [`acc:${this.p.acc}`]});
				await this.wait(() => this.has(step.id), 1);
			}
			this.say('phone', `${who}: читает «${step.title}»`);
			this.close(true);
			this.safe(() => {
				const {P} = this.player();

				P.openBlock(P.game.blocks.find((b: AppGame) => b.id === step.id));
			});
		} else if (step.kind === 'task') {
			const open = () => ['done', 'now', 'offer'].includes(this.taskState(step.id));

			if (!(await this.wait(open, 5))) {
				await this.halt({place: {id: step.id, kind: 'task'}, text: `не открылось на телефоне: ${who}. По расчёту — к ${clockWords(step.from)} от начала главы`, title: `Задание «${step.title}»`});
				this.p.net.openTask(step.id, this.p.acc);
				await this.wait(open, 1);
			}
			this.say('phone', `${who}: делает «${step.title}»`);
			this.safe(() => {
				this.close(true);
				this.player().P.setTab('tasks');
			});
		}
	}

	private async end(step: RunStep, way: RunWay) {
		const who = this.p.person(this.p.acc);

		if (step.kind === 'file') {
			const file = this.p.ix.game.blocks?.find((b: AppGame) => b.id === step.id);

			if (file?.story) {
				const read = () => this.player().P.storyStat().read[step.id];
				const done = await this.wait(() => {
					const b = this.p.phone().document.querySelector('.story-read-btn');

					b && !b.disabled && b.click();
					return read();
				}, 4);

				if (!done) {
					await this.halt({place: {id: step.id, kind: 'file'}, text: `кнопка «Прочтено» не нажалась: ${who}`, title: `Файл «${step.title}»`});
				}
			}
			this.close(true);
			return;
		}

		const {code, event} = way;

		if (code) {
			this.say('phone', `${who}: QR-код «${code.qrName || code.note || code.code}»`);
			this.safe(() => {
				this.close(true);
				this.player().enter(code.code, 'scan', code.app || '');
			});
			await this.game();
		}
		if (step.kind !== 'task') {
			return;
		}

		const P = () => this.player().P;
		const done = () => this.taskState(step.id) === 'done';

		if (!code) {
			this.safe(() => way.actions && P().doActions(way.actions));
			way.set && this.p.net.set(way.set.key, way.set.value);
			event && (await this.happen(event, this.p.acc));
		}

		const own = this.p.ix.game.tasks?.find((t: AppGame) => t.id === step.id)?.doneEvent;

		if (own && !this.isHeard(own)) {
			await this.happen(String(own), this.p.acc);
		}
		if (!(await this.wait(done, 1))) {
			// Игру, фразу или вопрос программа за игрока не проходит — отмечает, что он справился.
			this.safe(() => P().taskDone(step.id));
		}
		if (await this.wait(done, 2)) {
			this.say('phone', `${who}: выполнено «${step.title}»`);
		} else if (this.taskState(step.id) !== 'drop') {
			await this.halt({place: {id: step.id, kind: 'task'}, text: `сделано, а телефон не засчитал: ${who}`, title: `Задание «${step.title}»`});
			this.p.net.finishTask(step.id, false, this.p.acc);
		}
	}

	/** Открылась мини-игра — выиграна: её награда выдаётся, как в игре. */
	private async game() {
		const running = () => this.player().P.mgRunning?.();

		if (!(await this.wait(running, 0.5))) {
			return;
		}

		const gid = this.safe(() => this.player().P.mgStat()?.id);
		const game = this.p.ix.game.games?.find((g: AppGame) => g.id === gid);

		await sleep(500);
		this.close(true);
		this.say('phone', `мини-игра «${game?.name || game?.title || 'без названия'}» пройдена`);
		this.safe(() => game?.okActions?.length && this.player().P.doActions(game.okActions));
	}

	/* ----- Окна и ошибки ----- */

	/** Окна телефона и терминала закрываются сами: их прочли. */
	private clear() {
		if (this.stopped || this.paused) {
			return;
		}
		this.safe(() => {
			const d = this.p.phone().document;
			const P = this.player().P;
			const first = d.getElementById('first');

			if (first?.classList.contains('on')) {
				P.mine().first = 1;
				first.classList.remove('on');
			}

			const box = d.querySelector('#dlg.on');

			if (box) {
				const thanks = box.querySelector('.thanks-text');
				const all = [...box.querySelectorAll('.dlg-btns .btn')] as HTMLElement[];

				if (thanks) {
					thanks.scrollTop = thanks.scrollHeight;
				}
				(all.find(b => /^(ПРИНЯТЬ|ДА)$/i.test(b.textContent!.trim())) ?? all[all.length - 1])?.click();
			}
			// Сбой экрана игрок чинит за пару минут.
			P.activeGlitches().forEach((a: any) => {
				a.kkSeen = a.kkSeen ?? this.at;
				this.at - a.kkSeen > 2 && P.fixGlitch(a.g.id);
			});
		});
		if (!this.busy) {
			this.close();
		}
	}

	/** Терминал: окно поверх экрана и «ДАЛЬШЕ»; phone — открытое на телефоне. */
	private close(phone = false) {
		this.safe(() => {
			if (phone) {
				const {P} = this.player();

				for (let i = 0; i < 6 && P.stack.length; i++) {
					P.closeTop();
				}
				return;
			}

			const win = this.p.terminal();

			win.SugarCube.Dialog.isOpen() && win.SugarCube.Dialog.close();
			([...win.document.querySelectorAll('#passages a')] as HTMLElement[]).find(a => a.offsetParent && /^(ВЫКЛЮЧИТЬ|ДАЛЬШЕ|ПРОДОЛЖИТЬ)/i.test(a.textContent!.trim()))?.click();
		});
	}

	/** Ошибка на странице терминала — место известно: открытый экран. */
	private async errors() {
		const found = this.safe(() => {
			const win = this.p.terminal();
			const text = [...win.document.querySelectorAll('#passages .error, #ui-dialog .error')].map((x: any) => x.textContent.trim()).join('; ');

			return text ? {screen: String(win.SugarCube.State.passage), text} : undefined;
		});

		if (found) {
			await this.error(found.screen, found.text);
		}
	}

	/** Чего программа на экране не знает — скорее всего, там и ошибка. */
	private broken(screen: string) {
		const text = this.passage(screen)!.text;
		const parts = parseParts(text);

		return codeBits(text, parts).map(b => partAt(parts, b.path)?.from ?? 0)[0] ?? 0;
	}

	async error(screen: string, text: string) {
		const key = `${screen}|${text}`;

		if (!this.seenErrors.has(key)) {
			this.seenErrors.add(key);
			await this.halt({place: this.passage(screen) ? {at: this.broken(screen), kind: 'screen', name: screen} : undefined, text: 'на экране красная надпись об ошибке: одна из деталей записана неправильно', title: `Экран «${screen}»`});
		}
	}
}
