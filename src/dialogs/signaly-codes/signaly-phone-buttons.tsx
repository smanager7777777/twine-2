// «Twine СИГНАЛЫ»: «Кнопки на выбор» у кода телефона (Терминал-01, блок К0; приложение — П31,
// app/05 П-107, решения 06 169–170). Поля — как карточка «Кнопки на выбор» редактора приложения:
// codes[].buttons[] = {id, label, steps[]}, шаг {who, chapter, when, afterMin, game, level, text,
// opens, actions, doneText, notify} (normBtn / normBtnStep — signaly-app-games.ts).

import * as React from 'react';
import {AppGame} from '../../util/signaly/signaly-app';
import {newBtn, newBtnStep, normBtn} from '../../util/signaly/signaly-app-games';
import {ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {
	AccountsField,
	AppActions,
	AppRefsContext,
	AreaInput,
	BlocksField,
	ChapterField,
	NumField,
	usePhoneL,
	WhenList
} from '../signaly-app/signaly-app-fields';

export const PhoneButtons: React.FC<{
	onChange: (buttons: AppGame[] | undefined) => void;
	value: unknown;
}> = ({onChange, value}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const buttons: AppGame[] = (Array.isArray(value) ? value : []).map(b => normBtn(b));
	const put = (next: AppGame[]) => onChange(next.length ? next : undefined);
	const setButton = (bi: number, patch: AppGame) => put(buttons.map((b, k) => (k === bi ? {...b, ...patch} : b)));
	const setStep = (bi: number, si: number, patch: AppGame) =>
		setButton(bi, {steps: buttons[bi].steps.map((s: AppGame, k: number) => (k === si ? {...s, ...patch} : s))});
	const games = [{label: l('btn.noGame'), value: ''}, ...refs.games.map(x => ({label: x.name, value: x.id}))];

	return (
		<>
			<h5 className="signaly-block-subtitle">{l('btn.title')}</h5>
			<div className="signaly-field-hint">{l('btn.hint')}</div>
			{buttons.map((b, bi) => (
				<fieldset className="signaly-block-row signaly-phone-button" key={bi}>
					<legend>
						{l('btn.n', {n: bi + 1})}{' '}
						<button
							className="signaly-button"
							onClick={() => window.confirm(l('btn.confirmDelete', {name: b.label || bi + 1})) && put(buttons.filter((_, k) => k !== bi))}
							type="button"
						>
							{l('btn.delete')}
						</button>
					</legend>
					<TextField hint={l('btn.labelHint')} label={l('btn.label')} onChange={label => setButton(bi, {label})} value={String(b.label ?? '')} />
					{b.steps.map((st: AppGame, si: number) => (
						<fieldset className="signaly-block-row signaly-phone-step" key={si}>
							<legend>
								{si ? l('btn.stepAfter', {n: si + 1, prev: si}) : l('btn.stepFirst')}{' '}
								{b.steps.length > 1 && (
									<button
										className="signaly-button"
										onClick={() => setButton(bi, {steps: b.steps.filter((_: AppGame, k: number) => k !== si)})}
										type="button"
									>
										{l('btn.stepDelete')}
									</button>
								)}
							</legend>
							<AccountsField hint={l('btn.whoHint')} label={l('btn.who')} onChange={who => setStep(bi, si, {who})} value={st.who} />
							<ChapterField label={l('btn.chapter')} onChange={chapter => setStep(bi, si, {chapter})} value={st.chapter} />
							{si > 0 && (
								<NumField
									hint={l('btn.afterMinHint')}
									label={l('btn.afterMin', {n: si})}
									max={1440}
									onChange={afterMin => setStep(bi, si, {afterMin: Math.round(afterMin)})}
									value={Number(st.afterMin) || 0}
								/>
							)}
							<div className="signaly-field-label">{l('btn.when')}</div>
							<WhenList onChange={when => setStep(bi, si, {when})} value={st.when} />
							<ChoiceField label={l('btn.game')} onChange={game => setStep(bi, si, {game})} options={games} value={String(st.game ?? '')} />
							{st.game ? (
								<ChoiceField
									label={l('btn.level')}
									onChange={level => setStep(bi, si, {level: Number(level)})}
									options={[1, 2, 3].map(n => ({label: l(`btn.levels.${n}`), value: String(n)}))}
									value={String(Number(st.level) || 1)}
								/>
							) : (
								<>
									<AreaInput rich label={l('btn.text')} onChange={text => setStep(bi, si, {text})} value={st.text} />
									<BlocksField label={l('btn.opens')} onChange={opens => setStep(bi, si, {opens})} value={st.opens} />
								</>
							)}
							<TextField
								hint={st.game ? l('btn.doneGameHint') : undefined}
								label={l(st.game ? 'btn.doneGame' : 'btn.done')}
								onChange={doneText => setStep(bi, si, {doneText})}
								value={String(st.doneText ?? '')}
							/>
							<TextField hint={l('btn.notifyHint')} label={l('btn.notify')} onChange={notify => setStep(bi, si, {notify})} value={String(st.notify ?? '')} />
							<div className="signaly-field-label">{l('btn.actions')}</div>
							<AppActions actions={st.actions} onChange={actions => setStep(bi, si, {actions})} self />
						</fieldset>
					))}
					<button className="signaly-button" onClick={() => setButton(bi, {steps: [...b.steps, newBtnStep()]})} type="button">
						{l('btn.stepAdd')}
					</button>
				</fieldset>
			))}
			<button className="signaly-button" onClick={() => put([...buttons, newBtn()])} type="button">
				{l('btn.add')}
			</button>
		</>
	);
};
