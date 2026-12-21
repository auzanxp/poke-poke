const pageSize = 6;

export function getPage<T extends { name: string }>(entries: T[], query: string, page: number) {
  const term = query.trim().toLowerCase();
  const matches = entries.filter((item) => item.name.toLowerCase().includes(term));
  const start = (page - 1) * pageSize;

  return {
    items: matches.slice(start, start + pageSize),
    total: matches.length,
    pageCount: Math.ceil(matches.length / pageSize),
  };
}
