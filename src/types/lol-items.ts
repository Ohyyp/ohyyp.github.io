export type LolRole =
	| "marksman"
	| "mage"
	| "enchanter"
	| "assassin"
	| "fighter"
	| "tank"
	| "outdated";

export type LolTier =
	LolRole | "epic" | "basic" | "boots" | "starter" | "consumable" | "prismatic";

export type LolRun = string | [tone: string, text: string];

export type LolLine = LolRun[];

export interface LolItem {
	id: number;
	name: string;
	english: string;
	search: string;
	tier: LolTier;
	total: number;
	sell: number;
	stats: Record<string, number>;
	traits: string[];
	series: string[];
	from: number[];
	into: number[];
	effects: LolLine[];
	approximate?: boolean;
	winRate?: number;
	pickRate?: number;
}

export interface LolWinRates {
	patch: string;
	until: string;
	rates: Record<string, number>;
	pickRates: Record<string, number>;
}

export interface LolItemSnapshot {
	version: string;
	items: LolItem[];
}
