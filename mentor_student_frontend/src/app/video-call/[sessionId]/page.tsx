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
  status: string;
}

interface CurrentUser {
  id?: number;
  userId?: number;
  name?: string;
  email?: string;
  role?: string;
}

export default function MentorVideoCallPage() {
  const params = useParams();
  const router = useRouter();

  const sessionId = Number(params.sessionId);

  const [session, setSession] = useState<Session | null>(null);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadSession = async () => {
      try {
        const token = localStorage.getItem("token");
        const storedUser = localStorage.getItem("user");

        if (!token || !storedUser) {
          router.replace("/login");
          return;
        }

        const user: CurrentUser = JSON.parse(storedUser);

        if (user.role !== "MENTOR") {
          router.replace("/login");
          return;
        }

        const userId = Number(user.id ?? user.userId);

        if (!userId || !Number.isFinite(sessionId) || sessionId <= 0) {
          throw new Error("Invalid user or session information.");
        }

        const response = await authFetch(`/api/sessions/${sessionId}`);

        if (!response.ok) {
          throw new Error("Unable to load session.");
        }

        const data: Session = await response.json();

        if (data.mentorId !== userId) {
          throw new Error("You are not authorized for this session.");
        }

        if (data.status !== "ACCEPTED") {
          throw new Error("Only accepted sessions can join video calls.");
        }

        if (!cancelled) {
          setCurrentUser(user);
          setSession(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to open video session."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadSession();

    return () => {
      cancelled = true;
    };
  }, [sessionId, router]);

  if (loading) {
    return <div style={{ padding: 40 }}>Loading video session...</div>;
  }

  if (error || !session || !currentUser) {
    return (
      <div style={{ padding: 40 }}>
        <h2>Unable to join video session</h2>
        <p>{error || "Session not found."}</p>

        <button onClick={() => router.push("/Mentor/dashboard")}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  const userId = Number(currentUser.id ?? currentUser.userId);

  if (!userId) return null;

  return (
    <div style={{ minHeight: "100vh", padding: 20 }}>
      <h2>Video Mentoring Session</h2>

      <p>Student: {session.studentName}</p>

      <VideoCall
        sessionId={session.id}
        currentUserId={userId}
        receiverId={session.studentId}
        mode="video"
        currentUserName={session.mentorName}
        currentUserRole="MENTOR"
        receiverName={session.studentName}
        receiverRole="STUDENT"
        onEndCall={() => router.push("/Mentor/dashboard")}
      />
    </div>
  );
}
