import { getInitials, formatDateTime } from '@/lib/utils'

interface Author {
  id: string
  name: string
  role: string
}

interface Comment {
  id: string
  content: string
  isInternal: boolean
  createdAt: Date | string
  author: Author
}

export function CommentThread({ comments }: { comments: Comment[] }) {
  if (comments.length === 0) {
    return <p className="text-sm text-slate-400 py-4 text-center">No comments yet</p>
  }

  return (
    <div className="space-y-4">
      {comments.map((comment) => (
        <div key={comment.id} className={`flex gap-3 ${comment.isInternal ? 'opacity-90' : ''}`}>
          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 text-xs font-semibold shrink-0 mt-0.5">
            {getInitials(comment.author.name)}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm font-medium text-slate-800">{comment.author.name}</span>
              <span className="text-xs text-slate-400 capitalize">({comment.author.role.toLowerCase()})</span>
              {comment.isInternal && (
                <span className="text-xs bg-amber-100 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded-full font-medium">
                  Internal Note
                </span>
              )}
              <span className="text-xs text-slate-400 ml-auto">{formatDateTime(comment.createdAt)}</span>
            </div>
            <div
              className={`rounded-xl px-4 py-3 text-sm text-slate-700 whitespace-pre-wrap ${
                comment.isInternal
                  ? 'bg-amber-50 border border-amber-100'
                  : 'bg-slate-50 border border-slate-100'
              }`}
            >
              {comment.content}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
