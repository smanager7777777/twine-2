// Конструктор СИГНАЛЫ (КН-07): чем в игре вызывают событие или выполняют задание — строки, щелчок открывает место.

import * as React from 'react';
import {PhoneNames} from './model/phone-phrases';
import {Way} from './model/phone-side';
import {Place} from './model/uses';

export const wayWords: Record<Way['kind'], string> = {code: 'QR-код', file: 'прочитать файл', game: 'мини-игра', psy: 'психотест', rule: 'правило', task: 'задание', trip: 'экспедиция'};

const placeOf = (w: Way): Place => (w.kind === 'psy' || w.kind === 'trip' ? {index: 0, kind: 'app', tab: 'scenes'} : {id: w.id ?? '', kind: w.kind});

export const WayList: React.FC<{names: PhoneNames; onOpen: (place: Place) => void; ways: Way[]}> = ({names, onOpen, ways}) => (
	<>
		{ways.map((w, i) => (
			<button className="kk-use" key={i} onClick={() => onOpen(placeOf(w))} title="Открыть это место" type="button">
				<b>{wayWords[w.kind]}</b> <span className="kk-use-title">{w.title}</span> {w.who.length > 0 && <span className="kk-where">{names.people(w.who)}</span>}
			</button>
		))}
	</>
);
