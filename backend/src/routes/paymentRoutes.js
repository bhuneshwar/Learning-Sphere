const express = require('express');
const {
  createPaymentIntent,
  confirmPayment,
  getPaymentHistory,
  getInstructorRevenue,
  createOrUpdateSubscription,
  getSubscriptionStatus,
  cancelSubscription,
  handleWebhook,
  getAdminPaymentStats,
  refundPayment
} = require('../controllers/paymentController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

const router = express.Router();

router.post(
  '/webhook',
  express.raw({ type: 'application/json' }),
  handleWebhook
);

router.post('/create-payment-intent', authMiddleware, createPaymentIntent);
router.post('/confirm', authMiddleware, confirmPayment);
router.get('/history', authMiddleware, getPaymentHistory);

router.get('/subscription', authMiddleware, getSubscriptionStatus);
router.post('/subscription', authMiddleware, createOrUpdateSubscription);
router.delete('/subscription', authMiddleware, cancelSubscription);

router.get(
  '/instructor/revenue',
  authMiddleware,
  roleMiddleware('Instructor'),
  getInstructorRevenue
);

router.get(
  '/admin/stats',
  authMiddleware,
  roleMiddleware('Admin'),
  getAdminPaymentStats
);
router.post(
  '/admin/refund/:paymentId',
  authMiddleware,
  roleMiddleware('Admin'),
  refundPayment
);

module.exports = router;
