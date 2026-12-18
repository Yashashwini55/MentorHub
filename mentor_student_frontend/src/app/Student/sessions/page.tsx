"use client";
import { API_URL } from "@/lib/api";
import { useCallback, useEffect, useState } from "react";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { useRouter } from "next/navigation";
import { authFetch } from "@/lib/api";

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
  description: string;
  status: string;
  createdAt: string;
}

export default function StudentSessionsPage() {
  const router = useRouter();
  const [studentEmail, setStudentEmail] = useState("");
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");

    if (!token || !userData) {
      router.replace("/login");
      return;
    }

    try {
      const user = JSON.parse(userData);

      if (user.role !== "STUDENT") {
        router.replace("/Mentor/dashboard");
        return;
      }

      if (!user.email) {
        throw new Error("Student email not found. Please log in again.");
      }

      setStudentEmail(user.email);
    } catch {
      setError("Unable to read student details. Please log in again.");
      setLoading(false);
    }
  }, [router]);

  const fetchSessions = useCallback(
    async (email: string) => {
      try {
        setError("");

        const response = await authFetch(
          `/api/sessions/student?studentEmail=${encodeURIComponent(email)}`
        );

        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          router.replace("/login");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load your sessions.");
        }

        const data: Session[] = await response.json();

        setSessions(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    if (!studentEmail) return;

    setLoading(true);
    fetchSessions(studentEmail);
  }, [studentEmail, fetchSessions]);

  useEffect(() => {
    if (!studentEmail) return;

    const client = new Client({
      webSocketFactory: () => new SockJS(`${API_URL}/ws`),

      reconnectDelay: 5000,

      onConnect: () => {
        console.log("Student WebSocket connected");

        client.subscribe(`/topic/student/${studentEmail}/sessions`, () => {
          console.log("Student session update received");

          fetchSessions(studentEmail);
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
  }, [studentEmail, fetchSessions]);
  // Student and mentor enter the same workspace using this session ID.
  const joinSession = (sessionId: number) => {
    router.push(`/chat?sessionId=${sessionId}`);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING":
        return "#d97706";
      case "ACCEPTED":
        return "#15803d";
      case "REJECTED":
        return "#dc2626";
      case "COMPLETED":
        return "#2563eb";
      case "CANCELLED":
        return "#64748b";
      default:
        return "#64748b";
    }
  };

  const totalSessions = sessions.length;
  const pendingSessions = sessions.filter((s) => s.status === "PENDING").length;
  const acceptedSessions = sessions.filter(
    (s) => s.status === "ACCEPTED"
  ).length;
  const completedSessions = sessions.filter(
    (s) => s.status === "COMPLETED"
  ).length;

  const styles = {
    page: {
      minHeight: "100vh",
      background: "#f5f7fb",
      padding: "30px",
      fontFamily: "Arial, sans-serif",
      color: "#1e293b",
    } as React.CSSProperties,

    card: {
      background: "white",
      padding: "22px",
      borderRadius: "12px",
      boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
    } as React.CSSProperties,

    button: {
      padding: "11px 17px",
      background: "#2563eb",
      color: "white",
      border: "none",
      borderRadius: "8px",
      cursor: "pointer",
      fontWeight: 600,
    } as React.CSSProperties,
  };

  return (
    <div style={styles.page}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "15px",
          marginBottom: "30px",
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>My Sessions</h1>
          <p style={{ color: "#64748b" }}>
            Manage your mentoring sessions and join your workspace.
          </p>
        </div>

        <button
          style={styles.button}
          onClick={() => router.push("/Student/dashboard")}
        >
          ← Back to Dashboard
        </button>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "18px",
          marginBottom: "30px",
        }}
      >
        <div style={styles.card}>
          <h3>Total Sessions</h3>
          <h1 style={{ color: "#2563eb" }}>{totalSessions}</h1>
        </div>

        <div style={styles.card}>
          <h3>Pending</h3>
          <h1 style={{ color: "#d97706" }}>{pendingSessions}</h1>
        </div>

        <div style={styles.card}>
          <h3>Accepted</h3>
          <h1 style={{ color: "#15803d" }}>{acceptedSessions}</h1>
        </div>

        <div style={styles.card}>
          <h3>Completed</h3>
          <h1 style={{ color: "#9333ea" }}>{completedSessions}</h1>
        </div>
      </div>

      <h2 style={{ marginBottom: "20px" }}>Your Bookings</h2>

      {loading && <p>Loading your sessions...</p>}

      {error && <div style={{ ...styles.card, color: "#dc2626" }}>{error}</div>}

      {!loading && !error && sessions.length === 0 && (
        <div style={styles.card}>
          <h3>No sessions booked yet.</h3>
          <p style={{ color: "#64748b" }}>
            Explore mentors and book your first mentoring session.
          </p>

          <button
            style={styles.button}
            onClick={() => router.push("/Student/mentors")}
          >
            Explore Mentors
          </button>
        </div>
      )}

      {!loading && !error && sessions.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "20px",
          }}
        >
          {sessions.map((session) => (
            <div key={session.id} style={styles.card}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "10px",
                  flexWrap: "wrap",
                }}
              >
                <h3 style={{ margin: 0 }}>Session #{session.id}</h3>

                <span
                  style={{
                    background: `${getStatusColor(session.status)}18`,
                    color: getStatusColor(session.status),
                    padding: "6px 12px",
                    borderRadius: "20px",
                    fontSize: "12px",
                    fontWeight: "bold",
                  }}
                >
                  {session.status}
                </span>
              </div>

              <hr
                style={{
                  border: "none",
                  borderTop: "1px solid #e2e8f0",
                  margin: "18px 0",
                }}
              />

              <p>
                <strong>Mentor:</strong> {session.mentorName}
              </p>
              <p>
                <strong>Mentor Email:</strong> {session.mentorEmail}
              </p>
              <p>
                <strong>Topic:</strong> {session.topic}
              </p>

              <p>
                <strong>Date & Time:</strong>
                <br />
                {formatDate(session.scheduledAt)}
              </p>

              <p>
                <strong>Description:</strong>
                <br />
                {session.description || "No description provided."}
              </p>

              {session.status === "ACCEPTED" && (
                <button
                  onClick={() => joinSession(session.id)}
                  style={{
                    ...styles.button,
                    width: "100%",
                    marginTop: "15px",
                    background: "#15803d",
                  }}
                >
                  🚀 Join Mentoring Workspace
                </button>
              )}

              {session.status === "PENDING" && (
                <p style={{ color: "#d97706", fontSize: "14px" }}>
                  Waiting for mentor approval.
                </p>
              )}

              {session.status === "REJECTED" && (
                <p style={{ color: "#dc2626", fontSize: "14px" }}>
                  Your session request was rejected.
                </p>
              )}

              {session.status === "COMPLETED" && (
                <p style={{ color: "#2563eb", fontSize: "14px" }}>
                  This mentoring session is completed.
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
