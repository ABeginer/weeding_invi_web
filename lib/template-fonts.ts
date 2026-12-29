import {
  Alex_Brush,
  Be_Vietnam_Pro,
  Charm,
  Chonburi,
  Cormorant_Garamond,
  Courier_Prime,
  Dancing_Script,
  EB_Garamond,
  Fraunces,
  Great_Vibes,
  IBM_Plex_Mono,
  Lora,
  Mali,
  Montserrat,
  Newsreader,
  Nunito,
  Patrick_Hand,
  Pinyon_Script,
  Playfair_Display,
  Viaoda_Libre,
} from "next/font/google";

const chonburi = Chonburi({
  subsets: ["latin", "vietnamese"],
  weight: ["400"],
  variable: "--font-chonburi",
  display: "swap",
  preload: false,
});

const cormorantGaramond = Cormorant_Garamond({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
  preload: false,
});

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  variable: "--font-be-vietnam",
  display: "swap",
  preload: false,
});

const lora = Lora({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-lora",
  display: "swap",
  preload: false,
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
  preload: false,
});

const ebGaramond = EB_Garamond({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-eb-garamond",
  display: "swap",
  preload: false,
});

const viaodaLibre = Viaoda_Libre({
  subsets: ["latin", "vietnamese"],
  weight: ["400"],
  variable: "--font-viaoda",
  display: "swap",
  preload: false,
});

const dancingScript = Dancing_Script({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  variable: "--font-dancing-script",
  display: "swap",
  preload: false,
});

const greatVibes = Great_Vibes({
  subsets: ["latin", "vietnamese"],
  weight: ["400"],
  variable: "--font-great-vibes",
  display: "swap",
  preload: false,
});

const pinyonScript = Pinyon_Script({
  subsets: ["latin", "vietnamese"],
  weight: ["400"],
  variable: "--font-pinyon-script",
  display: "swap",
  preload: false,
});

const alexBrush = Alex_Brush({
  subsets: ["latin", "vietnamese"],
  weight: ["400"],
  variable: "--font-alex-brush",
  display: "swap",
  preload: false,
});

const montserrat = Montserrat({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-montserrat",
  display: "swap",
  preload: false,
});

const fraunces = Fraunces({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
  preload: false,
});

const nunito = Nunito({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-nunito",
  display: "swap",
  preload: false,
});

const charm = Charm({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "700"],
  variable: "--font-charm",
  display: "swap",
  preload: false,
});

const patrickHand = Patrick_Hand({
  subsets: ["latin", "vietnamese"],
  weight: ["400"],
  variable: "--font-patrick-hand",
  display: "swap",
  preload: false,
});

const courierPrime = Courier_Prime({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
  variable: "--font-courier-prime",
  display: "swap",
  preload: false,
});

const newsreader = Newsreader({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
  preload: false,
});

const mali = Mali({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500"],
  variable: "--font-mali",
  display: "swap",
  preload: false,
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-mono",
  display: "swap",
  preload: false,
});

export const TEMPLATE_FONT_VARIABLES = [
  chonburi.variable,
  cormorantGaramond.variable,
  beVietnamPro.variable,
  lora.variable,
  playfairDisplay.variable,
  ebGaramond.variable,
  viaodaLibre.variable,
  dancingScript.variable,
  greatVibes.variable,
  pinyonScript.variable,
  alexBrush.variable,
  montserrat.variable,
  fraunces.variable,
  charm.variable,
  patrickHand.variable,
  courierPrime.variable,
  newsreader.variable,
  nunito.variable,
  mali.variable,
  ibmPlexMono.variable,
].join(" ");
