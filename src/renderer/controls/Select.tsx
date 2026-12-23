import { Dropdown } from 'primereact/dropdown';
import type { CSSProperties } from 'react';

export interface Option<Value> {
	label: string;
	value: Value;
}

interface SelectProps<Value> {
	id?: string;
	value: Value | null;
	options: Option<Value>[];
	onChange: (value: Value) => void;
	disabled?: boolean;
	placeholder?: string;
	className?: string;
	style?: CSSProperties;
}

export default function Select<Value extends string>({ onChange, style = { width: '100%' }, ...props }: SelectProps<Value>) {
	return <Dropdown {...props} style={style} onChange={(event) => onChange(event.value)} />;
}

export function toOptions(values: string[]): Option<string>[] {
	return values.map((value) => ({ label: value, value }));
}
