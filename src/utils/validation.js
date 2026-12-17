// Validation utility for user data
// Never trust frontend validation - always validate on backend!

export const EMAIL_REGEX = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

const getNonTextErrors = (data, fields) =>
  fields
    .filter((field) => data[field] != null && typeof data[field] !== "string")
    .map((field) => `${field} must be text`);

export const validateSignupData = (data = {}) => {
  const errors = getNonTextErrors(data, [
    "firstName",
    "lastName",
    "email",
    "password",
    "gender",
    "location",
    "about",
  ]);
  if (errors.length > 0) {
    return { isValid: false, errors };
  }

  // Check if all required fields exist
  if (!data.firstName || !data.firstName.trim()) {
    errors.push("First name is required");
  }

  if (!data.lastName || !data.lastName.trim()) {
    errors.push("Last name is required");
  }

  if (!data.email || !data.email.trim()) {
    errors.push("Email is required");
  }

  if (!data.password) {
    errors.push("Password is required");
  }

  // Validate firstName
  if (data.firstName) {
    if (data.firstName.trim().length < 2) {
      errors.push("First name must be at least 2 characters");
    }
    if (data.firstName.length > 50) {
      errors.push("First name cannot exceed 50 characters");
    }
  }

  // Validate lastName
  if (data.lastName) {
    if (data.lastName.trim().length < 2) {
      errors.push("Last name must be at least 2 characters");
    }
    if (data.lastName.length > 50) {
      errors.push("Last name cannot exceed 50 characters");
    }
  }

  // Validate email format
  if (data.email) {
    if (!EMAIL_REGEX.test(data.email)) {
      errors.push("Please provide a valid email address");
    }
  }

  // Validate password strength
  if (data.password) {
    if (data.password.length < 6) {
      errors.push("Password must be at least 6 characters");
    }
  }

  // Validate age (optional but if provided, should be valid)
  if (data.age !== undefined && data.age !== null) {
    const age = Number(data.age);
    if (isNaN(age)) {
      errors.push("Age must be a valid number");
    }
    if (age < 18) {
      errors.push("Age must be at least 18 years old");
    }
    if (age > 100) {
      errors.push("Age cannot exceed 100");
    }
  }

  // Validate gender (optional but if provided, should be valid)
  if (data.gender) {
    const validGenders = ["male", "female", "other"];
    if (!validGenders.includes(data.gender.toLowerCase())) {
      errors.push("Gender must be male, female, or other");
    }
  }

  // Validate skills (optional but if provided, should be array)
  if (data.skills) {
    if (!Array.isArray(data.skills)) {
      errors.push("Skills must be an array");
    } else if (data.skills.length > 10) {
      errors.push("Cannot add more than 10 skills");
    }
  }

  // Validate location (optional)
  if (data.location && data.location.length > 100) {
    errors.push("Location cannot exceed 100 characters");
  }

  // Validate about (optional)
  if (data.about && data.about.length > 500) {
    errors.push("About cannot exceed 500 characters");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const validateLoginData = (data = {}) => {
  const errors = getNonTextErrors(data, ["email", "password"]);
  if (errors.length > 0) {
    return { isValid: false, errors };
  }

  if (!data.email || !data.email.trim()) {
    errors.push("Email is required");
  }

  if (!data.password) {
    errors.push("Password is required");
  }

  // Validate email format
  if (data.email) {
    if (!EMAIL_REGEX.test(data.email)) {
      errors.push("Please provide a valid email address");
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

const EDITABLE_PROFILE_FIELDS = [
  "firstName",
  "lastName",
  "profileImage",
  "about",
  "gender",
  "age",
  "location",
  "skills",
];

export const validateProfileUpdateData = (data) => {
  const fields = Object.keys(data ?? {});

  if (fields.length === 0) {
    return { isValid: false, errors: ["No fields provided to update"] };
  }

  const errors = fields
    .filter((field) => !EDITABLE_PROFILE_FIELDS.includes(field))
    .map((field) => `${field} cannot be updated`);

  return {
    isValid: errors.length === 0,
    errors,
  };
};
