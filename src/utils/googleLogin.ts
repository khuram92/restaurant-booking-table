import {
  GoogleOneTapSignIn,
  isCancelledResponse,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from "react-native-nitro-google-signin";

/** Opens Google's account list. Returns a token for our server, or null if closed. */
export const getGoogleToken = async (): Promise<string | null> => {
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;
  if (!webClientId) throw new Error("Google login isn't set up in this app.");

  try {
    GoogleOneTapSignIn.configure({ webClientId });
    await GoogleOneTapSignIn.checkPlayServices();
    // Forget the last account, so people can always choose another one
    await GoogleOneTapSignIn.signOut().catch(() => {});

    const response = await GoogleOneTapSignIn.presentExplicitSignIn();
    if (isCancelledResponse(response)) return null;
    if (isSuccessResponse(response) && response.data.idToken) {
      return response.data.idToken;
    }
  } catch (error) {
    console.log("Google login error:", error);
    if (isErrorWithCode(error)) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) return null;
      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new Error("Please update Google Play Services on your phone.");
      }
    }
  }
  throw new Error("Google login didn't work. Please try again.");
};

// What the "finish your account" screen needs, kept in memory only
export type NewGoogleUser = {
  idToken: string;
  email: string;
  firstName: string;
  lastName: string;
};
let newUser: NewGoogleUser | null = null;
export const setNewGoogleUser = (user: NewGoogleUser | null) => {
  newUser = user;
};
export const getNewGoogleUser = () => newUser;