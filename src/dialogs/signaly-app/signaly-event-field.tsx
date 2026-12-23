// «Twine СИГНАЛЫ 2», экспресс Т25: поле «Событие» с подсказками — названия событий, которые телефоны шлют сами (docs/06
// приложения, «Сверка-1»), и события этого пакета: отсеки, каскад, задания, действия «Событие» и «Запрос».

import * as React from 'react';
import {useTranslation} from 'react-i18next';
import type {EventHint} from '../../util/signaly/signaly-app-late';
import {TextField} from '../signaly-appearance/signaly-appearance-fields';

export const EventField: React.FC<{
	hint?: string;
	hints?: EventHint[];
	label: string;
	onChange: (value: string) => void;
	value: string;
}> = ({hint, hints = [], label, onChange, value}) => {
	const {t} = useTranslation();
	const about = (h: EventHint) => t(`signaly.phone.eventHints.${h.key.replace(/-/g, '_')}`, {name: h.text});
	const found = hints.find(h => h.name.toLowerCase() === value.trim().toLowerCase());

	return (
		<>
			<TextField hint={hint} label={label} list={hints.map(h => ({value: h.name, label: about(h)}))} onChange={onChange} value={value} />
			{found && <div className="signaly-field-hint signaly-event-about">{t('signaly.phone.eventHints.is', {text: about(found)})}</div>}
		</>
	);
};
