import { HttpError } from '../utils/http.js';

export const notFoundHandler = (req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} does not exist.` });
};

// Express recognizes error handlers by their four-argument signature.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON.' });
  }

  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, ...(err.code && { code: err.code }) });
  }

  // Unexpected errors (database, network, bugs) are logged but never leaked to the client.
  console.error(`[${req.method} ${req.originalUrl}]`, err);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
};
