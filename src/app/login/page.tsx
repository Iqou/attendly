import LoginForm from "./login-form";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ confirmation?: string }> }) {
  const { confirmation } = await searchParams;
  return <LoginForm confirmation={confirmation === "success" || confirmation === "failed" ? confirmation : undefined} />;
}
