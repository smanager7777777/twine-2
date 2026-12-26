// Конструктор СИГНАЛЫ: правки списка деталей — всё через текст экрана (см. parts.ts).
// Каждая функция возвращает новый текст и место (смещение), где теперь стоит деталь:
// адрес после правки находит pathAt.

import {findBlocks, replaceBlock, ScreenBlock} from '../../../src/util/signaly/signaly-screen-blocks';
import {Part, partAt, partsIn, parseParts, rawOf, slotPath, walk} from './parts';

export interface Edited {
	text: string;
	/** Где начинается деталь, которую надо выбрать; -1 — ничего. */
	at: number;
}

const index = (path: string) => Number(path.split('.').pop());

/** Границы зоны в тексте. */
export function slotRange(text: string, parts: Part[], slot: string) {
	if (!slot) {
		return {from: 0, to: text.length};
	}

	const steps = slot.split('.');
	const found = partAt(parts, steps.slice(0, -1).join('.'))?.slots?.find(s => (s.key || '_') === steps[steps.length - 1]);

	return found && {from: found.from, to: found.to};
}

/** Адрес детали, которая начинается в этом месте (самая внешняя не-отступ). */
export function pathAt(text: string, at: number): string | undefined {
	let best: string | undefined;

	if (at < 0) {
		return undefined;
	}
	walk(parseParts(text), (part, path) => {
		if (part.type !== 'gap' && part.from === at && best === undefined) {
			best = path;
		}
	});
	if (best !== undefined) {
		return best;
	}
	// Текст слился с соседним — берём деталь, внутри которой это место, самую внутреннюю.
	walk(parseParts(text), (part, path) => {
		if (part.type !== 'gap' && part.from <= at && at < part.to) {
			best = path;
		}
	});
	return best;
}

export function replacePart(text: string, path: string, raw: string): Edited {
	const part = partAt(parseParts(text), path);

	return part ? {text: text.slice(0, part.from) + raw + text.slice(part.to), at: raw ? part.from : -1} : {text, at: -1};
}

/** Убрать деталь вместе с одним отступом рядом. */
export function removePart(text: string, path: string): Edited {
	const parts = parseParts(text);
	const list = partsIn(parts, slotPath(path));
	const i = index(path);
	const part = list?.[i];

	if (!list || !part) {
		return {text, at: -1};
	}

	const next = list[i + 1];
	const prev = list[i - 1];
	let {from, to} = part;

	if (next?.type === 'gap' && prev?.type === 'gap') {
		// Между двумя отступами остаётся больший.
		if (next.to - next.from <= prev.to - prev.from) {
			to = next.to;
		} else {
			from = prev.from;
		}
	} else if (next?.type === 'gap' && !prev) {
		to = next.to;
	} else if (prev?.type === 'gap' && !next) {
		from = prev.from;
	}

	const cut = text.slice(0, from) + text.slice(to);
	const near = list[i + 1]?.type === 'gap' ? list[i + 2] : list[i + 1];
	const back = prev?.type === 'gap' ? list[i - 2] : prev;

	return {text: cut, at: near ? near.from - (to - from) : back ? back.from : -1};
}

/** Детали, стоящие строкой, отделяются точкой, остальные — новой строкой. */
export function separator(text: string, parts: Part[], slot: string) {
	const owner = slot && partAt(parts, slot.split('.').slice(0, -1).join('.'));

	return owner && owner.type === 'box' && (owner.tag === 'span' || /(^|\s)t-foot(\s|$)/.test(owner.cls ?? '')) ? ' · ' : '\n';
}

/** Вставить деталь в зону: перед деталью с этим номером или в конец. */
export function insertPart(text: string, slot: string, before: number | undefined, raw: string): Edited {
	const parts = parseParts(text);
	const range = slotRange(text, parts, slot);
	const list = partsIn(parts, slot);

	if (!range || !list) {
		return {text, at: -1};
	}

	const sep = separator(text, parts, slot);
	const target = before === undefined ? undefined : list[before];

	if (target) {
		return {text: text.slice(0, target.from) + raw + sep + text.slice(target.from), at: target.from};
	}

	// В конец: перед завершающим отступом зоны.
	const last = list[list.length - 1];
	const end = last?.type === 'gap' ? last.from : range.to;
	const lead = list.some(p => p.type !== 'gap') ? sep : '';

	return {text: text.slice(0, end) + lead + raw + text.slice(end), at: end + lead.length};
}

export function duplicatePart(text: string, path: string): Edited {
	const parts = parseParts(text);
	const part = partAt(parts, path);

	if (!part) {
		return {text, at: -1};
	}

	const raw = rawOf(text, part);
	const sep = separator(text, parts, slotPath(path));

	return {text: text.slice(0, part.to) + sep + raw + text.slice(part.to), at: part.to + sep.length};
}

/**
 * Переставить деталь перед или после другой. В своей зоне отступы остаются на местах —
 * меняются только сами детали; в чужую зону деталь переезжает с разделителем.
 */
export function movePart(text: string, from: string, to: string, side: 'before' | 'after'): Edited {
	const parts = parseParts(text);
	const moved = partAt(parts, from);
	const target = partAt(parts, to);

	if (!moved || !target || from === to || to.startsWith(`${from}.`)) {
		return {text, at: moved?.from ?? -1};
	}

	const slot = slotPath(from);

	if (slot === slotPath(to)) {
		const list = partsIn(parts, slot)!;
		const solid = list.map((p, i) => ({p, i})).filter(x => x.p.type !== 'gap');
		const a = solid.findIndex(x => x.i === index(from));
		let b = solid.findIndex(x => x.i === index(to)) + (side === 'after' ? 1 : 0);

		if (b > a) {
			b--;
		}

		const raws = solid.map(x => rawOf(text, x.p));
		const [raw] = raws.splice(a, 1);

		raws.splice(b, 0, raw);

		let out = text.slice(0, list[0].from);
		let at = -1;
		let n = 0;

		list.forEach(p => {
			if (p.type === 'gap') {
				out += rawOf(text, p);
			} else {
				if (n === b) {
					at = out.length;
				}
				out += raws[n++];
			}
		});
		return {text: out + text.slice(list[list.length - 1].to), at};
	}

	const raw = rawOf(text, moved);
	const sep = separator(text, parts, slotPath(to));
	const place = side === 'before' ? target.from : target.to;
	const chunk = side === 'before' ? raw + sep : sep + raw;
	const inserted = text.slice(0, place) + chunk + text.slice(place);
	// Прежняя копия сдвинулась, если стояла после места вставки.
	const shift = moved.from >= place ? chunk.length : 0;
	const list = partsIn(parts, slot)!;
	const i = index(from);
	const next = list[i + 1];
	const prev = list[i - 1];
	let cutFrom = moved.from + shift;
	let cutTo = moved.to + shift;

	if (next?.type === 'gap' && next.to + shift !== place) {
		cutTo = next.to + shift;
	} else if (prev?.type === 'gap' && !next) {
		cutFrom = prev.from + shift;
	}

	const at = place + (side === 'before' ? 0 : sep.length);

	return {text: inserted.slice(0, cutFrom) + inserted.slice(cutTo), at: at > cutFrom ? at - (cutTo - cutFrom) : at};
}

/** Шаг вверх или вниз среди соседей. */
export function stepPart(text: string, path: string, by: -1 | 1): Edited {
	const list = partsIn(parseParts(text), slotPath(path)) ?? [];
	let i = index(path) + by;

	while (list[i]?.type === 'gap') {
		i += by;
	}
	if (!list[i]) {
		return {text, at: partAt(parseParts(text), path)?.from ?? -1};
	}
	return movePart(text, path, slotPath(path) ? `${slotPath(path)}.${i}` : String(i), by < 0 ? 'before' : 'after');
}

/* ----- Ветки «показывать по условию» ----- */

export function setBranchExpr(text: string, path: string, key: string, expr: string): string {
	const slot = partAt(parseParts(text), path)?.slots?.find(s => s.key === key);

	return slot?.exprFrom === undefined ? text : `${text.slice(0, slot.exprFrom)} ${expr}${text.slice(slot.exprTo)}`;
}

/** Новая ветка перед «иначе» (или в конец). */
export function addBranch(text: string, path: string, expr: string | undefined, content: string): string {
	const part = partAt(parseParts(text), path);

	if (!part?.slots) {
		return text;
	}

	const other = part.slots.find(s => s.key === 'else');
	const at = expr === undefined || !other ? part.to - '<</if>>'.length : text.lastIndexOf('<<else>>', other.from);

	return `${text.slice(0, at)}<<${expr === undefined ? 'else' : `elseif ${expr}`}>>${content}${text.slice(at)}`;
}

export function removeBranch(text: string, path: string, key: string): string {
	const part = partAt(parseParts(text), path);
	const i = part?.slots?.findIndex(s => s.key === key) ?? -1;

	if (!part?.slots || i < 0) {
		return text;
	}
	if (part.slots.length === 1) {
		return text.slice(0, part.from) + text.slice(part.to);
	}

	const slot = part.slots[i];

	if (i > 0) {
		// Голова ветки стоит между концом прошлой и началом этой.
		return text.slice(0, part.slots[i - 1].to) + text.slice(slot.to);
	}

	const next = part.slots[1];

	// Убираем первую: вторая становится первой, а если это «иначе» — остаётся просто текст.
	return next.expr === undefined
		? text.slice(0, part.from) + text.slice(next.from, next.to) + text.slice(part.to)
		: `${text.slice(0, part.from)}<<if ${next.expr}>>${text.slice(next.from)}`;
}

/* ----- Мышью на экране: подвинуть и растянуть (Конструктор-05) ----- */

/** Картинки, видео и прочее, у чего есть ширина. */
const wide = ['image', 'video', 'chain', 'camera', 'pulse'];

const blockIn = (raw: string): ScreenBlock | undefined => {
	const block = findBlocks(raw)[0];

	return block && block.from === 0 ? block : undefined;
};

/** Как деталь ходит за мышью: free — стоит на своём месте экрана (x, y), flow — встаёт между соседями, '' — только ручкой. */
export function dragKind(raw: string): 'free' | 'flow' | '' {
	const block = blockIn(raw);

	return !block ? '' : block.type === 'place' || block.values.place === 'screen' ? 'free' : wide.includes(block.type) ? 'flow' : '';
}

/** За какой уголок растягивать: по центру — растёт в обе стороны; у правого края экрана — за левый. */
export function resizeKind(raw: string): {grow: 1 | 2; left: boolean} | undefined {
	const block = blockIn(raw);

	if (!block || !wide.includes(block.type)) {
		return undefined;
	}
	return {grow: block.values.place === 'center' ? 2 : 1, left: block.values.place === 'screen' && /r$/.test(String(block.values.corner ?? 'tl'))};
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(n)));

/** Подвинули на dx, dy точек экрана 1920×1080: x и y считаются от своего угла окна. */
export function movedBlock(raw: string, dx: number, dy: number): string {
	const block = blockIn(raw);

	if (!block) {
		return raw;
	}

	const corner = String(block.values.corner ?? 'tl');

	return replaceBlock(raw, block, {
		...block,
		values: {
			...block.values,
			x: Math.round((Number(block.values.x) || 0) + (/r$/.test(corner) ? -dx : dx)),
			y: Math.round((Number(block.values.y) || 0) + (/^b/.test(corner) ? -dy : dy))
		}
	}).text;
}

/** Растянули: was — ширина, какой деталь была на экране. Высота, если она задана, — в той же пропорции. */
export function resizedBlock(raw: string, was: number, now: number): string {
	const block = blockIn(raw);

	if (!block || !was) {
		return raw;
	}

	const width = clamp(now, 20, 1920);
	const height = block.type === 'pulse' ? 0 : Number(block.values.height) || 0;

	return replaceBlock(raw, block, {...block, values: {...block.values, width, ...(height ? {height: clamp((height * width) / (Number(block.values.width) || was), 10, 1080)} : {})}}).text;
}
