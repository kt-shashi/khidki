import Link from 'next/link';
import { PageIntro } from '@/components/page-intro';

export default function NotFound() {
  return (
    <PageIntro title="This window faces a wall.">
      <p>
        Nothing lives at this address. If it was a job, it has probably closed and been cleared away.{' '}
        <Link href="/" className="text-ink underline decoration-1 underline-offset-4">
          See what is open now
        </Link>
        .
      </p>
    </PageIntro>
  );
}
