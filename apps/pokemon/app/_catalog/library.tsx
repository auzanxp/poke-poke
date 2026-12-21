"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FieldGuide, type Catalog } from "@poke/ui";
import { AddEntry, CheckboxGroup, Field } from "@poke/ui/add-entry";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { createPokemon } from "./actions";
import { pokemonForm, statNames, type Pokemon } from "./schema";

const typeColors: Record<string, string> = {
  Grass: "bg-green-700",
  Poison: "bg-purple-600",
  Fire: "bg-orange-600",
  Water: "bg-blue-600",
  Bug: "bg-lime-700",
  Flying: "bg-sky-500",
  Electric: "bg-yellow-500",
  Ground: "bg-amber-600",
  Fairy: "bg-pink-400",
  Fighting: "bg-red-800",
  Normal: "bg-stone-500",
  Psychic: "bg-pink-600",
  Rock: "bg-yellow-800",
  Ghost: "bg-indigo-700",
  Ice: "bg-cyan-500",
  Dragon: "bg-indigo-500",
  Dark: "bg-stone-800",
  Steel: "bg-slate-500",
};

const typeOptions = Object.keys(typeColors).sort();
const addPokemonForm = pokemonForm.extend({
  types: z.array(z.enum(typeOptions))
    .min(1, "Select at least one type.")
    .transform((types) => types.join(", ")),
});

function PokemonDetails({ entry }: { entry: Pokemon }) {
  return (
    <>
      <dl className="divide-y divide-line border-y border-line">
        <div className="flex gap-4 py-3">
          <dt className="w-20 shrink-0 text-muted">Types</dt>
          <dd className="flex flex-wrap gap-x-5 gap-y-1">
            {entry.types.map((type) => (
              <span key={type} className="flex items-center gap-2 font-medium wrap-anywhere">
                <span
                  className={`size-2.5 shrink-0 rounded-full ${typeColors[type] ?? "bg-muted"}`}
                />
                {type}
              </span>
            ))}
          </dd>
        </div>
        <div className="flex gap-4 py-3">
          <dt className="w-20 shrink-0 text-muted">Abilities</dt>
          <dd className="font-medium wrap-anywhere">
            {entry.abilities.join(", ") || "None listed"}
          </dd>
        </div>
      </dl>
      <div className="mt-5 flex items-center gap-4">      
        <h2 className="font-serif text-2xl font-semibold">Base stats</h2>
        <h5 className="text-sm text-gray-800 font-extralight">(0-255)</h5>
      </div>
      <dl className="mt-2 grid gap-x-10 gap-y-3 text-sm lg:grid-flow-col lg:grid-rows-3">
        {statNames.map((name, index) => (
          <div key={name} className="flex items-center gap-3">
            <dt className="w-16">{name}</dt>
            <dd className="flex flex-1 items-center gap-3 font-mono">
              <div aria-hidden="true" className="h-1.5 flex-1 bg-line">
                <div
                  className="h-full bg-ink"
                  style={{ width: `${(entry.stats[index] / 255) * 100}%` }}
                />
              </div>
              <span className="w-8 text-right">{entry.stats[index]}</span>
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}

export function PokemonLibrary(catalog: Catalog<Pokemon>) {
  const form = useForm({ resolver: zodResolver(addPokemonForm), defaultValues: { types: [] } });
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <FieldGuide
      {...catalog}
      library="Pokémon"
      artwork={({ id }) =>
        id <= 12
          ? `/artwork/${id}.png`
          : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`
      }
      renderDetails={(entry) => <PokemonDetails entry={entry} />}
      renderAdd={(add) => (
        <AddEntry label="Pokémon" form={form} save={createPokemon} onSaved={add}>
          <Field label="Name" error={errors.name?.message}>
            <input
              className="field"
              {...register("name")}
              maxLength={40}
              aria-invalid={!!errors.name}
            />
          </Field>
          <CheckboxGroup
            label="Types"
            options={typeOptions}
            inputProps={() => register("types")}
            error={errors.types?.message}
          />
          <Field label="Abilities (comma separated)" error={errors.abilities?.message}>
            <input
              className="field"
              {...register("abilities")}
              maxLength={80}
              aria-invalid={!!errors.abilities}
            />
          </Field>
          <fieldset className="grid grid-cols-2 items-start gap-3 min-[24rem]:grid-cols-3">
            <legend className="mb-2">Base stats (1–255)</legend>
            {statNames.map((name, index) => (
              <Field key={name} label={name} error={errors.stats?.[index]?.message}>
                <input
                  className="field"
                  type="number"
                  {...register(`stats.${index}`, { valueAsNumber: true })}
                  min={1}
                  max={255}
                  aria-invalid={!!errors.stats?.[index]}
                />
              </Field>
            ))}
          </fieldset>
        </AddEntry>
      )}
    />
  );
}
