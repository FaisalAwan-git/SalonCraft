import { Router } from 'express';
import { servicesController } from './services.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import { createServiceSchema, updateServiceSchema } from './services.schema';

const router = Router({ mergeParams: true }); // mergeParams gives access to :salonId

// Public
router.get('/',          servicesController.getSalonServices.bind(servicesController));
router.get('/grouped',   servicesController.getServicesByCategory.bind(servicesController));
router.get('/:serviceId', servicesController.getServiceById.bind(servicesController));

// Owner protected
router.post('/',             authenticate, authorize('SALON_OWNER'), validate(createServiceSchema), servicesController.createService.bind(servicesController));
router.patch('/:serviceId',  authenticate, authorize('SALON_OWNER'), validate(updateServiceSchema), servicesController.updateService.bind(servicesController));
router.delete('/:serviceId', authenticate, authorize('SALON_OWNER'), servicesController.deleteService.bind(servicesController));

export default router;
