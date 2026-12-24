import { createAdminClient, requireAdminPage } from '@/lib/supabaseServer'
import { AdminSidebar } from '@/components/admin/AdminSidebar'
import { AdminTopbar } from '@/components/admin/AdminTopbar'
import { Toaster } from 'sonner'
import { DocumentShell } from '@/components/DocumentShell'
import { PageSlot } from '@/components/PageSlot'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdminPage()

  const adminClient = createAdminClient()
  const { count: unreadCount } = await adminClient
    .from('contact_requests')
    .select('*', { count: 'exact', head: true })
    .eq('is_read', false)

  return (
    <DocumentShell lang="en">
    <div className="admin-theme flex min-h-screen flex-col bg-[var(--bg)] text-[var(--fg)] md:flex-row">
      <AdminSidebar email={user.email ?? ''} />
      <div className="flex min-w-0 flex-1 flex-col md:ml-56">
        <AdminTopbar unreadCount={unreadCount ?? 0} />
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8"><PageSlot>{children}</PageSlot></main>
      </div>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--bg)',
            color: 'var(--fg)',
            border: '1px solid var(--border)',
          },
        }}
      />
    </div>
    </DocumentShell>
  )
}
