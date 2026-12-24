// «Twine СИГНАЛЫ 2», экспресс Т29: чем в пакете открыть файл, выдать предмет, выполнить задание — перевод SG.packWays приложения
// (П75, app/05, П-174) для «Проверки истории»: она считается сразу, а logic.js подключается только с «Картой занятости».
// Одинаковость с приложением держит проверка signaly-t29.test.ts: она сравнивает ответы с настоящим public/signaly-app/logic.js.

import type {AppGame} from './signaly-app';

type Kind = 'app' | 'block' | 'task';

export type PackWays = Record<Kind, Set<string>>;

const arr = (x: unknown): AppGame[] => (Array.isArray(x) ? x : []);

/**
 * Обход всего пакета, а не список мест: действия «Открыть блоки», «Прибор», «Задание → выполнено» бывают у чего угодно. Сам себя никто не
 * открывает: код прибора — этот прибор, «после прочтения» — этот файл, награда — своё задание. «Задание → открыть» и «→ снять» — не
 * выполнение.
 */
export function packWays(game: AppGame): PackWays {
	const ways: PackWays = {app: new Set(), block: new Set(), task: new Set()};
	const walk = (x: unknown, own?: Partial<Record<Kind, string>>) => {
		const put = (kind: Kind, id: unknown) => {
			if (id && own?.[kind] !== id) {
				ways[kind].add(String(id));
			}
		};

		if (Array.isArray(x)) {
			x.forEach(y => walk(y, own));
			return;
		}
		if (!x || typeof x !== 'object') {
			return;
		}

		const a = x as AppGame;

		[a.opens, a.deniedOpens, a.type === 'open' ? a.blocks : undefined].forEach(l => Array.isArray(l) && l.forEach(id => put('block', id)));
		if (a.kind === 'block') {
			put('block', a.block);
		}
		if (a.type === 'app') {
			put('app', a.app);
		}
		if (a.type === 'task' && a.op !== 'open' && a.op !== 'drop') {
			put('task', a.task);
		}
		Object.values(a).forEach(y => walk(y, own));
	};
	const trap = (c: AppGame) => !!(c.trap && c.trapAny);

	Object.keys(game).forEach(key =>
		(Array.isArray(game[key]) ? game[key] : [game[key]]).forEach((o: AppGame) => {
			if (o && typeof o === 'object') {
				walk(o, key === 'codes' ? (o.app && !trap(o) ? {app: o.app} : undefined) : key === 'blocks' ? {block: o.id} : key === 'tasks' ? {task: o.id} : undefined);
			}
		})
	);

	// Только ловушки «любым прибором» — предмет выдавать не надо.
	new Set(arr(game.codes).filter(c => c.app).map(c => String(c.app))).forEach(id => {
		if (arr(game.codes).every(c => c.app !== id || trap(c))) {
			ways.app.add(id);
		}
	});
	arr(game.blocks).forEach(b => b.story && Number(b.openMin) > 0 && Number(b.chapter ?? 1) !== 0 && ways.block.add(String(b.id)));
	if (game.duel?.on && game.duel.scene) {
		[game.duel.fallInfo, game.duel.fallSynth].filter(Boolean).forEach(id => ways.block.add(String(id)));
	}
	arr(game.tasks).forEach(t => t && (t.doneEvent || t.examApp || t.perf) && ways.task.add(String(t.id)));
	return ways;
}
