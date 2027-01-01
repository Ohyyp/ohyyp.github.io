<script lang="ts">
import type { LolItem } from "@/types/lol-items";
import { STAT_LABELS, TIER_LABELS } from "@/utils/lol-items/filter";
import { wikiUrl } from "@/utils/lol-items/wiki";
import { formatPickRate, formatWinRate } from "@/utils/lol-items/win-rate";

interface Props {
	item: LolItem;
	related: (ids: number[]) => LolItem[];
	iconUrl: (id: number) => string;
	showEffects: boolean;
	onpick: (item: LolItem) => void;
}

const { item, related, iconUrl, showEffects, onpick }: Props = $props();

const TONE_CLASSES: Record<string, string> = {
	title: "font-bold text-amber-700 dark:text-amber-300",
	physical: "text-orange-700 dark:text-orange-300",
	magic: "text-sky-700 dark:text-sky-300",
	true: "font-semibold text-slate-900 dark:text-white",
	heal: "text-emerald-700 dark:text-emerald-300",
	shield: "text-teal-700 dark:text-teal-300",
	mana: "text-blue-700 dark:text-blue-300",
	resist: "text-yellow-800 dark:text-yellow-200",
	speed: "text-lime-800 dark:text-lime-300",
	keyword: "font-medium text-violet-700 dark:text-violet-300",
	strong: "font-semibold",
	muted: "text-slate-500 dark:text-zinc-400",
};

const stats = $derived(
	Object.entries(item.stats).filter(([key]) => STAT_LABELS[key]),
);
const recipes = $derived(
	[
		{ label: "合成自", items: related(item.from) },
		{ label: "可合成", items: related(item.into) },
	].filter((recipe) => recipe.items.length > 0),
);
</script>

<article class="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
	<header>
		<a href={wikiUrl(item.english)} target="_blank" rel="noopener noreferrer" title="在 LoL Wiki 查看" class="group flex items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
			<img src={iconUrl(item.id)} alt="" width="48" height="48" loading="lazy" class="h-12 w-12 shrink-0 rounded-lg bg-slate-200 transition group-hover:opacity-75 dark:bg-zinc-800" />
			<div class="min-w-0 flex-1">
				<h2 class="font-bold leading-snug underline-offset-4 group-hover:underline">{item.name}</h2>
				<p class="text-xs text-slate-500 dark:text-zinc-400">{TIER_LABELS[item.tier]}</p>
			</div>
			<div class="shrink-0 self-start text-right tabular-nums">
				<p class="font-bold text-amber-700 dark:text-amber-300">{item.total}</p>
				{#if item.winRate !== undefined}
					<p class={["text-xs font-semibold", item.winRate >= 0 ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"]}>胜率 {formatWinRate(item.winRate)}</p>
				{/if}
				{#if item.pickRate !== undefined}
					<p class="text-xs text-slate-500 dark:text-zinc-400">登场率 {formatPickRate(item.pickRate)}</p>
				{/if}
			</div>
		</a>
	</header>

	{#if stats.length > 0}
		<ul class="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
			{#each stats as [key, value] (key)}
				<li><span class="font-semibold tabular-nums">{value}{STAT_LABELS[key].unit ?? ""}</span> <span class="text-slate-600 dark:text-zinc-400">{STAT_LABELS[key].label}</span></li>
			{/each}
		</ul>
	{/if}

	{#if showEffects && item.effects.length > 0}
		<div class="flex flex-col gap-1 border-t border-slate-200/80 pt-3 text-sm leading-relaxed text-slate-700 dark:border-zinc-800 dark:text-zinc-300">
			{#if item.approximate}
				<p class="text-xs text-amber-700 dark:text-amber-300">部分数值未能解析，显示官方简略描述</p>
			{/if}
			{#each item.effects as line, index (index)}
				<p>{#each line as run, position (position)}{#if typeof run === "string"}{run}{:else}<span class={TONE_CLASSES[run[0]]}>{run[1]}</span>{/if}{/each}</p>
			{/each}
		</div>
	{/if}

	{#if showEffects && recipes.length > 0}
		<footer class="mt-auto flex flex-col gap-2 border-t border-slate-200/80 pt-3 dark:border-zinc-800">
			{#each recipes as recipe (recipe.label)}
				<div class="flex items-start gap-2">
					<span class="w-10 shrink-0 pt-1.5 text-xs text-slate-500 dark:text-zinc-400">{recipe.label}</span>
					<div class="flex flex-wrap gap-1">
						{#each recipe.items as part, index (index)}
							<button type="button" title={`${part.name} ${part.total}`} aria-label={`查看${part.name}`} onclick={() => onpick(part)} class="rounded-md transition hover:opacity-75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
								<img src={iconUrl(part.id)} alt="" width="28" height="28" loading="lazy" class="h-7 w-7 rounded-md bg-slate-200 dark:bg-zinc-800" />
							</button>
						{/each}
					</div>
				</div>
			{/each}
		</footer>
	{/if}
</article>
