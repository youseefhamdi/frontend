import { AuthGuard } from "@/components/AuthGuard";

export default function PatientDashboardLayout({ children }: { children: React.ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}
