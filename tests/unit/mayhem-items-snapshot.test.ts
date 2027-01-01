import { describe, expect, it } from "vitest";
import winRates from "@/data/mayhem-item-win-rates.json";
import rawSnapshot from "@/data/mayhem-items.json";
import type { LolItemSnapshot } from "@/types/lol-items";
import {
	SERIES_LABELS,
	STAT_LABELS,
	TRAIT_LABELS,
} from "@/utils/lol-items/filter";
import { lineText } from "@/utils/lol-items/tooltip";

const snapshot = rawSnapshot as unknown as LolItemSnapshot;

describe("mayhem item snapshot", () => {
	it("has plausible win and pick rates", () => {
		const rates = Object.values(winRates.rates);
		expect(winRates.patch).toMatch(/^\d+\.\d+$/);
		expect(winRates.until).toMatch(/^\d{4}-\d{2}-\d{2}$/);
		expect(rates.length).toBeGreaterThan(50);
		expect(rates.every((rate) => Math.abs(rate) < 30)).toBe(true);
		expect(Object.keys(winRates.pickRates)).toEqual(
			Object.keys(winRates.rates),
		);
		expect(
			Object.values(winRates.pickRates).every((rate) => rate > 0 && rate < 100),
		).toBe(true);
	});

	it("contains a complete, fully labelled item set without raw placeholders", () => {
		expect(snapshot.version).toMatch(/^\d+\.\d+\.\d+$/);
		expect(snapshot.items.length).toBeGreaterThan(150);
		const ids = new Set(snapshot.items.map((item) => item.id));
		expect(ids.size).toBe(snapshot.items.length);

		for (const item of snapshot.items) {
			for (const key of Object.keys(item.stats)) {
				expect(STAT_LABELS[key], `${item.name} ${key}`).toBeDefined();
			}
			for (const trait of item.traits) {
				expect(TRAIT_LABELS[trait], `${item.name} ${trait}`).toBeDefined();
			}
			for (const id of item.series) {
				expect(SERIES_LABELS[id], `${item.name} ${id}`).toBeDefined();
			}
			expect([...item.from, ...item.into].every((id) => ids.has(id))).toBe(
				true,
			);
			expect(item.effects.map(lineText).join("\n")).not.toMatch(
				/@|\{\{|%i:|NaN|<\/?\w/,
			);
		}
	});
});
