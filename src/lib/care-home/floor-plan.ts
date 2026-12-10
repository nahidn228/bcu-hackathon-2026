import type { LocationId, Position } from "@/types/devices";

export type DetectedArea = LocationId | "outside" | "unknown";

export const FLOOR_WIDTH = 600;
export const FLOOR_HEIGHT = 330;

export interface FloorAreaRect {
  id: LocationId;
  label: string;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export const FLOOR_AREAS: readonly FloorAreaRect[] = [
  { id: "A", label: "Room A", xMin: 0, xMax: 200, yMin: 0, yMax: 120 },
  { id: "B", label: "Room B", xMin: 200, xMax: 400, yMin: 0, yMax: 120 },
  { id: "C", label: "Room C", xMin: 400, xMax: 600, yMin: 0, yMax: 120 },
  {
    id: "corridor",
    label: "Corridor",
    xMin: 0,
    xMax: 600,
    yMin: 120,
    yMax: 195,
  },
  { id: "lounge", label: "Lounge", xMin: 0, xMax: 600, yMin: 195, yMax: 330 },
] as const;

export interface FloorOpening {
  label: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export const FLOOR_OPENINGS: readonly FloorOpening[] = [
  { label: "Room A to corridor", x1: 82, y1: 120, x2: 118, y2: 120 },
  { label: "Room B to corridor", x1: 282, y1: 120, x2: 318, y2: 120 },
  { label: "Room C to corridor", x1: 482, y1: 120, x2: 518, y2: 120 },
  { label: "Corridor to lounge", x1: 276, y1: 195, x2: 324, y2: 195 },
  { label: "Corridor to outside", x1: 600, y1: 143, x2: 600, y2: 179 },
] as const;

export interface FloorObjectRect {
  area: string;
  label: string;
  kind: "bed" | "kettle" | "chair" | "sofa" | "tv" | "table";
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export const FLOOR_OBJECTS: readonly FloorObjectRect[] = [
  { area: "A", label: "Bed", kind: "bed", xMin: 18, xMax: 61, yMin: 35, yMax: 113 },
  { area: "A", label: "Kettle", kind: "kettle", xMin: 139, xMax: 183, yMin: 47, yMax: 74 },
  { area: "A", label: "Chair", kind: "chair", xMin: 151, xMax: 171, yMin: 82, yMax: 101 },
  { area: "B", label: "Bed", kind: "bed", xMin: 343, xMax: 386, yMin: 35, yMax: 113 },
  { area: "B", label: "Kettle", kind: "kettle", xMin: 219, xMax: 263, yMin: 49, yMax: 76 },
  { area: "B", label: "Chair", kind: "chair", xMin: 231, xMax: 251, yMin: 83, yMax: 102 },
  { area: "C", label: "Bed", kind: "bed", xMin: 422, xMax: 465, yMin: 35, yMax: 113 },
  { area: "C", label: "Kettle", kind: "kettle", xMin: 535, xMax: 579, yMin: 88, yMax: 115 },
  { area: "C", label: "Chair", kind: "chair", xMin: 548, xMax: 568, yMin: 41, yMax: 60 },
  { area: "Lounge", label: "Sofa", kind: "sofa", xMin: 55, xMax: 160, yMin: 244, yMax: 274 },
  { area: "Lounge", label: "TV", kind: "tv", xMin: 80, xMax: 134, yMin: 303, yMax: 315 },
  { area: "Lounge", label: "Table", kind: "table", xMin: 485, xMax: 563, yMin: 237, yMax: 283 },
] as const;

export function isWithinFloorBounds(position: Position): boolean {
  return (
    position.x >= 0 &&
    position.x <= FLOOR_WIDTH &&
    position.y >= 0 &&
    position.y <= FLOOR_HEIGHT
  );
}

export function detectArea(position: Position | null): DetectedArea {
  if (!position) return "unknown";
  if (!isWithinFloorBounds(position)) return "outside";

  if (position.y < 120) {
    if (position.x < 200) return "A";
    if (position.x < 400) return "B";
    return "C";
  }
  if (position.y < 195) {
    return "corridor";
  }
  return "lounge";
}

export function formatAreaLabel(area: DetectedArea): string {
  switch (area) {
    case "A":
      return "Room A";
    case "B":
      return "Room B";
    case "C":
      return "Room C";
    case "corridor":
      return "Corridor";
    case "lounge":
      return "Lounge";
    case "outside":
      return "Outside floor boundary";
    case "unknown":
      return "No location data";
  }
}
