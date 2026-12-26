// Конструктор СИГНАЛЫ: условие «когда» — строками из списков: что проверяем, что именно, как.
// Скобки и смешанные «и» / «или» — группами.

import * as React from 'react';
import {CondListsContext} from '../../src/dialogs/passage-edit/signaly-logic-form';
import {Cond} from '../../src/util/signaly/signaly-logic';
import {KnownVariable, parseLiteral, variableTitle, VarValue} from '../../src/util/signaly/signaly-variables';
import {CompareOp, CondNode, parseCond, writeCond} from './model/cond';
import {condPhrase} from './model/names';
import {useDict} from './dict';

type Kind = 'event' | 'eventnew' | 'marks' | 'music' | 'messages' | 'calm' | 'trip' | 'turn' | 'chance' | 'code' | 'var' | 'chapter' | 'screen' | 'visits' | 'entered' | 'personal' | 'digit' | 'group' | 'not' | 'raw';

const kinds: Array<[Kind, string]> = [
	['event', 'пришло событие'],
	['eventnew', 'пришло событие — каждый раз заново'],
	['code', 'на телефоне ввели код'],
	['var', 'значение в игре'],
	['chapter', 'идёт глава'],
	['visits', 'были на экране'],
	['screen', 'сейчас открыт экран'],
	['entered', 'сотрудник ввёл код'],
	['personal', 'личное значение сотрудника'],
	['marks', 'отмечено в списке'],
	['music', 'играет музыка'],
	['messages', 'есть новые сообщения'],
	['calm', 'экран можно перебить'],
	['trip', 'экспедиция'],
	['turn', 'по очереди'],
	['chance', 'случайно'],
	['digit', 'последняя цифра числа'],
	['group', 'несколько условий вместе'],
	['not', 'всё, кроме случая, когда…']
];
/** Условие события: только в нём есть смысл у «каждый раз заново». */
export const InEventContext = React.createContext(false);

const compare: Array<[CompareOp, string]> = [['eq', 'равно'], ['ne', 'не равно'], ['ge', 'не меньше'], ['le', 'не больше'], ['gt', 'больше'], ['lt', 'меньше']];

const Pick: React.FC<{label: string; onChange: (v: string) => void; options: Array<[string, string]>; value: string}> = ({label, onChange, options, value}) => (
	<select aria-label={label} className="kk-pick" onChange={e => onChange(e.target.value)} value={value}>
		{(options.some(o => o[0] === value) ? options : [[value, value || 'выберите…'] as [string, string], ...options]).map(([v, name]) => (
			<option key={v} value={v}>
				{name}
			</option>
		))}
	</select>
);

/** Поле с подсказками: события можно выбрать из известных или вписать новое. */
const Hinted: React.FC<{label: string; list: Array<[string, string]>; onChange: (v: string) => void; value: string}> = ({label, list, onChange, value}) => {
	const id = React.useMemo(() => `kk-list-${Math.random().toString(36).slice(2)}`, []);

	return (
		<>
			<input aria-label={label} className="kk-input" list={id} onChange={e => onChange(e.target.value)} placeholder="название" value={value} />
			<datalist id={id}>
				{list.map(([v, name]) => (
					<option key={v} label={name} value={v} />
				))}
			</datalist>
		</>
	);
};

const Num: React.FC<{label: string; onChange: (n: number) => void; value: number}> = ({label, onChange, value}) => (
	<input aria-label={label} className="kk-input kk-num" onChange={e => onChange(Number(e.target.value) || 0)} type="number" value={value} />
);

function kindOf(node: CondNode): Kind {
	switch (node.kind) {
		case 'group':
			return 'group';
		case 'simple':
			return node.cond.kind === 'phone' ? (node.cond.phone === 'event' && node.cond.op === 'new' ? 'eventnew' : node.cond.phone === 'event' ? 'event' : 'code') : node.cond.kind ?? 'var';
		case 'var':
		case 'chapter':
		case 'screen':
		case 'digit':
		case 'not':
			return node.kind;
		default:
			return 'raw';
	}
}

function fresh(kind: Kind, variables: KnownVariable[], screens: string[], lists: string[] = [], trip = ''): CondNode {
	const name = variables[0]?.name ?? 'x';

	switch (kind) {
		case 'event':
		case 'code':
			return {cond: {code: '', kind: 'phone', name: '', op: 'on', person: '', phone: kind}, kind: 'simple'};
		case 'eventnew':
			return {cond: {code: '', kind: 'phone', name: '', op: 'new', person: '', phone: 'event'}, kind: 'simple'};
		case 'marks':
			return {cond: {item: '', kind: 'marks', list: lists[0] ?? '', name: '', op: 'ge', value: 1}, kind: 'simple'};
		case 'messages':
			return {cond: {kind: 'messages', name: '', op: 'on'}, kind: 'simple'};
		case 'calm':
			return {cond: {kind: 'calm', name: '', op: 'on'}, kind: 'simple'};
		case 'trip':
			return {cond: {kind: 'trip', name: '', op: 'eq', stage: 'wait', trip}, kind: 'simple'};
		case 'turn':
		case 'chance':
			return {cond: {kind, name: '', of: 2, op: 'on', value: 1}, kind: 'simple'};
		case 'music':
			return {cond: {kind: 'music', name: '', op: 'on'}, kind: 'simple'};
		case 'visits':
			return {cond: {kind: 'visits', name: '', op: 'on', screen: screens[0] ?? ''}, kind: 'simple'};
		case 'entered':
			return {cond: {code: '', kind: 'entered', name: '', op: 'on', person: '1'}, kind: 'simple'};
		case 'personal':
			return {cond: {kind: 'personal', name, op: 'ge', person: '1', value: 1}, kind: 'simple'};
		case 'chapter':
			return {kind: 'chapter', op: 'ge', value: 2};
		case 'screen':
			return {kind: 'screen', op: 'eq', screen: screens[0] ?? ''};
		case 'digit':
			return {kind: 'digit', name, of: 10, op: 'eq', value: 1};
		case 'not':
			return {item: fresh('event', variables, screens), kind: 'not'};
		case 'group':
			return {items: [fresh('event', variables, screens), fresh('var', variables, screens)], join: 'or', kind: 'group'};
		default:
			return {kind: 'var', name, op: 'ge', value: 1};
	}
}

const Row: React.FC<{node: CondNode; onChange: (n: CondNode) => void; variables: KnownVariable[]}> = ({node, onChange, variables}) => {
	const lists = React.useContext(CondListsContext);
	const dict = useDict();
	const inEvent = React.useContext(InEventContext);
	const kind = kindOf(node);
	const vars = variables.map((v): [string, string] => [v.name, variableTitle(v)]);
	const people = lists.people.map((p): [string, string] => [p, dict.people[p] ?? `№ ${p}`]);
	const screens = lists.passages.map((p): [string, string] => [p, p]);
	const value = (v: VarValue | undefined, onValue: (v: VarValue) => void, name: string) =>
		variables.find(x => x.name === name)?.type === 'bool' ? (
			<Pick label="Значение" onChange={x => onValue(x === 'true')} options={[['true', 'да'], ['false', 'нет']]} value={String(v === true)} />
		) : (
			<input
				aria-label="Значение"
				className="kk-input kk-num"
				onChange={e => onValue(parseLiteral(e.target.value) ?? e.target.value)}
				value={v === undefined ? '' : String(v)}
			/>
		);
	let fields: React.ReactNode = null;

	if (node.kind === 'not') {
		// Одной строкой: «кроме случая, когда» — и само условие.
		fields = (
			<div className="kk-cond-group">
				<Row node={node.item} onChange={item => onChange({...node, item})} variables={variables} />
			</div>
		);
	} else if (node.kind === 'group') {
		fields = <Group node={node} onChange={onChange} variables={variables} />;
	} else if (node.kind === 'chapter') {
		fields = (
			<>
				<Pick label="Сравнить" onChange={op => onChange({...node, op: op as CompareOp})} options={compare} value={node.op} />
				<Num label="Глава" onChange={n => onChange({...node, value: n})} value={node.value} />
			</>
		);
	} else if (node.kind === 'screen') {
		fields = (
			<>
				<Pick label="Как" onChange={op => onChange({...node, op: op as 'eq' | 'ne'})} options={[['eq', 'именно'], ['ne', 'любой, кроме']]} value={node.op} />
				<Pick label="Экран" onChange={screen => onChange({...node, screen})} options={screens} value={node.screen} />
			</>
		);
	} else if (node.kind === 'digit') {
		fields = (
			<>
				<Pick label="Переменная" onChange={name => onChange({...node, name})} options={vars} value={node.name} />
				<Pick label="Сравнить" onChange={op => onChange({...node, op: op as CompareOp})} options={compare} value={node.op} />
				<Num label="Цифра" onChange={n => onChange({...node, value: n})} value={node.value} />
			</>
		);
	} else if (kind === 'var') {
		const v = node.kind === 'var' ? node : (node as {cond: Cond}).cond;
		const flag = node.kind === 'simple' && (node.cond.op === 'on' || node.cond.op === 'off');
		const op = flag ? (node as {cond: Cond}).cond.op : (v.op as string);

		fields = (
			<>
				<Pick label="Переменная" onChange={name => onChange(node.kind === 'var' ? {...node, name} : {...node, cond: {...(node as {cond: Cond}).cond, name}} as CondNode)} options={vars} value={v.name} />
				<Pick
					label="Сравнить"
					onChange={next =>
						onChange(
							next === 'on' || next === 'off'
								? {cond: {name: v.name, op: next}, kind: 'simple'}
								: {kind: 'var', name: v.name, op: next as CompareOp, value: flag ? 1 : (v.value as VarValue)}
						)
					}
					options={[['on', 'да'], ['off', 'нет'], ...compare]}
					value={op}
				/>
				{!flag && value(v.value as VarValue, next => onChange({kind: 'var', name: v.name, op: v.op as CompareOp, value: next}), v.name)}
			</>
		);
	} else if (node.kind === 'simple') {
		const c = node.cond;
		const set = (patch: Partial<Cond>) => onChange({cond: {...c, ...patch}, kind: 'simple'});
		const times = (
			<>
				<Pick
					label="Сколько раз"
					onChange={op => set({op: op as Cond['op'], value: op === 'ge' || op === 'eq' ? Number(c.value) || 2 : undefined})}
					options={[['on', 'было'], ['off', 'ещё не было'], ['ge', 'не меньше раз'], ['eq', 'ровно раз']]}
					value={c.op}
				/>
				{(c.op === 'ge' || c.op === 'eq') && <Num label="Раз" onChange={n => set({value: n})} value={Number(c.value) || 0} />}
			</>
		);

		fields =
			c.kind === 'phone' ? (
				<>
					<Hinted
						label={c.phone === 'event' ? 'Событие' : 'Код'}
						list={c.phone === 'event' ? Object.entries(dict.events) : lists.codes.map((x): [string, string] => [x.code, x.label])}
						onChange={code => set({code})}
						value={c.code ?? ''}
					/>
					<Pick label="От кого" onChange={person => set({person})} options={[['', 'от любого'], ...people]} value={c.person ?? ''} />
					{c.op !== 'new' && times}
				</>
			) : c.kind === 'messages' ? (
				<Pick label="Новые" onChange={op => set({op: op as Cond['op']})} options={[['on', 'есть'], ['off', 'нет']]} value={c.op} />
			) : c.kind === 'calm' ? (
				<Pick label="Экран сейчас" onChange={op => set({op: op as Cond['op']})} options={[['on', 'обычный'], ['off', 'такой, что перебивать нельзя']]} value={c.op} />
			) : c.kind === 'trip' ? (
				<>
					<Pick label="Экспедиция" onChange={trip => set({trip})} options={(lists.app?.trips ?? []).map((x): [string, string] => [x.id, x.name])} value={c.trip ?? ''} />
					<Pick label="Стадия" onChange={stage => set({stage: stage as Cond['stage']})} options={[['wait', 'собираются: ждут готовых'], ['on', 'идёт'], ['', 'не идёт']]} value={c.stage ?? ''} />
				</>
			) : c.kind === 'turn' ? (
				<>
					<Num label="Который" onChange={n => set({value: Math.max(1, n)})} value={Number(c.value) || 1} />
					из
					<Num label="Из скольких" onChange={n => set({of: Math.max(1, n)})} value={c.of ?? 1} />
					раз в
					<Num label="Минут" onChange={n => set({minutes: Math.max(1, n)})} value={c.minutes ?? 6} />
					мин
				</>
			) : c.kind === 'chance' ? (
				<>
					выпал
					<Num label="Который" onChange={n => set({value: Math.max(1, n)})} value={Number(c.value) || 1} />
					из
					<Num label="Из скольких" onChange={n => set({of: Math.max(1, n)})} value={c.of ?? 1} />
				</>
			) : c.kind === 'music' ? (
				<Pick label="Играет" onChange={op => set({op: op as Cond['op']})} options={[['on', 'играет'], ['off', 'не играет']]} value={c.op} />
			) : c.kind === 'marks' ? (
				<>
					<Hinted label="Список" list={(lists.marks ?? []).map((m): [string, string] => [m.list, m.list])} onChange={list => set({list})} value={c.list ?? ''} />
					<Pick
						label="Что отмечено"
						onChange={item => set(item ? {item, op: 'on', value: undefined} : {item, op: 'ge', value: 1})}
						options={[['', 'сколько всего'], ...((lists.marks ?? []).find(m => m.list === c.list)?.items ?? []).map((i): [string, string] => [i, `«${i}»`])]}
						value={c.item ?? ''}
					/>
					{c.item ? (
						<Pick label="Отмечено" onChange={op => set({op: op as Cond['op']})} options={[['on', 'отмечено'], ['off', 'не отмечено']]} value={c.op} />
					) : (
						<>
							<Pick label="Сравнить" onChange={op => set({op: op as Cond['op']})} options={compare.filter(o => o[0] !== 'le')} value={c.op} />
							<Num label="Сколько" onChange={n => set({value: n})} value={Number(c.value) || 0} />
						</>
					)}
				</>
			) : c.kind === 'visits' ? (
				<>
					<Pick label="Экран" onChange={screen => set({screen})} options={screens} value={c.screen ?? ''} />
					{times}
				</>
			) : c.kind === 'entered' ? (
				<>
					<Pick label="Сотрудник" onChange={person => set({person})} options={people} value={c.person ?? ''} />
					<Hinted label="Код" list={lists.codes.map((x): [string, string] => [x.code, x.label])} onChange={code => set({code})} value={c.code ?? ''} />
					<Pick label="Ввёл" onChange={op => set({op: op as Cond['op']})} options={[['on', 'ввёл'], ['off', 'не вводил']]} value={c.op} />
				</>
			) : (
				<>
					<Pick label="Сотрудник" onChange={person => set({person})} options={people} value={c.person ?? ''} />
					<Pick label="Переменная" onChange={name => set({name})} options={(lists.personal ?? []).map((n): [string, string] => [n, dict.vars[n] ?? n])} value={c.name} />
					<Pick label="Сравнить" onChange={op => set({op: op as Cond['op']})} options={compare.filter(o => o[0] !== 'le')} value={c.op} />
					<Num label="Число" onChange={n => set({value: n})} value={Number(c.value) || 0} />
				</>
			);
	} else {
		const code = node.kind === 'code' ? node.code : writeCond(node);

		fields = (
			<label className="kk-raw">
				Записано кодом — пока правится только так
				<input className="kk-input kk-code" onChange={e => onChange({code: e.target.value, kind: 'code'})} value={code} />
			</label>
		);
	}

	return (
		<div className="kk-cond-row">
			<Pick
				label="Что проверить"
				onChange={k => onChange(fresh(k as Kind, variables, lists.passages, (lists.marks ?? []).map(m => m.list), lists.app?.trips?.[0]?.id))}
				options={[...(kind === 'raw' ? [['raw', 'вставка кода'] as [Kind, string]] : []), ...kinds.filter(k => k[0] !== 'eventnew' || inEvent || kind === 'eventnew')]}
				value={kind}
			/>
			{fields}
		</div>
	);
};

const Group: React.FC<{node: Extract<CondNode, {kind: 'group'}>; onChange: (n: CondNode) => void; variables: KnownVariable[]}> = ({node, onChange, variables}) => {
	const lists = React.useContext(CondListsContext);

	return (
		<div className="kk-cond-group">
			{node.items.map((item, i) => (
				<React.Fragment key={i}>
					{i > 0 && (
						<Pick label="Связка" onChange={join => onChange({...node, join: join as 'and' | 'or'})} options={[['and', 'и'], ['or', 'или']]} value={node.join} />
					)}
					<div className="kk-cond-item">
						<Row node={item} onChange={next => onChange({...node, items: node.items.map((x, k) => (k === i ? next : x))})} variables={variables} />
						<button
							aria-label="Убрать условие"
							className="kk-x"
							disabled={node.items.length < 2}
							onClick={() => onChange(node.items.length === 2 ? node.items[1 - i] : {...node, items: node.items.filter((_, k) => k !== i)})}
							type="button"
						>
							×
						</button>
					</div>
				</React.Fragment>
			))}
			<button className="kk-link" onClick={() => onChange({...node, items: [...node.items, fresh('event', variables, lists.passages)]})} type="button">
				+ ещё условие
			</button>
		</div>
	);
};

export const CondEditor: React.FC<{expr: string; onChange: (expr: string) => void; variables: KnownVariable[]}> = ({expr, onChange, variables}) => {
	const dict = useDict();
	const lists = React.useContext(CondListsContext);
	const node = React.useMemo(() => parseCond(expr), [expr]);
	const write = (next: CondNode) => onChange(writeCond(next));

	return (
		<div className="kk-cond">
			<p className="kk-phrase">Когда {condPhrase(node, dict)}</p>
			{node.kind === 'group' ? <Group node={node} onChange={write} variables={variables} /> : <Row node={node} onChange={write} variables={variables} />}
			{node.kind !== 'group' && (
				<button className="kk-link" onClick={() => write({items: [node, fresh('event', variables, lists.passages)], join: 'and', kind: 'group'})} type="button">
					+ ещё условие
				</button>
			)}
		</div>
	);
};
