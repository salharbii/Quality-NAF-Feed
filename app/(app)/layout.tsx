import Nav from '@/components/Nav';
import { getLang } from '@/lib/lang';
import { requireProfile } from '@/lib/session';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const lang = getLang();
  const { profile } = await requireProfile();
  return (
    <>
      <Nav lang={lang} profile={profile} />
      <main className="page-enter mx-auto max-w-6xl px-4 py-4 print:max-w-none print:p-0">{children}</main>
    </>
  );
}
