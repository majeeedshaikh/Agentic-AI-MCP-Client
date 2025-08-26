/** @type {import('tailwindcss').Config} */
export default {
  content: ['./app/**/*.{js,ts,jsx,tsx}','./components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        giki: {
          // Professional color scheme based on GIKI logo
          'dark-blue': 'hsl(220 50% 20%)',      // Deep blue from logo
          'blue': 'hsl(220 60% 40%)',           // Main blue accent
          'light-blue': 'hsl(220 70% 60%)',     // Lighter blue
          'dark-gray': 'hsl(220 15% 25%)',      // Dark gray
          'gray': 'hsl(220 15% 35%)',           // Medium gray
          'light-gray': 'hsl(220 15% 45%)',     // Light gray
          'black': 'hsl(0 0% 0%)',              // Pure black
          'white': 'hsl(0 0% 100%)',            // Pure white
          'accent': 'hsl(220 80% 50%)',         // Bright blue accent
        }
      }
    }
  },
  plugins: []
}
