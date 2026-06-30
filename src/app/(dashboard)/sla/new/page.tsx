import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { PolicyForm } from '@/components/sla/PolicyForm'
import { TopBar } from '@/components/layout/TopBar'

export default async function NewSLAPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  if (session.user.role === 'REQUESTER') redirect('/')

  return (
    <div className="flex flex-col">
      <TopBar title="New SLA Policy" />
      <div className="p-6">
        <PolicyForm />
      </div>
    </div>
  )
}
