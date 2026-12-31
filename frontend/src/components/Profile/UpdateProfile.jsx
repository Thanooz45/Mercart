import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../Navbar/Navbar";
import { apiUrl } from "../../api";
import "./UpdateProfile.css";

const emailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).+$/;

function validateProfile(name, email, password) {
  if (!name.trim() || !email.trim()) return "Name and email are required.";
  if (name.trim().length < 3) return "Name must be at least 3 characters long.";
  if (!emailPattern.test(email.trim())) return "Enter a valid email address.";
  if (password) {
    if (password.length < 8)
      return "Password must be at least 8 characters long.";
    if (!passwordPattern.test(password)) {
      return "Password needs uppercase and lowercase letters, a number, and a special character.";
    }
  }
  return "";
}

const UpdateProfile = () => {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(apiUrl("/api/user/profile"), { credentials: "include" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load your profile.");
        const profile = await response.json();
        setName(profile.name || "");
        setEmail(profile.email || "");
      })
      .catch((loadError) => setError(loadError.message));
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationError = validateProfile(name, email, password);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError("");
    setSaving(true);
    try {
      const response = await fetch(apiUrl("/api/user/profile"), {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "Could not update your profile.");
        return;
      }
      const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
      localStorage.setItem(
        "user",
        JSON.stringify({ ...storedUser, name, email }),
      );
      navigate("/profile", {
        state: { message: "Profile updated successfully." },
      });
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="update-container">
        <section className="update-card">
          <h1>Update profile</h1>
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="profile-name">Name</label>
              <input
                id="profile-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="profile-email">Email</label>
              <input
                id="profile-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="profile-password">New password</label>
              <input
                id="profile-password"
                type="password"
                autoComplete="new-password"
                placeholder="Leave blank to keep your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <small>
                When changing it, use at least 8 characters, including upper and
                lower case, a number and a special character.
              </small>
            </div>
            {error && (
              <p className="profile-form-error" role="alert">
                {error}
              </p>
            )}
            <div className="button-group">
              <button
                type="button"
                className="back-btn"
                onClick={() => navigate("/profile")}
              >
                Back
              </button>
              <button type="submit" className="save-btn" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        </section>
      </main>
    </>
  );
};

export default UpdateProfile;
