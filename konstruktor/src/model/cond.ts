// Конструктор СИГНАЛЫ: условие «когда» — деревом из понятных строк.
// Запись в файле — обычное выражение SugarCube («$a gte 2 and setup.phone("event", "x") gt 0»),
// чтобы история открывалась и в «Twine СИГНАЛЫ 2». Что не разобрано — kind 'code' (видно красным).
//
// Простые строки (переменная, заходы на экран, код сотрудника, телефон, личная) разбирает и пишет
// общий модуль signaly-logic.ts; здесь — то, чего в нём нет: «не меньше / не больше», глава, какой
// экран открыт, остаток от деления, скобки и смешанные «и» / «или», «не …».

import {Cond, parseExpr, writeExpr} from '../../../src/util/signaly/signaly-logic';
import {literal, parseLiteral, VarValue} from '../../../src/util/signaly/signaly-variables';

export type CompareOp = 'eq' | 'ne' | 'gt' | 'lt' | 'ge' | 'le';

export type CondNode =
	| {kind: 'group'; join: 'and' | 'or'; items: CondNode[]}
	| {kind: 'not'; item: CondNode}
	/** Строка общего модуля: переменная, заход, код, телефон, личная. */
	| {kind: 'simple'; cond: Cond}
	/** Переменная с «не меньше» и «не больше». */
	| {kind: 'var'; name: string; op: CompareOp; value: VarValue}
	/** Номер главы (setup.ch() истории). */
	| {kind: 'chapter'; op: CompareOp; value: number}
	/** Какой экран открыт. */
	| {kind: 'screen'; op: 'eq' | 'ne'; screen: string}
	/** Последняя цифра числа: $fail % 10 is 1. */
	| {kind: 'digit'; name: string; of: number; op: CompareOp; value: number}
	| {kind: 'code'; code: string};

const words: Record<string, CompareOp> = {
	is: 'eq', eq: 'eq', '==': 'eq', '===': 'eq',
	isnot: 'ne', neq: 'ne', '!=': 'ne', '!==': 'ne',
	gt: 'gt', '>': 'gt', lt: 'lt', '<': 'lt',
	gte: 'ge', '>=': 'ge', lte: 'le', '<=': 'le'
};
const write: Record<CompareOp, string> = {eq: 'is', ne: 'isnot', gt: 'gt', lt: 'lt', ge: 'gte', le: 'lte'};
const opRe = '(isnot|is|neq|eq|gte|lte|gt|lt|!==|!=|===|==|>=|<=|>|<)';

/** Делит выражение по связкам одного уровня; кавычки и скобки не режет. */
function split(expr: string, join: 'and' | 'or') {
	const parts: string[] = [];
	const re = join === 'and' ? /^\s+(?:and|&&)\s+/ : /^\s+(?:or|\|\|)\s+/;
	let depth = 0;
	let quote = '';
	let start = 0;

	for (let i = 0; i < expr.length; i++) {
		const ch = expr[i];

		if (quote) {
			if (ch === '\\') {
				i++;
			} else if (ch === quote) {
				quote = '';
			}
		} else if (ch === '"' || ch === "'") {
			quote = ch;
		} else if (ch === '(' || ch === '[') {
			depth++;
		} else if (ch === ')' || ch === ']') {
			depth--;
		} else if (depth === 0 && /\s/.test(ch)) {
			const m = re.exec(expr.slice(i));

			if (m) {
				parts.push(expr.slice(start, i));
				i += m[0].length - 1;
				start = i + 1;
			}
		}
	}
	parts.push(expr.slice(start));
	return parts;
}

/** Выражение целиком в одних скобках → то, что внутри. */
function unwrap(expr: string) {
	if (expr[0] !== '(') {
		return undefined;
	}

	let depth = 0;
	let quote = '';

	for (let i = 0; i < expr.length; i++) {
		const ch = expr[i];

		if (quote) {
			if (ch === '\\') {
				i++;
			} else if (ch === quote) {
				quote = '';
			}
		} else if (ch === '"' || ch === "'") {
			quote = ch;
		} else if (ch === '(') {
			depth++;
		} else if (ch === ')' && --depth === 0) {
			return i === expr.length - 1 ? expr.slice(1, -1) : undefined;
		}
	}
	return undefined;
}

export function parseCond(source: string): CondNode {
	const expr = source.trim();

	for (const join of ['or', 'and'] as const) {
		const parts = split(expr, join);

		if (parts.length > 1) {
			return {kind: 'group', join, items: parts.map(parseCond)};
		}
	}

	const inner = unwrap(expr);

	if (inner !== undefined) {
		return parseCond(inner);
	}

	const simple = parseExpr(expr);

	if (simple && simple.conds.length === 1) {
		return {kind: 'simple', cond: simple.conds[0]};
	}

	let m = /^(?:not\s+|!\s*)([^]+)$/.exec(expr);

	if (m) {
		const item = parseCond(m[1]);

		return item.kind === 'code' ? {kind: 'code', code: expr} : {kind: 'not', item};
	}
	m = new RegExp(`^\\$([A-Za-z_]\\w*)\\s+${opRe}\\s+([^]+)$`).exec(expr);
	if (m) {
		const value = parseLiteral(m[3]);

		if (value !== undefined) {
			return {kind: 'var', name: m[1], op: words[m[2]], value};
		}
	}
	m = new RegExp(`^\\$([A-Za-z_]\\w*)\\s*%\\s*(\\d+)\\s+${opRe}\\s+(\\d+)$`).exec(expr);
	if (m) {
		return {kind: 'digit', name: m[1], of: Number(m[2]), op: words[m[3]], value: Number(m[4])};
	}
	m = new RegExp(`^setup\\.ch\\(\\)\\s+${opRe}\\s+(\\d+)$`).exec(expr);
	if (m) {
		return {kind: 'chapter', op: words[m[1]], value: Number(m[2])};
	}
	m = new RegExp(`^passage\\(\\)\\s+${opRe}\\s+("(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*')$`).exec(expr);
	if (m && (words[m[1]] === 'eq' || words[m[1]] === 'ne')) {
		return {kind: 'screen', op: words[m[1]] as 'eq' | 'ne', screen: String(parseLiteral(m[2]))};
	}
	return {kind: 'code', code: expr};
}

export function writeCond(node: CondNode, inside?: 'and' | 'or' | 'not'): string {
	switch (node.kind) {
		case 'group': {
			const text = node.items.map(item => writeCond(item, node.join)).join(` ${node.join} `);

			// «и» внутри «или» скобок не требует; наоборот и под «не» — обязательно.
			return node.items.length > 1 && (inside === 'not' || (inside === 'and' && node.join === 'or') || (inside === 'or' && node.join === 'and'))
				? `(${text})`
				: text;
		}
		case 'not':
			return `not (${writeCond(node.item, 'not').replace(/^\(([^]*)\)$/, (all, x) => (unwrap(all) === x ? x : all))})`;
		case 'simple':
			return writeExpr([node.cond], 'and');
		case 'var':
			return `$${node.name} ${write[node.op]} ${literal(node.value)}`;
		case 'digit':
			return `$${node.name} % ${node.of} ${write[node.op]} ${node.value}`;
		case 'chapter':
			return `setup.ch() ${write[node.op]} ${node.value}`;
		case 'screen':
			return `passage() ${write[node.op]} ${literal(node.screen)}`;
		default:
			return node.code;
	}
}

/** Куски условия, которые остались кодом. */
export function condCode(node: CondNode): string[] {
	switch (node.kind) {
		case 'group':
			return node.items.flatMap(condCode);
		case 'not':
			return condCode(node.item);
		case 'code':
			return [node.code];
		default:
			return [];
	}
}
