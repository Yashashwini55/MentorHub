"use client";
import { API_URL } from "@/lib/api";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import VideoCall from "@/components/VideoCall";

interface Session {
  id: number;
  studentId: number;
  studentName: string;
  mentorId: number;
  mentorName: string;
  status: string;
}

export default function MentorVideoCallPage() {
  const params = useParams();
  const router = useRouter();

  const sessionId = Number(params.sessionId);

  const [session, setSession] = useState<Session | null>(null);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadSession = async () => {
      try {
        const token = localStorage.getItem("token");
        const userData = localStorage.getItem("user");

        if (!token || !userData) {
          router.replace("/login");
          return;
        }

        const user = JSON.parse(userData);
        const userId = Number(user.id ?? user.userId);

        if (!userId) {
          throw new Error("Valid user ID not found. Please log in again.");
        }

        const response = await fetch(`${API_URL}/api/sessions/${sessionId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Unable to load session.");
        }

        const data: Session = await response.json();

        if (data.mentorId !== userId) {
          throw new Error("You are not authorized to join this session.");
        }

        if (data.status !== "ACCEPTED") {
          throw new Error("Only accepted sessions can be joined.");
        }

        if (!cancelled) {
          setCurrentUserId(userId);
          setSession(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Something went wrong."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    if (sessionId > 0) {
      loadSession();
    } else {
      setError("Invalid session ID.");
      setLoading(false);
    }

    return () => {
      cancelled = true;
    };
  }, [sessionId, router]);

  if (loading) {
    return <p style={{ padding: 30 }}>Loading video session...</p>;
  }

  if (error) {
    return (
      <div style={{ padding: 30 }}>
        <h2>{error}</h2>
        <button onClick={() => window.close()}>Close Video Call</button>
      </div>
    );
  }

  if (!session || !currentUserId) {
    return <p style={{ padding: 30 }}>Session not found.</p>;
  }

  return (
    <VideoCall
      sessionId={session.id}
      currentUserId={currentUserId}
      receiverId={session.studentId}
      mode="video"
      currentUserName={session.mentorName}
      currentUserRole="MENTOR"
      receiverName={session.studentName}
      receiverRole="STUDENT"
      onEndCall={() => window.close()}
    />
  );
}
