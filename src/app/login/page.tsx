import { LoginForm } from '@/components/auth/login-form';

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ next?: string | string[] }>;
}) {
  const resolvedSearchParams = await searchParams;
  const rawNext = Array.isArray(resolvedSearchParams?.next) ? resolvedSearchParams.next[0] : resolvedSearchParams?.next;
  let nextPath = '/complaints';
  if (typeof rawNext === 'string' && rawNext.startsWith('/')) {
    const origin = 'https://regcomplaints.com';
    try {
      const target = new URL(rawNext, origin);
      if (target.origin === origin && !target.pathname.startsWith('//')) {
        nextPath = target.pathname + target.search + target.hash;
      }
    } catch {
      // Use the complaint register when the requested path is invalid.
    }
  }

  let destination = 'the management workspace';
  if (/^\/board-pack(?:[/?#]|$)/.test(nextPath)) destination = 'board reports';
  if (/^\/complaints(?:[/?#]|$)/.test(nextPath)) destination = 'the complaint register';
  if (/^\/imports\/complaints(?:[/?#]|$)/.test(nextPath)) destination = 'complaint imports';
  if (/^\/settings\/insights(?:[/?#]|$)/.test(nextPath)) destination = 'insight settings';

  return <LoginForm nextPath={nextPath} destination={destination} />;
}
