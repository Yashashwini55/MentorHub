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

export default function ExploreMentors() {
  const router = useRouter();

  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadMentors = async () => {
      try {
        const token = localStorage.getItem("token");
        const userData = localStorage.getItem("user");

        if (!token || !userData) {
          router.push("/login");
          return;
        }

        const user = JSON.parse(userData);

        if (user.role !== "STUDENT") {
          router.push("/Mentor/dashboard");
          return;
        }

        const response = await authFetch("/api/mentor/all");

        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          router.push("/login");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load mentors.");
        }

        const data: Mentor[] = await response.json();
        setMentors(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    loadMentors();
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
      padding: "12px 18px",
      border: "none",
      borderRadius: "7px",
      cursor: "pointer",
      marginTop: "15px",
      fontWeight: 600,
      width: "100%",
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
          style={{ ...styles.navButton, background: "#2563eb" }}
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
      <main style={{ flex: 1, padding: "30px", minWidth: 0 }}>
        <h1>Explore Mentors</h1>

        <p style={{ color: "#64748b" }}>
          Find experienced mentors and book one-on-one learning sessions.
        </p>

        <div
          style={{
            ...styles.card,
            marginTop: "25px",
          }}
        >
          <h3>Available Mentors</h3>
          <p style={{ color: "#64748b" }}>
            Total mentors available: {mentors.length}
          </p>
        </div>

        {loading && <p>Loading mentors...</p>}

        {error && (
          <p style={{ color: "#dc2626", marginTop: "20px" }}>{error}</p>
        )}

        {!loading && !error && mentors.length === 0 && (
          <div style={{ ...styles.card, marginTop: "20px" }}>
            No mentors are available currently.
          </div>
        )}

        {!loading && mentors.length > 0 && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(270px, 1fr))",
              gap: "22px",
              marginTop: "25px",
            }}
          >
            {mentors.map((mentor) => (
              <div key={mentor.id} style={styles.card}>
                <div
                  style={{
                    width: "75px",
                    height: "75px",
                    borderRadius: "50%",
                    background: "#dbeafe",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    overflow: "hidden",
                    fontSize: "30px",
                    marginBottom: "15px",
                  }}
                >
                  {mentor.profileImage ? (
                    <img
                      src={mentor.profileImage}
                      alt={mentor.name}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                    />
                  ) : (
                    "👨‍🏫"
                  )}
                </div>

                <h2 style={{ margin: "8px 0" }}>{mentor.name}</h2>

                <p style={{ color: "#64748b" }}>{mentor.email}</p>

                <hr
                  style={{
                    border: "none",
                    borderTop: "1px solid #e2e8f0",
                    margin: "15px 0",
                  }}
                />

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

                {mentor.bio && (
                  <p style={{ marginTop: "12px", lineHeight: 1.6 }}>
                    {mentor.bio}
                  </p>
                )}

                {mentor.linkedinUrl && (
                  <p style={{ marginTop: "12px" }}>
                    <a
                      href={mentor.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: "#2563eb" }}
                    >
                      LinkedIn Profile
                    </a>
                  </p>
                )}

                <button
                  style={styles.bookButton}
                  onClick={() =>
                    router.push(
                      `/Student/book-session?mentorId=${mentor.userId}`
                    )
                  }
                >
                  📅 Book a Session
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
