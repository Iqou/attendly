import { redirect } from "next/navigation";

import { isDemoMode } from "@/lib/demo";
import RegisterForm from "./register-form";

export default function RegisterPage() {
  if (isDemoMode()) redirect("/login");
  return <RegisterForm />;
}
