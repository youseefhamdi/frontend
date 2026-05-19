import { AuthGuard } from "@/components/AuthGuard";

export default function DoctorDashboardLayout({ children }: { children: React.ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}
