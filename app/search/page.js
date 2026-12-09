import { redirect } from 'next/navigation';

export default async function SearchRedirectPage({ searchParams }) {
  const params = await searchParams;
  const query = params?.q?.toString().trim();

  if (query) {
    redirect(`/mobiles?search=${encodeURIComponent(query)}`);
  }

  redirect('/mobiles');
}
