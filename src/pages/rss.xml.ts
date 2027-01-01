import { createRssFeed } from "@utils/rss-utils";
import type { APIContext } from "astro";

export function GET(context: APIContext) {
	return createRssFeed(context, "zh_CN");
}
