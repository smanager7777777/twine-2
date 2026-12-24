// «Twine СИГНАЛЫ 2», экспресс Т25 (app/05, П-163…П-166): формы «Сцены» → «Планшеты», «Каскад поломок», «Предмет на бейдж другого»;
// «Планшет» у сюжетного файла; «До игры и после» (запреты, ознакомительные пакеты). Модель — signaly-app-late.ts.

import * as React from 'react';
import type {Story} from '../../store/stories';
import type {AppGame} from '../../util/signaly/signaly-app';
import {finalEnds, normCascade, normFinal, normFlowers, normProtect, normTablet, normTablets, normTcam, tabletWays} from '../../util/signaly/signaly-app-late';
import {uid} from '../../util/signaly/signaly-app-model';
import {CheckField, ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {accountLabel, AccountsField, AppActions, AppRefsContext, AreaInput, ColorInput, NumField, usePhoneL} from './signaly-app-fields';
import {AppMediaPick} from './signaly-app-media-pick';
import {RefField} from './signaly-app-needs-tab';
import {EventField} from './signaly-event-field';

/* eslint-disable @typescript-eslint/no-explicit-any */

const listOf = (x: unknown): any[] => (Array.isArray(x) ? x : []);

interface SubProps {
	game: AppGame;
	setGame: (game: AppGame) => void;
	story: Story;
	/** Свободный код. */
	free: () => string;
}

/** Список записей: выбрал файл — добавился, стёр — убрался. */
const SoundList: React.FC<{files: string[]; label: string; onChange: (files: string[]) => void; story: Story}> = ({files, label, onChange, story}) => (
	<>
		{[...files, ''].map((file, i) => (
			<AppMediaPick
				key={`${i}-${files.length}`}
				label={`${label} ${i + 1}`}
				onChange={v => onChange([...files.slice(0, i), v, ...files.slice(i + 1)].filter(Boolean))}
				story={story}
				type="audio"
				value={file}
			/>
		))}
	</>
);

const Remove: React.FC<{onClick: () => void}> = ({onClick}) => {
	const l = usePhoneL();

	return (
		<button className="signaly-button" onClick={onClick} type="button">
			{l('scenes.remove')}
		</button>
	);
};

/** П68 (06, 695, 734–742): кто и как чинит планшеты. */
export const TabletsSub: React.FC<SubProps> = ({game, setGame, story}) => {
	const l = usePhoneL();
	const k = (key: string, options?: Record<string, unknown>) => l(`scenes.tablets.${key}`, options);
	const refs = React.useContext(AppRefsContext);
	const t = normTablets(game.tablets);
	const set = (patch: AppGame) => setGame({...game, tablets: {...(game.tablets ?? {}), ...patch}});
	const people = refs.accounts.map(a => ({id: a.id, name: accountLabel(a)}));
	const setFixer = (i: number, patch: AppGame) => set({fixers: t.fixers.map((f: AppGame, j: number) => (j === i ? {...f, ...patch} : f))});
	const num = (key: string, min: number, max: number, hint = false) => (
		<NumField hint={hint ? k(`${key}Hint`) : undefined} label={k(key)} max={max} min={min} onChange={v => set({[key]: v})} value={t[key]} />
	);

	return (
		<>
			<div className="signaly-field-hint">{k('intro')}</div>
			{t.fixers.map((f: AppGame, i: number) => (
				<fieldset className="signaly-block-row" key={i}>
					<legend>
						{k('fixer', {n: i + 1})} <Remove onClick={() => set({fixers: t.fixers.filter((_: AppGame, j: number) => j !== i)})} />
					</legend>
					<RefField items={people} label={k('acc')} none={k('choose')} onChange={acc => setFixer(i, {acc})} value={f.acc} />
					<ChoiceField label={k('way')} onChange={way => setFixer(i, {way})} options={tabletWays.map(value => ({label: k(`ways.${value}`), value}))} value={f.way} />
					<NumField hint={k('nHint')} label={k('n')} max={99} onChange={n => setFixer(i, {n: Math.round(n)})} value={f.n} />
				</fieldset>
			))}
			<button className="signaly-button" onClick={() => set({fixers: [...t.fixers, {acc: '', way: 'act', n: 0}]})} type="button">
				{k('add')}
			</button>
			{num('coolMin', 0, 1440)}
			{num('autoMin', 0, 1440, true)}
			{t.fixers.some((f: AppGame) => f.way === 'talk') && (
				<>
					<h5 className="signaly-block-subtitle">{k('talk')}</h5>
					{num('talkN', 1, 50)}
					{num('talkSec', 5, 3600)}
					{num('talkGap', 0, 600)}
					{num('againSec', 0, 3600)}
					<AreaInput hint={k('phrasesHint')} label={k('phrases')} onChange={phrases => set({phrases})} rows={6} value={t.phrases} />
					<div className="signaly-field-hint">{k('soundsHint')}</div>
					<SoundList files={t.sounds} label={k('sound')} onChange={sounds => set({sounds})} story={story} />
				</>
			)}
		</>
	);
};

/** П69 (06, 241, 286, 886): каскад поломок на телефоне. */
export const CascadeSub: React.FC<SubProps & {rows: Array<{name: string; event: string; code: string}>}> = ({free, game, rows, setGame, story}) => {
	const l = usePhoneL();
	const k = (key: string, options?: Record<string, unknown>) => l(`scenes.cascade.${key}`, options);
	const refs = React.useContext(AppRefsContext);
	const c = normCascade(game.cascade);
	const set = (patch: AppGame) => setGame({...game, cascade: {...(game.cascade ?? {}), ...patch}});
	const setRow = (i: number, patch: AppGame) => set({rows: c.rows.map((r: AppGame, j: number) => (j === i ? {...r, ...patch} : r))});
	const rings = listOf(game.games).filter(x => x.kind === 'circle');
	const num = (key: string, min: number, max: number, hint = false) => (
		<NumField hint={hint ? k(`${key}Hint`) : undefined} label={k(key)} max={max} min={min} onChange={v => set({[key]: v})} value={c[key]} />
	);

	return (
		<>
			<div className="signaly-field-hint">{k('intro')}</div>
			<AccountsField hint={k('whoHint')} label={k('who')} onChange={who => set({who})} value={c.who} />
			{c.rows.map((r: AppGame, i: number) => (
				<fieldset className="signaly-block-row" key={r.id}>
					<legend>
						{k('system', {n: i + 1})} <Remove onClick={() => set({rows: c.rows.filter((_: AppGame, j: number) => j !== i)})} />
					</legend>
					<TextField label={k('name')} onChange={name => setRow(i, {name})} value={r.name} />
					<TextField label={k('code')} onChange={code => setRow(i, {code})} value={r.code} />
					<TextField hint={k('eventHint')} label={k('event')} onChange={event => setRow(i, {event})} value={r.event} />
				</fieldset>
			))}
			<div className="signaly-sound-actions">
				<button className="signaly-button" onClick={() => set({rows: [...c.rows, {id: uid('cs'), name: '', code: free(), event: ''}]})} type="button">
					{k('add')}
				</button>
				{rows.length > 0 && (
					<button
						className="signaly-button"
						onClick={() =>
							set({
								rows: rows.map(r => {
									const old = c.rows.find((x: AppGame) => String(x.event || x.name).trim().toLowerCase() === String(r.event || r.name).trim().toLowerCase());

									return {...(old ?? {id: uid('cs')}), name: r.name, event: r.event, code: r.code || old?.code || free()};
								})
							})
						}
						type="button"
					>
						{k('fromTerminal', {n: rows.length})}
					</button>
				)}
			</div>
			<TextField hint={k('missHint')} label={k('miss')} onChange={miss => set({miss})} value={c.miss} />
			<ChoiceField
				hint={k('gameHint')}
				label={k('game')}
				onChange={v => set({game: v})}
				options={[
					{label: k('gameUsual'), value: ''},
					...rings.map(x => ({label: String(x.name || x.id), value: String(x.id)})),
					...(c.game && !rings.some(x => x.id === c.game) ? [{label: l('res.gone', {id: c.game}), value: c.game}] : [])
				]}
				value={c.game}
			/>
			<div className="signaly-field-hint">{k('screamsHint')}</div>
			<SoundList files={c.screams} label={k('scream')} onChange={screams => set({screams})} story={story} />
			{num('minVol', 1, 100)}
			{num('from', 0, 50, true)}
			<AppMediaPick label={k('last')} onChange={last => set({last})} story={story} type="audio" value={c.last} />
			{num('delay', 0, 30)}
			{num('cut', 0, 10, true)}
			{!refs.accounts.length && <div className="signaly-notice">{k('noPeople')}</div>}
		</>
	);
};

/** П70 (06, 177): предмет на бейдж другого. */
export const FlowersSub: React.FC<SubProps> = ({game, setGame, story}) => {
	const l = usePhoneL();
	const k = (key: string) => l(`scenes.flowers.${key}`);
	const f = normFlowers(game.flowers);
	const set = (patch: AppGame) => setGame({...game, flowers: {...(game.flowers ?? {}), ...patch}});

	return (
		<>
			<div className="signaly-field-hint">{k('intro')}</div>
			<RefField items={listOf(game.apps).map(a => ({id: String(a.id), name: String(a.name || a.id)}))} label={k('app')} none={k('none')} onChange={app => set({app})} value={f.app} />
			{f.app && (
				<>
					<NumField label={k('min')} max={60} min={0.5} onChange={min => set({min})} value={f.min} />
					<ColorInput label={k('color')} onChange={color => set({color})} value={f.color} />
					<AppMediaPick label={k('music')} onChange={music => set({music})} story={story} type="audio" value={f.music} />
				</>
			)}
		</>
	);
};

/** П72 (06, 204): финал — личное «после». */
export const FinalSub: React.FC<SubProps> = ({game, setGame}) => {
	const l = usePhoneL();
	const k = (key: string) => l(`scenes.final.${key}`);
	const refs = React.useContext(AppRefsContext);
	const f = normFinal(game.final);
	const set = (patch: AppGame) => setGame({...game, final: {...(game.final ?? {}), ...patch}});
	const setText = (id: string, key: string, value: string) => {
		const next = {...f.after, [id]: {...normFinal({after: {[id]: f.after[id] ?? {}}}).after[id], [key]: value}};

		if (!Object.values(next[id]).some(Boolean)) {
			delete next[id];
		}
		set({after: next});
	};

	return (
		<>
			<div className="signaly-field-hint">{k('intro')}</div>
			<CheckField label={k('close')} onChange={close => set({close})} value={f.close} />
			{refs.accounts.map(a => (
				<fieldset className="signaly-block-row" key={a.id}>
					<legend>{accountLabel(a)}</legend>
					{finalEnds.map(key => (
						<AreaInput key={key} label={k(key)} onChange={v => setText(a.id, key, v)} rows={2} value={f.after[a.id]?.[key] ?? ''} />
					))}
				</fieldset>
			))}
			{/* персонажа удалили, а тексты остались */}
			{Object.keys(f.after)
				.filter(id => !refs.accounts.some(a => a.id === id))
				.map(id => (
					<div className="signaly-notice" key={id}>
						{l('res.gone', {id})}{' '}
						<Remove onClick={() => set({after: Object.fromEntries(Object.entries(f.after).filter(([key]) => key !== id))})} />
					</div>
				))}
			{!refs.accounts.length && <div className="signaly-notice">{l('noAccounts')}</div>}
		</>
	);
};

/** П74 (06, 526): камеры телефонов — каналом на терминале. */
export const TcamSub: React.FC<SubProps> = ({game, setGame}) => {
	const l = usePhoneL();
	const k = (key: string) => l(`scenes.tcam.${key}`);
	const t = normTcam(game.tcam);
	const set = (patch: AppGame) => setGame({...game, tcam: {...(game.tcam ?? {}), ...patch}});

	return (
		<>
			<div className="signaly-field-hint">{k('intro')}</div>
			<CheckField label={k('on')} onChange={on => set({on})} value={t.on} />
			{t.on && (
				<>
					<CheckField hint={k('markHint')} label={k('mark')} onChange={mark => set({mark})} value={t.mark} />
					<AccountsField hint={k('whoHint')} label={k('who')} onChange={who => set({who})} value={t.who} />
				</>
			)}
		</>
	);
};

/** П68: файл лежит в планшете — слово more блока. */
export const TabletFields: React.FC<{id: string; onChange: (tablet: AppGame | undefined) => void; value: unknown; who: string[]}> = ({id, onChange, value, who}) => {
	const l = usePhoneL();
	const k = (key: string, options?: Record<string, unknown>) => l(`tabletFile.${key}`, options);
	const refs = React.useContext(AppRefsContext);
	const t = normTablet(value);
	const set = (patch: AppGame) => onChange({...t, ...patch});
	const steps: AppGame[] = t?.steps ?? [];
	const setStep = (i: number, patch: AppGame) => set({steps: steps.map((x, j) => (j === i ? {...x, ...patch} : x))});
	const options = [
		{label: k('stepNone'), value: ''},
		...refs.blocks.filter(b => b.id !== id && b.story).map(b => ({label: k('file', {name: b.name}), value: `f:${b.id}`})),
		...refs.tasks.map(x => ({label: k('task', {name: x.title}), value: `t:${x.id}`}))
	];

	return (
		<div className="signaly-tablet-fields">
			<CheckField hint={k('onHint')} label={k('on')} onChange={on => onChange(on ? (normTablet({}) as AppGame) : undefined)} value={!!t} />
			{t && (
				<>
					{who.length !== 1 && <div className="signaly-notice">{k('owner')}</div>}
					<NumField hint={k('atHint')} label={k('at')} max={1440} onChange={at => set({at})} value={t.at} />
					<AccountsField hint={k('fixHint')} label={k('fix')} onChange={fix => set({fix})} value={t.fix} />
					<div className="signaly-field-label">{k('steps')}</div>
					<div className="signaly-field-hint">{k(steps.length ? 'stepsHint' : 'stepsEmpty')}</div>
					{steps.map((x, i) => {
						const v = x.file ? `f:${x.file}` : x.task ? `t:${x.task}` : '';

						return (
							<fieldset className="signaly-block-row" key={i}>
								<legend>
									{k('step', {n: i + 1})} <Remove onClick={() => set({steps: steps.filter((_, j) => j !== i)})} />
								</legend>
								<ChoiceField
									label={k('stepWhat')}
									onChange={next => setStep(i, {file: next.startsWith('f:') ? next.slice(2) : '', task: next.startsWith('t:') ? next.slice(2) : ''})}
									options={options.some(o => o.value === v) ? options : [...options, {label: l('res.gone', {id: v.slice(2)}), value: v}]}
									value={v}
								/>
								<NumField hint={k('stepMinHint')} label={k('stepMin')} max={1440} onChange={min => setStep(i, {min})} value={x.min} />
							</fieldset>
						);
					})}
					<button className="signaly-button" onClick={() => set({steps: [...steps, {file: '', task: '', min: 0}]})} type="button">
						{k('stepAdd')}
					</button>
					<div className="signaly-field-label">{k('actions')}</div>
					<AppActions actions={t.fixActions} onChange={fixActions => set({fixActions})} self />
				</>
			)}
		</div>
	);
};

/** П71 (06, 345, 867): запреты. */
export const ProtectFields: React.FC<{game: AppGame; setGame: (game: AppGame) => void}> = ({game, setGame}) => {
	const l = usePhoneL();
	const p = normProtect(game.protect);
	const set = (patch: AppGame) => setGame({...game, protect: {...(game.protect ?? {}), ...patch}});

	return (
		<>
			<h3>{l('protect.title')}</h3>
			<CheckField label={l('protect.copy')} onChange={copy => set({copy})} value={p.copy} />
			<CheckField hint={l('protect.shotsHint')} label={l('protect.shots')} onChange={shots => set({shots})} value={p.shots} />
			<div className="signaly-field-hint">{l('protect.hint')}</div>
		</>
	);
};

/** Строка вкладки «Пакет»: ознакомительный пакет каждого персонажа. */
export const IntroPacks: React.FC<{busy: boolean; onSave: (id: string) => void}> = ({busy, onSave}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);

	return (
		<section className="signaly-check-group">
			<h3>{l('protect.intro')}</h3>
			<p className="signaly-field-hint">{l('protect.introHint')}</p>
			<div className="signaly-sound-actions">
				{refs.accounts.map(a => (
					<button className="signaly-button" disabled={busy} key={a.id} onClick={() => onSave(a.id)} type="button">
						{l('protect.introSave', {name: accountLabel(a)})}
					</button>
				))}
			</div>
		</section>
	);
};

/** Подсказка о событиях — та же в формах окна «Приложение». */
export const AppEventField: React.FC<{hint?: string; label: string; onChange: (value: string) => void; value: string}> = props => (
	<EventField {...props} hints={React.useContext(AppRefsContext).events} />
);
