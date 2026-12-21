"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { authFetch } from "@/lib/api";
import VideoCall from "@/components/VideoCall";

interface Session {
  id: number;
  studentId: number;
  studentName: string;
  mentorId: number;
  mentorName: string;
  scheduledAt: string;
  topic: string;
  status: string;
}

interface LoggedInUser {
  id?: number;
  userId?: number;
  email?: string;
  role?: string;
}

export default function StudentVideoCallPage() {
  const router = useRouter();
  const params = useParams();

  const sessionId = Number(params.sessionId);

  const [session, setSession] = useState<Session | null>(null);
  const [currentUser, setCurrentUser] = useState<LoggedInUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadSession = async () => {
      try {
        const token = localStorage.getItem("token");
        const userData = localStorage.getItem("user");

        if (!token || !userData) {
          router.push("/login");
          return;
        }

        const user: LoggedInUser = JSON.parse(userData);

        if (user.role !== "STUDENT") {
          router.push("/Mentor/dashboard");
          return;
        }

        const userId = user.id ?? user.userId;

        if (!userId) {
          throw new Error("Your user ID is missing. Please log in again.");
        }

        setCurrentUser({ ...user, id: userId });

        if (!Number.isInteger(sessionId) || sessionId <= 0) {
          throw new Error("Invalid session ID.");
        }

        const response = await authFetch(`/api/sessions/${sessionId}`);

        if (!response.ok) {
          throw new Error("Unable to load session details.");
        }

        const data: Session = await response.json();

        if (data.studentId !== userId) {
          throw new Error("You are not authorized to join this session.");
        }

        if (data.status !== "ACCEPTED") {
          throw new Error("Only accepted sessions can be joined.");
        }

        setSession(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    loadSession();
  }, [router, sessionId]);

  if (loading) {
    return <p style={{ padding: "30px" }}>Checking session...</p>;
  }

  if (error || !session || !currentUser) {
    return (
      <div style={{ padding: "30px", fontFamily: "Arial" }}>
        <h2>Unable to Join Session</h2>
        <p style={{ color: "red" }}>{error || "Session not found."}</p>
        <button onClick={() => router.push("/Student/sessions")}>
          Back to My Sessions
        </button>
      </div>
    );
  }

  return (
    <VideoCall
      sessionId={session.id}
      currentUserId={currentUser.id!}
      receiverId={session.mentorId}
      mode="video"
      currentUserName={session.studentName}
      currentUserRole="STUDENT"
      receiverName={session.mentorName}
      receiverRole="MENTOR"
      onEndCall={() => router.push("/Student/sessions")}
    />
  );
}
