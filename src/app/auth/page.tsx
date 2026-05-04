import { AuthForm } from "@/components/auth/auth-form";

type AuthPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function pickSingleQueryParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function normalizeMode(value: string | undefined): "sign-in" | "sign-up" {
  return value === "sign-up" ? "sign-up" : "sign-in";
}

export default async function AuthPage({ searchParams }: AuthPageProps) {
  const params = await searchParams;
  const nextPath = pickSingleQueryParam(params.next);
  const message = pickSingleQueryParam(params.message);
  const mode = normalizeMode(pickSingleQueryParam(params.mode));

  return (
    <div className="relative min-h-[100dvh] overflow-hidden px-3 py-3 sm:px-6 sm:py-6">
      <div className="ui-surface ui-shell-frame mx-auto flex min-h-[calc(100dvh-1.5rem)] w-full max-w-[1540px] items-center p-4 sm:min-h-[calc(100dvh-3rem)] sm:p-6 lg:p-8">
        <AuthForm nextPath={nextPath} message={message} mode={mode} />
      </div>
    </div>
  );
}
