import type { LolLine } from "../../types/lol-items.ts";
import {
	type CalcContext,
	formatResult,
	resolveReference,
	UnresolvedError,
} from "./calc.ts";

const BOTH_RANGES_KEY = /^item_melee_ranged_split(?!_dynamic)/;
const MAX_DEPTH = 6;
const ICON_PATTERN = /%i:\w+%/g;
const FLAVOR_PATTERN = /<flavorText>[\s\S]*?<\/flavorText>/gi;
const LIVE_VALUE_PATTERN = /\((?:<[^>]+>)*@f\d+@(?:<\/[^>]+>)*\)/gi;
const TOKEN_PATTERN =
	/(?:\{\{\s*([^{}]+?)\s*\}\}|@([^@*\s]+)(?:\*(-?[\d.]+))?@)(%?)/g;

const TONES: Record<string, string> = {
	passive: "title",
	active: "title",
	physicaldamage: "physical",
	scalead: "physical",
	magicdamage: "magic",
	scaleap: "magic",
	truedamage: "true",
	healing: "heal",
	scalehealth: "heal",
	lifesteal: "heal",
	omnivamp: "heal",
	shield: "shield",
	scalemana: "mana",
	scalearmor: "resist",
	scalemr: "resist",
	speed: "speed",
	attackspeed: "speed",
	onhit: "keyword",
	keyword: "keyword",
	keywordmajor: "keyword",
	status: "keyword",
	attention: "strong",
	raritylegendary: "strong",
	raritygeneric: "strong",
	gold: "strong",
	goldgain: "strong",
	rules: "muted",
	flavortext: "muted",
};

export type Strings = Record<string, string>;

function render(
	template: string,
	strings: Strings,
	ctx: CalcContext,
	depth: number,
): string {
	if (depth > MAX_DEPTH) throw new UnresolvedError("include depth");
	return template.replace(
		TOKEN_PATTERN,
		(_, include?: string, ref?: string, factor?: string, percent?: string) => {
			if (include !== undefined) {
				const key = render(include, strings, ctx, depth + 1)
					.toLowerCase()
					.replace(BOTH_RANGES_KEY, "item_melee_ranged_split_dynamic");
				const body = strings[key];
				if (body === undefined) throw new UnresolvedError(`string ${key}`);
				const text = body.replace(ICON_PATTERN, "");
				return render(text, strings, ctx, depth + 1) + percent;
			}
			return formatResult(
				resolveReference(ref as string, ctx),
				factor ? Number(factor) : 1,
				percent === "%",
			);
		},
	);
}

export function expandTemplate(
	template: string,
	strings: Strings,
	ctx: CalcContext,
): string {
	return template
		.replace(FLAVOR_PATTERN, "")
		.replace(LIVE_VALUE_PATTERN, "")
		.replace(ICON_PATTERN, "")
		.replace(TOKEN_PATTERN, (token) => {
			const melee = render(token, strings, { ...ctx, ranged: false }, 0);
			const ranged = render(token, strings, { ...ctx, ranged: true }, 0);
			return melee === ranged ? melee : `${melee}（近战）/ ${ranged}（远程）`;
		});
}

export function parseMarkup(markup: string): LolLine[] {
	const lines: LolLine[] = [[]];
	const stack: string[] = [];
	const tokens = markup
		.replace(ICON_PATTERN, "")
		.replace(/<\/?(?:section|li)>/gi, "<br>")
		.split(/(<[^>]+>)/);

	for (const token of tokens) {
		const tag = token.match(/^<(\/?)([^\s/>]+)[^>]*>$/);
		if (!tag) {
			if (!token) continue;
			const tone = [...stack].reverse().find((name) => TONES[name]);
			const text = token.replace(/\s+/g, " ");
			lines[lines.length - 1].push(tone ? [TONES[tone], text] : text);
			continue;
		}
		const name = tag[2].toLowerCase();
		if (name === "br") lines.push([]);
		else if (!tag[1]) stack.push(name);
		else if (stack.includes(name)) stack.splice(stack.lastIndexOf(name));
	}

	return lines.filter((line) => lineText(line).trim() !== "");
}

export function lineText(line: LolLine): string {
	return line.map((run) => (typeof run === "string" ? run : run[1])).join("");
}
