"use client";
import { API_URL } from "@/lib/api";
import { useCallback, useEffect, useState } from "react";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { useRouter } from "next/navigation";
import { authFetch } from "@/lib/api";

interface Mentor {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface Session {
  id: number;
  studentId: number;
  studentName: string;
  studentEmail: string;
  mentorId: number;
  mentorName: string;
  mentorEmail: string;
  scheduledAt: string;
  topic: string;
  description: string | null;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "COMPLETED" | "CANCELLED";
  createdAt: string;
}

type Tab =
  | "Dashboard"
  | "My Students"
  | "My Sessions"
  | "Messages"
  | "Video Calls";

export default function MentorDashboard() {
  const router = useRouter();

  const [mentor, setMentor] = useState<Mentor | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);

  const [loading, setLoading] = useState(true);
  const [sessionsLoading, setSessionsLoading] = useState(false);

  const [error, setError] = useState("");
  const [sessionsError, setSessionsError] = useState("");

  const [activeTab, setActiveTab] = useState<Tab>("Dashboard");
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  // Fetch logged-in mentor
  useEffect(() => {
    const fetchMentor = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const response = await authFetch("/api/auth/me");

        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          router.replace("/login");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to fetch mentor details");
        }

        const data = await response.json();

        if (data.role !== "MENTOR") {
          router.replace("/login");
          return;
        }

        setMentor(data);
      } catch {
        setError("Unable to load dashboard. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchMentor();
  }, [router]);

  // Fetch mentor sessions
  // Fetch mentor sessions
  const fetchSessions = useCallback(async () => {
    if (!mentor?.email) return;

    try {
      setSessionsError("");

      const response = await authFetch(
        `/api/sessions/mentor?mentorEmail=${encodeURIComponent(mentor.email)}`
      );

      if (!response.ok) {
        throw new Error("Unable to load sessions");
      }

      const data: Session[] = await response.json();
      setSessions(data);
    } catch {
      setSessionsError("Unable to load student sessions.");
    } finally {
      setSessionsLoading(false);
    }
  }, [mentor?.email]);

  // Initial session loading
  useEffect(() => {
    if (!mentor?.email) return;

    setSessionsLoading(true);
    fetchSessions();
  }, [mentor?.email, fetchSessions]);

  // Real-time WebSocket connection
  useEffect(() => {
    if (!mentor?.email) return;

    const client = new Client({
      webSocketFactory: () => new SockJS(`${API_URL}/ws`),

      reconnectDelay: 5000,

      onConnect: () => {
        console.log("Mentor WebSocket connected");

        client.subscribe(`/topic/mentor/${mentor.email}/sessions`, () => {
          console.log("New session update received");
          fetchSessions();
        });
      },

      onStompError: (frame) => {
        console.error("WebSocket error:", frame.headers["message"]);
      },

      onWebSocketError: (error) => {
        console.error("WebSocket connection error:", error);
      },
    });

    client.activate();

    return () => {
      void client.deactivate();
    };
  }, [mentor?.email, fetchSessions]);

  // Accept or reject session
  const handleSessionStatus = async (
    sessionId: number,
    status: "ACCEPTED" | "REJECTED"
  ) => {
    if (!mentor) return;

    try {
      setActionLoading(sessionId);
      setSessionsError("");

      const response = await authFetch(
        `/api/sessions/${sessionId}/status?mentorEmail=${encodeURIComponent(
          mentor.email
        )}&status=${status}`,
        {
          method: "PUT",
        }
      );

      if (!response.ok) {
        throw new Error("Unable to update session status.");
      }

      const updatedSession: Session = await response.json();

      setSessions((previousSessions) =>
        previousSessions.map((session) =>
          session.id === sessionId ? updatedSession : session
        )
      );
    } catch (err) {
      setSessionsError(
        err instanceof Error ? err.message : "Unable to update session."
      );
    } finally {
      setActionLoading(null);
    }
  };

  // Mark session as completed
  const handleCompleteSession = async (sessionId: number) => {
    if (!mentor) return;

    try {
      setActionLoading(sessionId);
      setSessionsError("");

      const response = await authFetch(
        `/api/sessions/${sessionId}/complete?mentorEmail=${encodeURIComponent(
          mentor.email
        )}`,
        {
          method: "PUT",
        }
      );

      if (!response.ok) {
        throw new Error("Unable to complete session.");
      }

      const updatedSession: Session = await response.json();

      setSessions((previousSessions) =>
        previousSessions.map((session) =>
          session.id === sessionId ? updatedSession : session
        )
      );
    } catch (err) {
      setSessionsError(
        err instanceof Error ? err.message : "Unable to complete session."
      );
    } finally {
      setActionLoading(null);
    }
  };

  // Join video session
  const handleJoinVideoSession = (sessionId: number) => {
    router.push(`/chat?sessionId=${sessionId}`);
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.replace("/login");
  };

  const menuItems: { name: Tab; icon: string }[] = [
    { name: "Dashboard", icon: "▦" },
    { name: "My Students", icon: "♙" },
    { name: "My Sessions", icon: "▣" },
    { name: "Messages", icon: "✉" },
    { name: "Video Calls", icon: "▻" },
  ];

  if (loading) {
    return (
      <div style={centerStyle}>
        <div style={loaderStyle}>Loading Mentor Dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={centerStyle}>
        <div style={errorCardStyle}>
          <h2>Something went wrong</h2>
          <p>{error}</p>

          <button
            style={primaryButton}
            onClick={() => window.location.reload()}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!mentor) return null;

  const firstLetter = mentor.name?.charAt(0).toUpperCase() || "M";

  const totalStudents = new Set(sessions.map((session) => session.studentId))
    .size;

  const pendingSessions = sessions.filter(
    (session) => session.status === "PENDING"
  ).length;

  const upcomingSessions = sessions.filter(
    (session) => session.status === "ACCEPTED"
  ).length;

  const completedSessions = sessions.filter(
    (session) => session.status === "COMPLETED"
  ).length;

  return (
    <div style={pageStyle}>
      {/* Sidebar */}
      <aside style={sidebarStyle}>
        <div>
          <div style={brandStyle}>
            <div style={brandIcon}>M</div>

            <div>
              <h2 style={{ margin: 0 }}>MentorHub</h2>
              <small style={{ color: "#94a3b8" }}>Mentor Portal</small>
            </div>
          </div>

          <p style={menuLabel}>WORKSPACE</p>

          <nav>
            {menuItems.map((item) => (
              <button
                key={item.name}
                onClick={() => setActiveTab(item.name)}
                style={{
                  ...navButton,
                  ...(activeTab === item.name ? activeNavButton : {}),
                }}
              >
                <span style={navIcon}>{item.icon}</span>
                {item.name}
              </button>
            ))}
          </nav>
        </div>

        <div style={sidebarBottom}>
          <button
            style={navButton}
            onClick={() => router.push("/Mentor/profile")}
          >
            <span style={navIcon}>⚙</span>
            My Profile
          </button>

          <button style={logoutButton} onClick={handleLogout}>
            <span style={navIcon}>↪</span>
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main style={mainStyle}>
        <header style={headerStyle}>
          <div>
            <h1 style={headingStyle}>{activeTab}</h1>
            <p style={subtitleStyle}>Welcome to your mentor workspace.</p>
          </div>

          <div style={userInfoStyle}>
            <div style={avatarStyle}>{firstLetter}</div>

            <div>
              <strong>{mentor.name}</strong>
              <div style={roleStyle}>MENTOR</div>
            </div>
          </div>
        </header>

        {/* Dashboard */}
        {activeTab === "Dashboard" && (
          <>
            <section style={welcomeCard}>
              <div>
                <p style={{ color: "#bfdbfe", margin: "0 0 8px" }}>
                  YOUR MENTOR WORKSPACE
                </p>

                <h2 style={{ fontSize: "27px", margin: "0 0 10px" }}>
                  Hello, {mentor.name}! 👋
                </h2>

                <p style={{ color: "#dbeafe", margin: 0 }}>
                  Manage your students, connect with learners and organize your
                  mentoring sessions.
                </p>
              </div>

              <div style={welcomeEmoji}>🎓</div>
            </section>

            <h2 style={sectionHeading}>Overview</h2>

            <div style={statsGrid}>
              <StatCard
                icon="♙"
                title="My Students"
                value={totalStudents.toString()}
                description="Student assignments"
              />

              <StatCard
                icon="⌛"
                title="Pending Sessions"
                value={pendingSessions.toString()}
                description="Requests awaiting approval"
              />

              <StatCard
                icon="▣"
                title="Upcoming Sessions"
                value={upcomingSessions.toString()}
                description="Scheduled sessions"
              />

              <StatCard
                icon="✓"
                title="Completed Sessions"
                value={completedSessions.toString()}
                description="Completed meetings"
              />

              <StatCard
                icon="✉"
                title="Messages"
                value="—"
                description="Chat activity"
              />
            </div>

            <div style={contentGrid}>
              <section style={panelStyle}>
                <h2 style={panelHeading}>Mentor Information</h2>

                <div style={profileRow}>
                  <div style={largeAvatar}>{firstLetter}</div>

                  <div>
                    <h3 style={{ margin: "0 0 5px" }}>{mentor.name}</h3>

                    <span style={roleBadge}>Verified role: Mentor</span>
                  </div>
                </div>

                <div style={infoItem}>
                  <span>Email address</span>
                  <strong>{mentor.email}</strong>
                </div>

                <div style={infoItem}>
                  <span>Account ID</span>
                  <strong>#{mentor.id}</strong>
                </div>

                <div style={infoItem}>
                  <span>Account role</span>
                  <strong>{mentor.role}</strong>
                </div>

                <button
                  style={primaryButton}
                  onClick={() => router.push("/Mentor/profile")}
                >
                  Edit My Profile →
                </button>
              </section>

              <section style={panelStyle}>
                <h2 style={panelHeading}>Quick Actions</h2>

                <p style={subtitleStyle}>Access your mentoring tools.</p>

                {menuItems.slice(1).map((item) => (
                  <button
                    key={item.name}
                    style={quickAction}
                    onClick={() => setActiveTab(item.name)}
                  >
                    <span>
                      {item.icon} &nbsp; {item.name}
                    </span>
                    <span>→</span>
                  </button>
                ))}
              </section>
            </div>
          </>
        )}

        {/* My Sessions */}
        {activeTab === "My Sessions" && (
          <section style={{ marginTop: "20px" }}>
            <div style={panelStyle}>
              <h2 style={panelHeading}>Student Session Requests</h2>

              {sessionsLoading && <p>Loading sessions...</p>}

              {sessionsError && (
                <p style={{ color: "#dc2626" }}>{sessionsError}</p>
              )}

              {!sessionsLoading && sessions.length === 0 && (
                <p style={{ color: "#64748b" }}>
                  No student sessions available yet.
                </p>
              )}

              {!sessionsLoading &&
                sessions.map((session) => (
                  <div
                    key={session.id}
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: "12px",
                      padding: "20px",
                      marginBottom: "15px",
                      background: "#f8fafc",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: "10px",
                      }}
                    >
                      <h3 style={{ margin: 0 }}>{session.topic}</h3>

                      <strong
                        style={{
                          color:
                            session.status === "ACCEPTED"
                              ? "#15803d"
                              : session.status === "REJECTED"
                              ? "#dc2626"
                              : session.status === "PENDING"
                              ? "#d97706"
                              : "#2563eb",
                        }}
                      >
                        {session.status}
                      </strong>
                    </div>

                    <p>
                      <strong>Student:</strong> {session.studentName}
                    </p>

                    <p>
                      <strong>Email:</strong> {session.studentEmail}
                    </p>

                    <p>
                      <strong>Scheduled at:</strong>{" "}
                      {new Date(session.scheduledAt).toLocaleString()}
                    </p>

                    <p>
                      <strong>Description:</strong>{" "}
                      {session.description || "No description provided"}
                    </p>

                    {/* Pending Actions */}
                    {session.status === "PENDING" && (
                      <div
                        style={{
                          display: "flex",
                          gap: "10px",
                          flexWrap: "wrap",
                        }}
                      >
                        <button
                          style={primaryButton}
                          disabled={actionLoading === session.id}
                          onClick={() =>
                            handleSessionStatus(session.id, "ACCEPTED")
                          }
                        >
                          {actionLoading === session.id
                            ? "Please wait..."
                            : "Accept"}
                        </button>

                        <button
                          style={{
                            ...primaryButton,
                            background: "#dc2626",
                          }}
                          disabled={actionLoading === session.id}
                          onClick={() =>
                            handleSessionStatus(session.id, "REJECTED")
                          }
                        >
                          {actionLoading === session.id
                            ? "Please wait..."
                            : "Reject"}
                        </button>
                      </div>
                    )}

                    {/* Accepted Session Actions */}
                    {session.status === "ACCEPTED" && (
                      <div
                        style={{
                          display: "flex",
                          gap: "10px",
                          flexWrap: "wrap",
                          marginTop: "15px",
                        }}
                      >
                        <button
                          style={{
                            ...primaryButton,
                            background: "#2563eb",
                            marginTop: 0,
                          }}
                          onClick={() => handleJoinVideoSession(session.id)}
                        >
                          🎥 Join Video Session
                        </button>

                        <button
                          style={{
                            ...primaryButton,
                            background: "#15803d",
                            marginTop: 0,
                          }}
                          disabled={actionLoading === session.id}
                          onClick={() => handleCompleteSession(session.id)}
                        >
                          {actionLoading === session.id
                            ? "Please wait..."
                            : "✓ Mark as Completed"}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </section>
        )}

        {/* Other Sections */}
        {activeTab !== "Dashboard" && activeTab !== "My Sessions" && (
          <section style={emptySection}>
            <div style={emptyIcon}>
              {menuItems.find((item) => item.name === activeTab)?.icon}
            </div>

            <h2>{activeTab}</h2>

            <p>
              Your {activeTab.toLowerCase()} section is ready for backend
              integration.
            </p>

            <p
              style={{
                color: "#94a3b8",
                fontSize: "13px",
              }}
            >
              The data and functionality for this section have not been
              connected yet.
            </p>

            <button
              style={primaryButton}
              onClick={() => setActiveTab("Dashboard")}
            >
              ← Back to Dashboard
            </button>
          </section>
        )}

        <footer style={footerStyle}>
          MentorHub • Mentor Management Platform
        </footer>
      </main>
    </div>
  );
}

// Statistic Card
function StatCard({
  icon,
  title,
  value,
  description,
}: {
  icon: string;
  title: string;
  value: string;
  description: string;
}) {
  return (
    <div style={statCardStyle}>
      <div style={statTop}>
        <div style={statIcon}>{icon}</div>

        <span
          style={{
            color: "#94a3b8",
            fontSize: "12px",
          }}
        >
          Overview
        </span>
      </div>

      <h2 style={statValue}>{value}</h2>
      <h3 style={statTitle}>{title}</h3>
      <p style={statDescription}>{description}</p>
    </div>
  );
}

/* STYLES */

const pageStyle = {
  display: "flex",
  minHeight: "100vh",
  background: "#f8fafc",
  fontFamily: "Arial, sans-serif",
  color: "#0f172a",
};

const sidebarStyle = {
  width: "245px",
  minWidth: "245px",
  background: "#172554",
  color: "white",
  padding: "25px 16px",
  display: "flex",
  flexDirection: "column" as const,
  justifyContent: "space-between",
};

const brandStyle = {
  display: "flex",
  alignItems: "center",
  gap: "12px",
  padding: "5px 8px 28px",
};

const brandIcon = {
  width: "42px",
  height: "42px",
  borderRadius: "12px",
  background: "#3b82f6",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "23px",
  fontWeight: "bold" as const,
};

const menuLabel = {
  fontSize: "11px",
  letterSpacing: "1.5px",
  color: "#94a3b8",
  margin: "15px 10px",
};

const navButton = {
  width: "100%",
  display: "flex",
  alignItems: "center",
  gap: "14px",
  padding: "13px 14px",
  background: "transparent",
  border: "none",
  color: "#cbd5e1",
  borderRadius: "9px",
  cursor: "pointer",
  textAlign: "left" as const,
  fontSize: "14px",
  marginBottom: "7px",
};

const activeNavButton = {
  background: "#2563eb",
  color: "white",
};

const navIcon = {
  width: "22px",
  fontSize: "19px",
  textAlign: "center" as const,
};

const sidebarBottom = {
  borderTop: "1px solid #334155",
  paddingTop: "15px",
};

const logoutButton = {
  ...navButton,
  color: "#fca5a5",
  marginTop: "8px",
};

const mainStyle = {
  flex: 1,
  minWidth: 0,
  padding: "30px 35px",
};

const headerStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "15px",
  flexWrap: "wrap" as const,
  marginBottom: "30px",
};

const headingStyle = {
  fontSize: "27px",
  margin: 0,
  fontWeight: 700,
};

const subtitleStyle = {
  color: "#64748b",
  fontSize: "14px",
  marginTop: "7px",
};

const userInfoStyle = {
  display: "flex",
  alignItems: "center",
  gap: "12px",
  background: "white",
  padding: "9px 15px",
  borderRadius: "12px",
  border: "1px solid #e2e8f0",
};

const avatarStyle = {
  width: "40px",
  height: "40px",
  borderRadius: "50%",
  background: "#dbeafe",
  color: "#1d4ed8",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontWeight: "bold" as const,
  fontSize: "19px",
};

const roleStyle = {
  color: "#2563eb",
  fontSize: "10px",
  fontWeight: "bold" as const,
  marginTop: "4px",
  letterSpacing: "1px",
};

const welcomeCard = {
  background: "linear-gradient(120deg, #1e3a8a, #2563eb)",
  color: "white",
  padding: "32px",
  borderRadius: "16px",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "15px",
  marginBottom: "32px",
};

const welcomeEmoji = {
  fontSize: "65px",
};

const sectionHeading = {
  fontSize: "19px",
  marginBottom: "17px",
};

const statsGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
  gap: "18px",
};

const statCardStyle = {
  background: "white",
  padding: "22px",
  borderRadius: "13px",
  border: "1px solid #e2e8f0",
  boxShadow: "0 2px 8px #00000008",
};

const statTop = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
};

const statIcon = {
  width: "42px",
  height: "42px",
  borderRadius: "10px",
  background: "#eff6ff",
  color: "#2563eb",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "23px",
};

const statValue = {
  fontSize: "30px",
  margin: "17px 0 5px",
};

const statTitle = {
  fontSize: "14px",
  margin: 0,
};

const statDescription = {
  color: "#94a3b8",
  fontSize: "12px",
  marginBottom: 0,
};

const contentGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
  gap: "20px",
  marginTop: "25px",
};

const panelStyle = {
  background: "white",
  padding: "24px",
  border: "1px solid #e2e8f0",
  borderRadius: "14px",
};

const panelHeading = {
  fontSize: "18px",
  marginTop: 0,
  marginBottom: "22px",
};

const profileRow = {
  display: "flex",
  alignItems: "center",
  gap: "13px",
  marginBottom: "22px",
};

const largeAvatar = {
  width: "55px",
  height: "55px",
  borderRadius: "50%",
  background: "#dbeafe",
  color: "#1d4ed8",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "24px",
  fontWeight: "bold" as const,
};

const roleBadge = {
  background: "#dcfce7",
  color: "#15803d",
  fontSize: "11px",
  padding: "5px 8px",
  borderRadius: "5px",
};

const infoItem = {
  display: "flex",
  justifyContent: "space-between",
  gap: "10px",
  padding: "13px 0",
  borderBottom: "1px solid #f1f5f9",
  fontSize: "13px",
};

const primaryButton = {
  background: "#2563eb",
  color: "white",
  border: "none",
  padding: "12px 17px",
  borderRadius: "8px",
  cursor: "pointer",
  fontSize: "13px",
  fontWeight: "bold" as const,
  marginTop: "15px",
};

const quickAction = {
  width: "100%",
  padding: "15px",
  border: "1px solid #e2e8f0",
  background: "#f8fafc",
  borderRadius: "9px",
  display: "flex",
  justifyContent: "space-between",
  cursor: "pointer",
  marginTop: "10px",
  color: "#334155",
  fontSize: "14px",
};

const emptySection = {
  background: "white",
  border: "1px solid #e2e8f0",
  borderRadius: "15px",
  padding: "65px 20px",
  textAlign: "center" as const,
  marginTop: "20px",
};

const emptyIcon = {
  fontSize: "45px",
  color: "#2563eb",
};

const footerStyle = {
  textAlign: "center" as const,
  color: "#94a3b8",
  fontSize: "12px",
  marginTop: "45px",
};

const centerStyle = {
  minHeight: "100vh",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  background: "#f8fafc",
};

const loaderStyle = {
  color: "#2563eb",
  fontSize: "16px",
};

const errorCardStyle = {
  background: "white",
  padding: "35px",
  borderRadius: "12px",
  textAlign: "center" as const,
};
