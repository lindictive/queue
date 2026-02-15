import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import ProfileBrowser from '@/components/ProfileBrowser'

export default async function Dashboard() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  // Check if user has a profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile) {
    redirect('/profile/setup')
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <h1 className="text-xl font-bold text-foreground">Queue</h1>
          <div className="flex items-center gap-4">
            <a
              href="/matches"
              className="text-sm font-medium text-accent hover:text-accent-hover"
            >
              Matches
            </a>
            <p className="text-sm text-foreground-muted">{user.email}</p>
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="text-sm text-foreground-muted hover:text-foreground"
              >
                Sign Out
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-6">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-foreground">Find Your Squad</h2>
            <p className="mt-2 text-foreground-muted">
              Browse gamers and find your perfect teammates
            </p>
          </div>

          {/* Profile Preview */}
          <div className="mb-8 rounded-2xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground">Your Profile</h3>
              <a
                href="/profile/edit"
                className="text-sm font-medium text-accent hover:text-accent-hover"
              >
                Edit Photos
              </a>
            </div>

            {/* Photos */}
            {profile.photos && profile.photos.length > 0 && (
              <div className="mb-4 flex gap-2 overflow-x-auto pb-2">
                {profile.photos.map((photo: string, index: number) => (
                  <img
                    key={index}
                    src={photo}
                    alt={`Photo ${index + 1}`}
                    className="h-24 w-24 rounded-lg object-cover flex-shrink-0"
                  />
                ))}
              </div>
            )}

            <p className="text-foreground-muted">Display Name: {profile.display_name}</p>
            <p className="text-foreground-muted">Age: {profile.age}</p>
            <p className="text-foreground-muted">Gender: {profile.gender}</p>
            {profile.bio && <p className="text-foreground-muted mt-2">Bio: {profile.bio}</p>}
          </div>

          {/* Profile Browser */}
          <div className="rounded-2xl border border-border bg-surface p-8">
            <h3 className="text-xl font-semibold text-foreground mb-6 text-center">
              🎮 Browse Gamers
            </h3>
            <ProfileBrowser currentUserId={user.id} />
          </div>
        </div>
      </main>
    </div>
  )
}
