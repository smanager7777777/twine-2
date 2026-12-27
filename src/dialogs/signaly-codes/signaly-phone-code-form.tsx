// «Twine СИГНАЛЫ»: вкладка «На телефоне» кода в окне «Коды» (сессия 33, этап Т3-1, ответы
// Т3-4 А и П-59 А4: у кода «оба» — свои ответ и действия на телефоне). Часть телефона —
// JSON кода приложения в <<sg-phone>> (11_APP_IN_STORY.md); поля — как в карточке кода
// редактора приложения: прибор, глава, голос, кому и что открывает, ответы по счёту,
// ограничения, подписи, особые ответы, «нет доступа», действия.

import * as React from 'react';
import {AppGame} from '../../util/signaly/signaly-app';
import {baseTools, voiceHints} from '../../util/signaly/signaly-app-model';
import {roomStatuses} from '../../util/signaly/signaly-app-rooms';
import {PhoneButtons} from './signaly-phone-buttons';
import {CheckField, ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {
	AccountsField,
	AppActions,
	AppRefsContext,
	AreaInput,
	BlocksField,
	ChapterField,
	NumField,
	StringsField,
	usePhoneL,
	WhenList
} from '../signaly-app/signaly-app-fields';

/* eslint-disable @typescript-eslint/no-explicit-any */

export const PhoneCodeForm: React.FC<{
	data: AppGame;
	/** Код «оба»: комментарий — свой у телефона (у «только телефон» — подпись кода). */
	both: boolean;
	onChange: (data: AppGame) => void;
	texts?: AppGame;
}> = ({both, data, onChange}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const set = (patch: AppGame) => onChange({...data, ...patch});
	const str = (key: string) => String(data[key] ?? '');
	const list = (key: string): any[] => (Array.isArray(data[key]) ? data[key] : []);
	const who = list('who');
	const answers = list('answers');
	const limit = Number(data.limit) || 0;
	const sign = Number(data.sign) || 0;
	const needNet = limit > 0 || !!data.perAcc || data.count === 'all' || sign > 1;
	const hints = voiceHints(refs.voice.unknown, str('voice'));
	const variants = list('variants');
	const when = list('when');
	const setVariant = (i: number, patch: AppGame) => set({variants: variants.map((v, k) => (k === i ? {...v, ...patch} : v))});

	return (
		<>
			<ChoiceField
				hint={!data.app ? undefined : baseTools.some(t => t.id === data.app) ? l('code.appToolHint') : l('code.appHint')}
				label={l('code.app')}
				onChange={app => set({app})}
				options={[
					{label: l('code.appNone'), value: ''},
					// Терминал-13 (К4-а; 06, 177): только один из трёх основных предметов ИНВ
					...baseTools.map(t => ({label: l(`code.appTool.${t.id}`), value: t.id})),
					...refs.apps.map(a => ({label: l('code.appDevice', {name: a.name || a.id}), value: String(a.id)}))
				]}
				value={str('app')}
			/>
			<TextField hint={l('code.noteHint')} label={l('code.note')} onChange={note => set({note})} value={str('note')} />
			{/* Терминал-04 (Т59-8 а; П-123 приложения): название кода в «Функциях» окна настроек (06, 178). */}
			<TextField
				hint={l('code.funcTitleHint')}
				label={l('code.funcTitle')}
				onChange={funcTitle => set({funcTitle: funcTitle || undefined})}
				value={str('funcTitle')}
			/>
			{/* Экспресс Т18 (П-150, П-151): название QR для игрока, ответ раньше своей главы. */}
			<TextField hint={l('code.qrNameHint')} label={l('code.qrName')} onChange={qrName => set({qrName: qrName || undefined})} value={str('qrName')} />
			<ChapterField hint={l('code.chapterHint')} label={l('code.chapter')} onChange={chapter => set({chapter})} value={data.chapter} />
			{(Number(data.chapter) > 1 || str('earlyText') !== '') && <TextField label={l('code.earlyText')} onChange={earlyText => set({earlyText: earlyText || undefined})} value={str('earlyText')} />}
			{/* Экспресс Т18 (П-152; 06, 173, 411, 423, 864): QR внутри отсека, красный лист, ловушка. */}
			{(refs.rooms.length > 0 || str('room') !== '') && (
				<ChoiceField
					hint={l('code.roomHint')}
					label={l('code.room')}
					onChange={room => set({room: room || undefined, ...(room ? {} : {roomSt: undefined})})}
					options={[
						{label: l('code.roomNone'), value: ''},
						...(str('room') && !refs.rooms.some(r => r.id === data.room) ? [{label: l('act.roomGone', {id: data.room}), value: str('room')}] : []),
						...refs.rooms.map(r => ({label: r.name, value: r.id}))
					]}
					value={str('room')}
				/>
			)}
			{str('room') !== '' && (
				<ChoiceField
					label={l('code.roomSt')}
					onChange={roomSt => set({roomSt: roomSt || undefined})}
					options={[{label: l('code.roomStAny'), value: ''}, ...roomStatuses.map(value => ({label: l(`code.roomStN.${value}`), value}))]}
					value={str('roomSt')}
				/>
			)}
			<NumField hint={l('code.sheetHint')} label={l('code.sheet')} onChange={v => set({sheet: Math.round(v) || undefined})} value={Number(data.sheet) || 0} />
			<CheckField hint={l('code.trapHint')} label={l('code.trap')} onChange={trap => set({trap: trap || undefined})} value={!!data.trap} />
			{!!data.trap && (
				<>
					<AreaInput rich label={l('code.trapText')} onChange={trapText => set({trapText})} value={data.trapText} />
					<CheckField label={l('code.trapAny')} onChange={trapAny => set({trapAny: trapAny || undefined})} value={!!data.trapAny} />
					<AccountsField label={l('code.trapWho')} onChange={trapWho => set({trapWho})} value={list('trapWho')} />
					<AppActions actions={data.trapActions} onChange={trapActions => set({trapActions})} self />
				</>
			)}
			{both && <TextField label={l('code.comment')} onChange={comment => set({comment})} value={str('comment')} />}
			{!data.app && (
				<>
					<h5 className="signaly-block-subtitle">{l('code.voiceTitle')}</h5>
					{hints.length > 0 && (
						<div className="signaly-notice">
							{hints.map(h => l(`voiceWhy.${h.why}`, {word: h.word})).join(' ')}
						</div>
					)}
					<TextField hint={l('code.voiceHint')} label={l('code.voice')} onChange={voice => set({voice})} value={str('voice')} />
					{str('voice').trim() !== '' && (
						<>
							<NumField hint={l('code.voiceMaxHint')} label={l('code.voiceMax')} onChange={voiceMax => set({voiceMax})} value={Number(data.voiceMax) || 0} />
							<NumField hint={l('code.voiceEveryHint')} label={l('code.voiceEvery')} onChange={voiceEvery => set({voiceEvery})} value={Number(data.voiceEvery) || 0} />
							<CheckField hint={l('code.voiceScreenHint')} label={l('code.voiceScreen')} onChange={voiceScreen => set({voiceScreen})} value={!!data.voiceScreen} />
							<CheckField hint={l('code.termHint')} label={l('code.term')} onChange={term => set({term})} value={!!data.term} />
						</>
					)}
				</>
			)}
			<h5 className="signaly-block-subtitle">{l('code.opensTitle')}</h5>
			<AccountsField label={l('code.who')} onChange={v => set({who: v})} value={who} hint={who.length ? l('code.whoHint') : undefined} />
			<BlocksField label={l('code.opens')} onChange={opens => set({opens})} value={data.opens} />
			<AreaInput rich hint={l('code.answerHint')} label={l('code.answer')} onChange={answer => set({answer})} value={data.answer} />
			<StringsField
				addLabel={l('code.addAnswer')}
				itemLabel={i => l('code.nth', {n: i + 2})}
				label={l('code.answers')}
				onChange={v => set({answers: v})}
				value={answers}
			/>
			{answers.length > 0 && (
				<>
					<ChoiceField
						label={l('code.order')}
						onChange={order => set({order})}
						options={[
							{label: l('code.orderSeq'), value: 'seq'},
							{label: l('code.orderRandom'), value: 'random'}
						]}
						value={str('order') || 'seq'}
					/>
					<ChoiceField
						label={l('code.count')}
						onChange={count => set({count})}
						options={[
							{label: l('code.countAcc'), value: 'acc'},
							{label: l('code.countAll'), value: 'all'}
						]}
						value={str('count') || 'acc'}
					/>
				</>
			)}
			<h5 className="signaly-block-subtitle">{l('code.whenTitle')}</h5>
			<div className="signaly-field-hint">{l(refs.shared.length ? (when.length ? 'code.whenHint' : 'code.whenNone') : 'code.whenNoShared')}</div>
			<WhenList onChange={when => set({when})} value={when} />
			{when.length > 0 && (
				<ChoiceField
					label={l('code.whenMode')}
					onChange={whenMode => set({whenMode})}
					options={[
						{label: l('code.whenModeDenied'), value: ''},
						{label: l('code.whenModeInactive'), value: 'inactive'},
						{label: l('code.whenModeWrong'), value: 'wrong'}
					]}
					value={String(data.whenMode ?? '')}
				/>
			)}
			{when.length > 0 && data.whenMode !== 'wrong' && (
				<AreaInput rich hint={l('code.whenTextHint', {v: '{{имя}}', interpolation: {skipOnVariables: true}})} label={l('code.whenText')} onChange={whenText => set({whenText})} value={data.whenText} />
			)}
			<h5 className="signaly-block-subtitle">{l(needNet ? 'code.limitsNet' : 'code.limits')}</h5>
			<NumField hint={l('code.limitHint')} label={l('code.limit')} onChange={v => set({limit: Math.round(v)})} value={limit} />
			<CheckField label={l('code.perAcc')} onChange={perAcc => set({perAcc})} value={!!data.perAcc} />
			<CheckField label={l('code.showLeft')} onChange={showLeft => set({showLeft})} value={!!data.showLeft} />
			{(limit > 0 || !!data.perAcc) && (
				<>
					<TextField label={l('code.emptyText')} onChange={emptyText => set({emptyText})} value={str('emptyText')} />
					<TextField label={l('code.mineText')} onChange={mineText => set({mineText})} value={str('mineText')} />
				</>
			)}
			<ChoiceField
				label={l('code.sign')}
				onChange={v => set({sign: Number(v)})}
				options={['0', '2', '3', '4'].map(v => ({label: l(`code.signN.${v}`), value: v}))}
				value={String(sign > 1 ? sign : 0)}
			/>
			{sign > 1 && (
				<NumField label={l('code.signWindow')} min={5} onChange={signWindow => set({signWindow})} value={Number(data.signWindow) || 60} />
			)}
			<div className="signaly-field-hint">{l(needNet ? 'code.netHint' : 'code.noNetHint')}</div>
			<h5 className="signaly-block-subtitle">{l('code.variants')}</h5>
			<div className="signaly-field-hint">{l('code.variantsHint')}</div>
			{variants.map((v, i) => (
				<fieldset className="signaly-block-row" key={i}>
					<legend>
						{l('code.variant', {n: i + 1})}{' '}
						<button className="signaly-button" onClick={() => set({variants: variants.filter((_, k) => k !== i)})} type="button">
							{l('code.removeVariant')}
						</button>
					</legend>
					<AccountsField label={l('code.variantWho')} onChange={w => setVariant(i, {who: w})} value={v.who} />
					<ChapterField label={l('code.variantChapter')} onChange={chapter => setVariant(i, {chapter})} value={v.chapter} />
					<AreaInput rich label={l('code.variantAnswer')} onChange={answer => setVariant(i, {answer})} value={v.answer} />
					<StringsField
						addLabel={l('code.addAnswer')}
						itemLabel={k => l('code.nth', {n: k + 2})}
						label={l('code.answers')}
						onChange={a => setVariant(i, {answers: a})}
						value={v.answers}
					/>
					<BlocksField label={l('code.opens')} onChange={opens => setVariant(i, {opens})} value={v.opens} />
				</fieldset>
			))}
			<button
				className="signaly-button"
				onClick={() =>
					set({variants: [...variants, {id: `w${Math.random().toString(36).slice(2, 8)}`, who: [], chapter: 1, answer: '', answers: [], order: 'seq', opens: []}]})
				}
				type="button"
			>
				{l('code.addVariant')}
			</button>
			<h5 className="signaly-block-subtitle">{l('code.others')}</h5>
			{who.length > 0 ? (
				<>
					<CheckField label={l('code.deniedAsWrong')} onChange={deniedAsWrong => set({deniedAsWrong})} value={!!data.deniedAsWrong} />
					{!data.deniedAsWrong && (
						<>
							<AreaInput rich label={l('code.denied')} onChange={denied => set({denied})} value={data.denied} />
							<BlocksField label={l('code.deniedOpens')} onChange={deniedOpens => set({deniedOpens})} value={data.deniedOpens} />
						</>
					)}
				</>
			) : (
				<div className="signaly-field-hint">{l('code.othersNone')}</div>
			)}
			{/* Терминал-01 (К0, П-107): кнопки на выбор после скана. */}
			<PhoneButtons onChange={buttons => set({buttons})} value={data.buttons} />
			<h5 className="signaly-block-subtitle">{l('code.actions')}</h5>
			<div className="signaly-field-hint">{l('code.actionsHint')}</div>
			{/* Сессия 40 (П-79, Т9-4 А): после ввода — окно ответа или сразу то, что открыл код. */}
			<ChoiceField
				hint={l('code.afterHint')}
				label={l('code.after')}
				onChange={after => set({after: after || undefined})}
				options={[
					{label: l('code.afterAuto'), value: ''},
					{label: l('code.afterWindow'), value: 'window'},
					{label: l('code.afterNow'), value: 'now'}
				]}
				value={str('after')}
			/>
			<AppActions actions={data.actions} onChange={actions => set({actions})} self />
		</>
	);
};
