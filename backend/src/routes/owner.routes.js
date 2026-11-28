import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { gererReservations, mesBiens, suivrePaiements } from '../services/Locateur.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.use(authenticate, requireRole('owner'));

router.get('/properties', asyncHandler(async (req, res) => {
  res.json(await mesBiens(req.user.id));
}));

router.get('/reservations', asyncHandler(async (req, res) => {
  res.json(await gererReservations(req.user.id));
}));

router.get('/payments', asyncHandler(async (req, res) => {
  res.json(await suivrePaiements(req.user.id));
}));

export default router;
