// «Twine СИГНАЛЫ 2», экспресс Т16 (К7; app/05, П-149): «Ход главы» во вкладке «Главы» — предел, пауза, экран главы, интерлюдия.
import * as React from 'react';
import {AppGame} from '../../util/signaly/signaly-app';
import {normFlow, screenColors} from '../../util/signaly/signaly-app-flow';
import {CheckField, ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {accountLabel, AppRefsContext, AreaInput, NumField, usePhoneL} from './signaly-app-fields';

const lines = (v: string) => v.split('\n');

export const ChapterFlowFields: React.FC<{chapter: AppGame; count: number; i: number; set: (patch: AppGame) => void}> = ({chapter, count, i, set}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const f = normFlow(chapter, i, count);
	const x = f.inter as AppGame;
	const raw: AppGame = chapter.inter && typeof chapter.inter === 'object' ? chapter.inter : {};
	const setInter = (patch: AppGame) => set({inter: {...raw, ...patch}});
	const screens = (value: string) => [
		...screenColors.map(v => ({label: l(`flow.screens.${v || 'none'}`), value: v})),
		...(value && !screenColors.includes(value) ? [{label: value, value}] : [])
	];

	return (
		<>
			<h3>{l('flow.title')}</h3>
			<NumField hint={l('flow.limitHint')} label={l('flow.limit')} max={720} onChange={limit => set({limit: Math.max(0, Math.round(limit))})} value={f.limit} />
			<CheckField hint={l('flow.pauseHint')} label={l('flow.pause')} onChange={pause => set({pause})} value={f.pause} />
			{f.pause && (
				<>
					<TextField hint={l('flow.endTitleHint')} label={l('flow.endTitle')} onChange={endTitle => set({endTitle})} value={f.endTitle} />
					<AreaInput label={l('flow.endText')} onChange={endText => set({endText})} value={f.endText} />
				</>
			)}
			<ChoiceField hint={l('flow.screenHint')} label={l('flow.screen')} onChange={screen => set({screen})} options={screens(f.screen)} value={f.screen} />
			{f.screen !== '' && <TextField label={l('flow.sub')} onChange={sub => set({sub})} value={f.sub} />}
			<CheckField hint={l('flow.wipeHint')} label={l('flow.wipe')} onChange={wipe => set({wipe})} value={f.wipe} />
			<CheckField hint={l('flow.rebootHint')} label={l('flow.reboot')} onChange={reboot => set({reboot})} value={f.reboot} />
			<CheckField hint={l('flow.interHint')} label={l('flow.inter')} onChange={on => setInter({on})} value={x.on} />
			{x.on && (
				<>
					<TextField label={l('flow.interTitle')} onChange={title => setInter({title})} value={x.title} />
					<TextField label={l('flow.sub')} onChange={sub => setInter({sub})} value={x.sub} />
					<ChoiceField label={l('flow.interScreen')} onChange={screen => setInter({screen})} options={screens(x.screen)} value={x.screen} />
					<AreaInput hint={l('flow.topicsHint')} label={l('flow.topics')} onChange={v => setInter({topics: lines(v)})} value={(Array.isArray(raw.topics) ? raw.topics : []).join('\n')} />
					{refs.accounts.map(a => (
						<AreaInput
							key={a.id}
							label={l('flow.topicsOf', {name: accountLabel(a)})}
							onChange={v => {
								const who = {...(raw.who ?? {})};

								if (v.trim()) {
									who[a.id] = lines(v);
								} else {
									delete who[a.id];
								}
								setInter({who});
							}}
							value={(Array.isArray(raw.who?.[a.id]) ? raw.who[a.id] : []).join('\n')}
						/>
					))}
					<NumField label={l('flow.btnMin')} max={240} onChange={btnMin => setInter({btnMin: Math.max(0, btnMin)})} value={x.btnMin} />
					<NumField hint={l('flow.autoMinHint')} label={l('flow.autoMin')} max={240} onChange={autoMin => setInter({autoMin: Math.max(0, autoMin)})} value={x.autoMin} />
					<CheckField label={l('flow.dark')} onChange={dark => setInter({dark})} value={x.dark} />
				</>
			)}
		</>
	);
};
