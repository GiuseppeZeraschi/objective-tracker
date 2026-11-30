import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '@/app/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { TextInput } from '@/components/ui/TextInput';

const LoginSchema = z.object({
  email: z.email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});
type LoginValues = z.infer<typeof LoginSchema>;

/** Only allow in-app paths as redirect targets. */
function safeNext(next: string | null): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/objectives';
}

/** FR-024. Works at phone width (needed for the one-off reminder set-up on the phone). */
export function LoginPage() {
  const { session, signIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [formError, setFormError] = useState<string | null>(null);
  const next = safeNext(params.get('next'));

  const { register, handleSubmit, formState } = useForm<LoginValues>({
    resolver: zodResolver(LoginSchema),
  });

  if (session) return <Navigate to={next} replace />;

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setFormError(null);
    const { error } = await signIn(email, password);
    if (error) setFormError(error);
    else navigate(next, { replace: true });
  });

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <h1 className="mb-1 text-xl font-semibold">Objective tracker</h1>
        <p className="mb-6 text-sm text-gray-600">Sign in to continue.</p>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <Field label="Email" error={formState.errors.email?.message}>
            <TextInput type="email" autoComplete="username" {...register('email')} />
          </Field>
          <Field label="Password" error={formState.errors.password?.message}>
            <TextInput type="password" autoComplete="current-password" {...register('password')} />
          </Field>
          {formError && (
            <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
              {formError}
            </p>
          )}
          <Button type="submit" busy={formState.isSubmitting} className="w-full">
            Sign in
          </Button>
        </form>
      </div>
    </main>
  );
}
