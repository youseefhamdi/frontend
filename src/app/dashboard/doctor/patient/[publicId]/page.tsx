import PatientDetailClient from "./PatientDetailClient";

export function generateStaticParams() {
  return [{ publicId: "index" }];
}

export default function Page() {
  return <PatientDetailClient />;
}
