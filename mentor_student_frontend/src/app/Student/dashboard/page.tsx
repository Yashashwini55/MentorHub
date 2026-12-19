"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authFetch } from "@/lib/api";

interface Mentor {
  id: number;
  userId: number;
  name: string;
  email: string;
  phone?: string;
  qualification?: string;
  skills?: string;
  experience?: number;
  bio?: string;
  linkedinUrl?: string;
  profileImage?: string;
}

interface Student {
  id?: number;
  name?: string;
  email?: string;
  role?: string;
  profileImage?: string;
}

export default function StudentDashboard() {
  const router = useRouter();

  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const token = localStorage.getItem("token");
        const userData = localStorage.getItem("user");

        if (!token || !userData) {
          router.push("/login");
          return;
        }

        const user: Student = JSON.parse(userData);

        if (user.role !== "STUDENT") {
          router.push("/Mentor/dashboard");
          return;
        }

        // Load latest user profile
        try {
          const profileResponse = await authFetch("/api/auth/me");

          if (profileResponse.ok) {
            const latestUser = await profileResponse.json();

            const updatedStudent = {
              ...user,
              ...latestUser,
            };

            setStudent(updatedStudent);
            localStorage.setItem("user", JSON.stringify(updatedStudent));
          } else {
            setStudent(user);
          }
        } catch {
          setStudent(user);
        }

        const response = await authFetch("/api/mentor/all");

        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          router.push("/login");
          return;
        }

        if (!response.ok) {
          throw new Error("Failed to load mentors.");
        }

        const data: Mentor[] = await response.json();
        setMentors(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [router]);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/login");
  };

  const styles = {
    page: {
      display: "flex",
      minHeight: "100vh",
      background: "#f5f7fb",
      fontFamily: "Arial, sans-serif",
      color: "#1e293b",
    } as React.CSSProperties,

    sidebar: {
      width: "230px",
      background: "#172554",
      color: "white",
      padding: "25px 18px",
      boxSizing: "border-box",
      flexShrink: 0,
    } as React.CSSProperties,

    main: {
      flex: 1,
      padding: "30px",
      minWidth: 0,
    } as React.CSSProperties,

    navButton: {
      width: "100%",
      padding: "13px",
      marginTop: "10px",
      border: "none",
      borderRadius: "8px",
      background: "transparent",
      color: "white",
      textAlign: "left",
      cursor: "pointer",
      fontSize: "14px",
    } as React.CSSProperties,

    card: {
      background: "white",
      padding: "22px",
      borderRadius: "12px",
      boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
    } as React.CSSProperties,

    bookButton: {
      background: "#2563eb",
      color: "white",
      padding: "11px 16px",
      border: "none",
      borderRadius: "7px",
      cursor: "pointer",
      marginTop: "12px",
      fontWeight: 600,
    } as React.CSSProperties,
  };

  return (
    <div style={styles.page}>
      {/* SIDEBAR */}
      <aside style={styles.sidebar}>
        <h2 style={{ marginBottom: "35px" }}>MentorConnect</h2>

        <button
          style={styles.navButton}
          onClick={() => router.push("/Student/dashboard")}
        >
          🏠 Dashboard
        </button>

        <button
          style={styles.navButton}
          onClick={() => router.push("/Student/mentors")}
        >
          👨‍🏫 Explore Mentors
        </button>

        <button
          style={styles.navButton}
          onClick={() => router.push("/Student/sessions")}
        >
          📅 My Sessions
        </button>

        <button
          style={styles.navButton}
          onClick={() => router.push("/Student/profile")}
        >
          👤 My Profile
        </button>

        <button
          style={{
            ...styles.navButton,
            marginTop: "40px",
            background: "#dc2626",
          }}
          onClick={logout}
        >
          🚪 Logout
        </button>
      </aside>

      {/* MAIN CONTENT */}
      <main style={styles.main}>
        {/* TOP BAR */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "15px",
            marginBottom: "25px",
            flexWrap: "wrap",
          }}
        >
          <div>
            <h1 style={{ margin: 0 }}>Student Dashboard</h1>

            <p style={{ color: "#64748b", marginBottom: 0 }}>
              Welcome! Find mentors and improve your skills.
            </p>
          </div>

          {/* PROFILE DROPDOWN */}
          <div style={{ position: "relative" }}>
            <button
              onClick={() => setProfileOpen(!profileOpen)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "9px 14px",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                background: "white",
                cursor: "pointer",
              }}
            >
              {/* STUDENT AVATAR */}
              {student?.profileImage ? (
                <img
                  src={student.profileImage}
                  alt="Student Profile"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                  style={{
                    width: "42px",
                    height: "42px",
                    borderRadius: "50%",
                    objectFit: "cover",
                  }}
                />
              ) : (
                <div
                  style={{
                    width: "42px",
                    height: "42px",
                    borderRadius: "50%",
                    background: "#dbeafe",
                    color: "#1d4ed8",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "22px",
                  }}
                >
                  👩‍🎓
                </div>
              )}

              <span style={{ fontWeight: 600 }}>
                {student?.name || "Student"}
              </span>

              <span>⌄</span>
            </button>

            {profileOpen && (
              <div
                style={{
                  position: "absolute",
                  right: 0,
                  top: "60px",
                  width: "220px",
                  background: "white",
                  borderRadius: "10px",
                  boxShadow: "0 4px 15px rgba(0,0,0,0.12)",
                  padding: "8px",
                  zIndex: 10,
                }}
              >
                <p
                  style={{
                    padding: "8px",
                    margin: 0,
                    color: "#64748b",
                    fontSize: "12px",
                    wordBreak: "break-word",
                  }}
                >
                  {student?.email}
                </p>

                <button
                  onClick={() => router.push("/Student/profile")}
                  style={{
                    width: "100%",
                    padding: "11px",
                    border: "none",
                    background: "white",
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  👤 My Profile
                </button>

                <button
                  onClick={logout}
                  style={{
                    width: "100%",
                    padding: "11px",
                    border: "none",
                    background: "white",
                    color: "#dc2626",
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  🚪 Logout
                </button>
              </div>
            )}
          </div>
        </div>

        {/* STATISTICS */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "18px",
            marginTop: "30px",
          }}
        >
          <div style={styles.card}>
            <h3>Total Mentors</h3>
            <h1 style={{ color: "#2563eb" }}>{mentors.length}</h1>
          </div>

          <div style={styles.card}>
            <h3>Upcoming Sessions</h3>
            <h1 style={{ color: "#16a34a" }}>—</h1>
          </div>

          <div style={styles.card}>
            <h3>Completed Sessions</h3>
            <h1 style={{ color: "#9333ea" }}>—</h1>
          </div>
        </div>

        {/* MENTOR LIST */}
        <div style={{ marginTop: "35px" }}>
          <h2>Available Mentors</h2>

          {loading && <p>Loading mentors...</p>}

          {error && <p style={{ color: "red" }}>{error}</p>}

          {!loading && !error && mentors.length === 0 && (
            <div style={styles.card}>No mentors available yet.</div>
          )}

          {!loading && !error && mentors.length > 0 && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: "20px",
                marginTop: "20px",
              }}
            >
              {mentors.map((mentor) => (
                <div key={mentor.id} style={styles.card}>
                  {/* MENTOR AVATAR */}
                  {mentor.profileImage ? (
                    <img
                      src={mentor.profileImage}
                      alt={mentor.name}
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                      style={{
                        width: "70px",
                        height: "70px",
                        borderRadius: "50%",
                        objectFit: "cover",
                        marginBottom: "15px",
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: "70px",
                        height: "70px",
                        borderRadius: "50%",
                        background: "#dbeafe",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "32px",
                        marginBottom: "15px",
                      }}
                    >
                      👨‍🏫
                    </div>
                  )}

                  <h3>{mentor.name}</h3>

                  <p style={{ color: "#64748b" }}>{mentor.email}</p>

                  <p>
                    <strong>Qualification:</strong>{" "}
                    {mentor.qualification || "Not specified"}
                  </p>

                  <p>
                    <strong>Experience:</strong> {mentor.experience ?? 0} years
                  </p>

                  <p>
                    <strong>Skills:</strong> {mentor.skills || "Not specified"}
                  </p>

                  {mentor.bio && <p>{mentor.bio}</p>}

                  <button
                    style={{
                      ...styles.bookButton,
                      opacity: mentor.userId ? 1 : 0.5,
                      cursor: mentor.userId ? "pointer" : "not-allowed",
                    }}
                    disabled={!mentor.userId}
                    onClick={() =>
                      router.push(
                        `/Student/book-session?mentorId=${mentor.userId}`
                      )
                    }
                  >
                    Book a Session
                  </button>

                  {!mentor.userId && (
                    <p
                      style={{
                        color: "#dc2626",
                        fontSize: "12px",
                      }}
                    >
                      Mentor User ID is missing from the API.
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
