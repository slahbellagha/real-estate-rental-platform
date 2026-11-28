import { Router } from 'express';
import adminRoutes from './admin.routes.js';
import authRoutes from './auth.routes.js';
import ownerRoutes from './owner.routes.js';
import propertyRoutes from './properties.routes.js';
import reservationRoutes from './reservations.routes.js';

const router = Router();

router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/properties', propertyRoutes);
router.use('/reservations', reservationRoutes);
router.use('/owner', ownerRoutes);
router.use('/admin', adminRoutes);

export default router;
