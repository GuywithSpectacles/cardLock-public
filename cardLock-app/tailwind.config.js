/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        inter: ["Inter", "sans-serif"],
      },
      colors: {
        primary: {
          50: "#0051BA08",
          500: "#00529E",
          600: "#004080",
        },
        secondary: "#CCDCEC",
      },

      backgroundImage: {
        "login-gradient":
          "linear-gradient(115.18deg, #DDE5F0 3.46%, #DDE1E5 97.65%)",
      },
      boxShadow: {
        card: "0px 0px 20px 0px #00000033",
      },
      textColor: {
        muted: "#000000B2",
      },
    },
  },
  plugins: [],
};
