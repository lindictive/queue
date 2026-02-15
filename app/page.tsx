export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
      <main className="w-full max-w-md space-y-8 text-center">
        {/* Logo/Brand */}
        <div className="space-y-3">
          <h1 className="text-5xl font-bold tracking-tight text-foreground">
            Queue
          </h1>
          <p className="text-lg text-foreground-muted">
            Find your gaming squad
          </p>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col gap-3">
          <a href="/auth/signup" className="h-14 rounded-full bg-accent px-8 text-lg font-semibold text-white transition-colors hover:bg-accent-hover flex items-center justify-center">
            Sign Up
          </a>
          <a href="/auth/login" className="h-14 rounded-full border-2 border-border px-8 text-lg font-semibold text-foreground transition-colors hover:bg-surface flex items-center justify-center">
            Log In
          </a>
        </div>

        {/* Features Preview */}
        <div className="space-y-4 pt-8 text-left">
          <div className="rounded-2xl bg-surface p-5">
            <h3 className="font-semibold text-foreground">🎮 Match by Rank</h3>
            <p className="text-sm text-foreground-muted mt-1">
              Find teammates at your skill level for Valorant, League, and more
            </p>
          </div>
          <div className="rounded-2xl bg-surface p-5">
            <h3 className="font-semibold text-foreground">✅ Verified Players</h3>
            <p className="text-sm text-foreground-muted mt-1">
              Phone verification keeps the community safe and real
            </p>
          </div>
          <div className="rounded-2xl bg-surface p-5">
            <h3 className="font-semibold text-foreground">💬 Connect Instantly</h3>
            <p className="text-sm text-foreground-muted mt-1">
              Chat with potential teammates and queue up together
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
