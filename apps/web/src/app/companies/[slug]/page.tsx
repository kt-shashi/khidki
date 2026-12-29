import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageIntro } from '@/components/page-intro';
import { JobList } from '@/features/jobs/job-list';
import { PAGE_SIZE, parseSearch } from '@/features/search/filters';
import { Pagination } from '@/features/search/pagination';
import { data } from '@/lib/database';
import { plural } from '@/lib/format';

export async function generateMetadata({ params }: PageProps<'/companies/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const company = data().directory.company(slug);
  if (!company) return {};
  return {
    title: `Jobs at ${company.name}`,
    description: `${plural(company.openJobs, 'open job')} at ${company.name}, in India or remote and open to India.`,
    alternates: { canonical: `/companies/${slug}` },
    robots: { index: company.openJobs > 0, follow: true },
  };
}

export default async function CompanyPage({ params, searchParams }: PageProps<'/companies/[slug]'>) {
  const now = new Date();
  const { slug } = await params;
  const { page } = parseSearch(await searchParams);
  const { directory, search } = data();
  const company = directory.company(slug);
  if (!company) notFound();
  const { jobs, total } = search.search({ company: slug }, { number: page, size: PAGE_SIZE }, now);

  return (
    <>
      <PageIntro title={company.name}>
        <p>
          {total > 0
            ? `${plural(total, 'open job')} in India, or remote and open to India.`
            : 'Nothing open here right now.'}
        </p>
      </PageIntro>
      {jobs.length > 0 && (
        <>
          <JobList jobs={jobs} now={now} byDay showCompany={false} />
          <Pagination
            page={page}
            total={total}
            hrefFor={(number) => `/companies/${slug}${number > 1 ? `?page=${number}` : ''}`}
          />
        </>
      )}
    </>
  );
}
