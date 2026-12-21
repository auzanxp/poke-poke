"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FieldGuide, type Catalog } from "@poke/ui";
import { AddEntry, CheckboxGroup, Field } from "@poke/ui/add-entry";
import { useForm } from "react-hook-form";
import { createBerry } from "./actions";
import { berryForm, firmnessLevels, flavors, type Berry } from "./schema";

const flavorColors: Record<string, string> = {
  Spicy: "bg-red-600",
  Dry: "bg-blue-600",
  Sweet: "bg-pink-500",
  Bitter: "bg-green-700",
  Sour: "bg-amber-500",
};

function BerryDetails({ entry }: { entry: Berry }) {
  return (
    <dl className="divide-y divide-line border-y border-line">
      <div className="grid grid-cols-2 divide-x divide-line py-4">
        <div>
          <dt className="text-muted">Size</dt>
          <dd className="mt-1 font-serif text-2xl">{entry.size} mm</dd>
        </div>
        <div className="pl-6">
          <dt className="text-muted">Firmness</dt>
          <dd className="mt-1 font-serif text-2xl">{entry.firmness}</dd>
        </div>
      </div>
      <div className="flex gap-4 py-4">
        <dt className="w-20 shrink-0 text-muted">Flavors</dt>
        <dd className="flex flex-wrap gap-x-5 gap-y-1">
          {entry.flavors.map((flavor) => (
            <span key={flavor} className="flex items-center gap-2 font-medium">
              <span className={`size-2.5 rounded-full ${flavorColors[flavor]}`} />
              {flavor}
            </span>
          ))}
        </dd>
      </div>
      <div className="flex gap-4 py-4">
        <dt className="w-20 shrink-0 text-muted">Effect</dt>
        <dd className="wrap-anywhere">{entry.effect}</dd>
      </div>
    </dl>
  );
}

export function BerriesLibrary(catalog: Catalog<Berry>) {
  const form = useForm({ resolver: zodResolver(berryForm), defaultValues: { flavor: [] } });
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <FieldGuide
      {...catalog}
      library="Berries"
      artwork={({ id, name }) => {
        const slug = name.toLowerCase().replaceAll(" ", "-");
        return id <= 12
          ? `/berries/artwork/${slug.replace(/-berry$/, "")}.png`
          : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${slug}.png`;
      }}
      renderDetails={(entry) => <BerryDetails entry={entry} />}
      renderAdd={(add) => (
        <AddEntry label="berry" form={form} save={createBerry} onSaved={add}>
          <Field label="Name" error={errors.name?.message}>
            <input
              className="field"
              {...register("name")}
              maxLength={40}
              aria-invalid={!!errors.name}
            />
          </Field>
          <Field label="Size (mm)" error={errors.size?.message}>
            <input
              className="field"
              type="number"
              {...register("size", { valueAsNumber: true })}
              min={1}
              max={9999}
              aria-invalid={!!errors.size}
            />
          </Field>
          <Field label="Firmness" error={errors.firmness?.message}>
            <select className="field" {...register("firmness")}>
              {firmnessLevels.map((level) => (
                <option key={level}>{level}</option>
              ))}
            </select>
          </Field>
          <CheckboxGroup
            label="Flavors"
            options={flavors}
            inputProps={() => register("flavor")}
            error={errors.flavor?.message}
          />
          <Field label="Effect" error={errors.effect?.message}>
            <input
              className="field"
              {...register("effect")}
              maxLength={160}
              aria-invalid={!!errors.effect}
            />
          </Field>
        </AddEntry>
      )}
    />
  );
}
