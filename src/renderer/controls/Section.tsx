import { Accordion, AccordionTab } from 'primereact/accordion';
import type { ReactNode } from 'react';

/** Box with a title that can be folded up */
export default function Section({ title, children }: { title: string; children: ReactNode }) {
	return (
		<Accordion activeIndex={0}>
			<AccordionTab header={title}>{children}</AccordionTab>
		</Accordion>
	);
}
