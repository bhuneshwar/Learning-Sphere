const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Payment = require('../models/paymentModel');
const Subscription = require('../models/subscriptionModel');
const Course = require('../models/courseModel');
const User = require('../models/userModel');

const PLATFORM_FEE_PERCENT = 0.30;

const SUBSCRIPTION_PLANS = {
  monthly: {
    priceId: process.env.STRIPE_MONTHLY_PRICE_ID,
    amount: 1999,
    currency: 'usd',
    interval: 'month'
  },
  yearly: {
    priceId: process.env.STRIPE_YEARLY_PRICE_ID,
    amount: 14999,
    currency: 'usd',
    interval: 'year'
  }
};

const createPaymentIntent = async (req, res) => {
  try {
    const { courseId } = req.body;
    const userId = req.user.id;

    const course = await Course.findById(courseId).populate('instructor', 'firstName lastName email');
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (!course.isPublished) {
      return res.status(400).json({ message: 'Course is not available for purchase' });
    }

    if (course.price <= 0) {
      return res.status(400).json({ message: 'This course is free. No payment required.' });
    }

    const alreadyEnrolled = course.learners.some(l => l.toString() === userId);
    if (alreadyEnrolled) {
      return res.status(400).json({ message: 'You are already enrolled in this course' });
    }

    const amountInCents = Math.round(course.price * 100);
    const platformFeeInCents = Math.round(amountInCents * PLATFORM_FEE_PERCENT);

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency: 'usd',
      metadata: {
        courseId: courseId.toString(),
        userId: userId.toString(),
        instructorId: course.instructor._id.toString(),
        courseTitle: course.title
      }
    });

    const payment = new Payment({
      user: userId,
      course: courseId,
      instructor: course.instructor._id,
      amount: course.price,
      currency: 'usd',
      status: 'pending',
      stripePaymentIntentId: paymentIntent.id,
      platformFee: platformFeeInCents / 100,
      instructorRevenue: (amountInCents - platformFeeInCents) / 100
    });
    await payment.save();

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: course.price,
      course: {
        id: course._id,
        title: course.title,
        instructor: `${course.instructor.firstName} ${course.instructor.lastName}`
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error creating payment intent', error: error.message });
  }
};

const confirmPayment = async (req, res) => {
  try {
    const { paymentIntentId } = req.body;
    const userId = req.user.id;

    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (paymentIntent.status !== 'succeeded') {
      return res.status(400).json({ message: 'Payment has not been completed' });
    }

    const payment = await Payment.findOne({ stripePaymentIntentId: paymentIntentId });
    if (!payment) {
      return res.status(404).json({ message: 'Payment record not found' });
    }

    if (payment.user.toString() !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    if (payment.status === 'succeeded') {
      return res.json({ message: 'Payment already confirmed', payment });
    }

    payment.status = 'succeeded';
    if (paymentIntent.latest_charge) {
      payment.stripeChargeId = paymentIntent.latest_charge;
    }
    await payment.save();

    const courseId = paymentIntent.metadata.courseId;
    const course = await Course.findById(courseId);
    if (course && !course.learners.includes(userId)) {
      course.learners.push(userId);
      await course.save();

      const user = await User.findById(userId);
      if (user) {
        const alreadyEnrolled = user.enrolledCourses.some(
          e => e.course.toString() === courseId
        );
        if (!alreadyEnrolled) {
          user.enrolledCourses.push({
            course: courseId,
            enrollmentDate: new Date(),
            progress: 0,
            completed: false
          });
          await user.save();
        }
      }
    }

    res.json({ message: 'Payment confirmed successfully', payment });
  } catch (error) {
    res.status(500).json({ message: 'Error confirming payment', error: error.message });
  }
};

const getPaymentHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10 } = req.query;

    const payments = await Payment.find({ user: userId })
      .populate('course', 'title coverImage price')
      .populate('instructor', 'firstName lastName')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Payment.countDocuments({ user: userId });

    res.json({
      payments,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching payment history', error: error.message });
  }
};

const getInstructorRevenue = async (req, res) => {
  try {
    const instructorId = req.user.id;

    const payments = await Payment.find({
      instructor: instructorId,
      status: 'succeeded'
    })
      .populate('course', 'title price')
      .populate('user', 'firstName lastName email')
      .sort({ createdAt: -1 });

    const totalRevenue = payments.reduce((sum, p) => sum + p.instructorRevenue, 0);
    const totalSales = payments.length;

    const revenueByMonth = payments.reduce((acc, payment) => {
      const monthKey = new Date(payment.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short'
      });
      if (!acc[monthKey]) {
        acc[monthKey] = { revenue: 0, sales: 0 };
      }
      acc[monthKey].revenue += payment.instructorRevenue;
      acc[monthKey].sales += 1;
      return acc;
    }, {});

    const revenueByCourse = payments.reduce((acc, payment) => {
      const courseId = payment.course._id.toString();
      if (!acc[courseId]) {
        acc[courseId] = {
          course: payment.course,
          revenue: 0,
          sales: 0
        };
      }
      acc[courseId].revenue += payment.instructorRevenue;
      acc[courseId].sales += 1;
      return acc;
    }, {});

    res.json({
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalSales,
      platformFeePercent: PLATFORM_FEE_PERCENT * 100,
      revenueByMonth,
      revenueByCourse: Object.values(revenueByCourse),
      recentPayments: payments.slice(0, 10)
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching instructor revenue', error: error.message });
  }
};

const createOrUpdateSubscription = async (req, res) => {
  try {
    const { plan } = req.body;
    const userId = req.user.id;

    if (!SUBSCRIPTION_PLANS[plan]) {
      return res.status(400).json({ message: 'Invalid subscription plan' });
    }

    const planConfig = SUBSCRIPTION_PLANS[plan];

    if (!planConfig.priceId) {
      return res.status(500).json({ message: 'Subscription plan not configured' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    let subscription = await Subscription.findOne({ user: userId });
    let customerId;

    if (subscription) {
      customerId = subscription.stripeCustomerId;
    } else {
      const customer = await stripe.customers.create({
        email: user.email,
        name: `${user.firstName} ${user.lastName}`,
        metadata: { userId: userId.toString() }
      });
      customerId = customer.id;
    }

    if (subscription && subscription.stripeSubscriptionId && subscription.status === 'active') {
      const stripeSubscription = await stripe.subscriptions.retrieve(subscription.stripeSubscriptionId);
      const updatedStripeSubscription = await stripe.subscriptions.update(
        subscription.stripeSubscriptionId,
        {
          items: [{ id: stripeSubscription.items.data[0].id, price: planConfig.priceId }],
          proration_behavior: 'always_invoice'
        }
      );

      subscription.plan = plan;
      subscription.status = updatedStripeSubscription.status;
      subscription.currentPeriodStart = new Date(updatedStripeSubscription.current_period_start * 1000);
      subscription.currentPeriodEnd = new Date(updatedStripeSubscription.current_period_end * 1000);
      subscription.amount = planConfig.amount / 100;
      await subscription.save();

      return res.json({ message: 'Subscription updated', subscription });
    }

    const stripeSubscription = await stripe.subscriptions.create({
      customer: customerId,
      items: [{ price: planConfig.priceId }],
      payment_behavior: 'default_incomplete',
      payment_settings: { save_default_payment_method: 'on_subscription' },
      expand: ['latest_invoice.payment_intent']
    });

    if (subscription) {
      subscription.stripeCustomerId = customerId;
      subscription.stripeSubscriptionId = stripeSubscription.id;
      subscription.plan = plan;
      subscription.status = stripeSubscription.status;
      subscription.currentPeriodStart = new Date(stripeSubscription.current_period_start * 1000);
      subscription.currentPeriodEnd = new Date(stripeSubscription.current_period_end * 1000);
      subscription.amount = planConfig.amount / 100;
      await subscription.save();
    } else {
      subscription = new Subscription({
        user: userId,
        stripeCustomerId: customerId,
        stripeSubscriptionId: stripeSubscription.id,
        plan,
        status: stripeSubscription.status,
        currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
        currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
        amount: planConfig.amount / 100,
        currency: 'usd'
      });
      await subscription.save();
    }

    const clientSecret =
      stripeSubscription.latest_invoice?.payment_intent?.client_secret;

    res.json({
      clientSecret,
      subscriptionId: stripeSubscription.id,
      subscription
    });
  } catch (error) {
    res.status(500).json({ message: 'Error creating subscription', error: error.message });
  }
};

const getSubscriptionStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const subscription = await Subscription.findOne({ user: userId });

    if (!subscription) {
      return res.json({ hasSubscription: false, subscription: null });
    }

    if (subscription.stripeSubscriptionId) {
      try {
        const stripeSubscription = await stripe.subscriptions.retrieve(
          subscription.stripeSubscriptionId
        );
        subscription.status = stripeSubscription.status;
        subscription.currentPeriodEnd = new Date(stripeSubscription.current_period_end * 1000);
        subscription.cancelAtPeriodEnd = stripeSubscription.cancel_at_period_end;
        await subscription.save();
      } catch (stripeErr) {
        console.error('Error syncing subscription from Stripe:', stripeErr.message);
      }
    }

    res.json({
      hasSubscription: subscription.status === 'active' || subscription.status === 'trialing',
      subscription
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching subscription status', error: error.message });
  }
};

const cancelSubscription = async (req, res) => {
  try {
    const userId = req.user.id;
    const subscription = await Subscription.findOne({ user: userId });

    if (!subscription || !subscription.stripeSubscriptionId) {
      return res.status(404).json({ message: 'No active subscription found' });
    }

    const canceled = await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
      cancel_at_period_end: true
    });

    subscription.cancelAtPeriodEnd = true;
    subscription.canceledAt = new Date();
    await subscription.save();

    res.json({
      message: 'Subscription will be canceled at period end',
      subscription,
      cancelAt: new Date(canceled.cancel_at * 1000)
    });
  } catch (error) {
    res.status(500).json({ message: 'Error canceling subscription', error: error.message });
  }
};

const handleWebhook = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).json({ message: `Webhook error: ${err.message}` });
  }

  try {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object;
        await Payment.findOneAndUpdate(
          { stripePaymentIntentId: paymentIntent.id },
          { status: 'succeeded', stripeChargeId: paymentIntent.latest_charge },
          { new: true }
        );
        break;
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object;
        await Payment.findOneAndUpdate(
          { stripePaymentIntentId: paymentIntent.id },
          { status: 'failed' }
        );
        break;
      }

      case 'customer.subscription.updated': {
        const sub = event.data.object;
        await Subscription.findOneAndUpdate(
          { stripeSubscriptionId: sub.id },
          {
            status: sub.status,
            currentPeriodStart: new Date(sub.current_period_start * 1000),
            currentPeriodEnd: new Date(sub.current_period_end * 1000),
            cancelAtPeriodEnd: sub.cancel_at_period_end
          }
        );
        break;
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object;
        await Subscription.findOneAndUpdate(
          { stripeSubscriptionId: sub.id },
          { status: 'canceled', canceledAt: new Date() }
        );
        break;
      }

      case 'charge.refunded': {
        const charge = event.data.object;
        await Payment.findOneAndUpdate(
          { stripeChargeId: charge.id },
          { status: 'refunded', refundedAt: new Date() }
        );
        break;
      }

      default:
        break;
    }

    res.json({ received: true });
  } catch (error) {
    res.status(500).json({ message: 'Webhook handler error', error: error.message });
  }
};

const getAdminPaymentStats = async (req, res) => {
  try {
    const totalRevenue = await Payment.aggregate([
      { $match: { status: 'succeeded' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    const totalPlatformFees = await Payment.aggregate([
      { $match: { status: 'succeeded' } },
      { $group: { _id: null, total: { $sum: '$platformFee' } } }
    ]);

    const activeSubscriptions = await Subscription.countDocuments({ status: 'active' });
    const totalTransactions = await Payment.countDocuments({ status: 'succeeded' });

    const monthlyRevenue = await Payment.aggregate([
      { $match: { status: 'succeeded' } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          revenue: { $sum: '$amount' },
          transactions: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 12 }
    ]);

    const recentPayments = await Payment.find({ status: 'succeeded' })
      .populate('user', 'firstName lastName email')
      .populate('course', 'title')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      totalRevenue: totalRevenue[0]?.total || 0,
      totalPlatformFees: totalPlatformFees[0]?.total || 0,
      activeSubscriptions,
      totalTransactions,
      monthlyRevenue,
      recentPayments
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching admin payment stats', error: error.message });
  }
};

const refundPayment = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const payment = await Payment.findById(paymentId);

    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    if (payment.status !== 'succeeded') {
      return res.status(400).json({ message: 'Only succeeded payments can be refunded' });
    }

    const refund = await stripe.refunds.create({
      payment_intent: payment.stripePaymentIntentId
    });

    payment.status = 'refunded';
    payment.refundId = refund.id;
    payment.refundedAt = new Date();
    await payment.save();

    const course = await Course.findById(payment.course);
    if (course) {
      course.learners = course.learners.filter(l => l.toString() !== payment.user.toString());
      await course.save();
    }

    const user = await User.findById(payment.user);
    if (user) {
      user.enrolledCourses = user.enrolledCourses.filter(
        e => e.course.toString() !== payment.course.toString()
      );
      await user.save();
    }

    res.json({ message: 'Payment refunded successfully', payment, refund });
  } catch (error) {
    res.status(500).json({ message: 'Error processing refund', error: error.message });
  }
};

module.exports = {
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
};
