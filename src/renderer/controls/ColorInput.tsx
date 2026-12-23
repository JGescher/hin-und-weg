interface ColorInputProps {
	/** Without the leading # as in the settings file */
	value: string;
	onChange: (value: string) => void;
}

export default function ColorInput({ value, onChange }: ColorInputProps) {
	return <input type="color" className="color-input" value={'#' + value} onChange={(event) => onChange(event.target.value.slice(1))} />;
}
