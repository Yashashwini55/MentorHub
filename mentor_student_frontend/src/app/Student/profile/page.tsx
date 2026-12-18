"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authFetch } from "@/lib/api";

export default function StudentProfile() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    qualification: "",
    skills: "",
    bio: "",
    profileImage: "",
  });

  useEffect(() => {
    const userData = localStorage.getItem("user");
    const token = localStorage.getItem("token");

    if (!userData || !token) {
      router.push("/login");
      return;
    }

    try {
      const user = JSON.parse(userData);

      if (user.role !== "STUDENT") {
        router.push("/Mentor/dashboard");
        return;
      }

      setProfile((prev) => ({
        ...prev,
        name: user.name || "",
        email: user.email || "",
      }));
    } catch {
      router.push("/login");
    } finally {
      setLoading(false);
    }
  }, [router]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    });
  };

  const handleSave = () => {
    setSaving(true);
    setMessage("");

    // Save editable profile details locally for now.
    localStorage.setItem("studentProfile", JSON.stringify(profile));

    setSaving(false);
    setMessage("Profile saved successfully on this browser.");
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/login");
  };

  if (loading) return <p>Loading profile...</p>;

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    marginTop: "7px",
    boxSizing: "border-box",
    fontSize: "14px",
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
  };

  return (
    <div style={styles.page}>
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
          style={{ ...styles.navButton, background: "#2563eb" }}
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

      <main style={{ flex: 1, padding: "30px", minWidth: 0 }}>
        <h1>My Profile</h1>
        <p style={{ color: "#64748b" }}>
          Manage your personal and academic information.
        </p>

        <div
          style={{
            background: "white",
            padding: "25px",
            borderRadius: "12px",
            marginTop: "25px",
            maxWidth: "750px",
            boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
          }}
        >
          <div style={{ marginBottom: "18px" }}>
            <label>Full Name</label>
            <input
              style={inputStyle}
              name="name"
              value={profile.name}
              onChange={handleChange}
            />
          </div>

          <div style={{ marginBottom: "18px" }}>
            <label>Email Address</label>
            <input style={inputStyle} value={profile.email} disabled />
          </div>

          <div style={{ marginBottom: "18px" }}>
            <label>Phone Number</label>
            <input
              style={inputStyle}
              name="phone"
              value={profile.phone}
              onChange={handleChange}
              placeholder="Enter phone number"
            />
          </div>

          <div style={{ marginBottom: "18px" }}>
            <label>Qualification</label>
            <input
              style={inputStyle}
              name="qualification"
              value={profile.qualification}
              onChange={handleChange}
              placeholder="Example: BSc Computer Science"
            />
          </div>

          <div style={{ marginBottom: "18px" }}>
            <label>Skills and Interests</label>
            <input
              style={inputStyle}
              name="skills"
              value={profile.skills}
              onChange={handleChange}
              placeholder="Java, Python, React, SQL"
            />
          </div>

          <div style={{ marginBottom: "18px" }}>
            <label>Professional / Student Bio</label>
            <textarea
              style={{ ...inputStyle, minHeight: "110px" }}
              name="bio"
              value={profile.bio}
              onChange={handleChange}
              placeholder="Tell us about yourself..."
            />
          </div>

          <div style={{ marginBottom: "18px" }}>
            <label>Profile Image URL</label>
            <input
              style={inputStyle}
              name="profileImage"
              value={profile.profileImage}
              onChange={handleChange}
              placeholder="Enter image URL"
            />
          </div>

          {profile.profileImage && (
            <img
              src={profile.profileImage}
              alt="Profile"
              style={{
                width: "90px",
                height: "90px",
                borderRadius: "50%",
                objectFit: "cover",
                marginBottom: "15px",
              }}
            />
          )}

          {message && <p style={{ color: "#15803d" }}>{message}</p>}

          <button
            onClick={handleSave}
            disabled={saving}
            style={{
              background: "#2563eb",
              color: "white",
              padding: "12px 22px",
              border: "none",
              borderRadius: "7px",
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </main>
    </div>
  );
}
