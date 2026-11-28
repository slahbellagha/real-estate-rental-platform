import { Router } from 'express';
import { authenticate, optionalAuthenticate, requireRole } from '../middleware/auth.js';
import { consulterBien } from '../services/BienImmobilier.js';
import { rechercherBien } from '../services/Client.js';
import { modifierBien, publierBien, supprimerBien } from '../services/Locateur.js';
import { asyncHandler } from '../utils/http.js';
import { assertUuid } from '../utils/validation.js';

const router = Router();

router.get('/', asyncHandler(async (req, res) => {
  res.json(await rechercherBien(req.query));
}));

router.get('/:id', optionalAuthenticate, asyncHandler(async (req, res) => {
  res.json(await consulterBien(assertUuid(req.params.id, 'Property'), req.user));
}));

router.post('/', authenticate, requireRole('owner', 'admin'), asyncHandler(async (req, res) => {
  res.status(201).json(await publierBien(req.user.id, req.body));
}));

const updateProperty = asyncHandler(async (req, res) => {
  res.json(await modifierBien(req.user, req.params.id, req.body));
});

// PATCH is the canonical partial update; PUT is kept for existing API clients.
router.patch('/:id', authenticate, requireRole('owner', 'admin'), updateProperty);
router.put('/:id', authenticate, requireRole('owner', 'admin'), updateProperty);

router.delete('/:id', authenticate, requireRole('owner', 'admin'), asyncHandler(async (req, res) => {
  await supprimerBien(req.user, req.params.id);
  res.status(204).end();
}));

export default router;
