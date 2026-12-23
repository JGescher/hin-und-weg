import { Checkbox } from 'primereact/checkbox';
import { RadioButton } from 'primereact/radiobutton';
import { useId } from 'react';

interface CheckProps {
	label: string;
	checked: boolean;
	disabled?: boolean;
	onChange: (checked: boolean) => void;
}

/** Checkbox with label */
export function Check({ label, checked, disabled, onChange }: CheckProps) {
	const id = useId();
	return (
		<>
			<Checkbox inputId={id} checked={checked} disabled={disabled} onChange={(event) => onChange(event.checked ?? false)} />
			<label htmlFor={id} className="choice-label">{label}</label>
		</>
	);
}

interface RadioProps<Value extends string> {
	options: { label: string; value: Value }[];
	value: Value;
	onChange: (value: Value) => void;
	className?: string;
}

/** Radio buttons with labels, one below the other */
export function RadioGroup<Value extends string>({ options, value, onChange, className = 'p-col-12' }: RadioProps<Value>) {
	const name = useId();
	return options.map((option) => (
		<div key={option.value} className={className}>
			<RadioButton inputId={name + option.value} name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} />
			<label htmlFor={name + option.value} className="choice-label">{option.label}</label>
		</div>
	));
}
