const db = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { validateRegistration, validateProfile } = require("../validation");

const isProduction = process.env.NODE_ENV === "production";
const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
};
const invalidCredentials = "Invalid email or password";

const register = async (req, res) => {
  const validationError = validateRegistration(req.body);
  if (validationError) {
    return res.status(400).json({ success: false, message: validationError });
  }

  const { name, email, password } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    await db.query(
      "INSERT INTO users (name, email, password) VALUES ($1, $2, $3)",
      [name.trim(), email.trim().toLowerCase(), hashedPassword],
    );
    return res.status(201).json({
      success: true,
      message: "User registered successfully",
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Email already exists",
      });
    }
    console.error("Registration failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to register user",
    });
  }
};

const login = async (req, res) => {
  const email =
    typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
  const password =
    typeof req.body?.password === "string" ? req.body.password : "";
  if (!email || !password) {
    return res
      .status(401)
      .json({ success: false, message: invalidCredentials });
  }

  try {
    const { rows } = await db.query("SELECT * FROM users WHERE email = $1", [
      email,
    ]);
    const user = rows[0];
    const passwordMatches = user
      ? await bcrypt.compare(password, user.password)
      : false;
    if (!passwordMatches) {
      return res
        .status(401)
        .json({ success: false, message: invalidCredentials });
    }

    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "1d" },
    );
    res.cookie("token", token, {
      ...cookieOptions,
      maxAge: 24 * 60 * 60 * 1000,
    });
    return res.status(200).json({
      success: true,
      message: "Login Successful",
      user: { id: user.id, name: user.name, email: user.email, role: user.role || "customer" },
    });
  } catch (error) {
    console.error("Login failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to sign in right now",
    });
  }
};

const logout = (req, res) => {
  res.clearCookie("token", cookieOptions);
  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

const getProfile = async (req, res) => {
  try {
    const { rows } = await db.query(
      "SELECT id, name, email, role FROM users WHERE id = $1",
      [req.user.id],
    );
    if (!rows.length) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
    return res.status(200).json(rows[0]);
  } catch (error) {
    console.error("Profile lookup failed:", error.message);
    return res.status(500).json({ success: false, message: "Database Error" });
  }
};

const updateProfile = async (req, res) => {
  const validationError = validateProfile(req.body);
  if (validationError) {
    return res.status(400).json({ success: false, message: validationError });
  }

  const { name, email, password } = req.body;
  try {
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      await db.query(
        "UPDATE users SET name = $1, email = $2, password = $3 WHERE id = $4",
        [name.trim(), email.trim().toLowerCase(), hashedPassword, req.user.id],
      );
    } else {
      await db.query("UPDATE users SET name = $1, email = $2 WHERE id = $3", [
        name.trim(),
        email.trim().toLowerCase(),
        req.user.id,
      ]);
    }
    return res.status(200).json({
      success: true,
      message: "Profile Updated Successfully",
    });
  } catch (error) {
    console.error("Profile update failed:", error.message);
    return res.status(error.code === "23505" ? 409 : 500).json({
      success: false,
      message:
        error.code === "23505" ? "Email already exists" : "Database Error",
    });
  }
};

module.exports = { register, login, logout, getProfile, updateProfile };
