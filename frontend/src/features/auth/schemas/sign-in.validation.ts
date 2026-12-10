export function validateSignInFields(identifier: string, password: string) {
  const emailError = !identifier
    ? "Enter the email you use at work."
    : identifier.includes("@")
      ? undefined
      : "Enter an email address, including the @.";
  const passwordError = password ? undefined : "Enter your password.";
  return { emailError, passwordError };
}
