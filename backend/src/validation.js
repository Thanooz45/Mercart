const emailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).+$/;
const maxBigInt = 9223372036854775807n;

function validateIdentity(name, email) {
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    !name.trim() ||
    !email.trim()
  ) {
    return "Name and email are required";
  }
  if (name.trim().length < 3) return "Name must be at least 3 characters long";
  if (name.trim().length > 255 || email.trim().length > 255)
    return "Name or email is too long";
  if (!emailPattern.test(email.trim())) return "Invalid email format";
  return null;
}

function validatePassword(password) {
  if (typeof password !== "string" || password.length < 8) {
    return "Password must be at least 8 characters long";
  }
  if (Buffer.byteLength(password, "utf8") > 72)
    return "Password must be 72 bytes or fewer";
  if (!passwordPattern.test(password)) {
    return "Password must contain uppercase, lowercase, number and special character";
  }
  return null;
}

function validateRegistration(body = {}) {
  const identityError = validateIdentity(body.name, body.email);
  if (identityError) return identityError;
  return validatePassword(body.password);
}

function validateProfile(body = {}) {
  const identityError = validateIdentity(body.name, body.email);
  if (identityError) return identityError;
  if (
    body.password !== undefined &&
    body.password !== null &&
    body.password !== ""
  ) {
    return validatePassword(body.password);
  }
  return null;
}

function isPositiveIntegerId(value) {
  if (typeof value === "number")
    return Number.isSafeInteger(value) && value > 0;
  if (typeof value !== "string" || !/^\d{1,19}$/.test(value)) return false;
  try {
    const parsed = BigInt(value);
    return parsed > 0n && parsed <= maxBigInt;
  } catch {
    return false;
  }
}

function isValidQuantity(value) {
  return Number.isSafeInteger(value) && value >= 1 && value <= 99;
}

module.exports = {
  validateIdentity,
  validatePassword,
  validateRegistration,
  validateProfile,
  isPositiveIntegerId,
  isValidQuantity,
};
