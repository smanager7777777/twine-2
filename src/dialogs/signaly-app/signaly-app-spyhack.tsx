// «Twine СИГНАЛЫ», Терминал-03 (остаток К0-б; Т49-1 а): общие настройки шпионажа, взлома и шкалы
// «ловля волны» — подвкладки «Шпионаж» и «Взлом» вкладки «Сеть и события» окна «Приложение», как в
// редакторе приложения в Chrome. Модель — signaly-app-spyhack.ts; поля персонажа (код прослушки, виды
// перехвата, частота на шкале) — в «Сотрудниках» → «Шпионаж».

import * as React from 'react';
import {Story} from '../../store/stories';
import {AppGame} from '../../util/signaly/signaly-app';
import {
	hackLooks,
	hackModes,
	hackResults,
	normHack,
	normSpy,
	normTemp,
	normWave,
	sliderZeros,
	spyFxKinds,
	spyModes
} from '../../util/signaly/signaly-app-spyhack';
import {CheckField, ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {accountLabel, AccountsField, AppActions, AppRefsContext, ChapterField, NumField, usePhoneL} from './signaly-app-fields';
import {AppMediaPick} from './signaly-app-media-pick';

interface Props {
	game: AppGame;
	setGame: (game: AppGame) => void;
	story?: Story;
}

/** Поле-число общих настроек: пишет только поменянное значение. */
const Num: React.FC<{
	label: string;
	hint?: string;
	min?: number;
	max?: number;
	value: number;
	onChange: (v: number) => void;
	round?: boolean;
}> = ({hint, label, max, min, onChange, round, value}) => (
	<NumField hint={hint} label={label} max={max} min={min} onChange={v => onChange(round ? Math.round(v) : v)} value={value} />
);

export const SpySettings: React.FC<Props> = ({game, setGame}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const sp = normSpy(game.spy);
	const set = (patch: AppGame) => setGame({...game, spy: {...(game.spy && typeof game.spy === 'object' ? game.spy : {}), ...patch}});
	const k = (key: string) => l(`spySet.${key}`);
	const spies = refs.accounts.filter(a => (a.modules ?? []).includes('spy'));
	const fx: AppGame[] = sp.fx;
	const setFx = (list: AppGame[]) => set({fx: list, glitch: list.length > 0});
	const glitchOptions = [{label: k('fxGlitchNone'), value: ''}, ...refs.glitches.map(g => ({label: String(g.name || g.id), value: String(g.id)}))];

	return (
		<div className="signaly-app-spyhack">
			<div className="signaly-field-hint">
				{spies.length ? l('spySet.who', {list: spies.map(a => a.name).join(', ')}) : k('whoNone')}
			</div>
			<h3>{k('program')}</h3>
			<TextField label={k('name')} onChange={name => set({name})} value={String(sp.name)} />
			<ChoiceField label={k('mode')} onChange={mode => set({mode})} options={spyModes.map(m => ({label: l(`spySet.modes.${m}`), value: m}))} value={sp.mode} />
			{sp.mode !== 'code' && <AccountsField hint={k('listHint')} label={k('list')} onChange={list => set({list})} value={sp.list} />}
			{sp.mode === 'fake' && <div className="signaly-field-hint">{k('fakeHint')}</div>}
			<Num label={k('maxMin')} max={120} onChange={maxMin => set({maxMin})} value={sp.maxMin} />
			<Num hint={k('coolMinHint')} label={k('coolMin')} max={120} onChange={coolMin => set({coolMin})} value={sp.coolMin} />
			<Num hint={k('cutCoolMinHint')} label={k('cutCoolMin')} max={120} onChange={cutCoolMin => set({cutCoolMin})} value={sp.cutCoolMin} />
			<CheckField label={k('partial')} onChange={partial => set({partial})} value={sp.partial} />
			<Num hint={k('soundDelayHint')} label={k('soundDelay')} max={60} min={1} onChange={soundDelay => set({soundDelay})} value={sp.soundDelay} />
			<ChoiceField
				hint={k('videoCamHint')}
				label={k('videoCam')}
				onChange={videoCam => set({videoCam})}
				options={[
					{label: k('camFront'), value: 'front'},
					{label: k('camBack'), value: 'back'}
				]}
				value={sp.videoCam}
			/>
			<div className="signaly-field-hint">{k('kindsHint')}</div>
			{/* Экспресс Т21 (П-156; 06, 404, 602): подмена в части сеансов. */}
			<Num hint={k('fakeEveryHint')} label={k('fakeEvery')} max={100} onChange={fakeEvery => set({fakeEvery})} round value={sp.fakeEvery} />
			{sp.fakeEvery > 0 && <Num label={k('fakeCh')} max={20} min={1} onChange={fakeCh => set({fakeCh})} round value={sp.fakeCh} />}
			<TempFields game={game} setGame={setGame} />
			<h3>{k('sliderTitle')}</h3>
			<CheckField hint={k('sliderHint')} label={k('slider')} onChange={slider => set({slider})} value={sp.slider} />
			{sp.slider && (
				<>
					<ChoiceField
						label={k('sliderSide')}
						onChange={sliderSide => set({sliderSide})}
						options={[
							{label: k('sideRight'), value: 'right'},
							{label: k('sideLeft'), value: 'left'}
						]}
						value={sp.sliderSide}
					/>
					<Num label={k('sliderSpeed')} max={200} min={1} onChange={sliderSpeed => set({sliderSpeed})} value={sp.sliderSpeed} />
					<Num label={k('sliderBand')} max={80} min={4} onChange={sliderBand => set({sliderBand})} value={sp.sliderBand} />
					<Num hint={k('sliderSilentHint')} label={k('sliderSilent')} max={100} onChange={sliderSilent => set({sliderSilent})} value={sp.sliderSilent} />
					<ChoiceField
						label={k('sliderZero')}
						onChange={sliderZero => set({sliderZero})}
						options={sliderZeros.map(z => ({label: l(`spySet.zero.${z}`), value: z}))}
						value={sp.sliderZero}
					/>
					<Num hint={k('holdHint')} label={k('holdMin')} max={120} onChange={sliderHoldMin => set({sliderHoldMin})} value={sp.sliderHoldMin} />
					<Num
						label={k('holdMax')}
						max={120}
						onChange={v => set({sliderHoldMax: Math.max(sp.sliderHoldMin, v)})}
						value={sp.sliderHoldMax}
					/>
				</>
			)}
			<h3>{k('failTitle')}</h3>
			<CheckField label={k('fail')} onChange={fail => set({fail})} value={sp.fail} />
			{sp.fail && (
				<>
					<Num label={k('failA')} max={3600} onChange={failA => set({failA})} value={sp.failA} />
					<Num label={k('failPA')} max={100} onChange={failPA => set({failPA})} value={sp.failPA} />
					<Num label={k('failB')} max={3600} onChange={v => set({failB: Math.max(sp.failA, v)})} value={sp.failB} />
					<Num label={k('failPB')} max={100} onChange={failPB => set({failPB})} value={sp.failPB} />
					<Num label={k('failEvery')} max={600} min={1} onChange={failEvery => set({failEvery})} value={sp.failEvery} />
					<Num hint={k('failNoiseHint')} label={k('failNoise')} max={60} onChange={failNoise => set({failNoise})} value={sp.failNoise} />
					<Num hint={k('failCoolMinHint')} label={k('failCoolMin')} max={120} onChange={failCoolMin => set({failCoolMin})} value={sp.failCoolMin} />
				</>
			)}
			<div className="signaly-field-hint">{k('videoHint')}</div>
			<div className="signaly-field">
				<div className="signaly-field-label">{k('heat')}</div>
				<AppActions actions={sp.heatActions} loud onChange={heatActions => set({heatActions})} self />
			</div>
			<h3>{k('victimTitle')}</h3>
			<div className="signaly-field">
				<div className="signaly-field-label">{k('fx')}</div>
				{fx.map((f, i) => (
					<fieldset className="signaly-block-row signaly-spy-fx" key={i}>
						<legend>{l('spySet.fxN', {n: i + 1})}</legend>
						<ChoiceField
							label={k('fxKind')}
							onChange={kind => setFx(fx.map((x, j) => (j === i ? {...x, kind} : x)))}
							options={spyFxKinds.map(x => ({label: l(`spySet.fxKinds.${x}`), value: x}))}
							value={String(f.kind)}
						/>
						{f.kind === 'glitch' && (
							<ChoiceField
								label={k('fxGlitch')}
								onChange={glitch => setFx(fx.map((x, j) => (j === i ? {...x, glitch} : x)))}
								options={glitchOptions}
								value={String(f.glitch ?? '')}
							/>
						)}
						<Num label={k('fxPower')} max={100} onChange={power => setFx(fx.map((x, j) => (j === i ? {...x, power} : x)))} value={Number(f.power)} />
						<Num label={k('fxGrow')} max={1000} onChange={grow => setFx(fx.map((x, j) => (j === i ? {...x, grow} : x)))} value={Number(f.grow)} />
						<div className="signaly-field-hint">{l(`spySet.fxHints.${f.kind}`)}</div>
						<button className="signaly-button" onClick={() => setFx(fx.filter((_, j) => j !== i))} type="button">
							{k('fxRemove')}
						</button>
					</fieldset>
				))}
				<button
					className="signaly-button"
					onClick={() => setFx([...fx, {kind: fx.some(f => f.kind === 'bits') ? 'vibe' : 'bits', power: 1, grow: 5, glitch: ''}])}
					type="button"
				>
					{k('fxAdd')}
				</button>
				<div className="signaly-field-hint">{k('fxHint')}</div>
			</div>
			{fx.length > 0 && (
				<>
					<Num label={k('glitchFrom')} max={3600} onChange={glitchFrom => set({glitchFrom})} value={sp.glitchFrom} />
					<Num label={k('glitchMax')} max={100} onChange={glitchMax => set({glitchMax})} value={sp.glitchMax} />
				</>
			)}
			{fx.some(f => f.kind === 'bits') && (
				<>
					<Num label={k('bitsOnMin')} max={120} min={0.5} onChange={bitsOnMin => set({bitsOnMin, bitsOnMax: Math.max(bitsOnMin, sp.bitsOnMax)})} value={sp.bitsOnMin} />
					<Num label={k('bitsOnMax')} max={120} min={0.5} onChange={v => set({bitsOnMax: Math.max(sp.bitsOnMin, v)})} value={sp.bitsOnMax} />
				</>
			)}
			<TextField hint={k('checkCodeHint')} label={k('checkCode')} onChange={checkCode => set({checkCode})} value={String(sp.checkCode)} />
			<CheckField label={k('checkSettings')} onChange={checkSettings => set({checkSettings})} value={sp.checkSettings} />
			<TextField hint={k('breakCodeHint')} label={k('breakCode')} onChange={breakCode => set({breakCode})} value={String(sp.breakCode)} />
			<Num label={k('breakShakes')} max={10} onChange={breakShakes => set({breakShakes})} round value={sp.breakShakes} />
			<Num label={k('breakGap')} max={60} min={1} onChange={breakGap => set({breakGap})} value={sp.breakGap} />
		</div>
	);
};

export const HackSettings: React.FC<Props> = ({game, setGame, story}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const x = normHack(game.hack);
	const w = normWave(game.wave);
	const set = (patch: AppGame) => setGame({...game, hack: {...(game.hack && typeof game.hack === 'object' ? game.hack : {}), ...patch}});
	const setW = (patch: AppGame) => setGame({...game, wave: {...(game.wave && typeof game.wave === 'object' ? game.wave : {}), ...patch}});
	const k = (key: string) => l(`hackSet.${key}`);
	const hackers = refs.accounts.filter(a => (a.modules ?? []).includes('hack'));
	const music: string[] = w.music;

	return (
		<div className="signaly-app-spyhack">
			<h3>{k('waveTitle')}</h3>
			<Num label={k('channels')} max={20} min={1} onChange={channels => setW({channels})} round value={w.channels} />
			<Num hint={k('realHint')} label={k('real')} max={w.channels} onChange={real => setW({real})} round value={w.real} />
			<Num hint={k('trapHint')} label={k('trap')} max={Math.max(0, w.channels - w.real)} onChange={trap => setW({trap})} round value={w.trap} />
			<Num hint={k('holdSecHint')} label={k('holdSec')} max={60} onChange={holdSec => setW({holdSec})} value={w.holdSec} />
			<Num label={k('tol')} max={20} min={0.5} onChange={tol => setW({tol})} value={w.tol} />
			<Num label={k('trapSec')} max={120} min={1} onChange={trapSec => setW({trapSec})} value={w.trapSec} />
			<ChoiceField
				label={k('trapGlitch')}
				onChange={trapGlitch => setW({trapGlitch})}
				options={[{label: k('trapShake'), value: ''}, ...refs.glitches.map(g => ({label: String(g.name || g.id), value: String(g.id)}))]}
				value={String(w.trapGlitch)}
			/>
			<CheckField label={k('sound')} onChange={sound => setW({sound})} value={w.sound} />
			<div className="signaly-field">
				<div className="signaly-field-label">{l('hackSet.music', {n: music.length})}</div>
				{music.map((m, i) =>
					story ? (
						<fieldset className="signaly-block-row" key={i}>
							<legend>{l('hackSet.musicN', {n: i + 1})}</legend>
							<AppMediaPick
								label={k('musicFile')}
								onChange={file => setW({music: music.map((y, j) => (j === i ? file : y)).filter(Boolean)})}
								story={story}
								type="audio"
								value={m}
							/>
							{/* Экспресс Т21 (П-156; 06, 429): запись на шкале — только в своей главе. */}
							<ChoiceField
								label={k('musicCh')}
								onChange={v => setW({musicCh: {...w.musicCh, [m]: Number(v)}})}
								options={[{label: k('musicChAny'), value: '0'}, ...refs.chapters.map(c => ({label: `${c.n}. ${c.name}`, value: String(c.n)}))]}
								value={String(Number(w.musicCh[m]) || 0)}
							/>
							<button className="signaly-button" onClick={() => setW({music: music.filter((_, j) => j !== i)})} type="button">
								{k('musicRemove')}
							</button>
						</fieldset>
					) : (
						<div key={i}>{m}</div>
					)
				)}
				{story && <NewMusic onAdd={file => setW({music: [...music, file]})} story={story} />}
				<div className="signaly-field-hint">{k('musicHint')}</div>
			</div>
			<h3>{k('program')}</h3>
			<div className="signaly-field-hint">
				{hackers.length ? l('hackSet.who', {list: hackers.map(a => a.name).join(', ')}) : k('whoNone')}
			</div>
			<TextField label={k('name')} onChange={name => set({name})} value={String(x.name)} />
			<ChoiceField label={k('mode')} onChange={mode => set({mode})} options={hackModes.map(m => ({label: l(`spySet.modes.${m}`), value: m}))} value={x.mode} />
			{x.mode !== 'code' && <AccountsField hint={k('listHint')} label={k('list')} onChange={list => set({list})} value={x.list} />}
			<Num label={k('maxMin')} max={120} onChange={maxMin => set({maxMin})} value={x.maxMin} />
			<Num label={k('coolMin')} max={120} onChange={coolMin => set({coolMin})} value={x.coolMin} />
			<Num label={k('strip')} max={10} min={1} onChange={strip => set({strip})} value={x.strip} />
			<Num hint={k('stripFromHint')} label={k('stripFrom')} max={3600} onChange={stripFrom => set({stripFrom, stripTo: Math.max(stripFrom, x.stripTo)})} value={x.stripFrom} />
			<Num label={k('stripTo')} max={3600} onChange={v => set({stripTo: Math.max(x.stripFrom, v)})} value={x.stripTo} />
			<Num hint={k('fwSecHint')} label={k('fwSec')} max={300} min={1} onChange={fwSec => set({fwSec})} value={x.fwSec} />
			<CheckField label={k('spyMono')} onChange={spyMono => set({spyMono})} value={x.spyMono} />
			<div className="signaly-field">
				<div className="signaly-field-label">{k('okActions')}</div>
				<AppActions actions={x.okActions} onChange={okActions => set({okActions})} self />
			</div>
			<h3>{k('victimTitle')}</h3>
			<ChoiceField label={k('look')} onChange={look => set({look})} options={hackLooks.map(m => ({label: l(`hackSet.looks.${m}`), value: m}))} value={x.look} />
			<Num label={k('power')} max={100} onChange={power => set({power})} value={x.power} />
			<Num label={k('powerGrow')} max={1000} onChange={powerGrow => set({powerGrow})} value={x.powerGrow} />
			<Num label={k('from')} max={3600} onChange={from => set({from, to: Math.max(from, x.to)})} value={x.from} />
			<Num label={k('to')} max={3600} onChange={v => set({to: Math.max(x.from, v)})} value={x.to} />
			<CheckField label={k('bits')} onChange={bits => set({bits})} value={x.bits} />
			{x.bits && (
				<>
					<Num label={k('bitsGrow')} max={1000} onChange={bitsGrow => set({bitsGrow})} value={x.bitsGrow} />
					<Num label={k('bitsMax')} max={100} onChange={bitsMax => set({bitsMax})} value={x.bitsMax} />
					<Num label={k('bitsOnMin')} max={120} min={0.5} onChange={bitsOnMin => set({bitsOnMin, bitsOnMax: Math.max(bitsOnMin, x.bitsOnMax)})} value={x.bitsOnMin} />
					<Num label={k('bitsOnMax')} max={120} min={0.5} onChange={v => set({bitsOnMax: Math.max(x.bitsOnMin, v)})} value={x.bitsOnMax} />
				</>
			)}
			<CheckField label={k('typo')} onChange={typo => set({typo})} value={x.typo} />
			<h3>{k('defendTitle')}</h3>
			<Num label={k('shakes')} max={10} onChange={shakes => set({shakes})} round value={x.shakes} />
			<Num label={k('gap')} max={60} min={1} onChange={gap => set({gap})} value={x.gap} />
			<TextField hint={k('defendCodeHint')} label={k('defendCode')} onChange={defendCode => set({defendCode})} value={String(x.defendCode)} />
			<ChoiceField label={k('result')} onChange={result => set({result})} options={hackResults.map(m => ({label: l(`hackSet.results.${m}`), value: m}))} value={x.result} />
			<Num label={k('blockMin')} max={120} onChange={blockMin => set({blockMin})} value={x.blockMin} />
			<Num label={k('beepN')} max={20} onChange={beepN => set({beepN})} round value={x.beepN} />
			<Num label={k('beepSec')} max={10} min={0.5} onChange={beepSec => set({beepSec})} value={x.beepSec} />
			<CheckField hint={k('turnHint')} label={k('turn')} onChange={turn => set({turn})} value={x.turn} />
		</div>
	);
};

/** «+ Музыка»: выбор mp3 сразу добавляет канал. */
const NewMusic: React.FC<{story: Story; onAdd: (file: string) => void}> = ({onAdd, story}) => {
	const l = usePhoneL();
	const [file, setFile] = React.useState('');

	return (
		<fieldset className="signaly-block-row">
			<legend>{l('hackSet.musicAdd')}</legend>
			<AppMediaPick label={l('hackSet.musicFile')} onChange={setFile} story={story} type="audio" value={file} />
			<button
				className="signaly-button"
				disabled={!file.trim()}
				onClick={() => {
					onAdd(file.trim());
					setFile('');
				}}
				type="button"
			>
				{l('hackSet.musicAddDo')}
			</button>
		</fieldset>
	);
};

/** Временный инструмент перехвата (экспресс Т21; П-156; 06, 403, 513, 894). */
const TempFields: React.FC<Props> = ({game, setGame}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const t = normTemp(game.temp);
	const set = (patch: AppGame) => setGame({...game, temp: {...(game.temp ?? {}), ...patch}});
	const k = (key: string) => l(`temp.${key}`);
	// никто не отмечен — все, у кого нет своих программ
	const who = refs.accounts.filter(a => (t.who.length ? t.who.includes(a.id) : !['spy', 'hack'].some(m => (a.modules ?? []).includes(m))));

	return (
		<>
			<h3>{k('title')}</h3>
			<CheckField hint={k('hint')} label={k('on')} onChange={on => set({on})} value={t.on} />
			{t.on && (
				<>
					<TextField label={k('name')} onChange={name => set({name})} value={t.name} />
					<ChapterField label={k('ch')} onChange={ch => set({ch})} value={t.ch} />
					<AccountsField hint={k('whoHint')} label={k('who')} onChange={v => set({who: v})} value={t.who} />
					<Num hint={k('kindMinHint')} label={k('kindMin')} min={1} onChange={kindMin => set({kindMin})} value={t.kindMin} />
					<Num label={k('real')} min={1} onChange={real => set({real})} round value={t.real} />
					<Num label={k('noise')} onChange={noise => set({noise})} round value={t.noise} />
					<Num hint={k('noticeHint')} label={k('noticeMin')} onChange={noticeMin => set({noticeMin})} value={t.noticeMin} />
					<TextField label={k('noticeText')} onChange={noticeText => set({noticeText})} value={t.noticeText} />
					{who.map(a => (
						<AccountsField
							key={a.id}
							label={l('temp.except', {name: accountLabel(a)})}
							onChange={v => {
								const except = {...t.except, [a.id]: v};

								if (!v.length) {
									delete except[a.id];
								}
								set({except});
							}}
							value={t.except[a.id]}
						/>
					))}
				</>
			)}
		</>
	);
};
