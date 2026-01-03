// src/app/auth/redirect/loading.tsx
export default function AuthRedirectLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-background to-muted/20">
      <div className="flex flex-col items-center gap-6">
        {/* Animated logo */}
        <div className="relative">
          <div className="absolute inset-0 animate-ping">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/30" />
          </div>
          <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/20 shadow-2xl shadow-primary/30">
            <svg
              className="h-10 w-10 animate-pulse text-primary"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
              />
            </svg>
          </div>
        </div>

        {/* Text */}
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight">
            Signing you in...
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Please wait while we prepare your dashboard
          </p>
        </div>

        {/* Bouncing dots */}
        <div className="flex items-center gap-2">
          <div className="h-2.5 w-2.5 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
          <div className="h-2.5 w-2.5 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]" />
          <div className="h-2.5 w-2.5 animate-bounce rounded-full bg-primary" />
        </div>

        {/* Skeleton cards */}
        <div className="mt-8 grid w-full max-w-md gap-3 px-6">
          <div className="h-16 animate-pulse rounded-xl bg-muted/40" />
          <div className="h-16 animate-pulse rounded-xl bg-muted/30 [animation-delay:75ms]" />
          <div className="h-16 animate-pulse rounded-xl bg-muted/20 [animation-delay:150ms]" />
        </div>
      </div>
    </div>
  );
}
