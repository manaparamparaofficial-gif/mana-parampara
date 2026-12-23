
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "./lib/supabaseClient";

export default function ProtectedRoute({ children }) {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    let active = true;

    async function checkOwner() {
      const { data: { session }, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError || !session) {
        if (active) setStatus("login");
        return;
      }

      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (!active) return;

      if (!error && data?.role === "owner") {
        setStatus("allowed");
      } else {
        await supabase.auth.signOut();
        setStatus("login");
      }
    }

    checkOwner();

    return () => {
      active = false;
    };
  }, []);

  if (status === "checking") {
    return <p style={{ textAlign: "center", marginTop: "80px" }}>
      Checking owner access...
    </p>;
  }

  if (status === "login") {
    return <Navigate to="/login" replace />;
  }

  return children;
}
