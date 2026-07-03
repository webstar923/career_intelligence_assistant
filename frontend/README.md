# React frontend

This is a React.js single-page application built with Vite.

## Commands

```bash
npm ci
npm run dev      # starts Vite on http://localhost:5173
npm run build    # outputs a production build to dist/
npm run preview  # serves the production build locally
```

During local development, `vite.config.js` proxies `/api` and `/health` to FastAPI on port `8000`. In Docker, Nginx serves the built React files and forwards `/api` to the backend container.

## Component ownership

- `App.jsx`: page-level state and application workflow.
- `api/client.js`: browser-to-API calls in one place.
- `components/DocumentPicker.jsx`: accessible file upload and drag-and-drop input.
- `components/FitCard.jsx`: role comparison card.
- `components/RoleDetails.jsx`: selected role summary.
- `components/QuestionAssistant.jsx`: prompt suggestions, Q&A form, and citations.
