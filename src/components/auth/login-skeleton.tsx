// src/components/auth/login-skeleton.tsx
"use client";

export function LoginSkeleton() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-b from-black/60 to-black/40 backdrop-blur-lg">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-primary/30 rounded-full blur-3xl animate-blob" />
        <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-primary/20 rounded-full blur-3xl animate-blob animation-delay-2000" />
        <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-blob animation-delay-4000" />
      </div>

      {/* Main card */}
      <div className="relative w-full max-w-md mx-4 bg-gradient-to-br from-card/95 via-card/90 to-card/85 rounded-2xl shadow-2xl overflow-hidden border border-primary/20">
        {/* Animated gradient border */}
        <div className="absolute inset-0 bg-gradient-to-r from-primary/50 via-primary/20 to-primary/50 rounded-2xl p-px pointer-events-none">
          <div className="absolute inset-0 bg-gradient-to-br from-card/95 via-card/90 to-card/85 rounded-2xl" />
        </div>

        {/* Top glow line */}
        <div className="relative h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />

        <div className="relative p-8 space-y-8">
          {/* Icon with glow */}
          <div className="flex justify-center">
            <div className="relative">
              <div className="absolute inset-0 bg-primary/40 rounded-full blur-xl animate-pulse" />
              <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-primary/60 to-primary/30 flex items-center justify-center">
                <svg
                  className="w-8 h-8 text-primary animate-pulse"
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
          </div>

          {/* Animated text content */}
          <div className="space-y-4">
            {/* Title skeleton with shimmer */}
            <div className="text-center space-y-2">
              <div className="relative h-7 bg-gradient-to-r from-muted/40 via-muted/60 to-muted/40 rounded-lg overflow-hidden mx-auto w-40">
                <div className="absolute inset-0 shimmer-effect" />
              </div>
              <div className="relative h-5 bg-gradient-to-r from-muted/30 via-muted/50 to-muted/30 rounded-lg overflow-hidden mx-auto w-56">
                <div
                  className="absolute inset-0 shimmer-effect"
                  style={{ animationDelay: "0.5s" }}
                />
              </div>
            </div>

            {/* Details skeleton */}
            <div className="space-y-2 pt-2">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="relative h-3 bg-gradient-to-r from-muted/20 via-muted/40 to-muted/20 rounded-full overflow-hidden"
                  style={{ width: `${85 - i * 8}%`, marginLeft: i > 0 ? "auto" : "0" }}
                >
                  <div
                    className="absolute inset-0 shimmer-effect"
                    style={{ animationDelay: `${i * 0.2}s` }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Input fields skeleton */}
          <div className="space-y-3 pt-4">
            <div className="relative h-12 rounded-lg overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-muted/40 via-muted/60 to-muted/40 shimmer-effect" />
            </div>
            <div className="relative h-12 rounded-lg overflow-hidden">
              <div
                className="absolute inset-0 bg-gradient-to-r from-muted/40 via-muted/60 to-muted/40 shimmer-effect"
                style={{ animationDelay: "0.3s" }}
              />
            </div>
          </div>

          {/* Submit button skeleton */}
          <div className="relative h-12 rounded-lg overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/40 via-primary/60 to-primary/40 shimmer-effect" />
            <div className="absolute inset-0 bg-gradient-to-r from-primary/50 to-primary/30 animate-pulse" />
          </div>

          {/* Loading indicator with dots */}
          <div className="flex items-center justify-center gap-3 pt-4">
            <div className="flex gap-2">
              <div
                className="w-2.5 h-2.5 rounded-full bg-primary shadow-lg shadow-primary/50 animate-bounce"
                style={{ animationDelay: "0s" }}
              />
              <div
                className="w-2.5 h-2.5 rounded-full bg-primary shadow-lg shadow-primary/50 animate-bounce"
                style={{ animationDelay: "0.15s" }}
              />
              <div
                className="w-2.5 h-2.5 rounded-full bg-primary shadow-lg shadow-primary/50 animate-bounce"
                style={{ animationDelay: "0.3s" }}
              />
            </div>
            <span className="text-sm font-semibold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent animate-pulse">
              Signing in...
            </span>
          </div>
        </div>

        {/* Bottom glow */}
        <div className="relative h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
      </div>

      <style>{`
        @keyframes shimmer-effect {
          0% {
            transform: translateX(-100%);
            opacity: 0;
          }
          50% {
            opacity: 1;
          }
          100% {
            transform: translateX(100%);
            opacity: 0;
          }
        }

        @keyframes blob {
          0%, 100% {
            transform: translate(0, 0) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
        }

        .shimmer-effect {
          background: linear-gradient(
            90deg,
            transparent 0%,
            rgba(255, 255, 255, 0.3) 50%,
            transparent 100%
          );
          animation: shimmer-effect 2.5s infinite;
        }

        .animate-blob {
          animation: blob 7s infinite;
        }

        .animation-delay-2000 {
          animation-delay: 2s;
        }

        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </div>
  );
}
