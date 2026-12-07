import type { FontFace, Theme } from "../../engine/types";

// Кольори й шрифти ті самі, що в магазині (app/styles/tokens.css).
export const THEME: Theme = {
  colors: {
    page: "#121212",
    card: "#1f1f22",
    chip: "#303033",
    line: "#2c2c2c",
    ink: "#f5f5f5",
    muted: "#9c9c9c",
    accent: "#f5a623",
    onAccent: "#121212",
  },
  fonts: { head: "Unbounded", text: "Onest" },
};

// Діапазони ті самі, що в @fontsource-variable: без них другий файл родини перекрив би перший.
const LATIN =
  "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const CYRILLIC = "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116";

export const FONTS: FontFace[] = [
  {
    family: "Unbounded",
    file: "unbounded-latin-wght-normal.woff2",
    weight: "200 900",
    unicodeRange: LATIN,
  },
  {
    family: "Unbounded",
    file: "unbounded-cyrillic-wght-normal.woff2",
    weight: "200 900",
    unicodeRange: CYRILLIC,
  },
  {
    family: "Onest",
    file: "onest-latin-wght-normal.woff2",
    weight: "100 900",
    unicodeRange: LATIN,
  },
  {
    family: "Onest",
    file: "onest-cyrillic-wght-normal.woff2",
    weight: "100 900",
    unicodeRange: CYRILLIC,
  },
];
