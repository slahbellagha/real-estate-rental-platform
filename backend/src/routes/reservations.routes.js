import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { listAllReservations } from '../services/Admin.js';
import { annulerReservation, mesReservations, reserver } from '../services/Client.js';
import { gererReservations, repondreReservation } from '../services/Locateur.js';
import { HttpError, asyncHandler } from '../utils/http.js';

const router = Router();

router.use(authenticate);

// Each role sees its own slice: clients their bookings, owners bookings on their listings, admins all.
router.get('/', asyncHandler(async (req, res) => {
  const { id, role } = req.user;
  if (role === 'admin') return res.json(await listAllReservations());
  if (role === 'owner') return res.json(await gererReservations(id));
  res.json(await mesReservations(id));
}));

router.post('/', requireRole('client'), asyncHandler(async (req, res) => {
  res.status(201).json(await reserver(req.user.id, req.body));
}));

// Clients may only cancel their own booking; owners and admins confirm, cancel and record payments.
router.patch('/:id', asyncHandler(async (req, res) => {
  if (req.user.role === 'client') {
    if (req.body?.status !== 'cancelled') {
      throw new HttpError(400, 'Clients can only cancel a reservation.');
    }
    return res.json(await annulerReservation(req.user.id, req.params.id));
  }
  res.json(await repondreReservation(req.user, req.params.id, req.body));
}));

export default router;
