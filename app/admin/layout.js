import { requireAdmin } from '@/lib/auth';
import Nav from '@/components/Nav';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }) {
  await requireAdmin();
  return (
    <div className="panel">
      <Nav />
      {children}
    </div>
  );
}
