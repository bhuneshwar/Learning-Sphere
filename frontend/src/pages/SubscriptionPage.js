import React, { useState, useEffect } from 'react';
import { Elements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import Header from '../components/Header';
import Footer from '../components/Footer';
import paymentService from '../services/paymentService';
import { useToast } from '../components/Toast/ToastContainer';
import './SubscriptionPage.css';

const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder');

const PLANS = [
  {
    id: 'monthly',
    name: 'Monthly',
    price: 19.99,
    period: '/month',
    features: [
      'Unlimited course access',
      'AI Learning Assistant',
      'Downloadable resources',
      'Certificate of completion',
      'Priority support'
    ],
    badge: null
  },
  {
    id: 'yearly',
    name: 'Yearly',
    price: 149.99,
    period: '/year',
    pricePerMonth: '12.50',
    features: [
      'Everything in Monthly',
      'Save 37% vs monthly',
      'Exclusive yearly content',
      'Advanced analytics',
      '1-on-1 mentorship sessions'
    ],
    badge: 'Best Value'
  }
];

const CARD_ELEMENT_OPTIONS = {
  style: {
    base: {
      color: '#1f2937',
      fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
      fontSmoothing: 'antialiased',
      fontSize: '16px',
      '::placeholder': { color: '#9ca3af' }
    },
    invalid: { color: '#ef4444', iconColor: '#ef4444' }
  }
};

const SubscribeForm = ({ selectedPlan, subscription, onSuccess }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);
  const { showToast } = useToast();

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setProcessing(true);
    setError(null);

    try {
      const { data } = await paymentService.createSubscription(selectedPlan);

      if (!data.clientSecret) {
        showToast('Subscription updated successfully!', 'success');
        onSuccess(data.subscription);
        return;
      }

      const result = await stripe.confirmCardPayment(data.clientSecret, {
        payment_method: {
          card: elements.getElement(CardElement),
          billing_details: {}
        }
      });

      if (result.error) {
        setError(result.error.message);
      } else {
        showToast('Subscription activated successfully!', 'success');
        onSuccess(data.subscription);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create subscription. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  if (subscription?.status === 'active' || subscription?.status === 'trialing') {
    return (
      <div className="subscription-active-info">
        <i className="fas fa-check-circle subscription-active-icon"></i>
        <h3>You have an active subscription</h3>
        <p>Plan: <strong>{subscription.plan}</strong></p>
        <p>
          Renews on:{' '}
          <strong>
            {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
          </strong>
        </p>
      </div>
    );
  }

  return (
    <form className="subscription-payment-form" onSubmit={handleSubscribe}>
      <div className="subscription-card-section">
        <label className="subscription-card-label">Card Details</label>
        <div className="subscription-card-element">
          <CardElement options={CARD_ELEMENT_OPTIONS} />
        </div>
      </div>

      {error && (
        <div className="subscription-error">
          <i className="fas fa-exclamation-circle"></i>
          {error}
        </div>
      )}

      <button
        type="submit"
        className="subscription-submit-btn"
        disabled={!stripe || processing}
      >
        {processing ? (
          <>
            <span className="subscription-spinner"></span>
            Processing...
          </>
        ) : (
          <>
            <i className="fas fa-lock"></i>
            Subscribe Now
          </>
        )}
      </button>
    </form>
  );
};

const SubscriptionPage = () => {
  const [selectedPlan, setSelectedPlan] = useState('yearly');
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelConfirm, setCancelConfirm] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    const fetchSubscription = async () => {
      try {
        const { data } = await paymentService.getSubscriptionStatus();
        if (data.hasSubscription) {
          setSubscription(data.subscription);
        }
      } catch (err) {
        console.error('Error fetching subscription:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSubscription();
  }, []);

  const handleCancelSubscription = async () => {
    setCanceling(true);
    try {
      await paymentService.cancelSubscription();
      showToast('Subscription will be canceled at period end.', 'info');
      const { data } = await paymentService.getSubscriptionStatus();
      setSubscription(data.subscription);
      setCancelConfirm(false);
    } catch (err) {
      showToast('Failed to cancel subscription.', 'error');
    } finally {
      setCanceling(false);
    }
  };

  const handleSuccess = (updatedSubscription) => {
    setSubscription(updatedSubscription);
  };

  if (loading) {
    return (
      <div className="subscription-page">
        <Header />
        <div className="subscription-loading">
          <div className="subscription-loading-spinner"></div>
          <p>Loading subscription info...</p>
        </div>
        <Footer />
      </div>
    );
  }

  const isActive = subscription?.status === 'active' || subscription?.status === 'trialing';

  return (
    <div className="subscription-page">
      <Header />

      <section className="subscription-hero">
        <div className="subscription-hero-content">
          <h1>Unlock Unlimited Learning</h1>
          <p>Get access to all courses, AI assistant, and premium features with a subscription.</p>
        </div>
      </section>

      <div className="subscription-container">
        {isActive ? (
          <div className="subscription-management">
            <div className="subscription-status-card">
              <div className="subscription-status-header">
                <i className="fas fa-crown subscription-status-icon"></i>
                <h2>Active Subscription</h2>
              </div>
              <div className="subscription-status-details">
                <div className="subscription-detail-item">
                  <span className="subscription-detail-label">Plan</span>
                  <span className="subscription-detail-value capitalize">
                    {subscription.plan}
                  </span>
                </div>
                <div className="subscription-detail-item">
                  <span className="subscription-detail-label">Status</span>
                  <span className="subscription-detail-value subscription-status-badge active">
                    {subscription.status}
                  </span>
                </div>
                <div className="subscription-detail-item">
                  <span className="subscription-detail-label">Amount</span>
                  <span className="subscription-detail-value">
                    ${subscription.amount}/{subscription.plan === 'monthly' ? 'mo' : 'yr'}
                  </span>
                </div>
                <div className="subscription-detail-item">
                  <span className="subscription-detail-label">
                    {subscription.cancelAtPeriodEnd ? 'Cancels on' : 'Renews on'}
                  </span>
                  <span className="subscription-detail-value">
                    {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {subscription.cancelAtPeriodEnd ? (
                <div className="subscription-cancel-notice">
                  <i className="fas fa-info-circle"></i>
                  Your subscription will not renew after the current period.
                </div>
              ) : (
                <>
                  {!cancelConfirm ? (
                    <button
                      className="subscription-cancel-btn"
                      onClick={() => setCancelConfirm(true)}
                    >
                      Cancel Subscription
                    </button>
                  ) : (
                    <div className="subscription-cancel-confirm">
                      <p>Are you sure? You will keep access until the period ends.</p>
                      <div className="subscription-cancel-confirm-actions">
                        <button
                          className="subscription-cancel-confirm-no"
                          onClick={() => setCancelConfirm(false)}
                        >
                          Keep Subscription
                        </button>
                        <button
                          className="subscription-cancel-confirm-yes"
                          onClick={handleCancelSubscription}
                          disabled={canceling}
                        >
                          {canceling ? 'Canceling...' : 'Yes, Cancel'}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="subscription-plans-section">
            <h2 className="subscription-plans-title">Choose Your Plan</h2>

            <div className="subscription-plans-grid">
              {PLANS.map((plan) => (
                <div
                  key={plan.id}
                  className={`subscription-plan-card ${selectedPlan === plan.id ? 'selected' : ''}`}
                  onClick={() => setSelectedPlan(plan.id)}
                >
                  {plan.badge && (
                    <div className="subscription-plan-badge">{plan.badge}</div>
                  )}
                  <div className="subscription-plan-header">
                    <h3 className="subscription-plan-name">{plan.name}</h3>
                    <div className="subscription-plan-price">
                      <span className="subscription-plan-amount">${plan.price}</span>
                      <span className="subscription-plan-period">{plan.period}</span>
                    </div>
                    {plan.pricePerMonth && (
                      <p className="subscription-plan-monthly">
                        Just ${plan.pricePerMonth}/month
                      </p>
                    )}
                  </div>
                  <ul className="subscription-plan-features">
                    {plan.features.map((feature, i) => (
                      <li key={i} className="subscription-plan-feature">
                        <i className="fas fa-check"></i>
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <div className="subscription-plan-select">
                    <div className={`subscription-plan-radio ${selectedPlan === plan.id ? 'active' : ''}`}>
                      {selectedPlan === plan.id && <i className="fas fa-check"></i>}
                    </div>
                    <span>Select {plan.name}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="subscription-checkout-section">
              <h3 className="subscription-checkout-title">
                Complete Subscription - {PLANS.find(p => p.id === selectedPlan)?.name}
              </h3>
              <Elements stripe={stripePromise}>
                <SubscribeForm
                  selectedPlan={selectedPlan}
                  subscription={subscription}
                  onSuccess={handleSuccess}
                />
              </Elements>
            </div>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
};

export default SubscriptionPage;
