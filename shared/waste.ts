import { z } from "zod";

export const wasteCategories = ["Plastic", "Paper", "Metal", "Glass", "Organic"] as const;
export const recoveryPaths = ["Recycling", "Composting", "Reusable Raw Materials"] as const;
export const predictionInputSchema = z.object({
  category: z.enum(wasteCategories),
  quantityKg: z.number().min(1).max(100000),
  purity: z.number().min(10).max(100),
  zone: z.enum(["Local", "Regional", "Extended"]),
  frequency: z.enum(["One-time", "Weekly", "Daily"]),
});
export const contactInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(320),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(3000),
});
export type PredictionInput = z.infer<typeof predictionInputSchema>;
export type Estimate = {
  marketValue: number;
  processingCost: number;
  transportCost: number;
  revenue: number;
  profit: number;
  pathway: (typeof recoveryPaths)[number];
};
const rates: Record<PredictionInput["category"], { value: number; yield: number; process: number; path: Estimate["pathway"] }> = {
  Plastic: { value: 0.72, yield: 0.82, process: 0.23, path: "Recycling" },
  Paper: { value: 0.38, yield: 0.88, process: 0.13, path: "Recycling" },
  Metal: { value: 2.15, yield: 0.94, process: 0.31, path: "Reusable Raw Materials" },
  Glass: { value: 0.24, yield: 0.78, process: 0.17, path: "Recycling" },
  Organic: { value: 0.19, yield: 0.9, process: 0.09, path: "Composting" },
};
const zoneCost = { Local: 0.08, Regional: 0.17, Extended: 0.29 };
const frequencyFactor = { "One-time": 1.18, Weekly: 1, Daily: 0.88 };
export function calculateEstimate(input: PredictionInput): Estimate {
  const rate = rates[input.category];
  const cleanliness = input.purity / 100;
  const marketValue = input.quantityKg * rate.value * rate.yield * (0.55 + cleanliness * 0.45);
  const processingCost = input.quantityKg * rate.process * (1.25 - cleanliness * 0.25);
  const transportCost = input.quantityKg * zoneCost[input.zone] * frequencyFactor[input.frequency];
  const revenue = marketValue;
  return {
    marketValue: round(marketValue), processingCost: round(processingCost), transportCost: round(transportCost),
    revenue: round(revenue), profit: round(revenue - processingCost - transportCost), pathway: rate.path,
  };
}
function round(value: number) { return Math.round(value * 100) / 100; }
