import { redirect } from 'next/navigation';

export default async function CompareLegacyRedirectPage({ searchParams }) {
  const params = await searchParams;
  const withSlug = params?.with?.toString().trim();

  if (withSlug) {
    redirect(`/compare/${encodeURIComponent(withSlug)}`);
  }

  redirect('/compare/mobiles');
}
