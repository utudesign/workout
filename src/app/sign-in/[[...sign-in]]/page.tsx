import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="grid min-h-dvh place-items-center p-4">
      <div className="space-y-6 text-center">
        <div>
          <div className="text-5xl">💪</div>
          <h1 className="mt-2 text-3xl font-black">gum-app</h1>
          <p className="text-lg text-muted-foreground">Log in one time. You stay logged in.</p>
        </div>
        <SignIn fallbackRedirectUrl="/" signUpFallbackRedirectUrl="/" />
      </div>
    </div>
  );
}
