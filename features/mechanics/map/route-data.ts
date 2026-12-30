import { z } from "zod";
import type { Coordinate } from "./geo";

export const coordinateSchema = z.object({
  latitude: z.number().min(-85.05).max(85.05),
  longitude: z.number().min(-180).max(180),
});

export type DrivingRoute = {
  coordinates: [number, number][];
  distance: number;
  duration: number;
  steps: {
    location: Coordinate;
    type: string;
    modifier?: string;
    name: string;
    distance: number;
    exit?: number;
  }[];
};
