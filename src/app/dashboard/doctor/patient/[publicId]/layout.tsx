import { AuthGuard } from "@/components/AuthGuard";

export default function PatientDetailLayout({ children }: { children: React.ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}
