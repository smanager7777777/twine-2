// «Twine СИГНАЛЫ 2»: кнопка «Карта занятости» на вкладке «История» (экспресс Т24; 06, 888; Т74-24 а, Т74-30 а).

import {IconCalendarStats} from '@tabler/icons';
import * as React from 'react';
import {createPortal} from 'react-dom';
import {useTranslation} from 'react-i18next';
import {IconButton} from '../../components/control/icon-button';
import {Story} from '../../store/stories';
import {SignalyBusyWindow} from './signaly-busy-window';

export const SignalyBusyButton: React.FC<{story: Story}> = ({story}) => {
	const [open, setOpen] = React.useState(false);
	const {t} = useTranslation();

	return (
		<>
			<IconButton icon={<IconCalendarStats />} label={t('signaly.busy.button')} onClick={() => setOpen(true)} />
			{open && createPortal(<SignalyBusyWindow onClose={() => setOpen(false)} story={story} />, document.body)}
		</>
	);
};
