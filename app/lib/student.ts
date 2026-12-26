import "server-only";
import { createRemoteJWKSet, errors, jwtVerify } from "jose";
import { isCollegeEmail } from "./college";

// Google's public keys for Firebase login tokens. Fetched when first needed, then cached.
const keys = createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));

/** The verified college email a login token belongs to, or null if the token isn't good enough. */
export async function getStudentEmail(token: unknown) {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error("NEXT_PUBLIC_FIREBASE_PROJECT_ID is not set. See .env.example.");
  if (typeof token !== "string") return null;
  try {
    const { payload } = await jwtVerify(token, keys, {
      algorithms: ["RS256"],
      audience: projectId,
      issuer: `https://securetoken.google.com/${projectId}`,
      requiredClaims: ["exp", "sub"],
    });
    const { email, email_verified: verified } = payload;
    return verified === true && typeof email === "string" && isCollegeEmail(email) ? email.toLowerCase() : null;
  } catch (error) {
    // Failing to reach Google is an outage, not a bad login, so it must not look like one.
    if (error instanceof errors.JWKSTimeout || !(error instanceof errors.JOSEError) || error.code === "ERR_JOSE_GENERIC") throw error;
    return null;
  }
}
