import type { LolItem } from "../../types/lol-items.ts";

export interface GameRecord {
	games: number;
	wins: number;
}

export type RecordsByChampion = Record<string, Record<string, GameRecord>>;

const MIN_GAMES = 10000;

const TRANSFORMED_ITEMS: Record<number, number> = {
	2526: 2530,
	3003: 3040,
	3004: 3042,
	3119: 3121,
};

const UNRATED_TIERS = ["basic", "epic", "consumable", "starter"];

function winRateGap(
	holdings: RecordsByChampion,
	totals: Record<string, GameRecord>,
	ids: number[],
): number | undefined {
	let games = 0;
	let extraWins = 0;
	for (const [champion, entries] of Object.entries(holdings)) {
		const total = totals[champion];
		if (!total?.games) continue;
		for (const id of ids) {
			const entry = entries[id];
			if (!entry) continue;
			games += entry.games;
			extraWins += entry.wins - (entry.games * total.wins) / total.games;
		}
	}
	if (games < MIN_GAMES) return undefined;
	return Number(((extraWins / games) * 100).toFixed(1));
}

export function buildWinRates(
	items: Pick<LolItem, "id" | "tier" | "into">[],
	holdings: RecordsByChampion,
	totals: Record<string, GameRecord>,
): Record<string, number> {
	const rates: Record<string, number> = {};
	for (const { id, tier, into } of items) {
		if (UNRATED_TIERS.includes(tier)) continue;
		const finished = TRANSFORMED_ITEMS[id] ?? id;
		if (finished === id && into.length > 0) continue;
		const forms = Object.entries(TRANSFORMED_ITEMS)
			.filter(([, result]) => result === finished)
			.map(([source]) => Number(source));
		const rate = winRateGap(holdings, totals, [finished, ...forms]);
		if (rate !== undefined) rates[id] = rate;
	}
	return rates;
}

export function formatWinRate(rate: number): string {
	return `${rate > 0 ? "+" : ""}${rate.toFixed(1)}%`;
}
