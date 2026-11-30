import { isRouteErrorResponse, useRouteError } from 'react-router';

export function RouteErrorBoundary() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? error.status === 404
      ? 'Page not found.'
      : error.statusText
    : error instanceof Error
      ? error.message
      : 'Unexpected error.';
  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="mb-2 text-xl font-semibold">Something went wrong</h1>
      <p className="mb-4 text-sm text-gray-700">{message}</p>
      <a href="/objectives" className="text-accent-600 underline">
        Back to objectives
      </a>
    </main>
  );
}
