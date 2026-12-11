import { reverifyUserNin } from "../api/user";
import { getNinVerificationFeedback } from "../utils/ninVerificationFeedback";

export async function getSavedNinReverificationFeedback(config = {}) {
  try {
    const response = await reverifyUserNin(config);
    return getNinVerificationFeedback(response, { reverify: true });
  } catch (error) {
    return getNinVerificationFeedback(error, { reverify: true });
  }
}
