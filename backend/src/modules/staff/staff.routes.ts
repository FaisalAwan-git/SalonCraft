import { Router } from 'express';
import { staffController } from './staff.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import { addStaffSchema, updateStaffSchema, setScheduleSchema } from './staff.schema';

const router = Router({ mergeParams: true });

// Staff self-service
router.get('/me/dashboard', authenticate, authorize('STAFF'), staffController.getMyDashboard.bind(staffController));

// Public — view staff for a salon
router.get('/', staffController.getSalonStaff.bind(staffController));
router.get('/:staffId', staffController.getStaffById.bind(staffController));

// Owner protected
router.post('/',  authenticate, authorize('SALON_OWNER'), validate(addStaffSchema), staffController.addStaff.bind(staffController));
router.patch('/:staffId', authenticate, authorize('SALON_OWNER'), validate(updateStaffSchema), staffController.updateStaff.bind(staffController));
router.delete('/:staffId', authenticate, authorize('SALON_OWNER'), staffController.removeStaff.bind(staffController));
router.put('/:staffId/schedule', authenticate, authorize('SALON_OWNER'), validate(setScheduleSchema), staffController.setSchedule.bind(staffController));
router.put('/:staffId/services', authenticate, authorize('SALON_OWNER'), staffController.assignServices.bind(staffController));

export default router;
