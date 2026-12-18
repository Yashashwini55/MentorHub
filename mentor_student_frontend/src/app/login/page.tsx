"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { API_URL } from "@/lib/api";
type Mode = "login" | "register";
type Role = "STUDENT" | "MENTOR";

export default function LoginPage() {
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("login");
  const [role, setRole] = useState<Role>("STUDENT");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // LOGIN AND REGISTRATION
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (mode === "register") {
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }

      if (password.length < 6) {
        setError("Password must contain at least 6 characters.");
        return;
      }
    }

    setLoading(true);

    try {
      if (mode === "register") {
        // REGISTER STUDENT OR MENTOR

        const endpoint =
          role === "STUDENT"
            ? "/api/auth/register/student"
            : "/api/auth/register/mentor";

        const response = await fetch(`${API_URL}${endpoint}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name,
            email,
            password,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Registration failed. Please try again."
          );
        }

        setSuccess(
          `${
            role === "STUDENT" ? "Student" : "Mentor"
          } registration successful! Please login.`
        );

        setMode("login");
        setPassword("");
        setConfirmPassword("");
        setName("");
        setRole("STUDENT");
      } else {
        // LOGIN

        const response = await fetch(`${API_URL}/api/auth/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            password,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Invalid email or password.");
        }

        if (!data.token) {
          throw new Error("JWT token was not received from backend.");
        }

        // SAVE AUTHENTICATION DETAILS

        localStorage.setItem("token", data.token);

        localStorage.setItem(
          "user",
          JSON.stringify({
            id: data.id,
            name: data.name,
            email: data.email,
            role: data.role,
          })
        );

        // ROLE-BASED REDIRECTION

        if (data.role === "STUDENT") {
          router.replace("/Student/dashboard");
        } else if (data.role === "MENTOR") {
          router.replace("/Mentor/dashboard");
        } else {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          setError("Invalid user role.");
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // SWITCH LOGIN / REGISTER
  const changeMode = (newMode: Mode) => {
    setMode(newMode);
    setError("");
    setSuccess("");
    setPassword("");
    setConfirmPassword("");
  };

  return (
    <div style={pageStyle}>
      <div style={authContainer}>
        {/* LEFT PANEL */}

        <div style={leftPanel}>
          <div>
            <div style={logo}>M</div>

            <h1 style={brandTitle}>MentorHub</h1>

            <p style={brandDescription}>
              Connect with experienced mentors, learn new skills and build your
              future.
            </p>
          </div>

          <div style={features}>
            <p>✓ Personalized mentoring</p>
            <p>✓ Real-time communication</p>
            <p>✓ Audio and video sessions</p>
            <p>✓ Track your learning journey</p>
            <p>✓ Learn and grow together</p>
          </div>

          <p style={copyright}>© 2026 MentorHub. All rights reserved.</p>
        </div>

        {/* RIGHT PANEL */}

        <div style={rightPanel}>
          <div style={formContainer}>
            {/* LOGIN / REGISTER TABS */}

            <div style={tabContainer}>
              <button
                type="button"
                onClick={() => changeMode("login")}
                style={{
                  ...tabButton,
                  ...(mode === "login" ? activeTab : {}),
                }}
              >
                Login
              </button>

              <button
                type="button"
                onClick={() => changeMode("register")}
                style={{
                  ...tabButton,
                  ...(mode === "register" ? activeTab : {}),
                }}
              >
                Register
              </button>
            </div>

            <h2 style={formTitle}>
              {mode === "login" ? "Welcome Back!" : "Create Your Account"}
            </h2>

            <p style={formSubtitle}>
              {mode === "login"
                ? "Login to continue your journey."
                : "Join MentorHub and start today."}
            </p>

            {/* ERROR */}

            {error && <div style={errorBox}>{error}</div>}

            {/* SUCCESS */}

            {success && <div style={successBox}>{success}</div>}

            <form onSubmit={handleSubmit} style={formStyle}>
              {/* ACCOUNT TYPE */}

              {mode === "register" && (
                <div>
                  <label style={labelStyle}>Register As</label>

                  <div style={roleContainer}>
                    <button
                      type="button"
                      onClick={() => setRole("STUDENT")}
                      style={{
                        ...roleButton,
                        background: role === "STUDENT" ? "#2563eb" : "#f1f5f9",
                        color: role === "STUDENT" ? "white" : "#334155",
                      }}
                    >
                      🎓 Student
                    </button>

                    <button
                      type="button"
                      onClick={() => setRole("MENTOR")}
                      style={{
                        ...roleButton,
                        background: role === "MENTOR" ? "#2563eb" : "#f1f5f9",
                        color: role === "MENTOR" ? "white" : "#334155",
                      }}
                    >
                      👨‍🏫 Mentor
                    </button>
                  </div>
                </div>
              )}

              {/* NAME */}

              {mode === "register" && (
                <div>
                  <label style={labelStyle}>Full Name</label>

                  <input
                    type="text"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    style={inputStyle}
                  />
                </div>
              )}

              {/* EMAIL */}

              <div>
                <label style={labelStyle}>Email Address</label>

                <input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  style={inputStyle}
                />
              </div>

              {/* PASSWORD */}

              <div>
                <label style={labelStyle}>Password</label>

                <input
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  style={inputStyle}
                />
              </div>

              {/* CONFIRM PASSWORD */}

              {mode === "register" && (
                <div>
                  <label style={labelStyle}>Confirm Password</label>

                  <input
                    type="password"
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    style={inputStyle}
                  />
                </div>
              )}

              {/* SUBMIT */}

              <button
                type="submit"
                disabled={loading}
                style={{
                  ...submitButton,
                  opacity: loading ? 0.7 : 1,
                  cursor: loading ? "not-allowed" : "pointer",
                }}
              >
                {loading
                  ? "Please wait..."
                  : mode === "login"
                  ? "Login to Account →"
                  : `Create ${
                      role === "STUDENT" ? "Student" : "Mentor"
                    } Account →`}
              </button>
            </form>

            {/* SWITCH MODE */}

            <p style={switchText}>
              {mode === "login"
                ? "New to MentorHub?"
                : "Already have an account?"}

              <button
                type="button"
                onClick={() =>
                  changeMode(mode === "login" ? "register" : "login")
                }
                style={switchButton}
              >
                {mode === "login" ? " Register Now" : " Login"}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================= STYLES ================= */

const pageStyle = {
  minHeight: "100vh",
  background: "#eef2ff",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "25px",
  fontFamily: "Arial, sans-serif",
};

const authContainer = {
  width: "100%",
  maxWidth: "1000px",
  minHeight: "620px",
  background: "white",
  display: "grid",
  gridTemplateColumns: "1fr 1.15fr",
  borderRadius: "20px",
  overflow: "hidden",
  boxShadow: "0 15px 50px #1e3a8a20",
};

const leftPanel = {
  background: "linear-gradient(145deg, #172554, #2563eb)",
  color: "white",
  padding: "55px 40px",
  display: "flex",
  flexDirection: "column" as const,
  justifyContent: "space-between",
};

const logo = {
  width: "55px",
  height: "55px",
  borderRadius: "15px",
  background: "#60a5fa",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "30px",
  fontWeight: "bold" as const,
};

const brandTitle = {
  fontSize: "36px",
  marginTop: "22px",
};

const brandDescription = {
  color: "#dbeafe",
  lineHeight: 1.8,
  fontSize: "15px",
};

const features = {
  lineHeight: 2.3,
  color: "#dbeafe",
  fontSize: "14px",
};

const copyright = {
  fontSize: "11px",
  color: "#bfdbfe",
};

const rightPanel = {
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  padding: "45px 35px",
};

const formContainer = {
  width: "100%",
  maxWidth: "390px",
};

const tabContainer = {
  display: "flex",
  background: "#f1f5f9",
  padding: "5px",
  borderRadius: "9px",
  marginBottom: "30px",
};

const tabButton = {
  flex: 1,
  padding: "12px",
  border: "none",
  background: "transparent",
  borderRadius: "7px",
  color: "#64748b",
  fontWeight: "bold" as const,
  cursor: "pointer",
};

const activeTab = {
  background: "white",
  color: "#2563eb",
  boxShadow: "0 2px 5px #00000010",
};

const formTitle = {
  fontSize: "27px",
  marginBottom: "8px",
  color: "#0f172a",
};

const formSubtitle = {
  fontSize: "13px",
  color: "#64748b",
  marginBottom: "25px",
};

const formStyle = {
  display: "flex",
  flexDirection: "column" as const,
  gap: "17px",
};

const labelStyle = {
  display: "block",
  fontSize: "13px",
  fontWeight: "bold" as const,
  marginBottom: "8px",
  color: "#334155",
};

const inputStyle = {
  width: "100%",
  padding: "13px",
  border: "1px solid #cbd5e1",
  borderRadius: "8px",
  fontSize: "14px",
  boxSizing: "border-box" as const,
  outline: "none",
};

const roleContainer = {
  display: "flex",
  gap: "10px",
};

const roleButton = {
  flex: 1,
  padding: "13px",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: "bold" as const,
  fontSize: "14px",
};

const submitButton = {
  width: "100%",
  padding: "14px",
  background: "#2563eb",
  color: "white",
  border: "none",
  borderRadius: "8px",
  fontSize: "15px",
  fontWeight: "bold" as const,
  marginTop: "8px",
};

const switchText = {
  textAlign: "center" as const,
  fontSize: "13px",
  color: "#64748b",
  marginTop: "25px",
};

const switchButton = {
  background: "transparent",
  border: "none",
  color: "#2563eb",
  fontWeight: "bold" as const,
  cursor: "pointer",
};

const errorBox = {
  background: "#fee2e2",
  color: "#b91c1c",
  padding: "12px",
  borderRadius: "7px",
  fontSize: "13px",
  marginBottom: "15px",
};

const successBox = {
  background: "#dcfce7",
  color: "#15803d",
  padding: "12px",
  borderRadius: "7px",
  fontSize: "13px",
  marginBottom: "15px",
};
