export type Theme = 'Von' | 'Nach' | 'Saldi';

/** 'ratevon'/'ratenach' cannot be selected any more but may occur in old project files. */
export type Processing = 'absolute' | 'wanderungsrate' | 'ratevon' | 'ratenach';

/** One movement value between two areas. */
export interface FlowItem {
	Von: string;
	Nach: string;
	Wert: number;
}

/** Everything that determines which numbers a view shows. */
export interface Selection {
	theme: Theme;
	processing: Processing;
	location: string | null;
	includeInside: boolean;
	years: string[];
}

export interface TimelineItem {
	Ort: string;
	Jahr: string;
	Zuzug: number;
	Wegzug: number;
	Saldo: number;
}

export interface YearStatistics {
	year: string;
	mean: number;
	meanIn: number;
	meanOut: number;
	medianIn: number;
	medianOut: number;
	maxIn: number;
	maxOut: number;
}

export interface IndexItem {
	label: string;
	result: number;
	index: number | undefined;
}

export interface IndexReference {
	type: 'year' | 'location';
	year: string;
	location: string;
}

export function isRate(processing: Processing): boolean {
	return processing !== 'absolute';
}

/** The area on the other side of the selected location. */
export function partnerOf(item: FlowItem, theme: Theme): string {
	return theme === 'Von' ? item.Nach : item.Von;
}
