import { OAuth2Client } from "google-auth-library";


const client = new OAuth2Client();

export type GoogleAccount = {
  googleId: string; // never changes, unlike the email
  email: string;
  firstName: string;
  lastName: string;
};

/** Checks a login token with Google. null if it isn't real, or isn't for our app. */
export const readGoogleToken = async (
  idToken: unknown,
): Promise<GoogleAccount | null> => {
  const audience = process.env.GOOGLE_CLIENT_ID;
  if (!audience) throw new Error("GOOGLE_CLIENT_ID is not configured");
  if (typeof idToken !== "string" || !idToken) return null;

  try {
    const ticket = await client.verifyIdToken({ idToken, audience });
    const data = ticket.getPayload();
    if (!data?.sub || !data.email || !data.email_verified) return null;

    return {
      googleId: data.sub,
      email: data.email.trim().toLowerCase(),
      firstName: data.given_name?.trim() ?? "",
      lastName: data.family_name?.trim() ?? "",
    };
  } catch (error) {
    console.warn(
      "Google token refused:",
      error instanceof Error ? error.message : error,
    );
    return null;
  }
};