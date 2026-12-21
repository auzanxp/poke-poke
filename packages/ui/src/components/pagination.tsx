import { ArrowLeft, ArrowRight } from "lucide-react";

type Props = {
  page: number;
  count: number;
  results?: number;
  onChange: (page: number) => void;
};

export function Pagination({ page, count, results, onChange }: Props) {
  return (
    <nav aria-label="Pagination" className="mt-5 flex items-center justify-between">
      <button
        className="icon-button"
        aria-label="Previous page"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
      >
        <ArrowLeft size={21} aria-hidden="true" />
      </button>
      <span className="text-center text-sm" role="status">
        {results && <span className="block text-muted">{results} results</span>}
        <span className="font-mono">{page} / {count}</span>
      </span>
      <button
        className="icon-button"
        aria-label="Next page"
        disabled={page === count}
        onClick={() => onChange(page + 1)}
      >
        <ArrowRight size={21} aria-hidden="true" />
      </button>
    </nav>
  );
}
