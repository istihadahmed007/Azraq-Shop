const sdk = 'https://digi.vartualtutor.com/api/integrations/sdk/nexus.js';
const submitted = new Set();

// The SDK copies the complete URL and referrer. Only allow clean homepage visits.
function safePage() {
  const home = location.origin + '/';
  return location.href === home && (!document.referrer || document.referrer === home);
}

export function contactField(value) {
  if (/^[^\s@:]+@[^\s@]+\.[a-z]{2,}$/i.test(value)) return 'email';
  if (/^(?:\+?88)?01[3-9]\d{8}$/.test(value)) return 'phone';
}

// Runs before Nexus's document capture listener, even before React onSubmit.
// Only opt in forms with a single contact input and no other SDK-readable fields.
function prepareCapture(event) {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  form.dataset.nexusIgnore = 'true';
  if (form.dataset.nexusForm !== 'azraq-signup' || !safePage()) return;

  const input = form.querySelector('input[type="text"][data-nexus-contact="true"]');
  if (!input || input.disabled || input.form !== form ||
      Array.from(form.elements).some(el => el !== input && (el.name || el.id))) return;

  const value = input.value.trim();
  const field = contactField(value);
  if (!field) return;
  const identity = field === 'phone' ? value.slice(-11) : value.toLowerCase();
  if (submitted.has(identity)) return;

  submitted.add(identity);
  input.name = field;
  form.dataset.nexusIgnore = 'false';
}

export function initNexus() {
  const key = import.meta.env.VITE_NEXUS_API_KEY?.trim();
  if (!key || key === 'nc_live_YOUR_ACTUAL_KEY' ||
      location.origin !== 'https://azraq.azraqtrips.com') return;
  try {
    if (window.NexusConnect || document.querySelector(`script[src="${sdk}"]`)) return;
    const script = document.createElement('script');
    script.async = true;
    script.src = sdk;
    script.dataset.apiKey = key;
    script.dataset.resourceId = '7b34c5e1-22d0-4fe5-834a-598aeb282f0b';
    script.dataset.autoCapture = 'true';
    document.addEventListener('submit', prepareCapture, true);
    document.head.appendChild(script);
  } catch {
    // Storefront startup and form handling must remain independent of Nexus.
  }
}
