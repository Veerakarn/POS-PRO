export type ProductionArea = "KITCHEN" | "BAR";

export function productionPermission(area: ProductionArea) {
  return area === "BAR" ? "bar.view" : "kitchen.view";
}

export function stationMatchesArea(area: ProductionArea, stationKind: string | null) {
  if (area === "KITCHEN") return stationKind === "KITCHEN" || stationKind === null;
  return stationKind === "BAR";
}

export function filterStationsByArea<T extends { kind: string }>(stations: readonly T[], area: ProductionArea) {
  const kind = area;
  return stations.filter((station) => station.kind === kind);
}
