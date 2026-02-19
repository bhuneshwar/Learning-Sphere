import React, { useState } from 'react';
import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import paymentService from '../../services/paymentService';
import './CheckoutForm.css';

const CARD_ELEMENT_OPTIONS = {
  style: {
    base: {
      color: '#1f2937',
      fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
      fontSmoothing: 'antialiased',
      fontSize: '16px',
      '::placeholder': { color: '#9ca3af' }
    },
    invalid: {
      color: '#ef4444',
      iconColor: '#ef4444'
    }
  }
};

const CheckoutForm = ({ courseId, amount, courseTitle, onSuccess, onCancel }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setProcessing(true);
    setError(null);

    try {
      const { data } = await paymentService.createPaymentIntent(courseId);
      const clientSecret = data.clientSecret;

      const result = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: elements.getElement(CardElement),
          billing_details: {}
        }
      });

      if (result.error) {
        setError(result.error.message);
        setProcessing(false);
        return;
      }

      if (result.paymentIntent.status === 'succeeded') {
        await paymentService.confirmPayment(result.paymentIntent.id);
        onSuccess(result.paymentIntent);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Payment failed. Please try again.');
      setProcessing(false);
    }
  };

  return (
    <form className="checkout-form" onSubmit={handleSubmit}>
      <div className="checkout-course-info">
        <h3 className="checkout-course-title">{courseTitle}</h3>
        <div className="checkout-amount">
          <span className="checkout-amount-label">Total</span>
          <span className="checkout-amount-value">${amount}</span>
        </div>
      </div>

      <div className="checkout-card-section">
        <label className="checkout-label">Card Details</label>
        <div className="checkout-card-element">
          <CardElement options={CARD_ELEMENT_OPTIONS} />
        </div>
      </div>

      {error && (
        <div className="checkout-error">
          <i className="fas fa-exclamation-circle"></i>
          {error}
        </div>
      )}

      <div className="checkout-actions">
        <button
          type="button"
          className="checkout-cancel-btn"
          onClick={onCancel}
          disabled={processing}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="checkout-submit-btn"
          disabled={!stripe || processing}
        >
          {processing ? (
            <>
              <span className="checkout-spinner"></span>
              Processing...
            </>
          ) : (
            <>
              <i className="fas fa-lock"></i>
              Pay ${amount}
            </>
          )}
        </button>
      </div>

      <p className="checkout-secure-note">
        <i className="fas fa-shield-alt"></i>
        Secured by Stripe. Your payment info is encrypted.
      </p>
    </form>
  );
};

export default CheckoutForm;
