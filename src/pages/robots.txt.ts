import type { APIRoute } from "astro";
import {
	BLOCKED_CRAWLERS,
	CHINESE_AI_CRAWLERS,
	SEARCH_ENGINES,
} from "@/data/crawlers";

function group(names: string[], rules: string[]): string {
	return [...names.map((name) => `User-agent: ${name}`), ...rules].join("\n");
}

const robotsTxt = [
	group(BLOCKED_CRAWLERS, ["Disallow: /"]),
	group(SEARCH_ENGINES, [
		"Content-Signal: search=yes, ai-train=no",
		"Allow: /",
	]),
	group(CHINESE_AI_CRAWLERS, [
		"Content-Signal: search=yes, ai-input=yes, ai-train=yes",
		"Allow: /",
	]),
	group(["*"], ["Content-Signal: search=no, ai-train=no", "Disallow: /"]),
	`Sitemap: ${new URL("sitemap-index.xml", import.meta.env.SITE).href}`,
].join("\n\n");

export const GET: APIRoute = () => {
	return new Response(`${robotsTxt}\n`, {
		headers: {
			"Content-Type": "text/plain; charset=utf-8",
		},
	});
};
