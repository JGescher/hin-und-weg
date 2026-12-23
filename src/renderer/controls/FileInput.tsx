import { FileUpload } from 'primereact/fileupload';
import { useRef } from 'react';

interface FileInputProps {
	label: string;
	accept: string;
	onSelect: (files: File[]) => void;
}

export default function FileInput({ label, accept, onSelect }: FileInputProps) {
	const ref = useRef<FileUpload>(null);
	const select = (files: File[]) => {
		// the button should not show the selected file but be ready for the next one
		ref.current?.clear();
		onSelect(files);
	};
	return <FileUpload ref={ref} mode="basic" chooseLabel={label} multiple accept={accept} onSelect={(event) => select([...event.files])} />;
}
