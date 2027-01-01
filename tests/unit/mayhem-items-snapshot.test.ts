import { describe, expect, it } from "vitest";
import rawSnapshot from "@/data/mayhem-items.json";
import type { LolItemSnapshot } from "@/types/lol-items";
import { STAT_LABELS, TRAIT_LABELS } from "@/utils/lol-items/filter";
import { lineText } from "@/utils/lol-items/tooltip";

const snapshot = rawSnapshot as unknown as LolItemSnapshot;

describe("mayhem item snapshot", () => {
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
			expect([...item.from, ...item.into].every((id) => ids.has(id))).toBe(
				true,
			);
			expect(item.effects.map(lineText).join("\n")).not.toMatch(
				/@|\{\{|%i:|NaN|<\/?\w/,
			);
		}
	});
});
