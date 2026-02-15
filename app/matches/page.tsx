import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'

interface Match {
  id: string
  display_name: string
  photos: string[]
  bio: string | null
}

export default async function Matches() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  // Get all matched connections
  const { data: connections } = await supabase
    .from('connections')
    .select('target_user_id, user_id')
    .eq('status', 'matched')
    .or(`user_id.eq.${user.id},target_user_id.eq.${user.id}`)

  // Extract unique match user IDs
  const matchUserIds = connections?.map(c =>
    c.user_id === user.id ? c.target_user_id : c.user_id
  ) || []

  // Fetch match profiles
  const { data: matches } = await supabase
    .from('profiles')
    .select('id, display_name, photos, bio')
    .in('id', matchUserIds.length > 0 ? matchUserIds : [''])

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link href="/dashboard" className="text-xl font-bold text-foreground">
            Queue
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="text-sm text-foreground-muted hover:text-foreground"
            >
              Browse
            </Link>
            <p className="text-sm font-semibold text-accent">Matches</p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-6">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-foreground">Your Matches</h2>
            <p className="mt-2 text-foreground-muted">
              Start chatting with gamers you've matched with
            </p>
          </div>

          {/* Matches List */}
          {matches && matches.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {matches.map((match) => (
                <Link
                  key={match.id}
                  href={`/matches/${match.id}`}
                  className="group rounded-2xl border border-border bg-surface p-4 transition-all hover:border-accent hover:bg-surface-hover"
                >
                  <div className="flex items-center gap-4">
                    {/* Profile Photo */}
                    {match.photos && match.photos.length > 0 ? (
                      <img
                        src={match.photos[0]}
                        alt={match.display_name}
                        className="h-16 w-16 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-surface-hover">
                        <p className="text-2xl">🎮</p>
                      </div>
                    )}

                    {/* Profile Info */}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground group-hover:text-accent transition-colors">
                        {match.display_name}
                      </h3>
                      {match.bio && (
                        <p className="mt-1 text-sm text-foreground-muted line-clamp-2">
                          {match.bio}
                        </p>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex h-96 flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-surface">
              <p className="text-xl font-semibold text-foreground">No matches yet</p>
              <p className="text-foreground-muted">Start browsing to find your squad!</p>
              <Link
                href="/dashboard"
                className="rounded-full bg-accent px-6 py-3 font-semibold text-white hover:bg-accent-hover transition-colors"
              >
                Browse Profiles
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
