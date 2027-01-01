import { hashName } from "./calc.ts";

const GROUP_SERIES: Record<string, string[]> = {
	spellblade: ["{8b55a7b3}"],
	lifeline: ["Items/ItemGroups/LifelineItems"],
	tear: [
		"Items/ItemGroups/TearItems",
		"{2bb000ae}",
		"{29affd88}",
		"{9d42d534}",
		"{f842a497}",
	],
	lastWhisper: ["Items/ItemGroups/LastWhisper"],
	voidPen: ["Items/ItemGroups/VoidPen"],
	immolate: ["Items/ItemGroups/ImmolateItems"],
	hydra: ["Items/ItemGroups/CleaveItems"],
	spellShield: ["{3fcdbdac}"],
};

const TEXT_SERIES: [string, RegExp][] = [
	["energized", /盈能/],
	["grievous", /重伤/],
];

function groupHash(group: string): string {
	return group.startsWith("{") ? group : hashName(group);
}

export function readSeries(groups: string[], text: string): string[] {
	const owned = new Set(groups.map(groupHash));
	return [
		...Object.entries(GROUP_SERIES)
			.filter(([, members]) => members.map(groupHash).some((g) => owned.has(g)))
			.map(([series]) => series),
		...TEXT_SERIES.filter(([, pattern]) => pattern.test(text)).map(
			([series]) => series,
		),
	];
}
