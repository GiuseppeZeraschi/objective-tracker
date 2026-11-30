export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-2 p-4 text-sm text-gray-600">
      <span
        className="size-5 animate-spin rounded-full border-2 border-gray-400 border-t-transparent"
        aria-hidden
      />
      {label}…
    </div>
  );
}
