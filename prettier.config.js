/** @type {import('prettier').Options} */
module.exports = {
  singleQuote: true,
  semi: false,
  trailingComma: 'all',
  tabWidth: 2,
  plugins: ['prettier-plugin-tailwindcss'],
  // Tailwind v4: the theme (custom utilities, type roles) lives in CSS.
  tailwindStylesheet: './app/globals.css',
}
