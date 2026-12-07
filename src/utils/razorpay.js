const RAZORPAY_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

export function loadRazorpayCheckoutScript() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_SRC}"]`);
  if (existing) {
    return new Promise((resolve) => {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
    });
  }

  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function launchRazorpayCheckout({
  orderData,
  prefill = {},
  description = 'Seatbae Plan Recharge',
  onSuccess,
  onFailure,
  onDismiss
}) {
  if (typeof window === 'undefined' || !window.Razorpay) {
    onFailure?.({ description: 'Razorpay Checkout SDK is not loaded.' });
    return null;
  }

  const options = {
    key: orderData.key_id,
    amount: orderData.amount,
    currency: orderData.currency || 'INR',
    name: 'Seatbae',
    description,
    image: `${window.location.origin}/seatbae-logo.svg`,
    order_id: orderData.order_id,
    prefill: {
      name: prefill.name || '',
      email: prefill.email || ''
    },
    notes: {
      theatre_id: String(orderData.theatre_id || ''),
      theatre_name: orderData.theatre_name || ''
    },
    theme: {
      color: '#E50914'
    },
    handler: (response) => {
      onSuccess?.(response);
    },
    modal: {
      ondismiss: () => {
        onDismiss?.();
      }
    }
  };

  const rzp = new window.Razorpay(options);
  rzp.on('payment.failed', (resp) => {
    onFailure?.(resp?.error || { description: 'Payment failed' });
  });
  rzp.open();
  return rzp;
}
