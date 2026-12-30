import { Router } from 'express';
import { salonsController } from './salons.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import { createSalonSchema, updateSalonSchema } from './salons.schema';

const router = Router();

// Public routes
router.get('/',          salonsController.getPublicSalons.bind(salonsController));
router.get('/:slug',     salonsController.getSalonBySlug.bind(salonsController));

// Owner-protected routes
router.post('/', authenticate, authorize('SALON_OWNER'), validate(createSalonSchema), salonsController.createSalon.bind(salonsController));
router.get('/owner/my-salons', authenticate, authorize('SALON_OWNER'), salonsController.getOwnerSalons.bind(salonsController));
router.get('/:salonId/manage', authenticate, authorize('SALON_OWNER', 'SUPER_ADMIN'), salonsController.getSalonById.bind(salonsController));
router.patch('/:salonId', authenticate, authorize('SALON_OWNER', 'SUPER_ADMIN'), validate(updateSalonSchema), salonsController.updateSalon.bind(salonsController));

export default router;
