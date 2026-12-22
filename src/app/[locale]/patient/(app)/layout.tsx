import { PatientShell } from "@/components/patient/PatientShell";

/** Every signed-in patient page. The shell stays mounted between tabs, so switching never reloads it. */
export default function PatientAppLayout({ children }: { children: React.ReactNode }) {
  return <PatientShell>{children}</PatientShell>;
}
