# VoteRoom frontend

React app (Create React App). See the [main README](../README.md) for setup and deployment.

```bash
npm install
npm start        # http://localhost:3000; /api is proxied to http://localhost:8000
npm run build    # production build in build/
```

The app calls `/api` on its own domain. Set `REACT_APP_API_URL` (see `.env.example`) only if the API is hosted somewhere else.
