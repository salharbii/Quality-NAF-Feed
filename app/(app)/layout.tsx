import { cookies } from 'next/headers';
import Nav from '@/components/Nav';
import OpenReveal from '@/components/OpenReveal';
import { getLang } from '@/lib/lang';
import { requireProfile } from '@/lib/session';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const lang = getLang();
  const { profile } = await requireProfile();
  const enter = cookies().get('qc_enter')?.value;
  let enterName = '';
  if (enter) {
    try { enterName = decodeURIComponent(enter); } catch { enterName = enter; }
  }
  return (
    <>
      {enter && <OpenReveal name={enterName} />}
      <Nav lang={lang} profile={profile} />
      <div className="md:mr-64 print:mr-0">
        <main className={`${enter ? 'page-enter-late' : 'page-enter'} mx-auto max-w-6xl px-4 py-4 print:max-w-none print:p-0`}>{children}</main>
      </div>
    </>
  );
}
