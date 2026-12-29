import type { Metadata } from 'next';
import { PageIntro } from '@/components/page-intro';
import { SavedList } from '@/features/saved/saved-list';

export const metadata: Metadata = { title: 'Saved jobs', robots: { index: false } };

export default function SavedPage() {
  return (
    <>
      <PageIntro title="Saved">
        <p>Kept in this browser only. Clearing its data, or using another device, starts a new list.</p>
      </PageIntro>
      <SavedList />
    </>
  );
}
