import api from './apiConfig';

const paymentService = {
  createPaymentIntent: (courseId) =>
    api.post('/payments/create-payment-intent', { courseId }),

  confirmPayment: (paymentIntentId) =>
    api.post('/payments/confirm', { paymentIntentId }),

  getPaymentHistory: (page = 1, limit = 10) =>
    api.get('/payments/history', { params: { page, limit } }),

  getSubscriptionStatus: () =>
    api.get('/payments/subscription'),

  createSubscription: (plan) =>
    api.post('/payments/subscription', { plan }),

  cancelSubscription: () =>
    api.delete('/payments/subscription'),

  getInstructorRevenue: () =>
    api.get('/payments/instructor/revenue'),

  getAdminPaymentStats: () =>
    api.get('/payments/admin/stats'),

  refundPayment: (paymentId) =>
    api.post(`/payments/admin/refund/${paymentId}`)
};

export default paymentService;
