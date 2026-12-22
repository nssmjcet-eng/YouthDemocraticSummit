import { useEffect, useState, type ReactNode } from "react";
import { Navigate } from "@tanstack/react-router";
import { firebaseAuth } from "@/integrations/firebase/client";
import { checkParliamentStaff } from "@/functions/sansad";

export function StaffWorkspace({ children }: { children: ReactNode }) {
  const [access, setAccess] = useState<"checking" | "allowed" | "denied">("checking");
  useEffect(() => {
    if (!firebaseAuth) {
      setAccess("denied");
      return;
    }
    let revision = 0;
    const unsubscribe = firebaseAuth.onIdTokenChanged(async (user) => {
      const current = ++revision;
      setAccess("checking");
      if (!user) {
        setAccess("denied");
        return;
      }
      try {
        await checkParliamentStaff({ data: { idToken: await user.getIdToken() } });
        if (revision === current) setAccess("allowed");
      } catch {
        if (revision === current) setAccess("denied");
      }
    });
    return () => {
      revision++;
      unsubscribe();
    };
  }, []);
  if (access === "checking")
    return (
      <p className="dp-note" role="status">
        Checking access…
      </p>
    );
  if (access === "denied") return <Navigate to="/sansad-live" replace />;
  return <>{children}</>;
}
