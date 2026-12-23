import MigrationData, { Measure } from './MigrationData';
import { compareText, median, round3, round3Epsilon } from './numbers';
import { FlowItem, IndexItem, IndexReference, isRate, Processing, Selection, Theme, TimelineItem, YearStatistics } from './types';

/** Collects the known values of a group. Groups without any known value have the result NaN. */
class Group {
	public sum = 0;
	public count = 0;
	public countWithUnknown = 0;

	public add(value: number) {
		this.countWithUnknown++;
		if (Number.isNaN(value)) return;
		this.sum += value;
		this.count++;
	}

	public getSum(): number {
		return this.count === 0 ? Number.NaN : this.sum;
	}

	public getMean(): number {
		return this.sum / this.count;
	}

	/**
		The index values of rates count unknown values as zero, unlike all other views. Only a group that consists of
		nothing but one unknown value stays unknown. Kept as it has always been, so that published index values do not change.
	 */
	public getMeanWithUnknown(): number {
		return this.countWithUnknown === 1 ? this.getSum() : this.sum / this.countWithUnknown;
	}
}

type Direction = 'from' | 'to';

/** 'wanderungsrate' relates to the inhabitants of the selected area, which is the origin or the destination. */
function measureFor(processing: Processing, direction: Direction): Measure {
	if (processing === 'absolute') return 'value';
	if (processing === 'ratevon') return 'rateFrom';
	if (processing === 'ratenach') return 'rateTo';
	return direction === 'from' ? 'rateFrom' : 'rateTo';
}

function roundFor(processing: Processing, value: number): number {
	return isRate(processing) ? round3Epsilon(value) : Math.round(value);
}

/** Groups the movements of an area by partner area, in the order of the imported files. */
function groupByPartner(data: MigrationData, area: string, direction: Direction, measure: Measure, years: string[], includeInside: boolean): Map<string, Group> {
	const groups = new Map<string, Group>();
	for (const year of years) {
		data.forEachPartner(year, area, direction, measure, (partner, value) => {
			if (!includeInside && partner === area) return;
			let group = groups.get(partner);
			if (!group) groups.set(partner, (group = new Group()));
			group.add(value);
		});
	}
	return groups;
}

function sortByName(groups: Map<string, Group>): [string, Group][] {
	return [...groups].sort(([a], [b]) => compareText(a, b));
}

/** Combines the movements between an area and all others in one year. */
function groupYear(data: MigrationData, area: string, direction: Direction, measure: Measure, year: string): Group {
	const group = new Group();
	data.forEachPartner(year, area, direction, measure, (partner, value) => {
		if (partner !== area) group.add(value);
	});
	return group;
}

function populationSum(data: MigrationData, area: string, years: string[]): number {
	const group = new Group();
	for (const year of years) group.add(data.getPopulation(area, year));
	return group.getSum();
}

/** Net migration; an unknown value on one side counts as zero. */
function balance(incoming: number, outgoing: number): number {
	if (Number.isNaN(incoming)) return 0 - outgoing;
	if (Number.isNaN(outgoing)) return incoming;
	return incoming - outgoing;
}

/** The values between the selected area and every other area. All views except timeline and statistics per year show these. */
export function calculateFlows(data: MigrationData, selection: Selection): FlowItem[] {
	const { theme, processing, location, includeInside, years } = selection;
	if (location === null || data.isEmpty()) return [];
	if (theme === 'Saldi') {
		const outgoing = groupByPartner(data, location, 'from', 'value', years, includeInside);
		const incoming = groupByPartner(data, location, 'to', 'value', years, includeInside);
		const inhabitants = isRate(processing) ? populationSum(data, location, years) : Number.NaN;
		return sortByName(incoming).map(([partner, group]) => {
			let value = balance(group.getSum(), outgoing.get(partner)?.getSum() ?? Number.NaN);
			if (isRate(processing)) value = (value * 1000) / inhabitants;
			return { Von: partner, Nach: location, Wert: roundFor(processing, value) };
		});
	}
	const direction = theme === 'Von' ? 'from' : 'to';
	const groups = groupByPartner(data, location, direction, measureFor(processing, direction), years, includeInside);
	return sortByName(groups).map(([partner, group]) => {
		const value = isRate(processing) ? round3(group.getMean()) : group.getSum();
		return {
			Von: theme === 'Von' ? location : partner,
			Nach: theme === 'Von' ? partner : location,
			Wert: roundFor(processing, value),
		};
	});
}

/** Incoming, outgoing and net migration of the selected area per year, always without migration inside the area. */
export function calculateTimeline(data: MigrationData, selection: Selection): TimelineItem[] {
	const { processing, location, years } = selection;
	if (location === null) return [];
	const measure = (direction: Direction) => (processing === 'wanderungsrate' ? measureFor(processing, direction) : 'value');
	return data.getYears().filter((year) => years.includes(year)).map((year) => {
		const incomingGroup = groupYear(data, location, 'to', measure('to'), year);
		const outgoingGroup = groupYear(data, location, 'from', measure('from'), year);
		const isMeasuredAsRate = processing === 'wanderungsrate';
		const incoming = isMeasuredAsRate ? round3(incomingGroup.getSum()) : incomingGroup.sum;
		const outgoing = isMeasuredAsRate ? round3(outgoingGroup.getSum()) : outgoingGroup.sum;
		return {
			Ort: location,
			Jahr: year,
			Zuzug: roundFor(processing, incoming),
			Wegzug: roundFor(processing, -outgoing),
			Saldo: roundFor(processing, incoming - outgoing),
		};
	});
}

/** Key figures of the selected area for every available year, including migration inside the area. */
export function calculateStatistics(data: MigrationData, selection: Selection): YearStatistics[] {
	const { processing, location } = selection;
	if (location === null) return [];
	const collect = (year: string, direction: Direction) => {
		const values: number[] = [];
		data.forEachPartner(year, location, direction, measureFor(processing, direction), (_, value) => values.push(value));
		return values;
	};
	const summarize = (values: number[]) => {
		const known = values.filter((value) => !Number.isNaN(value));
		const sum = known.reduce((total, value) => total + value, 0);
		return { sum, mean: sum / known.length, median: median(known.sort((a, b) => a - b)), max: Math.max(0, ...known) };
	};
	return data.getYears().map((year) => {
		const incomingValues = collect(year, 'to');
		const outgoingValues = collect(year, 'from');
		const incoming = summarize(incomingValues);
		const outgoing = summarize(outgoingValues);
		const known = incomingValues.filter((value, index) => !Number.isNaN(value) || !Number.isNaN(outgoingValues[index])).length;
		return {
			year,
			mean: (incoming.sum - outgoing.sum) / known,
			meanIn: incoming.mean,
			meanOut: outgoing.mean,
			medianIn: incoming.median,
			medianOut: outgoing.median,
			maxIn: incoming.max,
			maxOut: outgoing.max,
		};
	});
}

/** Values per year or per area in relation to a reference year or a reference area. */
export function calculateIndex(data: MigrationData, selection: Selection, reference: IndexReference): IndexItem[] {
	const { location } = selection;
	if (location === null || data.isEmpty()) return [];
	const results = reference.type === 'year' ? indexPerYear(data, selection, location) : indexPerLocation(data, selection, location);
	const label = reference.type === 'year' ? reference.year : reference.location;
	const base = results.find((item) => item.label === label)?.result ?? 0;
	return results.map((item) => ({ ...item, index: indexValue(item.result, base) }));
}

type Result = Omit<IndexItem, 'index'>;

function indexPerYear(data: MigrationData, { theme, processing, years }: Selection, location: string): Result[] {
	const selected = data.getYears().filter((year) => years.includes(year));
	const total = (year: string, direction: Direction) => {
		if (!isRate(processing)) return groupYear(data, location, direction, 'value', year).sum;
		return round3(groupYear(data, location, direction, direction === 'from' ? 'rateFrom' : 'rateTo', year).getMeanWithUnknown());
	};
	if (theme !== 'Saldi') return selected.map((label) => ({ label, result: total(label, theme === 'Von' ? 'from' : 'to') }));
	return selected.map((label) => {
		if (processing !== 'wanderungsrate') return { label, result: balance(total(label, 'to'), total(label, 'from')) };
		const value = groupYear(data, location, 'to', 'value', label).sum - groupYear(data, location, 'from', 'value', label).sum;
		return { label, result: round3((value * 1000) / data.getPopulation(location, label)) };
	});
}

function indexPerLocation(data: MigrationData, selection: Selection, location: string): Result[] {
	const { theme, processing, years, includeInside } = selection;
	const totals = (direction: Direction) => {
		const measure = !isRate(processing) ? 'value' : direction === 'from' ? 'rateFrom' : 'rateTo';
		const groups = groupByPartner(data, location, direction, measure, years, includeInside);
		return new Map([...groups].map(([label, group]) => [label, isRate(processing) ? round3(group.getMeanWithUnknown()) : group.getSum()]));
	};
	if (theme === 'Saldi' && processing === 'wanderungsrate') {
		const rates = new Map(calculateFlows(data, selection).map((item) => [item.Von, item.Wert]));
		return [...totals('to').keys()].map((label) => ({ label, result: rates.get(label) ?? Number.NaN }));
	}
	if (theme !== 'Saldi') return [...totals(theme === 'Von' ? 'from' : 'to')].map(([label, result]) => ({ label, result }));
	const outgoing = totals('from');
	return [...totals('to')].map(([label, incoming]) => ({ label, result: balance(incoming, outgoing.get(label) ?? Number.NaN) }));
}

/** 1 stands for 100 % of the reference. There is no index for unknown values and for zero below a negative reference. */
function indexValue(value: number, reference: number): number | undefined {
	if (reference === 0) return value;
	if (Number.isNaN(reference) || Number.isNaN(value)) return undefined;
	if (reference < 0 && value === 0) return undefined;
	return reference > 0 ? 1 + (value - reference) / reference : 1 + (reference - value) / reference;
}

export interface Summary {
	mean: number;
	median: number;
	variance: number;
	/** The most frequent value, the smallest one if there are several */
	mode: number;
	/** Null if there are no values of this kind */
	largestInflow: FlowItem | null;
	largestOutflow: FlowItem | null;
}

/** Key figures of the values that are shown at the moment. */
export function calculateSummary(flows: FlowItem[], theme: Theme): Summary {
	const known = flows.filter((item) => !Number.isNaN(item.Wert)).sort((a, b) => a.Wert - b.Wert);
	const values = known.map((item) => item.Wert);
	const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
	const maximum = values[values.length - 1] > 0 ? known[values.indexOf(values[values.length - 1])] : null;
	return {
		mean,
		median: values.length > 0 ? median(values) : 0,
		variance: values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length,
		mode: findMode(values),
		largestInflow: theme === 'Von' ? null : maximum,
		largestOutflow: theme === 'Von' ? maximum : theme === 'Saldi' ? known[0] ?? null : null,
	};
}

function findMode(sorted: number[]): number {
	const counts = new Map<number, number>();
	for (const value of sorted) counts.set(value, (counts.get(value) ?? 0) + 1);
	let [mode, highest] = [0, 0];
	for (const [value, count] of counts) if (count > highest) [mode, highest] = [value, count];
	return mode;
}
