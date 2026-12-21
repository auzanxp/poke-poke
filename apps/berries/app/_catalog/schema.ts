import { z } from "zod";

export const firmnessLevels = ["Very soft", "Soft", "Hard", "Very hard", "Super hard"] as const;
export const flavors = ["Spicy", "Dry", "Sweet", "Bitter", "Sour"] as const;

export const berryForm = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(40),
  size: z
    .number("Enter a size.")
    .int("Use a whole number.")
    .min(1, "Min. 1 mm.")
    .max(9999, "Max. 9999 mm."),
  firmness: z.enum(firmnessLevels),
  flavor: z
    .array(z.enum(flavors))
    .min(1, "Select at least one flavor.")
    .max(flavors.length)
    // Existing SQLite entries store a single flavor.
    .or(z.enum(flavors).transform((value) => [value]))
    .transform((values) => [...new Set(values)]),
  effect: z.string().trim().min(1, "Enter an effect.").max(160),
});

export function berryEntry({ name, flavor, ...properties }: z.output<typeof berryForm>) {
  return { name, details: { ...properties, flavors: flavor } };
}

export type Berry = {
  size: number;
  firmness: string;
  flavors: string[];
  effect: string;
};
