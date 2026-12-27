// Конструктор СИГНАЛЫ (КН-10): QR-коды для печати. Какие коды есть — из истории, где повесить и какие уже напечатаны — из
// служебного экрана (take.ts). Лист — обычная страница A4: из неё программа делает PDF.

import type {AppGame} from '../../../src/util/signaly/signaly-app';
import {baseTools, parseObject} from '../../../src/util/signaly/signaly-app-model';
import {QrGroup, qrList, qrMatrix, qrSchemes} from '../../../src/util/signaly/signaly-app-qr';
import type {CodeTable} from '../../../src/util/signaly/signaly-codes';

/** Что известно о коде кроме него самого. */
export interface PrintInfo {
	/** Отметка на листе: «Ф-24». */
	mark?: string;
	/** Что это и где повесить. */
	title?: string;
	/** Печатать не нужно: показывает терминал, радио или другая наклейка. */
	skip?: boolean;
	/** КН-11: своя сторона, см, и свой цвет (qrSchemes); нет — как у листа. */
	size?: number;
	scheme?: string;
}

export interface PrintRow {
	code: string;
	group: QrGroup;
	mark: string;
	/** Печатать не нужно. */
	skip: boolean;
	title: string;
	/** Когда напечатан; '' — ещё нет. */
	printed: string;
	size?: number;
	scheme?: string;
}

/** Коды глав и входа — для пульта и паспортов: на листы сами не идут. */
const notPaper: QrGroup[] = ['chapters', 'logins', 'master'];

/** Короткое число набирают руками: на бумаге ему делать нечего. */
export const typed = (code: string) => /^\d{1,11}$/.test(code);

/** Служебная заметка — не название. */
const draft = /черновик агента|не утвержд/i;
const good = (s: unknown) => {
	const text = String(s ?? '').trim();

	return draft.test(text) ? '' : text;
};

/** Коды, которые показывает сам терминал: кнопкой «показать QR», в «Новых сообщениях», у синтезатора, помощь во взломе. */
export function shownCodes(texts: string[]): Set<string> {
	const out = new Set<string>();

	texts.forEach(t => [...t.matchAll(/(?:qrShow\(|<<sg-message "(?:[^"\\]|\\.)*"[^>]*? code |<<sg-synth [^>]*? box |\bhelpcode )"([\w-]{4,})"/g)].forEach(m => out.add(m[1])));
	return out;
}

export function printRows(game: AppGame, table: CodeTable, known: Record<string, PrintInfo>, printed: Record<string, string>, shown: Set<string>): PrintRow[] {
	const rank: QrGroup[] = ['rooms', 'scenes', 'devices', 'codes', 'logins', 'chapters', 'master'];
	const all = qrList(game, table);
	const badges = new Map<string, string>((Array.isArray(game.accounts) ? game.accounts : []).filter((a: AppGame) => a.badge).map((a: AppGame) => [String(a.badge), String(a.name)]));

	// Один код в нескольких списках (отсек и «осмотреть» в нём) — одной строкой, там, где его ждут.
	return all
		.filter(r => !all.some((o, i) => o.code === r.code && o !== r && (rank.indexOf(o.group) < rank.indexOf(r.group) || (o.group === r.group && i < all.indexOf(r)))))
		.map(r => {
			const phones = table.codes.filter(c => c.code.trim() === r.code).map(c => parseObject(c.phone));
			// Предмет из общего списка («осмотреть») имени месту не даёт.
			const named = phones.find(d => good(d?.qrName))?.qrName ?? (phones.find(d => d && baseTools.some(t => t.id === d.app)) ?? phones[0])?.note;
			const info = known[r.code] ?? {};
			const title = info.title || (badges.has(r.code) ? `Бейдж: ${badges.get(r.code)}` : '') || good(named) || good(r.label) || 'Без названия';

			return {code: r.code, group: r.group, mark: info.mark ?? '', printed: printed[r.code] ?? '', ...(info.size ? {size: info.size} : {}), ...(info.scheme ? {scheme: info.scheme} : {}), skip: info.skip ?? (notPaper.includes(r.group) || shown.has(r.code) || typed(r.code)), title};
		});
}

/** Напечатанные раньше, которых в игре больше нет: снять со стен. */
export const oldPrints = (rows: PrintRow[], printed: Record<string, string>) => Object.keys(printed).filter(code => !rows.some(r => r.code === code));

export interface SheetLook {
	bg: string;
	fg: string;
	/** Подписывать отметкой и названием. */
	caption: boolean;
	/** Сторона кода, см. */
	size: number;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function qrSvg(code: string, look: Pick<SheetLook, 'bg' | 'fg'>): string {
	const m = qrMatrix(code);
	const n = m.length + 8;
	const path = m.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x + 4} ${y + 4}h1v1h-1z` : ''))).join('');

	return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="${look.bg}"/><path fill="${look.fg}" d="${path}"/></svg>`;
}

/** Страница для печати: сколько поместится в ряд, столько и в ряду; пунктир — линии реза. */
export function printSheet(rows: PrintRow[], look: SheetLook, title: string): string {
	const cards = rows
		.map(r => `<figure${r.size && r.size !== look.size ? ` style="--s:${r.size}cm"` : ''}>${qrSvg(r.code, qrSchemes.find(s => s.id === r.scheme) ?? look)}${look.caption ? `<figcaption>${r.mark ? `<b>${esc(r.mark)}</b> ` : ''}${esc(r.title)}</figcaption>` : ''}</figure>`)
		.join('');

	return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
@page{size:A4;margin:10mm}
*{box-sizing:border-box}
body{margin:0;font:9pt/1.2 Arial,sans-serif;color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}
main{display:flex;flex-wrap:wrap;align-items:flex-start}
figure{--s:${look.size}cm;margin:0;width:calc(var(--s) + .6cm);padding:.3cm;border:.2mm dashed #999;break-inside:avoid;text-align:center}
svg{display:block;width:var(--s);height:var(--s)}
figcaption{padding-top:1mm;height:1.1cm;overflow:hidden}
</style></head><body><main>${cards}</main></body></html>`;
}
