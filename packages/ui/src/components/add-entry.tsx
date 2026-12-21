import { Plus } from "lucide-react";
import { useRef, useTransition, type ComponentProps, type ReactNode } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";

type Props<Input extends FieldValues, Output, Entry> = {
  label: string;
  form: UseFormReturn<Input, unknown, Output>;
  save: (values: Output) => Promise<Entry | null>;
  onSaved: (entry: Entry) => void;
  children: ReactNode;
};

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="grid min-w-0 gap-1.5">
      {label}
      {children}
      {error && (
        <span role="alert" className="text-sm text-pokedex">
          {error}
        </span>
      )}
    </label>
  );
}

export function CheckboxGroup({
  label,
  options,
  inputProps,
  error,
}: {
  label: string;
  options: readonly string[];
  inputProps: (option: string) => ComponentProps<"input">;
  error?: string;
}) {
  return (
    <fieldset aria-invalid={!!error}>
      <legend className="mb-1.5">
        {label} <span className="text-muted">(select one or more)</span>
      </legend>
      <div className="grid grid-cols-2 gap-2 min-[26rem]:grid-cols-3">
        {options.map((option) => (
          <label
            key={option}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded border border-line px-2 has-checked:border-accent has-checked:bg-accent/7"
          >
            <input
              {...inputProps(option)}
              type="checkbox"
              value={option}
              className="size-4 accent-accent"
            />
            {option}
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-pokedex">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function AddEntry<Input extends FieldValues, Output, Entry>({
  label,
  form,
  save,
  onSaved,
  children,
}: Props<Input, Output, Entry>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();
  const error = form.formState.errors.root?.message;

  function submit(values: Output) {
    startTransition(async () => {
      const entry = await save(values).catch(() => null);
      if (!entry) {
        form.setError("root", { message: "Could not save this entry. Please try again." });
        return;
      }
      onSaved(entry);
      dialog.current?.close();
    });
  }

  return (
    <>
      <button
        className="primary-button justify-self-end"
        onClick={() => {
          if (!dialog.current) return;
          dialog.current.showModal();
          dialog.current.scrollTop = 0;
        }}
        aria-haspopup="dialog"
      >
        <Plus size={18} aria-hidden="true" />
        <span>
          Add <span className="max-md:sr-only">{label}</span>
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="add-title"
        onCancel={(event) => {
          if (pending) event.preventDefault();
        }}
        onClose={() => form.reset()}
        className="max-h-[90dvh] w-[min(92vw,30rem)] scroll-py-12 rounded-md bg-canvas p-6 text-ink backdrop:bg-black/35"
      >
        <h2 id="add-title" className="font-serif text-3xl font-semibold">
          Add {label}
        </h2>
        <p className="mt-1 text-sm text-muted">
          Saved locally and visible to everyone using this server.
        </p>
        <form noValidate onSubmit={(event) => form.handleSubmit(submit)(event)} aria-busy={pending}>
          <fieldset disabled={pending} className="mt-5 grid gap-4 text-sm font-medium">
            {children}
            {error && (
              <p role="alert" className="text-pokedex">
                {error}
              </p>
            )}
            <div className="mt-2 flex justify-end gap-4">
              <button type="button" className="min-h-11 px-2" onClick={() => dialog.current?.close()}>
                Cancel
              </button>
              <button className="primary-button">{pending ? "Saving…" : `Add ${label}`}</button>
            </div>
          </fieldset>
        </form>
      </dialog>
    </>
  );
}
