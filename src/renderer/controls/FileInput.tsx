interface FileInputProps {
	label: string;
	/** Extension like .csv */
	accept: string;
	icon?: string;
	multiple?: boolean;
	onSelect: (files: File[]) => void;
}

/** Button that opens the file dialog of the operating system */
export default function FileInput({ label, accept, icon = 'pi-plus', multiple = false, onSelect }: FileInputProps) {
	return (
		<label className="p-button p-component file-input">
			<i className={`pi ${icon}`} />
			{label}
			<input
				type="file" accept={accept} multiple={multiple} hidden
				onChange={({ target }) => {
					const files = [...(target.files ?? [])];
					// otherwise the same file could not be selected again
					target.value = '';
					if (files.length > 0) onSelect(files);
				}}
			/>
		</label>
	);
}
