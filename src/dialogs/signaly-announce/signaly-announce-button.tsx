// «Twine СИГНАЛЫ 2»: кнопка «Объявления» на вкладке «История» (экспресс Т23, блок К13; 06, 888).

import {IconSpeakerphone} from '@tabler/icons';
import * as React from 'react';
import {createPortal} from 'react-dom';
import {useTranslation} from 'react-i18next';
import {IconButton} from '../../components/control/icon-button';
import {Story} from '../../store/stories';
import {SignalyAnnounceWindow} from './signaly-announce-window';

export const SignalyAnnounceButton: React.FC<{story: Story}> = ({story}) => {
	const [open, setOpen] = React.useState(false);
	const {t} = useTranslation();

	return (
		<>
			<IconButton icon={<IconSpeakerphone />} label={t('signaly.announce.button')} onClick={() => setOpen(true)} />
			{open && createPortal(<SignalyAnnounceWindow onClose={() => setOpen(false)} story={story} />, document.body)}
		</>
	);
};
