import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import * as Admin from '../services/Admin.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.use(authenticate, requireRole('admin'));

router.get('/stats', asyncHandler(async (req, res) => {
  res.json(await Admin.getStats());
}));

router.get('/users', asyncHandler(async (req, res) => {
  res.json(await Admin.listUsers());
}));

router.delete('/users/:id', asyncHandler(async (req, res) => {
  await Admin.deleteUser(req.user.id, req.params.id);
  res.status(204).end();
}));

router.get('/properties', asyncHandler(async (req, res) => {
  res.json(await Admin.listProperties(req.query.status));
}));

router.patch('/properties/:id/status', asyncHandler(async (req, res) => {
  res.json(await Admin.setPropertyStatus(req.params.id, req.body?.status));
}));

router.get('/reservations', asyncHandler(async (req, res) => {
  res.json(await Admin.listAllReservations());
}));

router.get('/payments', asyncHandler(async (req, res) => {
  res.json(await Admin.consulterPaiements());
}));

export default router;
