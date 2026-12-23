import { Button } from 'primereact/button';
import { useTranslation } from 'react-i18next';
import { clearMessages, useMessages } from '../state/messages';

export default function Messages() {
	const { t } = useTranslation();
	const messages = useMessages();
	return (
		<div className="noprint">
			{messages.length > 0 && <Button label={t('messages')} onClick={clearMessages} link size="small" />}
			{messages.map(({ text, type }, index) => <div key={index} className={`message-${type}`}>{text}</div>)}
		</div>
	);
}
