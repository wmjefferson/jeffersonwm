# Tylion

- This is a standalone general-file product, independent of Perihelion and Aphelion.
- Read docs/ARCHITECTURE.md and ROADMAP.md before expanding behavior.
- Root package.json is the version source. Use the existing version/buildlog commands.
- Keep UI in frontend/, API/storage/access logic in backend/, tooling in scripts/.
- Never expose B2 keys, rclone config, signed URLs, local source paths, or private file names in logs or frontend build output.
- Private collections must fail closed until authentication and authorization are implemented and tested.
- Do not change bucket privacy, upload, delete, or move stored objects as a side effect of browsing or tests.
- Preview only allowlisted media formats. HTML, SVG, executables, and unknown content are downloads.
- Local source media is never a deployment artifact. Do not commit data/, release/, .env, or credentials.
- Run npm run check for API or feature changes. Publishing is a separate action; packaging does not deploy.
- Add concise changelog entries and record material decisions. Do not invent dates or claim scaffold features are production-ready.
