"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authFetch } from "@/lib/api";

interface MentorProfile {
  name?: string;
  email?: string;
  phone: string;
  qualification: string;
  skills: string;
  experience: number;
  bio: string;
  linkedinUrl: string;
  profileImage: string;
}

const emptyProfile: MentorProfile = {
  phone: "",
  qualification: "",
  skills: "",
  experience: 0,
  bio: "",
  linkedinUrl: "",
  profileImage: "",
};

export default function MentorProfilePage() {
  const router = useRouter();

  const [profile, setProfile] = useState<MentorProfile>(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const loadProfile = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const response = await authFetch("/api/mentor/profile");

        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          router.replace("/login");
          return;
        }

        if (response.ok) {
          const data = await response.json();
          setProfile({
            ...emptyProfile,
            ...data,
            experience: data.experience ?? 0,
          });
        }
        // A new mentor may not have a profile yet.
      } catch (err) {
        setError("Could not connect to the backend.");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [router]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    setProfile((previous) => ({
      ...previous,
      [name]: name === "experience" ? Number(value) : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await authFetch("/api/mentor/profile", {
        method: "POST",
        body: JSON.stringify(profile),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save profile");
      }

      setProfile({
        ...emptyProfile,
        ...data,
        experience: data.experience ?? 0,
      });

      setMessage("Mentor profile saved successfully!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div style={centerStyle}>Loading profile...</div>;
  }

  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <button
          type="button"
          onClick={() => router.push("/Mentor/dashboard")}
          style={backButtonStyle}
        >
          ← Back to Dashboard
        </button>

        <h1>Mentor Profile</h1>
        <p style={{ color: "#64748b" }}>
          Complete your professional information.
        </p>

        <form onSubmit={handleSubmit} style={formStyle}>
          <label>Phone Number</label>
          <input
            name="phone"
            value={profile.phone}
            onChange={handleChange}
            placeholder="Enter phone number"
            style={inputStyle}
          />

          <label>Qualification</label>
          <input
            name="qualification"
            value={profile.qualification}
            onChange={handleChange}
            placeholder="Example: B.E, M.Tech, MCA"
            style={inputStyle}
          />

          <label>Skills and Expertise</label>
          <input
            name="skills"
            value={profile.skills}
            onChange={handleChange}
            placeholder="Example: Java, Python, React, AI/ML"
            style={inputStyle}
          />

          <label>Years of Experience</label>
          <input
            type="number"
            name="experience"
            min="0"
            value={profile.experience}
            onChange={handleChange}
            style={inputStyle}
          />

          <label>Professional Bio</label>
          <textarea
            name="bio"
            value={profile.bio}
            onChange={handleChange}
            placeholder="Tell students about yourself..."
            rows={5}
            style={inputStyle}
          />

          <label>LinkedIn Profile URL</label>
          <input
            type="url"
            name="linkedinUrl"
            value={profile.linkedinUrl}
            onChange={handleChange}
            placeholder="https://linkedin.com/in/your-profile"
            style={inputStyle}
          />

          <label>Profile Image URL</label>
          <input
            type="url"
            name="profileImage"
            value={profile.profileImage}
            onChange={handleChange}
            placeholder="Enter image URL"
            style={inputStyle}
          />

          {message && <p style={{ color: "green" }}>{message}</p>}

          {error && <p style={{ color: "red" }}>{error}</p>}

          <button type="submit" disabled={saving} style={saveButtonStyle}>
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </div>
    </div>
  );
}

const pageStyle = {
  minHeight: "100vh",
  background: "#f1f5f9",
  padding: "35px 15px",
  fontFamily: "Arial, sans-serif",
};

const containerStyle = {
  maxWidth: "650px",
  margin: "auto",
  background: "white",
  padding: "30px",
  borderRadius: "14px",
  boxShadow: "0 4px 20px #0001",
};

const formStyle = {
  display: "flex",
  flexDirection: "column" as const,
  gap: "10px",
  marginTop: "25px",
};

const inputStyle = {
  width: "100%",
  padding: "12px",
  border: "1px solid #cbd5e1",
  borderRadius: "7px",
  marginBottom: "12px",
  fontSize: "14px",
  boxSizing: "border-box" as const,
};

const saveButtonStyle = {
  padding: "13px",
  background: "#2563eb",
  color: "white",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
  fontSize: "16px",
};

const backButtonStyle = {
  padding: "9px 14px",
  background: "#e2e8f0",
  border: "none",
  borderRadius: "6px",
  cursor: "pointer",
  marginBottom: "20px",
};

const centerStyle = {
  minHeight: "100vh",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
};
