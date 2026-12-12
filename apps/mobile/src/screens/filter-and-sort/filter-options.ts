export type AppliedFilter = { specialtyId: string; specialtyName: string };

export function parseFilterValue(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export function filterRouteParams(query: string, kind: string, filter: AppliedFilter) {
  return {
    pathname: "/search-results" as const,
    params: {
      q: query,
      kind,
      specialtyId: filter.specialtyId,
      specialtyName: filter.specialtyName
    }
  };
}
