// «Twine СИГНАЛЫ»: «Шпионаж» у персонажа приложения (Терминал-01, блок К0; приложение — П25,
// П28, app/05 П-104, решение 06 166). Поля — как карточка «Шпионаж» персонажа в редакторе
// приложения: spyCode, spyFake, hackFreq, spyKinds {text, sound, video} (с какой главы; 0 — закрыт),
// spyCam, spyCodes [{code, text, sound, video, comment}].

import * as React from 'react';
import {AppGame} from '../../util/signaly/signaly-app';
import {spyKindKeys, spyKindsOf} from '../../util/signaly/signaly-app-games';
import {randomDigits} from '../../util/signaly/signaly-app-model';
import {CheckField, ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {AccountsField, AppRefsContext, usePhoneL} from '../signaly-app/signaly-app-fields';

/* eslint-disable @typescript-eslint/no-explicit-any */

export const PhoneSpy: React.FC<{
	data: AppGame;
	set: (patch: AppGame) => void;
	usedCodes: Set<string>;
}> = ({data, set, usedCodes}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const modules: string[] = Array.isArray(data.modules) ? data.modules : [];
	const secret: string[] = Array.isArray(data.secret) ? data.secret : [];
	const has = (m: string) => modules.includes(m) || refs.accounts.some(a => a.id !== data.id && (a.modules ?? []).includes(m));
	const hackOn = has('hack');
	const spyMode = String(refs.spy.mode || 'wave');

	if (!has('spy') && !hackOn) {
		return null;
	}

	// В2: и тот, кому «Перехват» выдадут по ходу игры (код, правило, задание)
	const isSpy = modules.includes('spy') || secret.includes('spy') || refs.accounts.some(a => a.id === data.id && (a.modules ?? []).includes('spy'));
	const kinds = spyKindsOf(data, refs.spy);
	const codes: AppGame[] = Array.isArray(data.spyCodes) ? data.spyCodes : [];
	const setCode = (i: number, patch: AppGame) => set({spyCodes: codes.map((c, k) => (k === i ? {...c, ...patch} : c))});
	const chapters = [
		{label: l('spy.closed'), value: '0'},
		...refs.chapters.map(c => ({label: l('spy.fromChapter', {n: c.n}), value: String(c.n)}))
	];

	return (
		<>
			<h5 className="signaly-block-subtitle">{l('spy.title')}</h5>
			<TextField hint={l('spy.codeHint')} label={l('spy.code')} onChange={spyCode => set({spyCode})} value={String(data.spyCode ?? '')} />
			<button className="signaly-button" onClick={() => set({spyCode: randomDigits(5, usedCodes)})} type="button">
				{l('person.random')}
			</button>
			{spyMode === 'fake' && (
				<ChoiceField
					label={l('spy.fake')}
					onChange={spyFake => set({spyFake})}
					options={[
						{label: l('spy.fakeRandom'), value: ''},
						...refs.accounts.filter(a => a.id !== data.id).map(a => ({label: a.name || a.id, value: a.id}))
					]}
					value={String(data.spyFake ?? '')}
				/>
			)}
			{(hackOn || spyMode === 'wave') && (
				<TextField hint={l('spy.freqHint')} label={l('spy.freq')} onChange={hackFreq => set({hackFreq})} value={String(data.hackFreq ?? '')} />
			)}
			{isSpy ? (
				<>
					<div className="signaly-field-label">{l('spy.kindsTitle')}</div>
					{spyKindKeys.map(k => (
						<ChoiceField
							key={k}
							label={l(`spy.kindLabel.${k}`)}
							onChange={v => set({spyKinds: {...kinds, [k]: Number(v) || 0}})}
							options={chapters}
							value={String(kinds[k])}
						/>
					))}
					<ChoiceField
						label={l('spy.cam')}
						onChange={spyCam => set({spyCam})}
						options={['both', 'front', 'back'].map(v => ({label: l(`spy.cams.${v}`), value: v}))}
						value={String(data.spyCam || 'both')}
					/>
					<div className="signaly-field-hint">{l('spy.kindsHint')}</div>
				</>
			) : (
				<div className="signaly-field-hint">{l('spy.kindsOnlySpy')}</div>
			)}
			{/* Экспресс Т21 (П-156; 06, 429, 431, 878): кому закрыт всегда; заслонка от взлома. */}
			<AccountsField hint={l('spy.denyHint')} label={l('spy.deny')} onChange={spyDeny => set({spyDeny})} value={data.spyDeny} />
			<CheckField hint={l('spy.firewallHint')} label={l('spy.firewall')} onChange={firewall => set({firewall})} value={!!data.firewall} />
			{!!data.firewall && <TextField hint={l('spy.firewallImgHint')} label={l('spy.firewallImg')} onChange={firewallImg => set({firewallImg: firewallImg.trim()})} value={String(data.firewallImg ?? '')} />}
			<div className="signaly-field-label">{l('spy.codesTitle')}</div>
			{codes.map((c, i) => (
				<fieldset className="signaly-block-row signaly-spy-code" key={i}>
					<legend>
						{l('spy.codeN', {n: i + 1})}{' '}
						<button className="signaly-button" onClick={() => set({spyCodes: codes.filter((_, k) => k !== i)})} type="button">
							{l('spy.codeDelete')}
						</button>
					</legend>
					<TextField label={l('spy.codeOwn')} onChange={code => setCode(i, {code})} value={String(c.code ?? '')} />
					<button className="signaly-button" onClick={() => setCode(i, {code: randomDigits(5, usedCodes)})} type="button">
						{l('person.random')}
					</button>
					{spyKindKeys.map(k => (
						<CheckField key={k} label={l(`spy.kinds.${k}`)} onChange={on => setCode(i, {[k]: on})} value={!!(c as any)[k]} />
					))}
				</fieldset>
			))}
			<button
				className="signaly-button"
				onClick={() => set({spyCodes: [...codes, {code: '', text: true, sound: false, video: false, comment: ''}]})}
				type="button"
			>
				{l('spy.codeAdd')}
			</button>
			<div className="signaly-field-hint">{l('spy.codesHint')}</div>
		</>
	);
};
