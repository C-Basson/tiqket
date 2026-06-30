import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { RequestForm } from '@/components/requests/RequestForm'
import { TopBar } from '@/components/layout/TopBar'

export default async function NewRequestPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  return (
    <div className="flex flex-col">
      <TopBar title="New Request" />
      <div className="p-6">
        <RequestForm />
      </div>
    </div>
  )
}
