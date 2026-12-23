
import React, { useState } from "react";
import OwnerDashboard from "./OwnerDashboard";

export default function OwnerLogin() {
  const [password, setPassword] = useState("");
  const [loggedIn, setLoggedIn] = useState(
    sessionStorage.getItem("ownerLoggedIn") === "true"
  );
  const [error, setError] = useState("");

  // Change this to your own password
  const OWNER_PASSWORD = "Mana@123";

  function handleLogin(e) {
    e.preventDefault();

    if (password === OWNER_PASSWORD) {
      sessionStorage.setItem("ownerLoggedIn", "true");
      setLoggedIn(true);
      setError("");
    } else {
      setError("Incorrect password. Please try again.");
    }
  }

  function handleLogout() {
    sessionStorage.removeItem("ownerLoggedIn");
    setLoggedIn(false);
    setPassword("");
  }

  if (loggedIn) {
    return (
      <>
        <button
          onClick={handleLogout}
          style={{
            position: "fixed",
            top: "15px",
            right: "15px",
            zIndex: 9999,
            padding: "10px 18px",
            background: "#8b3f24",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer"
          }}
        >
          Logout
        </button>

        <OwnerDashboard />
      </>
    );
  }

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      background: "#f7f1e7",
      padding: "20px"
    }}>
      <form
        onSubmit={handleLogin}
        style={{
          background: "white",
          padding: "35px",
          borderRadius: "14px",
          width: "100%",
          maxWidth: "380px",
          boxShadow: "0 5px 25px #00000015"
        }}
      >
        <h2 style={{ textAlign: "center" }}>MANA PARAMPARA</h2>
        <h3 style={{ textAlign: "center" }}>Owner Login</h3>

        <label>Enter owner password</label>

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter password"
          required
          style={{
            width: "100%",
            padding: "12px",
            marginTop: "10px",
            marginBottom: "15px",
            boxSizing: "border-box"
          }}
        />

        {error && (
          <p style={{ color: "red" }}>{error}</p>
        )}

        <button
          type="submit"
          style={{
            width: "100%",
            padding: "12px",
            background: "#8b3f24",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer"
          }}
        >
          Login
        </button>
      </form>
    </div>
  );
}
