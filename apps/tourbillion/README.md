<div align="center">
  <img src="./git-banner.jpeg" alt="Tourbillion Banner" width="800" />
</div>

## Tourbillion

Tourbillion is a standalone browser screensaver app inside the JeffersonWM app family.

Active animation mode:
- Starfield (Stars)

Legacy mode modules (`matrix`, `mystify`, `pipes`, `toasters`, `trains`) remain in `src/modes/` for potential future use.

## Local development

1. Install dependencies:
   `npm install`
2. Start the dev server:
   `npm run dev`
3. Open:
   `http://localhost:3060/tourbillion/`

## Build

Create a static production build with:

`npm run build`

The build output lands in `dist/` and is intended to be deployed at:

`https://jeffersonwm.com/tourbillion/`
