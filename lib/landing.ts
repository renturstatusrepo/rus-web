/**
 * The newest products with photos, mixed so that no category crowds the landing page: the newest from each
 * category first, then the second newest from each, and so on. Without this, one shop adding ten laptops
 * in an afternoon would make RUS look like a laptop store. A title already picked is skipped, because sellers
 * often list the same item several times.
 */
export function mixedPicks<T extends { title: string; image: string | null; category: string }>(newestFirst: T[], count: number): T[] {
  const groups = new Map<string, T[]>();
  const titles = new Set<string>();
  for (const item of newestFirst) {
    const title = item.title.trim().toLowerCase().replace(/[^\p{L}\p{N}]+$/u, "");
    if (!item.image || titles.has(title)) continue;
    titles.add(title);
    const group = groups.get(item.category);
    if (group) group.push(item);
    else groups.set(item.category, [item]);
  }

  const picks: T[] = [];
  for (let round = 0; picks.length < count; round++) {
    const next = [...groups.values()].flatMap((group) => group[round] ?? []);
    if (next.length === 0) break;
    picks.push(...next);
  }
  return picks.slice(0, count);
}
