// src/app/page.tsx
import { Metadata } from "next";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { LoginForm } from "@/components/login-form";
import { FcGoogle } from "react-icons/fc";

export const metadata: Metadata = {
  title: "Login | OptiQueue",
};

export const dynamic = "force-dynamic";

async function googleLoginAction() {
  "use server";
  // TODO: integrate Google provider (NextAuth/Auth.js) and map to User + Session
}

export default function Home() {
  const settings = {
    title: "Welcome to OptiQueue",
    description: "Sign in to manage queues, counters, and analytics.",
    backgroundUrl:
      "https://images.pexels.com/photos/1181400/pexels-photo-1181400.jpeg",
    bannerText: "Smart, real-time queuing for modern schools.",
  };

  return (
    <div
      className="relative min-h-screen flex items-center justify-center px-4"
      style={{
        backgroundImage: `url(${settings.backgroundUrl})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-background/90 via-background/80 to-background/95" />

      <div className="relative z-10 w-full max-w-md">
        <Card className="backdrop-blur-xl bg-background/80 border-border/70 shadow-2xl">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold">
              {settings.title}
            </CardTitle>
            <CardDescription>{settings.description}</CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <form action={googleLoginAction} className="space-y-4">
              <Button
                type="submit"
                variant="outline"
                className="w-full flex items-center justify-center gap-2"
              >
                <FcGoogle className="h-5 w-5" />
                <span>Continue with Google</span>
              </Button>
            </form>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <div className="h-px flex-1 bg-border" />
              <span>or continue with email</span>
              <div className="h-px flex-1 bg-border" />
              <div className="h-px flex-1 bg-border" />
            </div>

            <LoginForm />
          </CardContent>

          <CardFooter className="flex justify-between text-xs text-muted-foreground">
            <span>© {new Date().getFullYear()} OptiQueue</span>
          </CardFooter>
        </Card>

        {settings.bannerText && (
          <p className="mt-4 text-center text-xs text-muted-foreground">
            {settings.bannerText}
          </p>
        )}
      </div>
    </div>
  );
}
