import { Router } from 'express';
import { appointmentsController } from './appointments.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import { createAppointmentSchema, updateAppointmentStatusSchema, getAvailableSlotsSchema } from './appointments.schema';

const router = Router();

// Public
router.get('/slots', validate(getAvailableSlotsSchema), appointmentsController.getAvailableSlots.bind(appointmentsController));

// Customer protected
router.post('/',  authenticate, authorize('CUSTOMER'), validate(createAppointmentSchema), appointmentsController.createAppointment.bind(appointmentsController));
router.get('/my', authenticate, authorize('CUSTOMER'), appointmentsController.getMyAppointments.bind(appointmentsController));
router.patch('/:appointmentId/cancel', authenticate, authorize('CUSTOMER'), appointmentsController.cancelMyAppointment.bind(appointmentsController));

// Owner/Staff protected — salon-scoped
router.get('/salon/:salonId',  authenticate, authorize('SALON_OWNER', 'STAFF', 'SUPER_ADMIN'), appointmentsController.getSalonAppointments.bind(appointmentsController));
router.patch('/salon/:salonId/:appointmentId/status', authenticate, authorize('SALON_OWNER', 'STAFF'), validate(updateAppointmentStatusSchema), appointmentsController.updateStatus.bind(appointmentsController));

export default router;
