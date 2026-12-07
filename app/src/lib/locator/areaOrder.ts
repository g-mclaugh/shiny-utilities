/** Route number of an area name like "Route 12" or "Route 212 (north)"; null when the name is not a route. */
export function routeNumber(name: string): number | null {
  const m = /^Route\s+(\d+)\b/i.exec(name.trim());
  return m ? Number(m[1]) : null;
}

export type AreaGroup<T> = { label: string | null; items: T[] };

/**
 * Split area chips into a "Routes" group, sorted by number (1, 2, 3 … 10), and a group for every
 * other place, sorted alphabetically. Lists with no routes keep their own order in one unlabelled group.
 */
export function groupAreas<T extends { name: string }>(items: T[]): AreaGroup<T>[] {
  const routes = items.filter((it) => routeNumber(it.name) !== null);
  if (!routes.length) return [{ label: null, items }];
  const others = items.filter((it) => routeNumber(it.name) === null);
  routes.sort((a, b) => routeNumber(a.name)! - routeNumber(b.name)! || a.name.localeCompare(b.name));
  others.sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true, sensitivity: 'base' }));
  const out: AreaGroup<T>[] = [{ label: 'Routes', items: routes }];
  if (others.length) out.push({ label: 'Places', items: others });
  return out;
}
