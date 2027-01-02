// «Twine СИГНАЛЫ 2», экспресс С3-4 (app/05, П-181): свет на игре — «Сцены» → «Свет» окна «Приложение» и действие телефона «Свет (лента)».
// Что центр сообщает программе «Свет»; чем светить — настроено в ней.

import * as React from 'react';
import {AppGame} from '../../util/signaly/signaly-app';
import {assistRooms, assistTask, lightKeys, lightOps, lightSources, normAssist, normLight} from '../../util/signaly/signaly-app-light';
import {CheckField, ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {AppRefsContext, Checks, NumField, usePhoneL} from './signaly-app-fields';

const arr = (x: unknown): AppGame[] => (Array.isArray(x) ? x : []);

const without = (list: AppGame[], i: number) => list.filter((_, n) => n !== i);

/** Условия «все верны» по общим переменным. */
const Conds: React.FC<{label: string; none: string; onChange: (list: AppGame[]) => void; value: AppGame[]}> = ({label, none, onChange, value}) => {
	const l = usePhoneL();
	const k = (key: string) => l(`scenes.light.${key}`);
	const {shared} = React.useContext(AppRefsContext);
	const own = shared.filter(v => !v.personal);
	const set = (i: number, patch: AppGame) => onChange(value.map((w, n) => (n === i ? {...w, ...patch} : w)));

	return (
		<fieldset className="signaly-block-row">
			<legend>{label}</legend>
			{!value.length && <div className="signaly-field-hint">{none}</div>}
			{value.map((w, i) => (
				<div className="signaly-sound-actions" key={i}>
					<ChoiceField
						label={k('var')}
						onChange={v => set(i, {var: v})}
						options={[...(own.some(v => v.name === w.var) ? [] : [{label: w.var ? l('res.gone', {id: w.var}) : l('res.choose'), value: String(w.var)}]), ...own.map(v => ({label: v.label || v.name, value: v.name}))]}
						value={String(w.var)}
					/>
					<ChoiceField label={l('rules.op')} onChange={op => set(i, {op})} options={['>=', '<=', '>', '<', '=', '!='].map(v => ({label: l(`rules.ops.${v}`), value: v}))} value={String(w.op)} />
					<TextField label={l('rules.value')} onChange={v => set(i, {value: v})} value={String(w.value ?? '')} />
					<button className="signaly-button" onClick={() => onChange(without(value, i))} type="button">
						{k('condOff')}
					</button>
				</div>
			))}
			<button className="signaly-button" disabled={!own.length} onClick={() => onChange([...value, {var: own[0].name, op: '>=', value: ''}])} type="button">
				{k('condAdd')}
			</button>
		</fieldset>
	);
};

/** «Сцены» → «Свет». */
export const LightSub: React.FC<{game: AppGame; setGame: (game: AppGame) => void}> = ({game, setGame}) => {
	const l = usePhoneL();
	const k = (key: string, options?: Record<string, unknown>) => l(`scenes.light.${key}`, options);
	const refs = React.useContext(AppRefsContext);
	const L = normLight(game.light);
	const chapters = arr(game.chapters);
	const rows = arr(game.cascade?.rows).filter(r => r?.name);
	const own = refs.shared.filter(v => !v.personal);
	const set = (patch: AppGame) => setGame({...game, light: {...L, ...patch}});
	const item = (key: 'moments' | 'systems', i: number, patch: AppGame) => set({[key]: L[key].map((x: AppGame, n: number) => (n === i ? {...x, ...patch} : x))});
	const nextKey = () => {
		let n = 1;

		while (L.systems.some((x: AppGame) => x.key === `sys${n}`)) {
			n++;
		}
		return `sys${n}`;
	};
	const variable = (label: string, value: string, onChange: (v: string) => void) => (
		<ChoiceField
			label={label}
			onChange={onChange}
			options={[{label: k('none'), value: ''}, ...(value && !own.some(v => v.name === value) ? [{label: l('res.gone', {id: value}), value}] : []), ...own.map(v => ({label: v.label || v.name, value: v.name}))]}
			value={value}
		/>
	);

	return (
		<>
			<div className="signaly-field-hint">{k('intro')}</div>
			<CheckField label={k('on')} onChange={on => set({on})} value={L.on} />
			{L.on && (
				<>
					<h5 className="signaly-block-subtitle">{k('chapters')}</h5>
					<div className="signaly-field-hint">{k('keyHint')}</div>
					{chapters.map((c, i) => (
						<TextField
							key={i}
							label={k('chapterKey', {name: c.name || i + 1})}
							onChange={light => setGame({...game, chapters: chapters.map((x, n) => (n === i ? {...x, light} : x))})}
							placeholder={`ch${i + 1}`}
							value={String(c.light ?? '')}
						/>
					))}
					<h5 className="signaly-block-subtitle">{k('auto')}</h5>
					<div className="signaly-field-hint">{k('autoHint')}</div>
					{lightSources.map(([key]) => (
						<TextField key={key} label={k(`src.${key}`)} onChange={v => set({[key]: v})} placeholder={k('silent')} value={L[key]} />
					))}
					{arr(game.alarms).length > 0 && (
						<details>
							<summary>{k('alarms')}</summary>
							<div className="signaly-field-hint">{k('alarmsHint')}</div>
							{arr(game.alarms).map((a, i) => (
								<TextField
									key={a.id || i}
									label={k('alarmKey', {name: a.name || a.title || '?'})}
									onChange={light => setGame({...game, alarms: arr(game.alarms).map((x, n) => (n === i ? {...x, light} : x))})}
									placeholder={L.alarm}
									value={String(a.light ?? '')}
								/>
							))}
						</details>
					)}
					<h5 className="signaly-block-subtitle">{k('moments')}</h5>
					<div className="signaly-field-hint">{k('momentsHint')}</div>
					{L.moments.map((m: AppGame, i: number) => (
						<fieldset className="signaly-block-row" key={m.id}>
							<legend>{m.name || m.key || k('momentNew')}</legend>
							<TextField label={k('momentName')} onChange={name => item('moments', i, {name})} value={m.name} />
							<TextField label={k('momentKey')} onChange={key => item('moments', i, {key})} placeholder="failure" value={m.key} />
							<Conds label={k('momentWhen')} none={k('momentNone')} onChange={when => item('moments', i, {when})} value={m.when} />
							{m.when.length > 0 && (
								<Checks
									hint={k('momentChaptersHint')}
									items={refs.chapters.map(c => ({id: String(c.n), label: c.name}))}
									label={k('momentChapters')}
									onChange={v => item('moments', i, {chapters: v.map(Number)})}
									value={m.chapters.map(String)}
								/>
							)}
							<button className="signaly-button" onClick={() => set({moments: without(L.moments, i)})} type="button">
								{k('momentOff')}
							</button>
						</fieldset>
					))}
					<button className="signaly-button" onClick={() => set({moments: [...L.moments, {}]})} type="button">
						{k('momentAdd')}
					</button>
					<h5 className="signaly-block-subtitle">{k('systems')}</h5>
					<div className="signaly-field-hint">{k('systemsHint')}</div>
					{!L.systems.length && <div className="signaly-field-hint">{k(rows.length ? 'systemsCascade' : 'systemsNone')}</div>}
					{L.systems.map((x: AppGame, i: number) => (
						<fieldset className="signaly-block-row" key={x.id}>
							<legend>{x.name || x.key}</legend>
							<TextField label={k('systemName')} onChange={name => item('systems', i, {name})} value={x.name} />
							<TextField hint={k('systemKeyHint')} label={k('systemKey')} onChange={key => item('systems', i, {key})} placeholder={`sys${i + 1}`} value={x.key} />
							{variable(k('systemVar'), x.v, v => item('systems', i, {v}))}
							<ChoiceField
								label={k('systemRow')}
								onChange={row => item('systems', i, {row})}
								options={[{label: k('none'), value: ''}, ...(x.row && !rows.some(r => r.name === x.row) ? [{label: l('res.gone', {id: x.row}), value: x.row}] : []), ...rows.map(r => ({label: r.name, value: r.name}))]}
								value={x.row}
							/>
							{refs.tasks.length > 0 && (
								<details>
									<summary>{k('systemTasks', {n: x.tasks.length})}</summary>
									<Checks items={refs.tasks.map(t => ({id: t.id, label: `${t.chapter} · ${t.title}`}))} label={k('systemTasksPick')} onChange={tasks => item('systems', i, {tasks})} value={x.tasks} />
								</details>
							)}
							<Conds label={k('urgent')} none={k('urgentNone')} onChange={urgent => item('systems', i, {urgent})} value={x.urgent} />
							<TextField hint={l('scenes.assist.fixHint')} label={l('scenes.assist.fix')} onChange={fix => item('systems', i, {fix})} value={x.fix} />
							<button className="signaly-button" onClick={() => set({systems: without(L.systems, i)})} type="button">
								{k('systemOff')}
							</button>
						</fieldset>
					))}
					<button className="signaly-button" onClick={() => set({systems: [...L.systems, {key: nextKey()}]})} type="button">
						{k('systemAdd')}
					</button>
					{rows.length > 0 && !L.systems.length && (
						<button className="signaly-button" onClick={() => set({systems: rows.map((r, i) => ({key: `sys${i + 1}`, name: r.name, row: r.name}))})} type="button">
							{k('systemsTake', {n: rows.length})}
						</button>
					)}
					<h5 className="signaly-block-subtitle">{k('total')}</h5>
					<div className="signaly-field-hint">{k('totalHint')}</div>
					<ChoiceField label={k('totalBy')} onChange={by => set({total: {...L.total, by}})} options={['tasks', 'systems', 'var', ''].map(value => ({label: k(`totals.${value || 'off'}`), value}))} value={L.total.by} />
					{L.total.by && <TextField label={k('totalKey')} onChange={key => set({total: {...L.total, key}})} placeholder="total" value={L.total.key} />}
					{L.total.by === 'var' && variable(k('totalVar'), L.total.v, v => set({total: {...L.total, v}}))}
					{L.total.by === 'var' && <NumField label={k('totalMax')} min={1} onChange={max => set({total: {...L.total, max}})} value={L.total.max} />}
				</>
			)}
			<AssistFields game={game} setGame={setGame} />
		</>
	);
};

/** Вопросы ассистенту с телефонов (П-183): стоят под «Светом» — отвечает та же программа. */
const AssistFields: React.FC<{game: AppGame; setGame: (game: AppGame) => void}> = ({game, setGame}) => {
	const l = usePhoneL();
	const k = (key: string) => l(`scenes.assist.${key}`);
	const A = normAssist(game.assist);
	const set = (patch: AppGame) => setGame({...game, assist: {...A, ...patch}});
	const keys = lightKeys(game);
	const gone = A.hush.filter((x: string) => !keys.some(y => y.id === x));

	return (
		<>
			<h5 className="signaly-block-subtitle">{k('title')}</h5>
			<div className="signaly-field-hint">{k('hint')}</div>
			<CheckField label={k('on')} onChange={on => set({on})} value={A.on} />
			{A.on && (
				<>
					<TextField label={k('name')} onChange={name => set({name})} value={A.name} />
					<TextField label={k('over')} onChange={hint => set({hint})} value={A.hint} />
					<NumField hint={k('fromHint')} label={k('from')} onChange={from => set({from})} value={A.from} />
					<NumField label={k('max')} max={400} min={20} onChange={max => set({max})} value={A.max} />
					<NumField label={k('pause')} max={3600} onChange={pause => set({pause})} value={A.pause} />
					<CheckField label={k('text')} onChange={text => set({text})} value={A.text} />
					<CheckField hint={k('turnHint')} label={k('turn')} onChange={turn => set({turn})} value={A.turn} />
					<NumField hint={k('duckHint')} label={k('duck')} max={100} onChange={duck => set({duck})} value={A.duck} />
					<h5 className="signaly-block-subtitle">{k('knows')}</h5>
					<CheckField hint={k('knowHint')} label={k('know')} onChange={know => set({know})} value={A.know} />
					{A.know && (
						<>
							<div className="signaly-field-hint">{l('scenes.assist.tasks', {n: arr(game.tasks).filter(t => assistTask(game, t)).length})}</div>
							<NumField label={k('pctWork')} max={100} onChange={pctWork => set({pctWork})} value={A.pctWork} />
							<NumField label={k('pctRepair')} max={100} onChange={pctRepair => set({pctRepair})} value={A.pctRepair} />
							<NumField label={k('pctBroken')} max={100} onChange={pctBroken => set({pctBroken})} value={A.pctBroken} />
							<NumField label={k('pctDrop')} max={100} onChange={pctDrop => set({pctDrop})} value={A.pctDrop} />
							<NumField label={k('pctMin')} max={100} onChange={pctMin => set({pctMin})} value={A.pctMin} />
							<NumField label={k('said')} max={60} onChange={said => set({said})} value={A.said} />
						</>
					)}
					<h5 className="signaly-block-subtitle">{k('own')}</h5>
					<ChoiceField hint={k('roomHint')} label={k('room')} onChange={room => set({room})} options={assistRooms.map(value => ({label: k(`rooms.${value}`), value}))} value={A.room} />
					{A.room === 'light' && <NumField label={k('roomSec')} max={30} min={1} onChange={roomSec => set({roomSec})} value={A.roomSec} />}
					{A.room === 'say' && <TextField label={k('roomSay')} onChange={roomSay => set({roomSay})} value={A.roomSay} />}
					<Checks hint={k('hushHint')} items={[...keys.map(x => ({id: x.id, label: x.name})), ...gone.map((id: string) => ({id, label: l('res.gone', {id})}))]} label={k('hush')} onChange={hush => set({hush})} value={A.hush} />
				</>
			)}
		</>
	);
};

/** Выбор момента: свой, которого в пакете нет, не теряется. */
export const LightMoment: React.FC<{label: string; lights: Array<{id: string; name: string}>; onChange: (key: string) => void; none: string; value: string}> = ({label, lights, none, onChange, value}) => (
	<ChoiceField label={label} onChange={onChange} options={[...(lights.some(x => x.id === value) ? [] : [{label: value || none, value}]), ...lights.map(x => ({label: x.name, value: x.id}))]} value={value} />
);

/** Действие телефона «Свет (лента)». */
export const LightAction: React.FC<{a: AppGame; set: (patch: AppGame) => void}> = ({a, set}) => {
	const l = usePhoneL();
	const {lights} = React.useContext(AppRefsContext);
	const op = lightOps.includes(a.op) ? a.op : 'flash';

	return (
		<>
			<ChoiceField hint={l('act.lightHint')} label={l('act.what')} onChange={v => set({op: v})} options={lightOps.map(value => ({label: l(`act.lightOp.${value}`), value}))} value={op} />
			{op !== 'auto' && <LightMoment label={l('act.light')} lights={lights ?? []} none={l('res.choose')} onChange={key => set({key})} value={String(a.key ?? '')} />}
			{op === 'flash' && <NumField hint={l('act.lightSecHint')} label={l('act.seconds')} max={3600} onChange={n => set({seconds: n || undefined})} value={Number(a.seconds) || 0} />}
		</>
	);
};
