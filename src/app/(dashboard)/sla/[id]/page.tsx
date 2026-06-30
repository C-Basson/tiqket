import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { PolicyForm } from '@/components/sla/PolicyForm'
import { TopBar } from '@/components/layout/TopBar'

export default async function EditSLAPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  if (session.user.role === 'REQUESTER') redirect('/')

  const { id } = await params
  const policy = await prisma.sLAPolicy.findUnique({ where: { id } })
  if (!policy) notFound()

  return (
    <div className="flex flex-col">
      <TopBar title="Edit SLA Policy" />
      <div className="p-6">
        <PolicyForm initial={{
          ...policy,
          description: policy.description ?? undefined,
          category: policy.category ?? undefined,
          priority: policy.priority ?? undefined,
        }} />
      </div>
    </div>
  )
}
