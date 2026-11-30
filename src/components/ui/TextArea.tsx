import type { Ref, TextareaHTMLAttributes } from 'react';

export function TextArea({
  className = '',
  rows = 4,
  ref,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: Ref<HTMLTextAreaElement> }) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={`w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm aria-invalid:border-red-600 ${className}`}
      {...rest}
    />
  );
}
