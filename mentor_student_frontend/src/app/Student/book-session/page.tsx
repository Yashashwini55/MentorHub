"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { authFetch } from "@/lib/api";

interface Mentor {
  userId: number;
  name: string;
  email: string;
  qualification?: string;
  skills?: string;
  experience?: number;
}

function BookSessionPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const mentorId = searchParams.get("mentorId");

  const [mentor, setMentor] = useState<Mentor | null>(null);
  const [studentEmail, setStudentEmail] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [topic, setTopic] = useState("");
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const loadData = async () => {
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

        setStudentEmail(user.email);

        if (!mentorId) {
          throw new Error("Please select a mentor first.");
        }

        const response = await authFetch("/api/mentor/all");

        if (!response.ok) {
          throw new Error("Unable to load mentors.");
        }

        const mentors: Mentor[] = await response.json();

        const selectedMentor = mentors.find(
          (item) => String(item.userId) === mentorId
        );

        if (!selectedMentor) {
          throw new Error(
            "Mentor not found. Please return to the dashboard and select a mentor."
          );
        }

        setMentor(selectedMentor);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [mentorId, router]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!mentor || !studentEmail) {
      setError("Student or mentor information is missing.");
      return;
    }

    if (!scheduledAt || !topic.trim()) {
      setError("Please enter the date, time and session topic.");
      return;
    }

    if (new Date(scheduledAt).getTime() <= Date.now()) {
      setError("Please select a future date and time.");
      return;
    }

    try {
      setSubmitting(true);

      const params = new URLSearchParams({
        studentEmail,
        mentorId: String(mentor.userId),
        scheduledAt:
          scheduledAt.length === 16 ? `${scheduledAt}:00` : scheduledAt,
        topic: topic.trim(),
        description: description.trim(),
      });

      const response = await authFetch(
        `/api/sessions/create?${params.toString()}`,
        {
          method: "POST",
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Failed to book the session.");
      }

      setSuccess("Session request sent successfully!");

      setTimeout(() => {
        router.push("/Student/sessions");
      }, 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to book session.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <p style={{ padding: "30px" }}>Loading booking page...</p>;
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f1f5f9",
        padding: "35px 15px",
        fontFamily: "Arial, sans-serif",
        color: "#1e293b",
      }}
    >
      <div
        style={{
          maxWidth: "650px",
          margin: "auto",
          background: "white",
          padding: "30px",
          borderRadius: "14px",
          boxShadow: "0 3px 15px rgba(0,0,0,0.08)",
        }}
      >
        <button
          onClick={() => router.push("/Student/dashboard")}
          style={{
            border: "none",
            background: "transparent",
            color: "#2563eb",
            cursor: "pointer",
            fontSize: "14px",
            marginBottom: "15px",
          }}
        >
          ← Back to Dashboard
        </button>

        <h1 style={{ marginBottom: "8px" }}>Book a Session</h1>

        <p style={{ color: "#64748b", marginBottom: "25px" }}>
          Request a mentoring session with your selected mentor.
        </p>

        {mentor && (
          <div
            style={{
              background: "#eff6ff",
              padding: "18px",
              borderRadius: "10px",
              marginBottom: "25px",
            }}
          >
            <h3 style={{ marginTop: 0 }}>Selected Mentor</h3>
            <h2 style={{ color: "#1d4ed8", marginBottom: "8px" }}>
              {mentor.name}
            </h2>
            <p>{mentor.email}</p>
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
          </div>
        )}

        {error && (
          <p
            style={{
              background: "#fee2e2",
              color: "#b91c1c",
              padding: "12px",
              borderRadius: "8px",
            }}
          >
            {error}
          </p>
        )}

        {success && (
          <p
            style={{
              background: "#dcfce7",
              color: "#166534",
              padding: "12px",
              borderRadius: "8px",
            }}
          >
            {success}
          </p>
        )}

        <form onSubmit={handleSubmit}>
          <label style={labelStyle}>Session Date and Time</label>
          <input
            type="datetime-local"
            value={scheduledAt}
            min={getLocalDateTime()}
            onChange={(e) => setScheduledAt(e.target.value)}
            required
            style={inputStyle}
          />

          <label style={labelStyle}>Session Topic</label>
          <input
            type="text"
            placeholder="Example: Java Programming"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            required
            style={inputStyle}
          />

          <label style={labelStyle}>Description</label>
          <textarea
            placeholder="Explain what you want to learn from this session..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            style={{
              ...inputStyle,
              resize: "vertical",
            }}
          />

          <button
            type="submit"
            disabled={submitting || !mentor}
            style={{
              width: "100%",
              padding: "14px",
              background: "#2563eb",
              color: "white",
              border: "none",
              borderRadius: "8px",
              fontSize: "16px",
              fontWeight: "bold",
              cursor: submitting ? "not-allowed" : "pointer",
              opacity: submitting ? 0.7 : 1,
            }}
          >
            {submitting ? "Sending Request..." : "Send Session Request"}
          </button>
        </form>
      </div>
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: "block",
  fontWeight: 600,
  marginBottom: "8px",
  marginTop: "18px",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "12px",
  border: "1px solid #cbd5e1",
  borderRadius: "8px",
  boxSizing: "border-box",
  fontSize: "14px",
};

function getLocalDateTime() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}
export default function BookSessionPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40 }}>Loading...</div>}>
      <BookSessionPageContent />
    </Suspense>
  );
}
