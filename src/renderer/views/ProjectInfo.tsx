import { useTranslation } from 'react-i18next';

export default function ProjectInfo() {
	const { t } = useTranslation();
	return (
		<>
			<h3>{t('projectInfo.title')}</h3>
			<hr />
			<p>{t('projectInfo.text1')}</p>
			<p>{['text2', 'text3', 'text4', 'text5'].map((key) => <span key={key}>{t('projectInfo.' + key)}<br /></span>)}</p>
			<p><strong>{t('projectInfo.text7')}</strong></p>
			{['text8', 'text9', 'text10'].map((key) => <p key={key}>{t('projectInfo.' + key)}</p>)}
			<br />
			<p>{t('projectInfo.text6')}<br />kontakt@hin-und-weg.online</p>
		</>
	);
}
