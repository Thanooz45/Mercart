const db = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const isProduction = process.env.NODE_ENV === "production";
const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
};

const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ success: false, message: "All fields are required" });
    if (name.trim().length < 3) return res.status(400).json({ success: false, message: "Name must be at least 3 characters long" });
    if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email)) return res.status(400).json({ success: false, message: "Invalid email format" });
    if (password.length < 8) return res.status(400).json({ success: false, message: "Password must be at least 8 characters long" });
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).+$/.test(password)) return res.status(400).json({ success: false, message: "Password must contain uppercase, lowercase, number and special character" });

    const hashedPassword = await bcrypt.hash(password, 10);
    await db.query("INSERT INTO users (name, email, password) VALUES ($1, $2, $3)", [name.trim(), email.toLowerCase(), hashedPassword]);
    return res.status(201).json({ success: true, message: "User registered successfully" });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ success: false, message: "Email already exists" });
    console.error(error);
    return res.status(500).json({ success: false, message: "Unable to register user" });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: "Email and Password are required" });
    const { rows } = await db.query("SELECT * FROM users WHERE email = $1", [email.toLowerCase()]);
    const user = rows[0];
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    if (!(await bcrypt.compare(password, user.password))) return res.status(401).json({ success: false, message: "Invalid Password" });
    const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "1d" });
    res.cookie("token", token, { ...cookieOptions, maxAge: 24 * 60 * 60 * 1000 });
    return res.status(200).json({ success: true, message: "Login Successful", user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

const logout = (req, res) => {
  res.clearCookie("token", cookieOptions);
  return res.status(200).json({ success: true, message: "Logged out successfully" });
};

const getProfile = async (req, res) => {
  try {
    const { rows } = await db.query("SELECT id, name, email FROM users WHERE id = $1", [req.user.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: "User not found" });
    return res.status(200).json(rows[0]);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Database Error" });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email) return res.status(400).json({ success: false, message: "Name and Email are required" });
    if (password && password.trim()) {
      const hashedPassword = await bcrypt.hash(password, 10);
      await db.query("UPDATE users SET name=$1, email=$2, password=$3 WHERE id=$4", [name.trim(), email.toLowerCase(), hashedPassword, req.user.id]);
    } else {
      await db.query("UPDATE users SET name=$1, email=$2 WHERE id=$3", [name.trim(), email.toLowerCase(), req.user.id]);
    }
    return res.status(200).json({ success: true, message: "Profile Updated Successfully" });
  } catch (error) {
    console.error(error);
    return res.status(error.code === "23505" ? 409 : 500).json({ success: false, message: error.code === "23505" ? "Email already exists" : "Database Error" });
  }
};

module.exports = { register, login, logout, getProfile, updateProfile };
