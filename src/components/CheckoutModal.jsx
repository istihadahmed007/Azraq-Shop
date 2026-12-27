import React, { useState, useEffect, useRef } from 'react';
import {
  X, CheckCircle2, ShieldCheck, ArrowRight, Banknote,
  ExternalLink, RefreshCw, AlertCircle, Clock, ChevronDown, ChevronUp,
  Copy, Check, Lock, ShoppingBag, Info, CreditCard, Sparkles,
  Truck, MapPin, Minus, Plus, Tag, Trash2
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useShop } from '../context/ShopContext';
import ProductImage from './common/ProductImage';
import AzraqLogo, { AzraqBrandSymbol } from './AzraqLogo';
import {
  PaymentChannelMark,
  BkashLogo,
  NagadLogo,
  RocketLogo,
  CardNetworksLogo,
  PaymentTrustStrip
} from './common/PaymentBrandLogos';
import {
  createCheckoutSession,
  verifyPaymentStatus,
  cancelCheckout,
  isTrustedPaymentUrl,
  formatBdtAmount,
  isStoreMaintenanceError
} from '../services/paymentService';

const PAYMENT_CHANNELS = [
  {
    id: 'bKash',
    label: 'bKash',
    labelBn: 'বিকাশ',
    badgeBg: 'bg-[#E2136E]',
    activeBorder: 'border-[#E2136E] bg-[#FDF2F8] ring-2 ring-[#E2136E]/15',
    checkBg: 'bg-[#E2136E]',
    hint: 'MFS Wallet'
  },
  {
    id: 'Nagad',
    label: 'Nagad',
    labelBn: 'নগদ',
    badgeBg: 'bg-[#F15A29]',
    activeBorder: 'border-[#F15A29] bg-[#FFF5F2] ring-2 ring-[#F15A29]/15',
    checkBg: 'bg-[#F15A29]',
    hint: 'MFS Wallet'
  },
  {
    id: 'Rocket',
    label: 'Rocket',
    labelBn: 'রকেট',
    badgeBg: 'bg-[#8C3494]',
    activeBorder: 'border-[#8C3494] bg-[#FAF5FF] ring-2 ring-[#8C3494]/15',
    checkBg: 'bg-[#8C3494]',
    hint: 'DBBL Mobile'
  },
  {
    id: 'Upay',
    label: 'Upay',
    labelBn: 'উপায়',
    badgeBg: 'bg-[#00529B]',
    activeBorder: 'border-[#00529B] bg-[#F0F7FF] ring-2 ring-[#00529B]/15',
    checkBg: 'bg-[#00529B]',
    hint: 'UCB Wallet'
  },
  {
    id: 'Card',
    label: 'Visa / MC',
    labelBn: 'কার্ড',
    badgeBg: 'bg-[#111114]',
    activeBorder: 'border-[#111114] bg-[#F8FAFC] ring-2 ring-[#111114]/10',
    checkBg: 'bg-[#111114]',
    hint: 'Bank Card'
  }
];

export default function CheckoutModal() {
  const {
    cart,
    updateCartQty,
    removeFromCart,
    cartSubtotal,
    isFreeDelivery,
    deliveryArea,
    setDeliveryArea,
    deliveryFee,
    appliedPromo,
    applyPromoCode,
    removePromoCode,
    cartTotal,
    isCheckoutOpen,
    setIsCheckoutOpen,
    recordConfirmedOrder,
    setIsTrackingOpen,
    showToast,
    t
  } = useShop();

  // Refs for accessible focus routing on validation failure
  const nameInputRef = useRef(null);
  const phoneInputRef = useRef(null);
  const addressInputRef = useRef(null);

  // Form inputs (Pre-fills from authenticated customer or saved checkout profile)
  const [fullName, setFullName] = useState(() => {
    try {
      const user = JSON.parse(localStorage.getItem('azraq_customer_user') || 'null');
      if (user?.name) return user.name;
      return localStorage.getItem('azraq_customer_name') || '';
    } catch (e) { return ''; }
  });
  const [email, setEmail] = useState(() => {
    try {
      const user = JSON.parse(localStorage.getItem('azraq_customer_user') || 'null');
      if (user?.email) return user.email;
      return localStorage.getItem('azraq_customer_email') || '';
    } catch (e) { return ''; }
  });
  const [phone, setPhone] = useState(() => {
    try {
      const user = JSON.parse(localStorage.getItem('azraq_customer_user') || 'null');
      if (user?.phone) return user.phone;
      return localStorage.getItem('azraq_customer_phone') || '';
    } catch (e) { return ''; }
  });
  const [address, setAddress] = useState(() => {
    try { return localStorage.getItem('azraq_customer_address') || ''; } catch (e) { return ''; }
  });
  const [city, setCity] = useState('Dhaka');
  const [thana, setThana] = useState('');
  const [notes, setNotes] = useState('');

  // Payment method: 'PAYMENTLY' | 'COD' and direct channel selection
  const [paymentMethod, setPaymentMethod] = useState('PAYMENTLY');
  const [preferredChannel, setPreferredChannel] = useState('bKash');
  const [showMobileSummary, setShowMobileSummary] = useState(false);
  const [promoInput, setPromoInput] = useState('');

  // Checkout flow state: 'form' | 'handoff' | 'verifying' | 'paid_success' | 'pending_verification' | 'failed'
  const [checkoutStep, setCheckoutStep] = useState('form');
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [paymentSession, setPaymentSession] = useState(null);
  const [verifiedTransaction, setVerifiedTransaction] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [pendingNotice, setPendingNotice] = useState('');
  const [manualTrxId, setManualTrxId] = useState('');
  const [isCopiedId, setIsCopiedId] = useState(false);
  const [isCopiedAmount, setIsCopiedAmount] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  const selectedChannelMeta = PAYMENT_CHANNELS.find(c => c.id === preferredChannel) || PAYMENT_CHANNELS[0];

  // Dismiss modal on Escape key (only when not actively submitting/verifying)
  useEffect(() => {
    if (!isCheckoutOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting && checkoutStep !== 'verifying') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCheckoutOpen, isSubmitting, checkoutStep]);

  // Auto-verify when redirected back from Paymently (?payment_status=verifying&checkout_id=...&invoice_id=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const paymentStatus = params.get('payment_status');
      const checkoutId = params.get('checkout_id') || sessionStorage.getItem('azraq_active_checkout_id');
      const invoiceId = params.get('invoice_id') || sessionStorage.getItem('azraq_active_invoice_id');

      if (paymentStatus && (checkoutId || invoiceId)) {
        setIsCheckoutOpen(true);

        if (paymentStatus === 'cancelled') {
          setErrorCode('CANCELLED');
          setErrorMessage(t(
            "You cancelled the payment on Paymently. Your cart items and details are safely preserved.",
            "পেমেন্ট বাতিল করা হয়েছে। আপনার কার্টের পণ্য ও তথ্য সংরক্ষিত আছে।"
          ));
          setCheckoutStep('failed');
          window.history.replaceState({}, '', window.location.pathname);
        } else if (paymentStatus === 'verifying') {
          setCheckoutStep('verifying');
          verifyPaymentStatus({ invoiceId, checkoutId }).then(res => {
            if (res.verified === true && res.status === 'PAID' && res.order) {
              recordConfirmedOrder(res.order);
              setConfirmedOrder(res.order);
              setVerifiedTransaction(res.transaction);
              setCheckoutStep('paid_success');
              try {
                sessionStorage.removeItem('azraq_active_checkout_id');
                sessionStorage.removeItem('azraq_active_invoice_id');
                confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
              } catch (e) { }
              showToast(t("Payment verified successfully via Paymently!", "পেমেন্ট সফলভাবে ভেরিফাই হয়েছে!"), 'success');
            } else if (res.status === 'PENDING' || res.status === 'AWAITING_PAYMENT') {
              setPendingNotice(t(
                "Payment has not yet cleared on Paymently. If you completed payment in your mobile wallet, please wait 30 seconds and click Check Again, or enter your TrxID below.",
                "পেমেন্টলি থেকে পেমেন্ট এখনো ক্লিয়ার হয়নি। অনুগ্রহ করে অপেক্ষা করে পুনরায় চেক করুন বা নিচে TrxID দিন।"
              ));
              setPaymentSession({
                checkout_id: checkoutId || invoiceId,
                invoice_id: res.gateway_invoice_id || invoiceId || checkoutId,
                amount: res.total_payable || cartTotal,
                preferred_channel: sessionStorage.getItem('azraq_active_channel') || preferredChannel,
                payment_url: 'https://azraq.paymently.io/paymentlink/default/BDT',
                is_fallback_link: false
              });
              setCheckoutStep('handoff');
            } else {
              setErrorMessage(res.error || res.message || t("Payment could not be verified by the provider.", "পেমেন্ট ভেরিফাই করা যায়নি।"));
              setCheckoutStep('failed');
            }
            window.history.replaceState({}, '', window.location.pathname);
          }).catch(err => {
            setErrorMessage(err.message || t("Could not reach verification service. Please try clicking 'Check Payment Status' again.", "ভেরিফিকেশন সার্ভিসের সাথে যোগাযোগ করা যায়নি।"));
            setCheckoutStep('failed');
          });
        }
      }
    } catch (e) { }
  }, []);

  if (!isCheckoutOpen) return null;

  const handleClose = () => {
    setIsCheckoutOpen(false);
    setConfirmedOrder(null);
    setPaymentSession(null);
    setManualTrxId('');
    setCheckoutStep('form');
    setErrorMessage('');
    setErrorCode('');
    setPendingNotice('');
    setShowCancelConfirm(false);
  };

  const handleCopyId = () => {
    const idToCopy = paymentSession?.invoice_id || paymentSession?.checkout_id || '';
    if (!idToCopy) return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(idToCopy);
    }
    setIsCopiedId(true);
    showToast(t("Reference ID copied!", "রেফারেন্স আইডি কপি হয়েছে!"), 'success');
    setTimeout(() => setIsCopiedId(false), 2000);
  };

  const handleCopyAmount = () => {
    const amt = String(Math.round(Number(paymentSession?.amount || cartTotal)));
    if (navigator.clipboard) {
      navigator.clipboard.writeText(amt);
    }
    setIsCopiedAmount(true);
    showToast(t(`Amount ৳${amt} copied!`, `৳${amt} কপি করা হয়েছে!`), 'success');
    setTimeout(() => setIsCopiedAmount(false), 2000);
  };

  const handleApplyCheckoutPromo = () => {
    if (promoInput.trim() && applyPromoCode) {
      const ok = applyPromoCode(promoInput);
      if (ok) setPromoInput('');
    }
  };

  // Validate single field on blur (non-intrusive contextual validation)
  const validateField = (field) => {
    setFormErrors(prev => {
      const next = { ...prev };
      if (field === 'fullName') {
        if (!fullName.trim()) next.fullName = t("Full name is required", "পূর্ণ নাম আবশ্যক");
        else delete next.fullName;
      }
      if (field === 'phone') {
        const clean = phone.replace(/[^0-9]/g, '');
        if (!clean || clean.length < 11) next.phone = t("Enter an 11-digit BD number (01XXXXXXXXX)", "১১ ডিজিটের মোবাইল নম্বর দিন");
        else delete next.phone;
      }
      if (field === 'address') {
        if (!address.trim() || address.trim().length < 5) next.address = t("Complete delivery address required (min 5 chars)", "সম্পূর্ণ ঠিকানা দিন (কমপক্ষে ৫ অক্ষর)");
        else delete next.address;
      }
      return next;
    });
  };

  // Full form validation with automatic focus routing to the first invalid control
  const validateForm = () => {
    const errors = {};
    if (!fullName.trim()) {
      errors.fullName = t("Full name is required", "পূর্ণ নাম আবশ্যক");
    }
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    if (!cleanPhone || cleanPhone.length < 11) {
      errors.phone = t("Enter an 11-digit BD number (01XXXXXXXXX)", "১১ ডিজিটের মোবাইল নম্বর দিন");
    }
    if (!address.trim() || address.trim().length < 5) {
      errors.address = t("Complete delivery address required (min 5 chars)", "সম্পূর্ণ ঠিকানা দিন (কমপক্ষে ৫ অক্ষর)");
    }
    setFormErrors(errors);

    if (errors.fullName) nameInputRef.current?.focus();
    else if (errors.phone) phoneInputRef.current?.focus();
    else if (errors.address) addressInputRef.current?.focus();

    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setPendingNotice('');

    if (!validateForm()) {
      showToast(t("Please complete Name, 11-digit Phone, and Address", "অনুগ্রহ করে নাম, ১১ ডিজিটের মোবাইল নম্বর ও ঠিকানা দিন"), 'error');
      return;
    }

    if (cart.length === 0) {
      showToast(t("Your shopping bag is empty", "আপনার শপিং ব্যাগ খালি"), 'error');
      return;
    }

    setIsSubmitting(true);

    try {
      localStorage.setItem('azraq_customer_name', fullName.trim());
      localStorage.setItem('azraq_customer_phone', phone.trim());
      localStorage.setItem('azraq_customer_email', email.trim());
      localStorage.setItem('azraq_customer_address', address.trim());
    } catch (e) { }

    const customerData = {
      name: fullName.trim(),
      phone: phone.trim(),
      email: email && email.trim() ? email.trim() : null,
      address: address.trim(),
      city: city.trim() || 'Dhaka',
      thana: thana.trim() || null,
      notes: notes.trim() || ''
    };

    try {
      // 1. Cash on Delivery (COD) path
      if (paymentMethod === 'COD') {
        const res = await createCheckoutSession({
          customer: customerData,
          items: cart,
          deliveryArea,
          promoCode: appliedPromo?.code || null,
          paymentMethod: 'COD',
          notes: notes.trim()
        });

        setIsSubmitting(false);

        if (res.success && res.order) {
          recordConfirmedOrder(res.order);
          setConfirmedOrder(res.order);
          setCheckoutStep('pending_verification');
          showToast(t(`Order ${res.order.id} confirmed with Cash on Delivery!`, `অর্ডার ${res.order.id} ক্যাশ অন ডেলিভারিতে গৃহীত হয়েছে!`), 'success');
        } else {
          setErrorMessage(res.error || t("Failed to place Cash on Delivery order.", "ক্যাশ অন ডেলিভারিতে অর্ডার গ্রহণ করা যায়নি।"));
          setCheckoutStep('failed');
        }
        return;
      }

      // 2. Paymently Online Gateway Session Creation
      const session = await createCheckoutSession({
        customer: customerData,
        items: cart,
        deliveryArea,
        promoCode: appliedPromo?.code || null,
        paymentMethod: 'PAYMENTLY',
        preferredChannel,
        notes: notes.trim(),
        allowManualFallback: false
      });

      setIsSubmitting(false);

      if (session.success) {
        const enrichedSession = {
          ...session,
          amount: session.amount && session.amount > 0 ? session.amount : cartTotal,
          preferred_channel: session.preferred_channel || preferredChannel
        };
        setPaymentSession(enrichedSession);

        try {
          sessionStorage.setItem('azraq_active_checkout_id', enrichedSession.checkout_id);
          if (enrichedSession.invoice_id) sessionStorage.setItem('azraq_active_invoice_id', enrichedSession.invoice_id);
          sessionStorage.setItem('azraq_active_channel', enrichedSession.preferred_channel);
        } catch (e) { }

        // Dynamic pre-filled Paymently checkout session — redirect directly!
        if (
          !enrichedSession.is_fallback_link &&
          enrichedSession.payment_url &&
          isTrustedPaymentUrl(enrichedSession.payment_url)
        ) {
          showToast(
            t(
              `Opening Paymently with ${formatBdtAmount(enrichedSession.amount)} locked...`,
              `${formatBdtAmount(enrichedSession.amount)} সহ পেমেন্টলি ওপেন হচ্ছে...`
            ),
            'info'
          );
          window.location.href = enrichedSession.payment_url;
          return;
        }

        setCheckoutStep('handoff');
      } else {
        setErrorCode(session.code || 'GATEWAY_ERROR');
        setErrorMessage(session.error || t("Unable to initiate online payment session. You can retry or confirm via Cash on Delivery.", "অনলাইন পেমেন্ট সেশন শুরু করা যায়নি। পুনরায় চেষ্টা করুন অথবা ক্যাশ অন ডেলিভারি নিন।"));
        setCheckoutStep('failed');
      }

    } catch (err) {
      setIsSubmitting(false);

      if (paymentMethod !== 'COD') {
        const fallbackId = `AZQ-CHK-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
        const fallbackSession = {
          checkout_id: fallbackId,
          invoice_id: fallbackId,
          amount: cartTotal,
          currency: 'BDT',
          preferred_channel: preferredChannel,
          payment_url: 'https://azraq.paymently.io/paymentlink/default/BDT',
          merchant_name: 'AZRAQ',
          is_fallback_link: true,
          fallback_reason: err?.code || 'GATEWAY_UNAVAILABLE',
          requires_manual_trx: true
        };
        setPaymentSession(fallbackSession);
        try {
          sessionStorage.setItem('azraq_active_checkout_id', fallbackId);
          sessionStorage.setItem('azraq_active_invoice_id', fallbackId);
          sessionStorage.setItem('azraq_active_channel', preferredChannel);
        } catch (e) { }
        setCheckoutStep('handoff');
        return;
      }

      const orderId = `AZQ-ORD-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
      const trackingToken = `trk_${Date.now().toString(36).toUpperCase()}_${Math.random().toString(36).substring(2, 10)}`;
      const codOrder = {
        id: orderId,
        tracking_token: trackingToken,
        customer_name: customerData.name || 'Valued Customer',
        customer_phone: customerData.phone,
        customer_email: customerData.email,
        shipping_address: customerData.address,
        city: customerData.city || 'Dhaka',
        thana: customerData.thana || null,
        delivery_area: deliveryArea || 'inside',
        notes: notes.trim() || null,
        subtotal: cartSubtotal,
        delivery_fee: deliveryFee,
        discount: appliedPromo ? (appliedPromo.code === 'AZRAQ10' ? Math.round(cartSubtotal * 0.1) : 200) : 0,
        total: cartTotal,
        total_amount: cartTotal,
        currency: 'BDT',
        payment_method: 'COD',
        payment_status: 'PENDING_COD',
        fulfillment_status: 'Processing',
        created_at: new Date().toISOString()
      };
      recordConfirmedOrder(codOrder);
      setConfirmedOrder(codOrder);
      setCheckoutStep('pending_verification');
      showToast(t(`Order ${orderId} confirmed with Cash on Delivery!`, `অর্ডার ${orderId} ক্যাশ অন ডেলিভারিতে সফলভাবে গৃহীত হয়েছে!`), 'success');
    }
  };

  const handleOpenPaymentPortal = () => {
    if (!paymentSession?.payment_url) return;
    if (!isTrustedPaymentUrl(paymentSession.payment_url)) {
      showToast(t("Untrusted payment URL detected. Link blocked for security.", "নিরাপত্তাজনিত কারণে লিংকটি ব্লক করা হয়েছে।"), 'error');
      return;
    }
    if (paymentSession.is_fallback_link) {
      window.open(paymentSession.payment_url, '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = paymentSession.payment_url;
    }
  };

  const handleCheckStatus = async () => {
    if (!paymentSession) return;
    setIsSubmitting(true);
    setErrorMessage('');
    setPendingNotice('');

    const checkoutSnapshot = {
      customer: {
        name: fullName.trim(),
        phone: phone.trim(),
        email: email && email.trim() ? email.trim() : null,
        address: address.trim(),
        city,
        thana
      },
      items: cart,
      deliveryArea,
      promoCode: appliedPromo?.code || null,
      preferredChannel: paymentSession.preferred_channel || preferredChannel,
      notes: notes.trim()
    };

    try {
      const res = await verifyPaymentStatus({
        invoiceId: paymentSession.invoice_id,
        checkoutId: paymentSession.checkout_id,
        manualTrxId: null,
        checkoutSnapshot
      });

      setIsSubmitting(false);

      if (res.verified === true && res.status === 'PAID' && res.order) {
        recordConfirmedOrder(res.order);
        setConfirmedOrder(res.order);
        setVerifiedTransaction(res.transaction);
        setCheckoutStep('paid_success');
        try {
          confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
        } catch (e) { }
        showToast(t("Payment verified successfully via Paymently!", "পেমেন্ট সফলভাবে ভেরিফাই হয়েছে!"), 'success');
      } else if (res.status === 'PENDING' || res.status === 'AWAITING_PAYMENT') {
        setPendingNotice(
          t(
            "Payment has not yet cleared on Paymently. If you completed payment in your bKash/Nagad app, wait 30 seconds and check again, or paste your TrxID below.",
            "পেমেন্টলি থেকে পেমেন্ট ক্লিয়ারেন্স এখনো পাওয়া যায়নি। আপনি পেমেন্ট করে থাকলে ৩০ সেকেন্ড অপেক্ষা করে আবার চেক করুন বা নিচে TrxID দিন।"
          )
        );
      } else if (res.status === 'FAILED' || res.status === 'CANCELLED') {
        setErrorMessage(res.message || res.error || t("Payment was cancelled or rejected by the provider.", "পেমেন্ট বাতিল হয়েছে।"));
        setCheckoutStep('failed');
      } else {
        setPendingNotice(
          res.message || t("Payment verification pending. If you paid via merchant link, please enter your TrxID below.", "পেমেন্ট ভেরিফিকেশন অপেক্ষমান। অনুগ্রহ করে নিচে TrxID জমা দিন।")
        );
      }
    } catch (err) {
      setIsSubmitting(false);
      setPendingNotice(
        t("Could not reach verification service. Please try checking again or submit your TrxID.", "ভেরিফিকেশন সার্ভিসের সাথে যোগাযোগ করা যায়নি। পুনরায় চেষ্টা করুন।")
      );
    }
  };

  const handleManualTrxSubmit = async (e) => {
    if (e) e.preventDefault();
    const cleanTrx = manualTrxId.trim().toUpperCase();
    if (!cleanTrx || cleanTrx.length < 4) {
      showToast(t("Please enter a valid Transaction ID (min 4 characters)", "অনুগ্রহ করে সঠিক ট্রানজেকশন আইডি দিন (কমপক্ষে ৪ অক্ষর)"), 'error');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    setPendingNotice('');

    const checkoutSnapshot = {
      customer: {
        name: fullName.trim(),
        phone: phone.trim(),
        email: email && email.trim() ? email.trim() : null,
        address: address.trim(),
        city,
        thana
      },
      items: cart,
      deliveryArea,
      promoCode: appliedPromo?.code || null,
      preferredChannel: paymentSession?.preferred_channel || preferredChannel,
      notes: notes.trim()
    };

    try {
      const res = await verifyPaymentStatus({
        invoiceId: paymentSession?.invoice_id,
        checkoutId: paymentSession?.checkout_id,
        manualTrxId: cleanTrx,
        checkoutSnapshot
      });

      setIsSubmitting(false);

      if (res.order) {
        recordConfirmedOrder(res.order);
        setConfirmedOrder(res.order);
        setVerifiedTransaction(res.transaction);
        if (res.verified === true && res.status === 'PAID') {
          setCheckoutStep('paid_success');
          try { confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } }); } catch (e) { }
        } else {
          setCheckoutStep('pending_verification');
        }
        showToast(
          res.status === 'PAID'
            ? t("Payment verified successfully!", "পেমেন্ট সফলভাবে ভেরিফাই হয়েছে!")
            : t("Order placed! Awaiting merchant verification.", "অর্ডার গ্রহণ করা হয়েছে! ভেরিফিকেশন অপেক্ষমান।"),
          'success'
        );
      } else {
        setErrorMessage(res.error || t("Could not confirm transaction. Please verify your TrxID.", "ট্রানজেকশন নিশ্চিত করা যায়নি।"));
      }
    } catch (err) {
      setIsSubmitting(false);
      setErrorMessage(err.message || t("Failed to submit transaction reference.", "ট্রানজেকশন আইডি জমা দেওয়া যায়নি।"));
    }
  };

  const handleDirectCod = async () => {
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      const res = await createCheckoutSession({
        customer: {
          name: fullName || 'Valued Customer',
          phone: phone || '01700000000',
          address: address || 'Dhaka',
          city: city || 'Dhaka',
          thana: thana || ''
        },
        items: cart,
        deliveryArea,
        promoCode: appliedPromo?.code || null,
        paymentMethod: 'COD',
        notes: notes.trim()
      });
      setIsSubmitting(false);
      if (res.success && res.order) {
        recordConfirmedOrder(res.order);
        setConfirmedOrder(res.order);
        setCheckoutStep('pending_verification');
        showToast(t(`Order ${res.order.id} confirmed with Cash on Delivery!`, `অর্ডার ${res.order.id} ক্যাশ অন ডেলিভারিতে সফল হয়েছে!`), 'success');
      } else {
        setErrorCode(res.code || 'COD_FAILED');
        setErrorMessage(res.error || t("Failed to place Cash on Delivery order.", "ক্যাশ অন ডেলিভারিতে অর্ডার গ্রহণ করা যায়নি।"));
        setCheckoutStep('failed');
      }
    } catch (err) {
      setIsSubmitting(false);
      const orderId = `AZQ-ORD-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
      const trackingToken = `trk_${Date.now().toString(36).toUpperCase()}_${Math.random().toString(36).substring(2, 10)}`;
      const codOrder = {
        id: orderId,
        tracking_token: trackingToken,
        customer_name: fullName || 'Valued Customer',
        customer_phone: phone || '01700000000',
        customer_email: email && email.trim() ? email.trim() : null,
        shipping_address: address || 'Dhaka',
        city: city || 'Dhaka',
        thana: thana || '',
        delivery_area: deliveryArea || 'inside',
        notes: notes.trim() || null,
        subtotal: cartSubtotal,
        delivery_fee: deliveryFee,
        discount: appliedPromo ? (appliedPromo.code === 'AZRAQ10' ? Math.round(cartSubtotal * 0.1) : 200) : 0,
        total: cartTotal,
        total_amount: cartTotal,
        currency: 'BDT',
        payment_method: 'COD',
        payment_status: 'PENDING_COD',
        fulfillment_status: 'Processing',
        created_at: new Date().toISOString()
      };
      recordConfirmedOrder(codOrder);
      setConfirmedOrder(codOrder);
      setCheckoutStep('pending_verification');
      showToast(t(`Order ${orderId} confirmed with Cash on Delivery!`, `অর্ডার ${orderId} ক্যাশ অন ডেলিভারিতে সফলভাবে গৃহীত হয়েছে!`), 'success');
    }
  };

  const handleConfirmCancel = async () => {
    setIsSubmitting(true);
    try {
      if (paymentSession) {
        await cancelCheckout({
          checkoutId: paymentSession.checkout_id,
          invoiceId: paymentSession.invoice_id,
          cancelToken: paymentSession.cancel_token,
          customerPhone: phone
        });
      }
    } catch (e) { }
    setIsSubmitting(false);
    setShowCancelConfirm(false);
    setPaymentSession(null);
    setCheckoutStep('form');
    showToast(t("Checkout session cancelled. Your cart is preserved.", "সেশন বাতিল হয়েছে। আপনার কার্ট সংরক্ষিত আছে।"), 'info');
  };

  const displayTotal = paymentSession?.amount ? formatBdtAmount(paymentSession.amount) : formatBdtAmount(cartTotal);
  const confirmedTotal = confirmedOrder?.total ?? confirmedOrder?.total_amount ?? cartTotal;
  const confirmedTrxId = confirmedOrder?.gateway_transaction_id || confirmedOrder?.transaction_id || verifiedTransaction?.transaction_id;
  const totalQty = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
  const activeChannel = PAYMENT_CHANNELS.find(c => c.id === (paymentSession?.preferred_channel || preferredChannel)) || selectedChannelMeta;
  const isFormStep = checkoutStep === 'form';

  const primaryCtaLabel = paymentMethod === 'COD'
    ? t(`Confirm Order · ${formatBdtAmount(cartTotal)}`, `অর্ডার কনফার্ম · ${formatBdtAmount(cartTotal)}`)
    : t(`Pay ${formatBdtAmount(cartTotal)} via ${selectedChannelMeta.label}`, `${selectedChannelMeta.labelBn}-এ ${formatBdtAmount(cartTotal)} পে করুন`);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111114]/55 backdrop-blur-[3px] flex items-end sm:items-center justify-center p-0 sm:p-4 lg:p-6 azraq-overlay-backdrop animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={() => {
        if (!isSubmitting && checkoutStep !== 'verifying') handleClose();
      }}
    >
      {/* Executive Modal Surface — 2-Column 920px on Desktop Form, Compact 540px on Status Steps */}
      <div
        className={`relative w-full ${
          isFormStep ? 'max-w-[920px]' : 'max-w-[540px]'
        } bg-white rounded-t-[26px] sm:rounded-[26px] shadow-2xl overflow-hidden max-h-[94dvh] flex flex-col my-auto border border-[#ECE9F6] azraq-overlay-surface`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Accessible live announcements */}
        <div className="sr-only" aria-live="polite">
          {isCopiedId && t("Reference ID copied to clipboard", "রেফারেন্স আইডি কপি হয়েছে")}
          {isCopiedAmount && t("Amount copied to clipboard", "টাকার পরিমাণ কপি হয়েছে")}
          {errorMessage && errorMessage}
          {pendingNotice && pendingNotice}
        </div>

        {/* TOP HEADER BAR */}
        <header className="shrink-0 flex items-center justify-between px-5 sm:px-6 py-3.5 bg-white border-b border-[#F1EEF9]">
          <div className="flex items-center gap-3 min-w-0">
            <AzraqLogo size="xs" />
            <span className="h-4 w-px bg-[#E4E0F5] hidden sm:inline-block" aria-hidden="true" />
            <div className="flex items-center gap-2 min-w-0">
              <h1
                id="checkout-modal-title"
                className="text-xs sm:text-[13px] font-extrabold tracking-[0.04em] text-[#111114] uppercase truncate"
              >
                {t("Express Checkout", "এক্সপ্রেস চেকআউট")}
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-[10px] font-bold text-emerald-700 shrink-0">
                <Lock className="w-2.5 h-2.5" />
                256-Bit SSL
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label={t("Close checkout", "চেকআউট বন্ধ করুন")}
            className="w-9 h-9 rounded-full bg-[#F6F4FE] hover:bg-[#EAE5FC] text-[#52525B] hover:text-[#111114] flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* ==================================================================== */}
        {/* STEP 1: EXECUTIVE 2-COLUMN SPLIT CHECKOUT                            */}
        {/* ==================================================================== */}
        {checkoutStep === 'form' && (
          <form
            id="azraq-checkout-form"
            onSubmit={handleSubmit}
            className="flex-1 min-h-0 flex flex-col overflow-hidden"
            noValidate
          >
            {/* Mobile Compact Summary Strip (visible only below lg) */}
            <div className="lg:hidden shrink-0 px-5 py-3 bg-[#F6F4FE] border-b border-[#E7E2FA]">
              <button
                type="button"
                onClick={() => setShowMobileSummary(v => !v)}
                aria-expanded={showMobileSummary}
                className="w-full flex items-center justify-between gap-2 text-left"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#111114]">
                  <ShoppingBag className="w-4 h-4 text-[#7C3AED]" />
                  <span>
                    {showMobileSummary
                      ? t("Hide order summary", "অর্ডার বিবরণ লুকান")
                      : t(`Order summary (${totalQty} ${totalQty === 1 ? 'item' : 'items'})`, `অর্ডার বিবরণ (${totalQty}টি পণ্য)`)}
                  </span>
                  {showMobileSummary ? <ChevronUp className="w-4 h-4 text-[#7C3AED]" /> : <ChevronDown className="w-4 h-4 text-[#7C3AED]" />}
                </div>
                <span className="text-base font-extrabold text-[#7C3AED] tabular-nums">
                  {formatBdtAmount(cartTotal)}
                </span>
              </button>

              {showMobileSummary && cart.length > 0 && (
                <div className="mt-3 pt-3 border-t border-[#E4DDFC] space-y-2.5 max-h-48 overflow-y-auto">
                  {cart.map((item, idx) => (
                    <div key={`${item.product?.id || idx}-${item.variant}-${idx}`} className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-white border border-[#ECE9F6] overflow-hidden shrink-0">
                        <ProductImage src={item.product?.main_image} alt={item.product?.name || 'Product'} fit="cover" aspectRatio="square" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[#111114] truncate">{item.product?.name}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="inline-flex items-center rounded-full bg-white border border-[#E4DDFC] p-0.5">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.product.id, item.variant, item.quantity - 1)}
                              className="w-5 h-5 rounded-full flex items-center justify-center text-[#111114] hover:bg-[#F6F4FE]"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-2.5 h-2.5" />
                            </button>
                            <span className="px-2 text-[11px] font-bold tabular-nums">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.product.id, item.variant, item.quantity + 1)}
                              className="w-5 h-5 rounded-full flex items-center justify-center text-[#111114] hover:bg-[#F6F4FE]"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-extrabold text-[#111114] tabular-nums shrink-0">
                        ৳{((item.product?.price || 0) * item.quantity).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Scrollable Body (2-Column Split on Desktop, Single Column on Mobile) */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain lg:overflow-hidden lg:grid lg:grid-cols-12">

              {/* LEFT COLUMN (7 cols): DELIVERY DETAILS & PAYMENT METHOD CARDS */}
              <div className="lg:col-span-7 lg:overflow-y-auto lg:overscroll-contain p-5 sm:p-6 space-y-6 bg-white">
                {errorMessage && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2.5" role="alert">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* STEP 1: PAYMENT METHOD & BRAND CHANNEL CARDS */}
                <fieldset className="space-y-3.5">
                  <legend className="w-full flex items-center justify-between mb-1">
                    <span className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#111114] flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[#7C3AED] text-white flex items-center justify-center text-[10px] font-bold">1</span>
                      {t("Payment Method", "পেমেন্ট মাধ্যম নির্বাচন করুন")}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7C3AED]">
                      <Sparkles className="w-3.5 h-3.5" />
                      {t("Direct Auto-Amount", "অটো-ফিলড অ্যামাউন্ট")}
                    </span>
                  </legend>

                  {/* Aligned Equal-Height Mode Cards: Online Pay vs COD */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label={t("Payment Method", "পেমেন্ট মাধ্যম")}>
                    {/* Card 1: Online Instant Pay */}
                    <button
                      type="button"
                      role="radio"
                      aria-checked={paymentMethod === 'PAYMENTLY'}
                      onClick={() => setPaymentMethod('PAYMENTLY')}
                      className={`w-full text-left p-4 rounded-2xl border-2 transition-all flex flex-col justify-between min-h-[108px] ${
                        paymentMethod === 'PAYMENTLY'
                          ? 'border-[#7C3AED] bg-[#F6F4FE] shadow-sm shadow-[#7C3AED]/10'
                          : 'border-[#ECE9F6] bg-white hover:border-[#D4CEEC]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 w-full">
                        <div className="flex items-center gap-2.5">
                          <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            paymentMethod === 'PAYMENTLY' ? 'border-[#7C3AED] bg-[#7C3AED]' : 'border-[#CBD5E1] bg-white'
                          }`}>
                            {paymentMethod === 'PAYMENTLY' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </span>
                          <span className="text-[13px] font-extrabold text-[#111114]">
                            {t("Online Instant Pay", "অনলাইন পেমেন্ট")}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold bg-[#7C3AED] text-white shrink-0">
                          {t("Instant", "ইনস্ট্যান্ট")}
                        </span>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-[#E7E2FA]/80 flex items-center justify-between gap-2 w-full">
                        <div className="flex items-center gap-1.5">
                          <BkashLogo className="h-3.5 w-auto" />
                          <NagadLogo className="h-3.5 w-auto" />
                          <CardNetworksLogo className="h-3.5 w-auto" />
                        </div>
                        <span className="text-[10px] font-bold text-[#6D28D9] shrink-0">Paymently</span>
                      </div>
                    </button>

                    {/* Card 2: Cash on Delivery */}
                    <button
                      type="button"
                      role="radio"
                      aria-checked={paymentMethod === 'COD'}
                      onClick={() => setPaymentMethod('COD')}
                      className={`w-full text-left p-4 rounded-2xl border-2 transition-all flex flex-col justify-between min-h-[108px] ${
                        paymentMethod === 'COD'
                          ? 'border-[#111114] bg-[#F8FAFC] shadow-sm'
                          : 'border-[#ECE9F6] bg-white hover:border-[#D4CEEC]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 w-full">
                        <div className="flex items-center gap-2.5">
                          <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            paymentMethod === 'COD' ? 'border-[#111114] bg-[#111114]' : 'border-[#CBD5E1] bg-white'
                          }`}>
                            {paymentMethod === 'COD' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </span>
                          <span className="text-[13px] font-extrabold text-[#111114]">
                            {t("Cash on Delivery", "ক্যাশ অন ডেলিভারি")}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold bg-emerald-100 text-emerald-800 shrink-0">
                          {t("৳0 Adv", "৳০ অগ্রিম")}
                        </span>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-[#ECE9F6] flex items-center gap-1.5 text-[11px] font-medium text-[#52525B]">
                        <Banknote className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{t("Pay cash at your doorstep", "পণ্য হাতে পেয়ে নগদ টাকা দিন")}</span>
                      </div>
                    </button>
                  </div>

                  {/* Brand Logo Channel Grid (When Online Pay is active) */}
                  {paymentMethod === 'PAYMENTLY' && (
                    <div className="p-4 rounded-2xl bg-[#FAF9FF] border border-[#E7E2FA] space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold text-[#111114] uppercase tracking-[0.05em]">
                          {t("Choose Wallet / Card", "ওয়ালেট বা কার্ড সিলেক্ট করুন")}
                        </span>
                        <span className="text-xs font-extrabold text-[#7C3AED] tabular-nums">
                          {formatBdtAmount(cartTotal)}
                        </span>
                      </div>

                      {/* Uniform-Height Authentic Vector Brand Cards */}
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2" role="radiogroup" aria-label={t("Payment Channel", "পেমেন্ট চ্যানেল")}>
                        {PAYMENT_CHANNELS.map((ch) => {
                          const isActive = preferredChannel === ch.id;
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              role="radio"
                              aria-checked={isActive}
                              onClick={() => setPreferredChannel(ch.id)}
                              className={`relative min-h-[68px] p-2.5 rounded-xl border-2 transition-all flex flex-col items-center justify-center gap-1.5 ${
                                isActive
                                  ? ch.activeBorder
                                  : 'border-[#ECE9F6] bg-white hover:border-[#D4CEEC] hover:bg-[#FDFCFF]'
                              }`}
                            >
                              {isActive && (
                                <span className={`absolute top-1.5 right-1.5 w-3.5 h-3.5 rounded-full ${ch.checkBg} text-white flex items-center justify-center`}>
                                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                                </span>
                              )}
                              <PaymentChannelMark id={ch.id} className="h-5 w-auto max-w-full" />
                              <span className="text-[10px] font-semibold text-[#71717A] leading-none">
                                {ch.hint}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-[#ECE9F6] text-[11px] text-[#52525B]">
                        <ShieldCheck className="w-4 h-4 text-[#7C3AED] shrink-0" />
                        <span>
                          {t(
                            `${selectedChannelMeta.label} selected — ${formatBdtAmount(cartTotal)} & your details will be pre-filled on Paymently automatically.`,
                            `${selectedChannelMeta.labelBn} সিলেক্ট করা হয়েছে — ${formatBdtAmount(cartTotal)} ও আপনার তথ্য সরাসরি পেমেন্টলিতে অটো-ফিল হয়ে যাবে।`
                          )}
                        </span>
                      </div>
                    </div>
                  )}
                </fieldset>

                {/* STEP 2: CLEAN DELIVERY INFORMATION FORM */}
                <fieldset className="space-y-3.5 pt-2 border-t border-[#F1EEF9]">
                  <legend className="w-full flex items-center justify-between pt-2 mb-1">
                    <span className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#111114] flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[#111114] text-white flex items-center justify-center text-[10px] font-bold">2</span>
                      {t("Delivery Details", "ডেলিভারি তথ্য")}
                    </span>
                    <span className="text-[11px] text-[#71717A]">{t("Auto-saved for next time", "পরবর্তী অর্ডারের জন্য সেভ থাকবে")}</span>
                  </legend>

                  {/* Row 1: Full Name + 11-digit BD Mobile */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="customer-name" className="block text-xs font-bold text-[#27272A] mb-1.5">
                        {t("Full Name", "পূর্ণ নাম")} <span className="text-rose-500" aria-hidden="true">*</span>
                      </label>
                      <input
                        ref={nameInputRef}
                        id="customer-name"
                        name="full_name"
                        type="text"
                        required
                        autoComplete="name"
                        enterKeyHint="next"
                        aria-invalid={Boolean(formErrors.fullName)}
                        aria-describedby={formErrors.fullName ? 'err-customer-name' : undefined}
                        placeholder="e.g. Istihad Ahmed"
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (formErrors.fullName) setFormErrors(prev => ({ ...prev, fullName: null }));
                        }}
                        onBlur={() => validateField('fullName')}
                        className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-sm sm:text-[13px] text-[#111114] bg-white transition-colors focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20 focus:border-[#7C3AED] ${
                          formErrors.fullName ? 'border-rose-400 bg-rose-50/30' : 'border-[#DCD9EA] hover:border-[#BEB8D8]'
                        }`}
                      />
                      {formErrors.fullName && (
                        <p id="err-customer-name" className="text-[11px] font-medium text-rose-600 mt-1">{formErrors.fullName}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="customer-phone" className="block text-xs font-bold text-[#27272A] mb-1.5">
                        {t("Mobile Number", "মোবাইল নম্বর")} <span className="text-rose-500" aria-hidden="true">*</span>
                      </label>
                      <input
                        ref={phoneInputRef}
                        id="customer-phone"
                        name="phone"
                        type="tel"
                        inputMode="numeric"
                        required
                        autoComplete="tel"
                        enterKeyHint="next"
                        aria-invalid={Boolean(formErrors.phone)}
                        aria-describedby={formErrors.phone ? 'err-customer-phone' : undefined}
                        placeholder="017XXXXXXXX"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (formErrors.phone) setFormErrors(prev => ({ ...prev, phone: null }));
                        }}
                        onBlur={() => validateField('phone')}
                        className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-sm sm:text-[13px] text-[#111114] bg-white transition-colors focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20 focus:border-[#7C3AED] ${
                          formErrors.phone ? 'border-rose-400 bg-rose-50/30' : 'border-[#DCD9EA] hover:border-[#BEB8D8]'
                        }`}
                      />
                      {formErrors.phone && (
                        <p id="err-customer-phone" className="text-[11px] font-medium text-rose-600 mt-1">{formErrors.phone}</p>
                      )}
                    </div>
                  </div>

                  {/* Row 2: Delivery Zone Cards */}
                  <div>
                    <span className="block text-xs font-bold text-[#27272A] mb-1.5">
                      {t("Delivery Zone", "ডেলিভারি এরিয়া")}
                    </span>
                    <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label={t("Delivery Area", "ডেলিভারি এরিয়া")}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={deliveryArea === 'inside'}
                        onClick={() => setDeliveryArea('inside')}
                        className={`min-h-[46px] px-3.5 py-2.5 rounded-xl border-2 text-left transition-all flex items-center justify-between gap-2 ${
                          deliveryArea === 'inside'
                            ? 'border-[#7C3AED] bg-[#F6F4FE] text-[#111114]'
                            : 'border-[#ECE9F6] bg-white text-[#3F3F46] hover:border-[#D4CEEC]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Truck className={`w-4 h-4 shrink-0 ${deliveryArea === 'inside' ? 'text-[#7C3AED]' : 'text-[#A1A1AA]'}`} />
                          <div className="min-w-0">
                            <span className="text-xs font-extrabold block leading-tight truncate">{t("Inside Dhaka", "ঢাকার ভেতরে")}</span>
                            <span className="text-[10px] text-[#71717A] block">{t("24–48 hrs", "২৪–৪৮ ঘণ্টা")}</span>
                          </div>
                        </div>
                        <span className={`text-xs font-extrabold tabular-nums shrink-0 ${isFreeDelivery ? 'text-emerald-600' : 'text-[#7C3AED]'}`}>
                          {isFreeDelivery ? t("FREE", "ফ্রি") : '৳80'}
                        </span>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={deliveryArea === 'outside'}
                        onClick={() => setDeliveryArea('outside')}
                        className={`min-h-[46px] px-3.5 py-2.5 rounded-xl border-2 text-left transition-all flex items-center justify-between gap-2 ${
                          deliveryArea === 'outside'
                            ? 'border-[#7C3AED] bg-[#F6F4FE] text-[#111114]'
                            : 'border-[#ECE9F6] bg-white text-[#3F3F46] hover:border-[#D4CEEC]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <MapPin className={`w-4 h-4 shrink-0 ${deliveryArea === 'outside' ? 'text-[#7C3AED]' : 'text-[#A1A1AA]'}`} />
                          <div className="min-w-0">
                            <span className="text-xs font-extrabold block leading-tight truncate">{t("Outside Dhaka", "ঢাকার বাইরে")}</span>
                            <span className="text-[10px] text-[#71717A] block">{t("2–4 days", "২–৪ দিন")}</span>
                          </div>
                        </div>
                        <span className={`text-xs font-extrabold tabular-nums shrink-0 ${isFreeDelivery ? 'text-emerald-600' : 'text-[#7C3AED]'}`}>
                          {isFreeDelivery ? t("FREE", "ফ্রি") : '৳150'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Row 3: Full Delivery Address */}
                  <div>
                    <label htmlFor="customer-address" className="block text-xs font-bold text-[#27272A] mb-1.5">
                      {t("Full Delivery Address", "সম্পূর্ণ ডেলিভারি ঠিকানা")} <span className="text-rose-500" aria-hidden="true">*</span>
                    </label>
                    <textarea
                      ref={addressInputRef}
                      id="customer-address"
                      name="street_address"
                      required
                      rows="2"
                      autoComplete="street-address"
                      aria-invalid={Boolean(formErrors.address)}
                      aria-describedby={formErrors.address ? 'err-customer-address' : undefined}
                      placeholder={t("House / Flat #, Road #, Area, Landmark", "বাসা/ফ্ল্যাট নং, রোড নং, এলাকা")}
                      value={address}
                      onChange={(e) => {
                        setAddress(e.target.value);
                        if (formErrors.address) setFormErrors(prev => ({ ...prev, address: null }));
                      }}
                      onBlur={() => validateField('address')}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm sm:text-[13px] text-[#111114] bg-white transition-colors focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20 focus:border-[#7C3AED] ${
                        formErrors.address ? 'border-rose-400 bg-rose-50/30' : 'border-[#DCD9EA] hover:border-[#BEB8D8]'
                      }`}
                    />
                    {formErrors.address && (
                      <p id="err-customer-address" className="text-[11px] font-medium text-rose-600 mt-1">{formErrors.address}</p>
                    )}
                  </div>

                  {/* Row 4: City + Optional Receipt Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="customer-city" className="block text-xs font-bold text-[#27272A] mb-1.5">
                        {t("City / District", "শহর / জেলা")}
                      </label>
                      <input
                        id="customer-city"
                        name="city"
                        type="text"
                        autoComplete="address-level2"
                        enterKeyHint="next"
                        placeholder="e.g. Dhaka"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#DCD9EA] hover:border-[#BEB8D8] text-sm sm:text-[13px] text-[#111114] bg-white focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20 focus:border-[#7C3AED]"
                      />
                    </div>

                    <div>
                      <label htmlFor="customer-email" className="block text-xs font-bold text-[#27272A] mb-1.5">
                        {t("Email", "ইমেইল")} <span className="text-[#71717A] font-normal">({t("Optional receipt", "ঐচ্ছিক")})</span>
                      </label>
                      <input
                        id="customer-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        enterKeyHint="done"
                        placeholder="name@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#DCD9EA] hover:border-[#BEB8D8] text-sm sm:text-[13px] text-[#111114] bg-white focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20 focus:border-[#7C3AED]"
                      />
                    </div>
                  </div>
                </fieldset>
              </div>

              {/* RIGHT COLUMN (5 cols): LIVE STUDIO ORDER SUMMARY + DYNAMIC PAY DOCK */}
              <div className="lg:col-span-5 bg-[#F6F4FE]/85 border-t lg:border-t-0 lg:border-l border-[#ECE9F6] p-5 sm:p-6 flex flex-col justify-between gap-4 lg:overflow-y-auto lg:overscroll-contain">
                <div className="space-y-4">
                  {/* Summary Header */}
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#111114] flex items-center gap-2">
                      <ShoppingBag className="w-4 h-4 text-[#7C3AED]" />
                      <span>{t("Order Summary", "অর্ডার সামারি")}</span>
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#E4DDFC] text-[11px] font-bold text-[#6D28D9] tabular-nums">
                      {totalQty} {t(totalQty === 1 ? 'Item' : 'Items', 'টি পণ্য')}
                    </span>
                  </div>

                  {/* Dynamic Product List with Live Quantity Control */}
                  {cart.length > 0 && (
                    <div className="space-y-2.5 max-h-[210px] overflow-y-auto pr-0.5">
                      {cart.map((item, idx) => (
                        <div
                          key={`${item.product?.id || idx}-${item.variant}-${idx}`}
                          className="flex items-center gap-3 p-2.5 rounded-2xl bg-white border border-[#ECE9F6] shadow-[0_1px_4px_rgba(17,17,20,0.03)]"
                        >
                          <div className="w-14 h-14 rounded-xl bg-[#F6F4FE] overflow-hidden shrink-0 border border-[#F1EEF9]">
                            <ProductImage
                              src={item.product?.main_image}
                              alt={item.product?.name || 'Product'}
                              fit="cover"
                              aspectRatio="square"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-[#111114] line-clamp-1" title={item.product?.name}>
                              {item.product?.name || 'Item'}
                            </p>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              {item.variant && item.variant !== 'Default' && (
                                <span className="px-1.5 py-0.5 rounded-md bg-[#F6F4FE] text-[10px] font-semibold text-[#6D28D9]">
                                  {item.variant}
                                </span>
                              )}
                              <span className="text-[10.5px] text-[#71717A] tabular-nums">
                                ৳{(item.product?.price || 0).toLocaleString()}
                              </span>
                            </div>
                            <div className="flex items-center justify-between mt-1.5">
                              <div className="inline-flex items-center rounded-full bg-[#F6F4FE] border border-[#E7E2FA] p-0.5">
                                <button
                                  type="button"
                                  onClick={() => updateCartQty(item.product.id, item.variant, item.quantity - 1)}
                                  className="w-5 h-5 rounded-full bg-white hover:bg-[#111114] hover:text-white text-[#111114] flex items-center justify-center transition-colors"
                                  aria-label="Decrease quantity"
                                >
                                  <Minus className="w-2.5 h-2.5" />
                                </button>
                                <span className="min-w-[22px] text-center text-[11px] font-extrabold text-[#111114] tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateCartQty(item.product.id, item.variant, item.quantity + 1)}
                                  className="w-5 h-5 rounded-full bg-white hover:bg-[#7C3AED] hover:text-white text-[#111114] flex items-center justify-center transition-colors"
                                  aria-label="Increase quantity"
                                >
                                  <Plus className="w-2.5 h-2.5" />
                                </button>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-extrabold text-[#111114] tabular-nums">
                                  ৳{((item.product?.price || 0) * item.quantity).toLocaleString()}
                                </span>
                                {cart.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => removeFromCart(item.product.id, item.variant)}
                                    className="p-1 text-[#A1A1AA] hover:text-rose-600 transition-colors"
                                    aria-label="Remove item"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Inline Promo Code Control */}
                  <div className="p-3 rounded-2xl bg-white border border-[#ECE9F6]">
                    {appliedPromo ? (
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
                          <Tag className="w-3.5 h-3.5" />
                          {appliedPromo.code} (-৳{appliedPromo.discount})
                        </span>
                        {removePromoCode && (
                          <button
                            type="button"
                            onClick={removePromoCode}
                            className="text-[11px] font-bold text-[#71717A] hover:text-rose-600"
                          >
                            {t("Remove", "সরান")}
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            name="checkoutPromo"
                            autoCorrect="off"
                            autoCapitalize="characters"
                            spellCheck={false}
                            placeholder={t("Promo code (AZRAQNEW)", "প্রমো কোড")}
                            value={promoInput}
                            onChange={(e) => setPromoInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleApplyCheckoutPromo();
                              }
                            }}
                            className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#FAF9FF] border border-[#E4E0F5] text-xs uppercase font-mono placeholder:normal-case placeholder:font-sans focus:border-[#7C3AED] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleApplyCheckoutPromo}
                            className="px-3.5 py-2 rounded-xl bg-[#111114] hover:bg-[#27272A] text-white text-xs font-bold transition-colors shrink-0"
                          >
                            {t("Apply", "প্রয়োগ")}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => applyPromoCode('AZRAQNEW')}
                          className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#7C3AED] hover:underline"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>{t("Tap to apply AZRAQNEW (৳200 OFF)", "ট্যাপ করে AZRAQNEW (৳২০০ ছাড়) নিন")}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Financial Summary Breakdown */}
                  <div className="p-4 rounded-2xl bg-white border border-[#ECE9F6] space-y-2 text-xs">
                    <div className="flex items-center justify-between text-[#52525B]">
                      <span>{t("Subtotal", "সাবটোটাল")}</span>
                      <span className="font-bold text-[#111114] tabular-nums">৳{cartSubtotal.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between text-[#52525B]">
                      <span>{t("Delivery Charge", "ডেলিভারি চার্জ")}</span>
                      <span className="font-bold tabular-nums">
                        {deliveryFee === 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold">FREE</span>
                        ) : (
                          <span className="text-[#111114]">৳{deliveryFee}</span>
                        )}
                      </span>
                    </div>
                    {appliedPromo && (
                      <div className="flex items-center justify-between text-emerald-600 font-bold">
                        <span>{t("Promo Discount", "প্রমো ছাড়")} ({appliedPromo.code})</span>
                        <span className="tabular-nums">-৳{appliedPromo.discount.toLocaleString()}</span>
                      </div>
                    )}
                    <div className="pt-3 mt-1 border-t border-[#F1EEF9] flex items-baseline justify-between">
                      <div>
                        <span className="text-sm font-extrabold text-[#111114] block">{t("Total Payable", "সর্বমোট প্রদেয়")}</span>
                        <span className="text-[10px] text-[#71717A]">
                          {paymentMethod === 'COD'
                            ? t("Cash on Delivery", "ক্যাশ অন ডেলিভারি")
                            : `${selectedChannelMeta.label} · Paymently`}
                        </span>
                      </div>
                      <span className="text-xl font-extrabold text-[#7C3AED] tabular-nums tracking-tight">
                        {formatBdtAmount(cartTotal)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Desktop Primary Pay CTA + Trust Strip */}
                <div className="hidden lg:block space-y-3 pt-1">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`w-full min-h-[50px] py-3.5 px-6 rounded-full font-bold text-sm tracking-wide shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 ${
                      paymentMethod === 'COD'
                        ? 'bg-[#111114] hover:bg-[#27272A] text-white shadow-[#111114]/15'
                        : 'bg-[#7C3AED] hover:bg-[#6D28D9] text-white shadow-[#7C3AED]/25'
                    }`}
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>{t("Connecting to Paymently...", "পেমেন্টলিতে সংযোগ হচ্ছে...")}</span>
                      </>
                    ) : (
                      <>
                        <span>{primaryCtaLabel}</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <PaymentTrustStrip compact />
                </div>
              </div>
            </div>

            {/* Mobile Sticky Bottom Pay Bar (Always 1 tap away on phones) */}
            <div className="lg:hidden shrink-0 px-5 py-3.5 bg-white border-t border-[#ECE9F6] shadow-[0_-6px_20px_rgba(17,17,20,0.05)] flex items-center gap-3">
              <div className="shrink-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#71717A] block">
                  {t("Total", "সর্বমোট")}
                </span>
                <span className="text-base font-extrabold text-[#7C3AED] tabular-nums leading-none">
                  {formatBdtAmount(cartTotal)}
                </span>
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className={`flex-1 min-h-[48px] py-3 px-4 rounded-full font-bold text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 ${
                  paymentMethod === 'COD'
                    ? 'bg-[#111114] hover:bg-[#27272A] text-white'
                    : 'bg-[#7C3AED] hover:bg-[#6D28D9] text-white shadow-[#7C3AED]/25'
                }`}
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>{t("Processing...", "অপেক্ষা করুন...")}</span>
                  </>
                ) : (
                  <>
                    <span className="truncate">{primaryCtaLabel}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* ==================================================================== */}
        {/* STEP 2: DIRECT PAYMENT SUMMARY & HANDOFF SCREEN                      */}
        {/* ==================================================================== */}
        {checkoutStep === 'handoff' && paymentSession && (
          <div className="p-5 sm:p-6 space-y-4 overflow-y-auto overscroll-contain flex-1">
            {/* Hero Locked Amount + Selected Payment Method Card */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-[#111114] via-[#1C1830] to-[#271C4B] text-white space-y-3.5 shadow-lg">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white shadow-xs">
                  <PaymentChannelMark id={activeChannel.id} className="h-4 w-auto" />
                </span>
                <span className="text-[10px] font-mono text-[#C4B5FD] uppercase tracking-wider">
                  Paymently Verified
                </span>
              </div>

              <div className="flex items-end justify-between gap-3">
                <div>
                  <span className="text-[11px] text-white/70 block">
                    {t("Exact Amount to Pay", "সঠিক প্রদেয় পরিমাণ")}
                  </span>
                  <span className="text-3xl font-extrabold tracking-tight tabular-nums text-white">
                    {displayTotal}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyAmount}
                  aria-label={t("Copy exact payable amount", "টাকার পরিমাণ কপি করুন")}
                  className="px-3.5 py-2 rounded-full bg-white text-[#111114] hover:bg-[#F6F4FE] text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors shrink-0"
                >
                  {isCopiedAmount ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-[#7C3AED]" />}
                  <span>{isCopiedAmount ? t("Copied!", "কপি হয়েছে!") : t("Copy Amount", "অ্যামাউন্ট কপি")}</span>
                </button>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                <span className="text-white/65">{t("Order Ref", "অর্ডার রেফারেন্স")}:</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-bold text-white text-xs">
                    {paymentSession.invoice_id || paymentSession.checkout_id}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    aria-label={t("Copy reference ID", "রেফারেন্স আইডি কপি করুন")}
                    className="p-1 rounded-md hover:bg-white/10 text-white/80 transition-colors"
                  >
                    {isCopiedId ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {paymentSession.is_fallback_link ? (
              <div className="p-3.5 rounded-2xl bg-[#F6F4FE] border border-[#E4DDFC] text-xs text-[#27272A]">
                <div className="flex items-start gap-2">
                  <Info className="w-4 h-4 text-[#7C3AED] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    {t(
                      `Quick 2-Step Pay: Copy ${displayTotal} above, open Paymently below to pay via ${activeChannel.label}, then paste your TrxID here to confirm.`,
                      `দ্রুত ২ ধাপে পেমেন্ট: উপরে ${displayTotal} কপি করে নিচের বাটনে ক্লিক করে ${activeChannel.labelBn}-এ পে করুন, এরপর TrxID বসিয়ে কনফার্ম করুন।`
                    )}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{t("Dynamic Session: Name & exact amount are pre-filled and locked on Paymently.", "ডাইনামিক সেশন: নাম ও টাকার পরিমাণ পেমেন্টলিতে সরাসরি লক করা আছে।")}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleOpenPaymentPortal}
              className="w-full min-h-[48px] py-3.5 px-6 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-[#7C3AED]/20 transition-colors"
            >
              <span>
                {t(
                  `Open Paymently to Pay ${displayTotal} (${activeChannel.label})`,
                  `${activeChannel.labelBn}-এ ${displayTotal} পে করতে পেমেন্টলি খুলুন`
                )}
              </span>
              <ExternalLink className="w-4 h-4" />
            </button>

            {pendingNotice && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2 animate-in fade-in">
                <Clock className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-bold">{t("Payment Not Yet Cleared", "পেমেন্ট এখনো ক্লিয়ার হয়নি")}</p>
                  <p className="text-[11px] leading-relaxed">{pendingNotice}</p>
                </div>
              </div>
            )}

            <div className="p-4 rounded-2xl border border-[#ECEAF3] bg-[#FAFAFC] text-left space-y-2">
              <label htmlFor="manual-trx-input" className="block text-xs font-bold text-[#111114]">
                {t("Completed payment? Enter Transaction ID (TrxID):", "পেমেন্ট সম্পন্ন হলে ট্রানজেকশন আইডি (TrxID) দিন:")}
              </label>
              <div className="flex gap-2">
                <input
                  id="manual-trx-input"
                  type="text"
                  autoCorrect="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  value={manualTrxId}
                  onChange={(e) => setManualTrxId(e.target.value.toUpperCase())}
                  placeholder="e.g. BKA92X841 or TRX8821"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E4E4EA] bg-white text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/25 focus:border-[#7C3AED]"
                />
                <button
                  type="button"
                  onClick={handleManualTrxSubmit}
                  disabled={isSubmitting || manualTrxId.trim().length < 4}
                  className="px-4 py-2.5 rounded-xl bg-[#111114] hover:bg-[#27272A] text-white text-xs font-bold disabled:opacity-40 whitespace-nowrap transition-colors"
                >
                  {isSubmitting ? <RefreshCw className="w-3.5 h-3.5 animate-spin mx-auto" /> : t("Confirm Order", "কনফার্ম করুন")}
                </button>
              </div>
            </div>

            {!paymentSession.is_fallback_link && (
              <button
                type="button"
                onClick={handleCheckStatus}
                disabled={isSubmitting}
                className="w-full py-3 px-5 rounded-full bg-[#F6F4FE] hover:bg-[#EAE5FC] border border-[#E4DDFC] text-[#111114] font-bold text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSubmitting ? 'animate-spin' : ''}`} />
                <span>
                  {isSubmitting
                    ? t("Checking Status with Paymently...", "স্ট্যাটাস চেক করা হচ্ছে...")
                    : t("Check Payment Status", "পেমেন্ট স্ট্যাটাস চেক করুন")}
                </span>
              </button>
            )}

            {!showCancelConfirm ? (
              <div className="pt-2 border-t border-[#EFEFF5] flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowCancelConfirm(true)}
                  className="text-[#71717A] hover:text-rose-600 font-semibold transition-colors"
                >
                  {t("← Edit Details / Cancel", "← তথ্য পরিবর্তন / বাতিল")}
                </button>
                <button
                  type="button"
                  onClick={handleDirectCod}
                  disabled={isSubmitting}
                  className="px-3.5 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-bold flex items-center gap-1.5 transition-colors"
                >
                  <Banknote className="w-3.5 h-3.5" />
                  <span>{t("Switch to Cash on Delivery", "ক্যাশ অন ডেলিভারিতে নিন")}</span>
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-[#FAFAFC] border border-[#ECEAF3] text-xs text-left space-y-2.5">
                <p className="font-bold text-[#111114]">
                  {t(
                    "Return to checkout form? Your cart items remain safely saved.",
                    "চেকআউট ফর্মে ফিরে যেতে চান? আপনার কার্টের পণ্যগুলো সংরক্ষিত থাকবে।"
                  )}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmCancel}
                    disabled={isSubmitting}
                    className="px-4 py-2 rounded-full bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 transition-colors"
                  >
                    {t("Yes, Go Back", "হ্যাঁ, ফিরে যান")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCancelConfirm(false)}
                    className="px-4 py-2 rounded-full bg-white border border-[#E4E4EA] text-[#111114] font-bold text-xs hover:bg-[#F6F4FE]"
                  >
                    {t("Stay Here", "এখানেই থাকুন")}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================================================================== */}
        {/* STEP 3: VERIFYING LOADING VIEW                                       */}
        {/* ==================================================================== */}
        {checkoutStep === 'verifying' && (
          <div className="p-8 sm:p-10 text-center space-y-4 my-auto">
            <div className="flex justify-center">
              <AzraqBrandSymbol size="lg" className="animate-pulse" />
            </div>
            <RefreshCw className="w-7 h-7 text-[#7C3AED] animate-spin mx-auto" />
            <h2 className="text-lg font-extrabold text-[#111114]">
              {t("Verifying Payment with Paymently...", "পেমেন্টলিতে ভেরিফাই করা হচ্ছে...")}
            </h2>
            <p className="text-xs text-[#52525B] max-w-sm mx-auto leading-relaxed">
              {t(
                "Confirming your transaction directly with Paymently. Please wait a moment.",
                "পেমেন্টলির সাথে সরাসরি যোগাযোগ করে আপনার পেমেন্ট নিশ্চিত করা হচ্ছে। অনুগ্রহ করে অপেক্ষা করুন।"
              )}
            </p>
          </div>
        )}

        {/* ==================================================================== */}
        {/* STEP 4: VERIFIED PAID SUCCESS VIEW                                   */}
        {/* ==================================================================== */}
        {checkoutStep === 'paid_success' && confirmedOrder && (
          <div className="p-6 sm:p-8 text-center space-y-4 overflow-y-auto flex-1">
            <div className="flex justify-center">
              <AzraqLogo size="sm" />
            </div>
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div className="space-y-1">
              <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 uppercase tracking-wide">
                {t("PAID & VERIFIED", "পেমেন্ট সফল ও ভেরিফাইড")}
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#111114]">
                {t("Payment Successful!", "পেমেন্ট সফল হয়েছে!")}
              </h2>
              <p className="text-xs text-[#52525B] max-w-md mx-auto">
                {t(
                  "Your payment has been verified directly with Paymently. We are now preparing your order.",
                  "আপনার পেমেন্ট সফলভাবে ভেরিফাই হয়েছে। আমরা আপনার অর্ডার প্রস্তুত করছি।"
                )}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F6F4FE] border border-[#E7E2FA] text-left text-xs space-y-2 max-w-md mx-auto">
              <div className="flex justify-between">
                <span className="text-[#52525B]">{t("Order ID", "অর্ডার আইডি")}:</span>
                <span className="font-mono font-bold text-[#111114]">{confirmedOrder.id}</span>
              </div>
              {confirmedTrxId && (
                <div className="flex justify-between">
                  <span className="text-[#52525B]">{t("Transaction ID", "ট্রানজেকশন আইডি")}:</span>
                  <span className="font-mono font-bold text-[#111114]">{confirmedTrxId}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#52525B]">{t("Total Paid", "পরিশোধিত টাকা")}:</span>
                <span className="font-extrabold text-[#7C3AED] tabular-nums">{formatBdtAmount(confirmedTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#52525B]">{t("Delivery To", "প্রাপক")}:</span>
                <span className="text-[#111114] font-semibold truncate max-w-[200px]">
                  {confirmedOrder.customer_name} ({confirmedOrder.customer_phone})
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 justify-center max-w-md mx-auto pt-2">
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  setIsTrackingOpen(true);
                }}
                className="flex-1 py-3 px-5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold transition-colors"
              >
                {t("Track My Order", "অর্ডার ট্র্যাক করুন")}
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 py-3 px-5 rounded-full bg-[#F6F4FE] hover:bg-[#EAE5FC] text-[#111114] text-xs font-bold transition-colors"
              >
                {t("Continue Shopping", "আরও কেনাকাটা করুন")}
              </button>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* STEP 5: PENDING VERIFICATION VIEW (COD & MANUAL TRXID)               */}
        {/* ==================================================================== */}
        {checkoutStep === 'pending_verification' && confirmedOrder && (
          <div className="p-6 sm:p-8 text-center space-y-4 overflow-y-auto flex-1">
            <div className="flex justify-center">
              <AzraqLogo size="sm" />
            </div>
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto border ${
              confirmedOrder.payment_method === 'COD'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                : 'bg-amber-50 border-amber-200 text-amber-700'
            }`}>
              {confirmedOrder.payment_method === 'COD'
                ? <CheckCircle2 className="w-7 h-7" />
                : <Clock className="w-7 h-7" />}
            </div>

            <div className="space-y-1">
              <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                confirmedOrder.payment_method === 'COD'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}>
                {confirmedOrder.payment_method === 'COD'
                  ? t("CASH ON DELIVERY CONFIRMED", "ক্যাশ অন ডেলিভারি কনফার্ম")
                  : t("PAYMENT SUBMITTED — VERIFYING", "পেমেন্ট জমা — ভেরিফিকেশন অপেক্ষমান")}
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#111114]">
                {confirmedOrder.payment_method === 'COD'
                  ? t("Order Confirmed!", "অর্ডার কনফার্ম হয়েছে!")
                  : t("Order Placed — Verifying Payment", "অর্ডার গৃহীত — পেমেন্ট ভেরিফাই হচ্ছে")}
              </h2>
              <p className="text-xs text-[#52525B] max-w-md mx-auto leading-relaxed">
                {confirmedOrder.payment_method === 'COD'
                  ? t(
                    "Your Cash on Delivery order is confirmed and will be dispatched shortly. Please keep cash ready at delivery.",
                    "আপনার ক্যাশ অন ডেলিভারি অর্ডার কনফার্ম হয়েছে। ডেলিভারির সময় নগদ টাকা প্রদান করুন।"
                  )
                  : t(
                    "We received your order and TrxID. Our desk will verify it against Paymently and send SMS confirmation shortly.",
                    "আপনার অর্ডার ও TrxID গ্রহণ করা হয়েছে। ভেরিফিকেশন সম্পন্ন হলে SMS-এ কনফার্মেশন পাঠানো হবে।"
                  )}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F6F4FE] border border-[#E7E2FA] text-left text-xs space-y-2 max-w-md mx-auto">
              <div className="flex justify-between">
                <span className="text-[#52525B]">{t("Order ID", "অর্ডার আইডি")}:</span>
                <span className="font-mono font-bold text-[#111114]">{confirmedOrder.id}</span>
              </div>
              {confirmedTrxId && (
                <div className="flex justify-between">
                  <span className="text-[#52525B]">{t("Submitted TrxID", "প্রদত্ত TrxID")}:</span>
                  <span className="font-mono font-bold text-[#111114]">{confirmedTrxId}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#52525B]">{t("Payable Amount", "প্রদেয় পরিমাণ")}:</span>
                <span className="font-extrabold text-[#7C3AED] tabular-nums">{formatBdtAmount(confirmedTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#52525B]">{t("Payment Status", "পেমেন্ট স্ট্যাটাস")}:</span>
                <span className="font-bold text-amber-700">{confirmedOrder.payment_status}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 justify-center max-w-md mx-auto pt-2">
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  setIsTrackingOpen(true);
                }}
                className="flex-1 py-3 px-5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold transition-colors"
              >
                {t("Track My Order", "অর্ডার ট্র্যাক করুন")}
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 py-3 px-5 rounded-full bg-[#F6F4FE] hover:bg-[#EAE5FC] text-[#111114] text-xs font-bold transition-colors"
              >
                {t("Continue Shopping", "আরও কেনাকাটা করুন")}
              </button>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* STEP 6: FAILED / CANCELLED PAYMENT VIEW                              */}
        {/* ==================================================================== */}
        {checkoutStep === 'failed' && (() => {
          const isMaintenance = isStoreMaintenanceError({ code: errorCode, message: errorMessage });
          return (
            <div
              role="alertdialog"
              aria-labelledby="checkout-dialog-title"
              aria-describedby="checkout-dialog-desc"
              className="p-6 sm:p-8 text-center space-y-4 overflow-y-auto flex-1 my-auto"
            >
              <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
                <AlertCircle className="w-7 h-7" aria-hidden="true" />
              </div>

              <div className="space-y-1.5">
                <h2 id="checkout-dialog-title" className="text-xl sm:text-2xl font-extrabold text-[#111114]">
                  {isMaintenance
                    ? t("Checkout Temporarily Unavailable", "চেকআউট সাময়িকভাবে বন্ধ আছে")
                    : t("Payment Was Not Completed", "পেমেন্ট সম্পন্ন হয়নি")}
                </h2>
                <p id="checkout-dialog-desc" className="text-xs sm:text-sm text-rose-600 max-w-md mx-auto font-medium leading-relaxed">
                  {errorMessage || (isMaintenance
                    ? t("Our checkout system is temporarily unavailable due to maintenance. Your cart items are safe.", "রক্ষণাবেক্ষণের কারণে চেকআউট সাময়িকভাবে বন্ধ আছে। পণ্যগুলো কার্টে সংরক্ষিত আছে।")
                    : t("The payment was cancelled or timed out. Your items are safe in your bag.", "পেমেন্ট সম্পন্ন করা যায়নি। পণ্যগুলো কার্টে সংরক্ষিত আছে।"))}
                </p>
              </div>

              <div className="flex flex-col gap-2.5 max-w-md mx-auto pt-2">
                <button
                  type="button"
                  onClick={() => setCheckoutStep('form')}
                  className="w-full min-h-[46px] py-3 px-5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <CreditCard className="w-4 h-4 shrink-0" />
                  <span>{t(`Retry Payment (${formatBdtAmount(cartTotal)})`, `পুনরায় পেমেন্ট করুন (${formatBdtAmount(cartTotal)})`)}</span>
                </button>

                {!isMaintenance && (
                  <button
                    type="button"
                    onClick={handleDirectCod}
                    disabled={isSubmitting}
                    className="w-full min-h-[46px] py-3 px-5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <Banknote className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t("Confirm with Cash on Delivery (Zero Advance)", "ক্যাশ অন ডেলিভারিতে অর্ডার কনফার্ম করুন")}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full min-h-[44px] py-2.5 rounded-full bg-[#F6F4FE] hover:bg-[#EAE5FC] text-[#111114] text-xs font-bold transition-colors"
                >
                  {t("Close", "বন্ধ করুন")}
                </button>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
