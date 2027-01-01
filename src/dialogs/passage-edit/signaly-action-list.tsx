// «Twine СИГНАЛЫ»: список действий по порядку — общий для формы «Ссылка /
// кнопка» (шаг 3.2) и окна «Горячие клавиши» (шаг 3.3). Внутри «Если … то …
// иначе …» и «Через N секунд» — свои списки (ответ автора 7А). Всё — обычные
// команды SugarCube (см. util/signaly/signaly-actions.ts).

import {IconArrowDown, IconArrowUp, IconTrash} from '@tabler/icons';
import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {IconButton} from '../../components/control/icon-button';
import {
	Action,
	ActionType,
	AudioAct,
	AudioAction,
	AudioWho,
	DelayAction,
	DialogAction,
	IfAction,
	newAction,
	SetAction,
	SignalAction,
	TimerAction,
	MusicAction,
	MusicOp,
	musicOps,
	NetAction,
	NetOp,
	netModules,
	netModuleStates,
	netOps,
	netRoomStates,
	netPersonal,
	PersonalAction
} from '../../util/signaly/signaly-actions';
import {parseExpr, writeExpr} from '../../util/signaly/signaly-logic';
import {Value} from '../../util/signaly/signaly-screen-blocks';
import {AudioInit} from '../../util/signaly/signaly-sounds';
import {KnownVariable, parseLiteral, variableTitle, VarValue} from '../../util/signaly/signaly-variables';
import {
	CheckField,
	ChoiceField,
	RangeField,
	TextField
} from '../signaly-appearance/signaly-appearance-fields';
import {AreaField} from './signaly-block-panel';
import {MarkupContext} from './signaly-markup-context';
import {CondEditorContext, CondListsContext, CondRows} from './signaly-logic-form';
import {ScreenMusicFields} from './signaly-screen-music-form';
import {EventField} from '../signaly-app/signaly-event-field';
import {lightOps} from '../../util/signaly/signaly-app-light';
import {LightMoment} from '../signaly-app/signaly-app-light-fields';

type L = (key: string, options?: Record<string, unknown>) => string;

/** Действие «Музыка» (шаг 7.1): что сделать с общим плеером каталога «Музыка». */
const MusicActionFields: React.FC<{action: MusicAction; l: L; onChange: (patch: Partial<MusicAction>) => void}> = props => {
	const {action, l, onChange} = props;
	const lists = React.useContext(CondListsContext);
	const names = action.op === 'track' ? lists.tracks ?? [] : action.op === 'folder' ? lists.folders ?? [] : [];

	return (
		<>
			<ChoiceField
				label={l('music.op')}
				onChange={op =>
					onChange({
						op: op as MusicOp,
						target: op === 'toggle' || op === 'section' ? 'ambient' : op === 'track' || op === 'folder' ? '' : '',
						amount: op === 'volume' ? 30 : op === 'louder' || op === 'quieter' ? 5 : op === 'auto' ? -1 : 0
					})
				}
				options={musicOps.map(op => ({label: l(`music.ops.${op}`), value: op}))}
				value={action.op}
			/>
			{(action.op === 'track' || action.op === 'folder') && (
				<ChoiceField
					hint={names.length ? undefined : l('music.noCatalog')}
					label={l(action.op === 'track' ? 'music.track' : 'music.folder')}
					onChange={target => onChange({target})}
					options={[...new Set([action.target, ...names])].filter(Boolean).map(n => ({label: n, value: n}))}
					value={action.target}
				/>
			)}
			{(action.op === 'toggle' || action.op === 'section') && (
				<ChoiceField
					hint={action.op === 'toggle' ? l('music.toggleHint') : undefined}
					label={l('music.section')}
					onChange={target => onChange({target})}
					options={['ambient', 'radio'].map(v => ({label: l(`music.sections.${v}`), value: v}))}
					value={action.target === 'radio' ? 'radio' : 'ambient'}
				/>
			)}
			{(action.op === 'volume' || action.op === 'louder' || action.op === 'quieter') && (
				<RangeField
					label={l(action.op === 'volume' ? 'music.volume' : 'music.step')}
					max={99}
					min={action.op === 'volume' ? 0 : 1}
					onChange={amount => onChange({amount})}
					unit=""
					value={action.amount}
				/>
			)}
			{action.op === 'auto' && (
				<ChoiceField
					label={l('music.auto')}
					onChange={v => onChange({amount: Number(v)})}
					options={['1', '0', '-1'].map(v => ({label: l(`music.autos.${v === '-1' ? 'toggle' : v === '1' ? 'on' : 'off'}`), value: v}))}
					value={String(action.amount)}
				/>
			)}
			<div className="signaly-field-hint">{l(`music.hints.${action.op}`)}</div>
		</>
	);
};

const netBGroups: NetOp[][] = [['notify', 'alarm', 'ask'], ['open', 'countdown']];
const sameB = (a: NetOp, b: NetOp) => netBGroups.some(g => g.includes(a) && g.includes(b));

/** «Телефонам: …» (сессия 31): команда телефонам игроков через центр сети приложения. */
const NetActionFields: React.FC<{action: NetAction; l: L; codes?: boolean; onChange: (patch: Partial<NetAction>) => void}> = props => {
	const {action, l, codes, onChange} = props;
	const lists = React.useContext(CondListsContext);
	const op = action.op;
	const toMode = action.to === 'self' ? 'self' : action.to.trim() ? 'list' : 'all';
	const textA = (label: string, hint?: string) => <TextField hint={hint} label={label} onChange={a => onChange({a})} value={action.a} />;
	const textB = (label: string, hint?: string) => <TextField hint={hint} label={label} onChange={b => onChange({b})} value={action.b} />;
	const number = (label: string) => (
		<TextField label={label} onChange={a => onChange({a: a.replace(/[^0-9]/g, '')})} value={action.a} />
	);

	return (
		<>
			<ChoiceField
				label={l('net.op')}
				onChange={next =>
					onChange({
						op: next as NetOp,
						a:
							next === 'chapter'
								? '2'
								: next === 'countdown'
								? '300'
								: next === 'module'
								? 'chat'
								: next === 'lock'
								? 'on'
								: next === 'final'
								? 'wait'
								: next === 'censor'
								? '60'
								: next === 'room'
								? lists.app?.rooms?.[0]?.id ?? ''
								: next === 'notify' || next === 'alarm' || next === 'ask'
								? action.a || 'ТЕРМИНАЛ'
								: next === 'glitch'
								? lists.app?.glitches[0] ?? ''
								: '',
						// текст уведомления и аварии — одно, заголовок окна блоков и отсчёта — другое
						b: next === 'module' ? 'on' : next === 'light' ? 'flash' : next === 'room' ? 'open' : next === 'lock' ? 'ask' : sameB(op, next as NetOp) ? action.b : ''
					})
				}
				options={netOps.map(o => ({label: l(`net.ops.${o}`), value: o}))}
				value={op}
			/>
			{(op === 'notify' || op === 'alarm' || op === 'ask') && textA(l('net.title'))}
			{(op === 'notify' || op === 'alarm' || op === 'ask') && textB(l('net.text'))}
			{/* Экспресс Т18 (06, 176; 874): запрос персонажу, статус отсека. */}
			{op === 'ask' && <TextField hint={l('net.askHint')} label={l('net.askYes')} onChange={yes => onChange({yes})} value={action.yes ?? ''} />}
			{op === 'ask' && <TextField label={l('net.askNo')} onChange={no => onChange({no})} value={action.no ?? ''} />}
			{op === 'room' && (
				<ChoiceField
					label={l('net.room')}
					onChange={a => onChange({a})}
					options={[
						...(lists.app?.rooms?.some(r => r.id === action.a) ? [] : [{label: action.a || l('net.roomNone'), value: action.a}]),
						...(lists.app?.rooms ?? []).map(r => ({label: r.name, value: r.id}))
					]}
					value={action.a}
				/>
			)}
			{op === 'room' && <ChoiceField label={l('net.roomSt')} onChange={b => onChange({b})} options={netRoomStates.map(value => ({label: l(`net.roomStates.${value}`), value}))} value={action.b} />}
			{/* Сессия 40 (Т31-5 А): уведомление — в бегущую строку телефонов и проходов. */}
			{op === 'notify' && (
				<CheckField
					hint={l('net.tickerHint')}
					label={l('net.ticker')}
					onChange={ticker => onChange(ticker ? {ticker} : {ticker: undefined, repeat: undefined})}
					value={!!action.ticker}
				/>
			)}
			{op === 'notify' && action.ticker && (
				<TextField
					hint={l('net.repeatHint')}
					label={l('net.repeat')}
					onChange={v => onChange({repeat: v.trim() === '' ? undefined : Math.max(0, Math.round(Number(v.replace(/[^0-9]/g, '')) || 0))})}
					value={action.repeat === undefined ? '' : String(action.repeat)}
				/>
			)}
			{op === 'open' && textA(l('net.blocks'), lists.app?.blocks.length ? l('net.blocksFromApp', {list: lists.app.blocks.join(', ')}) : l('net.blocksHint'))}
			{op === 'open' && textB(l('net.openTitle'))}
			{(op === 'glitch' || op === 'fix') &&
				(lists.app?.glitches.length ? (
					// Сессия 32: сбои — списком из данных приложения в истории (название должно совпасть).
					<ChoiceField
						label={l('net.glitch')}
						onChange={a => onChange({a})}
						options={[
							...(op === 'fix' ? [{label: l('net.allGlitches'), value: ''}] : []),
							...lists.app.glitches.map(g => ({label: g, value: g})),
							...(action.a && !lists.app.glitches.includes(action.a) ? [{label: l('net.unknownGlitch', {name: action.a}), value: action.a}] : [])
						]}
						value={action.a}
					/>
				) : (
					textA(l('net.glitch'), l(op === 'fix' ? 'net.fixHint' : 'net.glitchHint'))
				))}
			{/* Экспресс Т19 (06, 354; П-155): фильтр цензуры телефонов. */}
			{op === 'censor' && (
				<ChoiceField
					hint={l('net.censorHint')}
					label={l('net.censor')}
					onChange={v => onChange({a: v === 'hold' ? '60' : v})}
					options={['hold', 'off', 'on'].map(value => ({label: l(`net.censorN.${value}`), value}))}
					value={/^(on|off)$/.test(action.a) ? action.a : 'hold'}
				/>
			)}
			{/* Экспресс Т25 (06, 867): после эпилога — блокировка приложений. */}
			{op === 'lock' && <ChoiceField label={l('net.lock')} onChange={a => onChange({a})} options={['on', 'off'].map(value => ({label: l(`net.lockN.${value}`), value}))} value={action.a === 'off' ? 'off' : 'on'} />}
			{op === 'lock' && <CheckField label={l('net.lockAsk')} onChange={ask => onChange({b: ask ? 'ask' : ''})} value={action.b === 'ask'} />}
			{/* Экспресс Т27 (06, 203, 204): финал на телефонах; письма вернулись. */}
			{op === 'final' && <ChoiceField hint={l('net.finalHint')} label={l('net.final')} onChange={a => onChange({a, b: ''})} options={['wait', 'after', 'off'].map(value => ({label: l(`net.finalN.${value}`), value}))} value={/^(after|off)$/.test(action.a) ? action.a : 'wait'} />}
			{op === 'final' && action.a === 'after' && <ChoiceField label={l('net.finalEnd')} onChange={b => onChange({b: b === '0' ? '' : b})} options={['0', 'vote', '1', '2', '3'].map(value => ({label: l(`net.finalEnds.${value}`), value}))} value={action.b || '0'} />}
			{/* Экспресс С3-4 (app/05, П-181): свет на ленте. */}
			{op === 'light' && <ChoiceField hint={l('net.lightHint')} label={l('net.light')} onChange={b => onChange({b, sec: undefined, ...(b === 'auto' ? {a: ''} : {})})} options={lightOps.map(value => ({label: l(`net.lightN.${value}`), value}))} value={lightOps.includes(action.b) ? action.b : 'flash'} />}
			{op === 'light' && action.b !== 'auto' && <LightMoment label={l('net.lightKey')} lights={lists.app?.lights ?? []} none={l('net.lightNone')} onChange={a => onChange({a})} value={action.a} />}
			{op === 'light' && action.b === 'flash' && <TextField hint={l('net.lightSecHint')} label={l('net.seconds')} onChange={v => onChange({sec: Number(v.replace(/[^0-9]/g, '')) || undefined})} value={action.sec ? String(action.sec) : ''} />}
			{op === 'letterback' && <div className="signaly-field-hint">{l('net.letterbackHint')}</div>}
			{op === 'censor' && !/^(on|off)$/.test(action.a) && number(l('net.seconds'))}
			{op === 'chapter' && number(l('net.chapter'))}
			{op === 'countdown' && number(l('net.seconds'))}
			{op === 'countdown' && textB(l('net.title'))}
			{op === 'module' && (
				<ChoiceField
					label={l('net.module')}
					onChange={a => onChange({a})}
					options={[...new Set([...netModules, action.a])].filter(Boolean).map(m => ({label: l(`net.modules.${m}`, {defaultValue: m}), value: m}))}
					value={action.a}
				/>
			)}
			{op === 'module' && (
				<ChoiceField
					label={l('net.state')}
					onChange={b => onChange({b})}
					options={netModuleStates.map(s => ({label: l(`net.states.${s}`), value: s}))}
					value={action.b}
				/>
			)}
			{op === 'event' && lists.app?.hints?.length ? (
				<EventField hint={l('net.eventHint')} hints={lists.app.hints} label={l('net.event')} onChange={a => onChange({a})} value={action.a} />
			) : (
				op === 'event' && textA(l('net.event'), lists.app?.events.length ? l('net.eventsFromApp', {list: lists.app.events.join(', ')}) : l('net.eventHint'))
			)}
			{/* Конструктор-02: событие — только один раз за игру. */}
			{op === 'event' && <CheckField hint={l('net.onceHint')} label={l('net.once')} onChange={once => onChange({once: once || undefined})} value={!!action.once} />}
			{netPersonal.includes(op) && (
				<ChoiceField
					label={l('net.to')}
					onChange={mode => onChange({to: mode === 'self' ? 'self' : mode === 'list' ? lists.people[0] ?? '1' : ''})}
					options={[
						{label: l('net.toAll'), value: 'all'},
						...(codes || toMode === 'self' ? [{label: l('net.toSelf'), value: 'self'}] : []),
						{label: l('net.toList'), value: 'list'}
					]}
					value={toMode}
				/>
			)}
			{netPersonal.includes(op) && toMode === 'list' && (
				<TextField
					hint={lists.people.length ? l('net.peopleHint', {people: lists.people.join(', ')}) : l('net.noPeople')}
					label={l('net.people')}
					onChange={to => onChange({to: to.replace(/[^0-9A-Za-zА-Яа-яЁё_, -]/g, '')})}
					value={action.to}
				/>
			)}
			<div className="signaly-field-hint">{l(`net.hints.${op}`)}</div>
		</>
	);
};

/** Конструктор-02: «Отметить в списке» — список и строка: из уже записанных в истории или свои. */
const MarkFields: React.FC<{item: string; l: L; list: string; off: boolean; onChange: (patch: {item?: string; list?: string; off?: boolean}) => void}> = ({item, l, list, off, onChange}) => {
	const known = React.useContext(CondListsContext).marks ?? [];
	const field = (key: 'item' | 'list', value: string, options: string[]) => (
		<TextField hint={l(`mark.${key}Hint`)} label={l(`mark.${key}`)} list={options.map(o => ({label: o, value: o}))} onChange={v => onChange({[key]: v})} value={value} />
	);

	return (
		<>
			{field('list', list, known.map(k => k.list))}
			{field('item', item, known.find(k => k.list === list)?.items ?? [])}
			<CheckField label={l('mark.off')} onChange={on => onChange({off: on || undefined})} value={off} />
		</>
	);
};

/** Конструктор-04: «Лист опознан» — какие красные листы отметить; их может быть несколько. */
const SheetFields: React.FC<{ids: string[]; l: L; onChange: (ids: string[]) => void}> = ({ids, l, onChange}) => {
	const known = React.useContext(CondListsContext).app?.sheets ?? [];
	const all = [...known, ...ids.filter(id => id && !known.some(s => s.id === id)).map(id => ({id, name: id}))];

	return (
		<>
			<div className="signaly-field-hint">{all.length ? l('sheet.hint') : l('sheet.none')}</div>
			{all.map(s => (
				<CheckField key={s.id} label={s.name} onChange={on => onChange(on ? [...ids.filter(Boolean), s.id] : ids.filter(id => id !== s.id))} value={ids.includes(s.id)} />
			))}
		</>
	);
};

export const actionTypes: ActionType[] = [
	'set',
	'progress',
	'audio',
	'signal',
	'dialog',
	'timer',
	'stop',
	'if',
	'delay',
	'back',
	'goto',
	'music',
	'screenmusic',
	'net',
	'got',
	'qr',
	'record',
	'mark',
	'sheet',
	'aftervideo',
	'again',
	'say',
	'cascade',
	'replace',
	'personal',
	'code'
];

/** Сессия 40 (Т31-2 А): «Личная переменная» — +N или записать у вводящего, у сотрудника №… или у всех. */
const PersonalActionFields: React.FC<{action: PersonalAction; l: L; codes?: boolean; onChange: (patch: Partial<PersonalAction>) => void}> = props => {
	const {action, l, codes, onChange} = props;
	const lists = React.useContext(CondListsContext);
	const names = lists.personal ?? [];
	const mode = action.who === 'all' ? 'all' : action.who ? 'one' : 'self';

	return (
		<>
			<ChoiceField
				hint={names.length ? undefined : l('personal.none')}
				label={l('personal.name')}
				onChange={name => onChange({name})}
				options={[...new Set([...names, action.name])].filter(Boolean).map(n => ({label: `$${n}`, value: n}))}
				value={action.name}
			/>
			<ChoiceField
				label={l('personal.op')}
				onChange={op => onChange({op: op as 'add' | 'set', value: op === 'add' ? Number(action.value) || 1 : action.value})}
				options={[
					{label: l('personal.add'), value: 'add'},
					{label: l('personal.set'), value: 'set'}
				]}
				value={action.op}
			/>
			<TextField
				label={l(action.op === 'add' ? 'personal.amount' : 'personal.value')}
				onChange={v => {
					const t = v.trim().replace(',', '.');

					onChange({value: action.op === 'add' ? Number(t) || 0 : t === 'true' || t === 'false' ? t === 'true' : t !== '' && isFinite(Number(t)) ? Number(t) : v});
				}}
				value={String(action.value)}
			/>
			<ChoiceField
				label={l('personal.who')}
				onChange={m => onChange({who: m === 'all' ? 'all' : m === 'one' ? lists.people[0] ?? '1' : ''})}
				options={[
					...(codes || mode === 'self' ? [{label: l('personal.self'), value: 'self'}] : []),
					{label: l('personal.one'), value: 'one'},
					{label: l('personal.all'), value: 'all'}
				]}
				value={mode}
			/>
			{mode === 'one' && (
				<ChoiceField
					label={l('personal.person')}
					onChange={who => onChange({who})}
					options={[...new Set([...lists.people, action.who])].filter(Boolean).map(p => ({label: `№${p}`, value: p}))}
					value={action.who}
				/>
			)}
			<div className="signaly-field-hint">{l(mode === 'self' ? 'personal.selfHint' : 'personal.hint')}</div>
		</>
	);
};

/** Что нужно спискам действий: переменные, звуки, экраны, файлы папки игры. */
export interface ActionContext {
	variables: KnownVariable[];
	audio: AudioInit;
	passages: string[];
	/** Имя открытого пассажа (для «перейти» по умолчанию). */
	current: string;
	fileChoice: (label: string, value: string, files: string[], onChange: (value: string) => void, none?: string) => React.ReactNode;
	audioFiles: string[];
	/** Список действий кода из общей таблицы: есть «Прогресс вводящего +N» (шаг 3.4). */
	codes?: boolean;
}

export interface ActionListProps extends ActionContext {
	actions: Action[];
	onChange: (actions: Action[]) => void;
	/** Вложенный список (внутри «Если» или «Через N секунд»). */
	nested?: boolean;
}

/** Число из поля; пусто или не число — undefined. */
export function numberOf(input: string) {
	const n = Number(input.replace(',', '.'));

	return input.trim() !== '' && isFinite(n) ? n : undefined;
}

const percentOf = (level: number | undefined, fallback: number) =>
	level === undefined ? fallback : Math.round(level * 1000) / 10;

export const ActionList: React.FC<ActionListProps> = props => {
	const {actions, audio, audioFiles, codes, current, fileChoice, nested, onChange, passages, variables} = props;
	const {t} = useTranslation();
	const l: L = (key, options) => t(`signaly.actions.${key}`, options);
	const lists = React.useContext(CondListsContext);
	const CondEditor = React.useContext(CondEditorContext);
	// Конструктор-05: в конструкторе новых «команд» не предлагаем — кода в игре больше нет.
	const Markup = React.useContext(MarkupContext);
	const units = (key: string) => t(`signaly.appearance.units.${key}`);
	const setActions = onChange;
	const change = (index: number, action: Action) =>
		setActions(actions.map((a, i) => (i === index ? action : a)));
	const edit = <T extends Action>(index: number, a: T, patch: Partial<T>) =>
		change(index, {...a, ...patch, raw: undefined});
	const passageChoice = (label: string, value: string, onChange: (v: string) => void, none?: string) => (
		<ChoiceField
			label={label}
			onChange={onChange}
			options={[...(none !== undefined ? [{label: none, value: ''}] : []), ...passages.map(p => ({label: p, value: p}))]}
			value={value}
		/>
	);
	const otherPassage = passages.find(p => p !== current) ?? '';
	const sub = (list: Action[], onList: (next: Action[]) => void) => (
		<ActionList {...props} actions={list} nested onChange={onList} />
	);

	/* ----- Одно действие ----- */

	const setForm = (index: number, a: SetAction) => {
		const type = variables.find(v => v.name === a.name)?.type;
		const value = (input: string): VarValue =>
			type === 'text' ? input : type === 'number' ? numberOf(input) ?? input : parseLiteral(input) ?? input;

		return (
			<>
				<ChoiceField
					label={l('set.variable')}
					onChange={name => edit(index, a, {name})}
					options={[
						...variables.map(v => ({label: variableTitle(v), value: v.name})),
						...(variables.some(v => v.name === a.name) ? [] : [{label: `$${a.name}`, value: a.name}])
					]}
					value={a.name}
				/>
				<ChoiceField
					label={l('set.op')}
					onChange={op =>
						edit(index, a, {
							op: op as SetAction['op'],
							value:
								op === 'toggle'
									? undefined
									: op === 'to'
									? a.value ?? (type === 'bool' ? true : type === 'text' ? '' : 0)
									: typeof a.value === 'number'
									? a.value
									: 1
						})
					}
					options={(['to', 'add', 'sub', 'toggle'] as const).map(op => ({label: l(`set.ops.${op}`), value: op}))}
					value={a.op}
				/>
				{a.op === 'to' &&
					(type === 'bool' ? (
						<ChoiceField
							label={l('set.value')}
							onChange={v => edit(index, a, {value: v === 'true'})}
							options={[
								{label: t('signaly.logic.yes'), value: 'true'},
								{label: t('signaly.logic.no'), value: 'false'}
							]}
							value={String(a.value === true)}
						/>
					) : (
						<TextField
							hint={type ? undefined : l('set.valueHint')}
							label={l('set.value')}
							onChange={v => edit(index, a, {value: value(v)})}
							value={a.value === undefined ? '' : String(a.value)}
						/>
					))}
				{(a.op === 'add' || a.op === 'sub') && (
					<TextField
						label={l('set.by')}
						onChange={v => edit(index, a, {value: numberOf(v) ?? 0})}
						value={String(a.value ?? 1)}
					/>
				)}
			</>
		);
	};

	const audioForm = (index: number, a: AudioAction) => {
		const who = a.who;
		const whoKind = who.kind;
		const playlist = whoKind === 'playlist';
		const ids = (kind: string) =>
			kind === 'track'
				? audio.tracks.map(x => x.id)
				: kind === 'group'
				? audio.groups.map(x => x.id)
				: audio.lists.map(x => x.id);
		const setWho = (next: AudioWho) => {
			const nextPlaylist = next.kind === 'playlist';

			edit(index, a, {
				who: next,
				act: a.act === 'skip' && !nextPlaylist ? 'play' : a.act,
				time: nextPlaylist ? undefined : a.time
			});
		};

		return (
			<>
				<ChoiceField
					label={l('audio.who')}
					onChange={kind => {
						if (kind === 'track' || kind === 'group' || kind === 'playlist') {
							setWho({kind, id: ids(kind)[0] ?? ''});
						} else if (kind === 'other') {
							setWho({kind, selector: ':all'});
						} else {
							setWho({kind: kind as 'playing' | 'paused' | 'all'});
						}
					}}
					options={['track', 'group', 'playlist', 'playing', 'paused', 'all', 'other'].map(k => ({
						label: l(`audio.whos.${k}`),
						value: k
					}))}
					value={whoKind}
				/>
				{(who.kind === 'track' || who.kind === 'group' || who.kind === 'playlist') && (
					<ChoiceField
						hint={ids(who.kind).length === 0 ? l('audio.noSounds') : undefined}
						label={l(`audio.names.${who.kind}`)}
						onChange={id => setWho({kind: who.kind, id})}
						options={ids(who.kind).map(id => ({label: id, value: id}))}
						value={who.id}
					/>
				)}
				{(who.kind === 'playing' || who.kind === 'paused' || who.kind === 'all') && (
					<ChoiceField
						label={l('audio.except')}
						onChange={except => setWho({kind: who.kind, ...(except ? {except} : {})})}
						options={[{label: l('audio.exceptNone'), value: ''}, ...audio.groups.map(g => ({label: g.id, value: g.id}))]}
						value={who.except ?? ''}
					/>
				)}
				{who.kind === 'other' && (
					<TextField
						hint={l('audio.selectorHint')}
						label={l('audio.selector')}
						onChange={selector => setWho({kind: 'other', selector})}
						value={who.selector}
					/>
				)}
				<ChoiceField
					label={l('audio.act')}
					onChange={act =>
						edit(index, a, {
							act: act as AudioAct,
							level: act === 'fade' ? a.level ?? 0.5 : undefined,
							over: act === 'fade' ? a.over : undefined
						})
					}
					options={(['play', 'pause', 'stop', 'fade', ...(playlist ? ['skip'] : []), ''] as const).map(act => ({
						label: l(`audio.acts.${act || 'none'}`),
						value: act
					}))}
					value={a.act}
				/>
				{a.act === 'fade' && (
					<>
						<RangeField
							label={l('audio.level')}
							max={100}
							min={0}
							onChange={v => edit(index, a, {level: v / 100})}
							unit="%"
							value={percentOf(a.level, 50)}
						/>
						<TextField
							hint={l('audio.overHint')}
							label={l('audio.over')}
							onChange={v => edit(index, a, {over: numberOf(v)})}
							value={a.over === undefined ? '' : String(a.over)}
						/>
					</>
				)}
				<CheckField
					label={l('audio.setVolume')}
					onChange={on => edit(index, a, {volume: on ? 1 : undefined})}
					value={a.volume !== undefined}
				/>
				{a.volume !== undefined && (
					<RangeField
						label={l('audio.volume')}
						max={100}
						min={0}
						onChange={v => edit(index, a, {volume: v / 100})}
						unit="%"
						value={percentOf(a.volume, 100)}
					/>
				)}
				<ChoiceField
					label={l('audio.loop')}
					onChange={v => edit(index, a, {loop: v === '' ? undefined : v === 'on'})}
					options={['', 'on', 'off'].map(v => ({label: l(`audio.loops.${v || 'keep'}`), value: v}))}
					value={a.loop === undefined ? '' : a.loop ? 'on' : 'off'}
				/>
				{!playlist && (
					<>
						<CheckField
							hint={l('audio.timeHint')}
							label={l('audio.setTime')}
							onChange={on => edit(index, a, {time: on ? 0 : undefined})}
							value={a.time !== undefined}
						/>
						{a.time !== undefined && (
							<TextField
								label={l('audio.time')}
								onChange={v => edit(index, a, {time: numberOf(v) ?? 0})}
								value={String(a.time)}
							/>
						)}
					</>
				)}
			</>
		);
	};

	const dialogForm = (index: number, a: DialogAction) => (
		<>
			<TextField label={t('signaly.blocks.dialog.heading')} onChange={title => edit(index, a, {title})} value={a.title} />
			<ChoiceField
				label={t('signaly.blocks.dialog.content')}
				onChange={v => edit(index, a, {passage: v === 'passage' ? otherPassage : '', text: v === 'passage' ? '' : a.text})}
				options={[
					{label: t('signaly.blocks.dialog.ownText'), value: 'text'},
					{label: t('signaly.blocks.dialog.fromPassage'), value: 'passage'}
				]}
				value={a.passage ? 'passage' : 'text'}
			/>
			{a.passage ? (
				passageChoice(t('signaly.blocks.dialog.passage'), a.passage, passage => edit(index, a, {passage}))
			) : (
				<AreaField
					hint={t('signaly.blocks.contentHint')}
					label={t('signaly.blocks.dialog.text')}
					markup
					onChange={v => edit(index, a, {text: v})}
					value={a.text}
				/>
			)}
			<ChoiceField
				label={t('signaly.blocks.dialog.close')}
				onChange={v =>
					edit(index, a, {
						close: v === 'cross' ? '' : (v as 'ok' | 'time'),
						seconds: v === 'time' ? a.seconds ?? 5 : undefined,
						ok: v === 'ok' ? a.ok ?? t('signaly.blocks.dialog.okDefault') : undefined
					})
				}
				options={['cross', 'ok', 'time'].map(v => ({label: t(`signaly.blocks.dialog.closes.${v}`), value: v}))}
				value={a.close || 'cross'}
			/>
			{a.close === 'ok' && (
				<TextField label={t('signaly.blocks.dialog.ok')} onChange={ok => edit(index, a, {ok})} value={a.ok ?? ''} />
			)}
			{a.close === 'time' && (
				<RangeField
					label={l('dialogSeconds')}
					max={60}
					min={1}
					onChange={seconds => edit(index, a, {seconds})}
					unit={units('seconds')}
					value={a.seconds ?? 5}
				/>
			)}
		</>
	);

	const timerForm = (index: number, a: TimerAction) => {
		const v = a.values;
		const str = (key: string) => (v[key] === undefined ? '' : String(v[key]));
		const set = (patch: Record<string, Value | undefined>) => edit(index, a, {values: {...v, ...patch}});
		const end =
			v.goto !== undefined
				? 'goto'
				: v.sound !== undefined
				? 'sound'
				: v.title !== undefined || v.passage !== undefined || v.text !== undefined
				? 'dialog'
				: 'none';
		const lb = (key: string) => t(`signaly.blocks.timer.${key}`);
		const range = (key: string, max: number, unit: string) => (
			<RangeField
				label={lb(key)}
				max={max}
				min={0}
				onChange={n => set({[key]: n})}
				unit={unit}
				value={typeof v[key] === 'number' ? (v[key] as number) : 0}
			/>
		);

		return (
			<>
				<TextField hint={l('timerNameHint')} label={lb('name')} onChange={name => set({name})} value={str('name')} />
				{range('hours', 23, lb('h'))}
				{range('minutes', 59, lb('m'))}
				{range('seconds', 59, lb('s'))}
				<ChoiceField
					label={lb('end')}
					onChange={value =>
						set({
							goto: value === 'goto' ? otherPassage : undefined,
							title: value === 'dialog' ? lb('endTitle') : undefined,
							text: value === 'dialog' ? lb('endText') : undefined,
							passage: undefined,
							sound: value === 'sound' ? audioFiles[0] ?? '' : undefined
						})
					}
					options={['goto', 'dialog', 'sound', 'none'].map(value => ({label: lb(`ends.${value}`), value}))}
					value={end}
				/>
				{end === 'goto' && passageChoice(lb('goto'), str('goto'), goto => set({goto}))}
				{end === 'dialog' && (
					<>
						<TextField label={t('signaly.blocks.dialog.heading')} onChange={title => set({title})} value={str('title')} />
						<ChoiceField
							label={t('signaly.blocks.dialog.content')}
							onChange={value =>
								set({
									passage: value === 'passage' ? otherPassage : undefined,
									text: value === 'passage' ? undefined : str('text')
								})
							}
							options={[
								{label: t('signaly.blocks.dialog.ownText'), value: 'text'},
								{label: t('signaly.blocks.dialog.fromPassage'), value: 'passage'}
							]}
							value={v.passage !== undefined ? 'passage' : 'text'}
						/>
						{v.passage !== undefined ? (
							passageChoice(t('signaly.blocks.dialog.passage'), str('passage'), passage => set({passage}))
						) : (
							<AreaField label={t('signaly.blocks.dialog.text')} markup onChange={value => set({text: value})} value={str('text')} />
						)}
					</>
				)}
				{end === 'sound' && fileChoice(lb('sound'), str('sound'), audioFiles, sound => set({sound}))}
			</>
		);
	};

	const signalForm = (index: number, a: SignalAction) => (
		<>
			{fileChoice(l('signal.file'), a.src, audioFiles, src => edit(index, a, {src}))}
			<RangeField
				label={l('signal.volume')}
				max={100}
				min={0}
				onChange={volume => edit(index, a, {volume})}
				unit="%"
				value={a.volume}
			/>
			<CheckField hint={l('signal.keepHint')} label={l('signal.keep')} onChange={keep => edit(index, a, {keep})} value={a.keep} />
			<CheckField
				hint={l('signal.duckHint')}
				label={l('signal.duck')}
				onChange={on =>
					edit(index, a, on ? {duck: audio.groups[0]?.id ?? ':playing', duckTo: 30} : {duck: undefined, duckTo: undefined})
				}
				value={!!a.duck}
			/>
			{!!a.duck && (
				<>
					<ChoiceField
						label={l('signal.duckWho')}
						onChange={duck => edit(index, a, {duck})}
						options={[
							...[...new Set([...audio.groups.map(g => g.id), ...(a.duck === ':playing' || a.duck === ':music' ? [] : [a.duck])])].map(id => ({
								label: id,
								value: id
							})),
							{label: l('signal.duckMusic'), value: ':music'},
							{label: l('signal.duckAll'), value: ':playing'}
						]}
						value={a.duck}
					/>
					<RangeField
						hint={l('signal.duckToHint')}
						label={l('signal.duckTo')}
						max={100}
						min={0}
						onChange={duckTo => edit(index, a, {duckTo})}
						unit="%"
						value={a.duckTo ?? 30}
					/>
				</>
			)}
			<div className="signaly-field-hint">{l('signal.hint')}</div>
		</>
	);

	const ifForm = (index: number, a: IfAction) => {
		const parsed = parseExpr(a.expr);

		return (
			<>
				{CondEditor ? (
					<CondEditor expr={a.expr} onChange={expr => edit(index, a, {expr})} variables={variables} />
				) : parsed && parsed.conds.length > 0 ? (
					<CondRows
						conds={parsed.conds}
						join={parsed.join}
						onChange={(conds, join) => edit(index, a, {expr: writeExpr(conds, join)})}
						variables={variables}
					/>
				) : (
					<>
						<div className="signaly-field-hint">{t('signaly.logic.cond.code')}</div>
						<TextField label={t('signaly.logic.cond.expr')} onChange={expr => edit(index, a, {expr})} value={a.expr} />
					</>
				)}
				<h5 className="signaly-block-subtitle">{l('if.then')}</h5>
				{sub(a.then, then => edit(index, a, {then}))}
				<CheckField
					label={l('if.else')}
					onChange={on => {
						if (on || !a.else?.length || window.confirm(l('if.confirmNoElse'))) {
							edit(index, a, {else: on ? [] : undefined});
						}
					}}
					value={a.else !== undefined}
				/>
				{a.else !== undefined && (
					<>
						<h5 className="signaly-block-subtitle">{l('if.otherwise')}</h5>
						{sub(a.else, other => edit(index, a, {else: other}))}
					</>
				)}
			</>
		);
	};

	const delayForm = (index: number, a: DelayAction) => (
		<>
			<TextField
				hint={l('delay.hint')}
				label={l('delay.seconds')}
				onChange={v => edit(index, a, {seconds: Math.max(0, numberOf(v) ?? 0)})}
				value={String(a.seconds)}
			/>
			<h5 className="signaly-block-subtitle">{l('delay.then')}</h5>
			{sub(a.actions, list => edit(index, a, {actions: list}))}
		</>
	);

	const actionBody = (index: number, a: Action) => {
		switch (a.type) {
			case 'signal':
				return signalForm(index, a);
			case 'if':
				return ifForm(index, a);
			case 'delay':
				return delayForm(index, a);
			case 'set':
				return setForm(index, a);
			case 'audio':
				return audioForm(index, a);
			case 'dialog':
				return dialogForm(index, a);
			case 'timer':
				return timerForm(index, a);
			case 'progress':
				return (
					<TextField
						hint={l('progressHint')}
						label={l('progress')}
						onChange={v => edit(index, a, {amount: numberOf(v) ?? 0})}
						value={String(a.amount)}
					/>
				);
			case 'back':
				return <div className="signaly-field-hint">{l('backHint')}</div>;
			case 'music':
				return <MusicActionFields action={a} l={l} onChange={patch => edit(index, a, patch)} />;
			case 'net':
				return <NetActionFields action={a} codes={codes} l={l} onChange={patch => edit(index, a, patch)} />;
			case 'personal':
				return <PersonalActionFields action={a} codes={codes} l={l} onChange={patch => edit(index, a, patch)} />;
			case 'goto':
				return passageChoice(l('gotoScreen'), a.passage, passage => edit(index, a, {passage}), l('gotoChoose'));
			case 'qr':
				return (
					<>
						<ChoiceField
							hint={lists.codes.length ? undefined : l('qr.noCodes')}
							label={l('qr.code')}
							onChange={code => edit(index, a, {code, title: a.title || (lists.codes.find(c => c.code === code)?.label ?? '')})}
							options={[
								{label: l('qr.choose'), value: ''},
								...lists.codes.map(c => ({label: c.label ? `${c.label} — ${c.code}` : c.code, value: c.code})),
								...(a.code && !lists.codes.some(c => c.code === a.code) ? [{label: a.code, value: a.code}] : [])
							]}
							value={a.code}
						/>
						<TextField label={l('qr.title')} onChange={title => edit(index, a, {title})} value={a.title} />
						<RangeField label={l('qr.seconds')} max={300} min={5} onChange={seconds => edit(index, a, {seconds})} unit={units('seconds')} value={a.seconds} />
					</>
				);
			case 'replace':
				return (
					<>
						<TextField hint={l('replace.placeHint')} label={l('replace.place')} onChange={place => edit(index, a, {place: place.replace(/[^\w-]/g, '')})} value={a.place} />
						<AreaField label={l('replace.text')} markup onChange={text => edit(index, a, {text})} value={a.text} />
					</>
				);
			case 'screenmusic':
				return <ScreenMusicFields head={a.music} write={patch => edit(index, a, {music: {...a.music, ...patch}})} />;
			// Конструктор-02: детали вместо кода.
			case 'record':
				return (
					<>
						<ChoiceField
							hint={lists.app?.files?.length ? l('record.hint') : l('record.noFiles')}
							label={l('record.file')}
							onChange={id => edit(index, a, {id})}
							options={[
								{label: l('record.choose'), value: ''},
								...(lists.app?.files ?? []).map(f => ({label: f.name, value: f.id})),
								...(a.id && !lists.app?.files?.some(f => f.id === a.id) ? [{label: a.id, value: a.id}] : [])
							]}
							value={a.id}
						/>
						<TextField hint={l('record.fromHint')} label={l('record.from')} onChange={from => edit(index, a, {from})} value={a.from} />
						<CheckField label={l('record.off')} onChange={off => edit(index, a, {off: off || undefined})} value={!!a.off} />
					</>
				);
			case 'got':
				return (
					<>
						<EventField hint={l('got.hint')} hints={lists.app?.hints} label={l('got.event')} onChange={event => edit(index, a, {event})} value={a.event} />
						<ChoiceField
							label={l('got.who')}
							onChange={who => edit(index, a, {who})}
							options={[{label: l('got.any'), value: ''}, ...[...new Set([...lists.people, a.who])].filter(Boolean).map(p => ({label: `№${p}`, value: p}))]}
							value={a.who}
						/>
						<CheckField hint={l('got.sendHint')} label={l('got.send')} onChange={send => edit(index, a, {send})} value={a.send} />
					</>
				);
			case 'mark':
				return <MarkFields item={a.item} l={l} list={a.list} off={!!a.off} onChange={patch => edit(index, a, patch)} />;
			// Конструктор-04.
			case 'sheet':
				return <SheetFields ids={a.ids} l={l} onChange={ids => edit(index, a, {ids})} />;
			case 'again':
				return (
					<>
						{passageChoice(l('again.passage'), a.passage, passage => edit(index, a, {passage}), l('gotoChoose'))}
						<div className="signaly-field-hint">{l('again.hint')}</div>
					</>
				);
			case 'cascade':
				return <div className="signaly-field-hint">{l('cascade.hint')}</div>;
			case 'say':
				return (
					<ChoiceField
						hint={lists.announces?.length ? l('say.hint') : l('say.none')}
						label={l('say.name')}
						onChange={name => edit(index, a, {name})}
						options={[{label: l('say.choose'), value: ''}, ...[...new Set([...(lists.announces ?? []), a.name])].filter(Boolean).map(x => ({label: x, value: x}))]}
						value={a.name}
					/>
				);
			case 'aftervideo':
				return (
					<>
						{passageChoice(l('aftervideo.passage'), a.passage, passage => edit(index, a, {passage}), l('gotoChoose'))}
						<EventField hint={l('aftervideo.eventHint')} hints={lists.app?.hints} label={l('aftervideo.event')} onChange={event => edit(index, a, {event})} value={a.event} />
						<div className="signaly-field-hint">{l('aftervideo.hint')}</div>
					</>
				);
			case 'stop':
				return (
					<TextField
						hint={l('stopHint')}
						label={t('signaly.blocks.timer.name')}
						onChange={name => edit(index, a, {name})}
						value={a.name}
					/>
				);
			default:
				return (
					<AreaField
						hint={l('codeHint')}
						label={l('types.code')}
						onChange={code => change(index, {type: 'code', code})}
						value={a.code}
					/>
				);
		}
	};

	const move = (index: number, by: number) => {
		const next = actions.slice();
		const [a] = next.splice(index, 1);

		next.splice(index + by, 0, a);
		setActions(next);
	};

	return (
		<div className={nested ? 'signaly-action-list nested' : 'signaly-action-list'}>
			{actions.length === 0 && <div className="signaly-field-hint">{l(nested ? 'noneNested' : 'none')}</div>}
			{actions.map((a, index) => (
				<fieldset className="signaly-block-row" key={index}>
					<legend>
						{l('row', {n: index + 1, type: l(`types.${a.type}`)})}
						<IconButton
							disabled={index === 0}
							icon={<IconArrowUp />}
							iconOnly
							label={t('signaly.logic.up')}
							onClick={() => move(index, -1)}
						/>
						<IconButton
							disabled={index === actions.length - 1}
							icon={<IconArrowDown />}
							iconOnly
							label={t('signaly.logic.down')}
							onClick={() => move(index, 1)}
						/>
						<IconButton
							icon={<IconTrash />}
							iconOnly
							label={t('signaly.logic.remove')}
							onClick={() => setActions(actions.filter((_, i) => i !== index))}
						/>
					</legend>
					{actionBody(index, a)}
				</fieldset>
			))}
			<ChoiceField
				label={l(nested ? 'addNested' : 'add')}
				onChange={type => {
					if (type) {
						const v = variables[0];
						const made =
							type === 'personal'
								? newAction('personal', {name: lists.personal?.[0] ?? 'hacks'})
								: newAction(type as ActionType, v && {name: v.name, type: v.type});

						setActions([
							...actions,
							made.type === 'audio'
								? {...made, who: {kind: 'track', id: audio.tracks[0]?.id ?? ''}}
								: made.type === 'signal'
								? {...made, src: audioFiles[0] ?? ''}
								: made
						]);
					}
				}}
				options={[{label: l('addChoose'), value: ''}, ...actionTypes
						.filter(type => (codes || type !== 'progress') && !(Markup && type === 'code'))
						.map(type => ({label: l(`types.${type}`), value: type}))]}
				value=""
			/>
		</div>
	);
};
