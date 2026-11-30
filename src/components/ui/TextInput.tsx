import type { InputHTMLAttributes, Ref } from 'react';

export function TextInput({
  className = '',
  ref,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  return (
    <input
      ref={ref}
      className={`min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm aria-invalid:border-red-600 ${className}`}
      {...rest}
    />
  );
}
