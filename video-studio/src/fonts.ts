import { loadFont as loadBeVietnamPro } from "@remotion/google-fonts/BeVietnamPro";
import { loadFont as loadPlayfairDisplay } from "@remotion/google-fonts/PlayfairDisplay";

const beVietnamPro = loadBeVietnamPro("normal", {
  weights: ["400", "500", "600", "700"],
  subsets: ["vietnamese", "latin"],
});

const playfairDisplay = loadPlayfairDisplay("normal", {
  weights: ["400", "600", "700"],
  subsets: ["vietnamese", "latin"],
});

export const FONT_SANS = beVietnamPro.fontFamily;
export const FONT_SERIF = playfairDisplay.fontFamily;
