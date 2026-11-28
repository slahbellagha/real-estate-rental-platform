import { Router } from 'express';
import { authenticate, readBearerToken } from '../middleware/auth.js';
import * as Auth from '../services/Auth.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.post('/register', asyncHandler(async (req, res) => {
  const user = await Auth.register(req.body);
  res.status(201).json({ user, message: 'Account created. You can now sign in.' });
}));

router.post('/login', asyncHandler(async (req, res) => {
  res.json(await Auth.login(req.body));
}));

router.post('/refresh', asyncHandler(async (req, res) => {
  res.json({ session: await Auth.refreshSession(req.body) });
}));

router.post('/logout', asyncHandler(async (req, res) => {
  // Best effort: the client discards its session whether or not revocation succeeds.
  await Auth.logout(readBearerToken(req)).catch(() => {});
  res.status(204).end();
}));

router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

export default router;
