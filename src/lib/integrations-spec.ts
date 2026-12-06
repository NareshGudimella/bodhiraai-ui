// not in legacy: provider credentials moved from env vars to /super/integrations. Client-safe (no secrets).
export type IntegrationField = {
  name: string;
  label: string;
  kind?: 'text' | 'int' | 'secret' | 'bool' | 'select' | 'url';
  hint?: string;
  placeholder?: string;
  maxLength?: number;
  /** HTML `pattern` (the API's regex without anchors). */
  pattern?: string;
  min?: number;
  max?: number;
  options?: [string, string][];
  /** payments: shown only for this gateway */
  gateway?: string;
  /** secret: a multi-line field that can also be filled from a chosen .json file (read in the browser, never uploaded). Not in legacy (2026-12-06). */
  multiline?: boolean;
  /** secret: the name of a saved plain value to show once it is set, e.g. "Configured · <client_email>". */
  shows?: string;
  /** A sub-heading shown above this field (not in legacy, 2026-12-06). */
  section?: string;
  /** Needed for the provider to count as configured (the API's isConfigured). */
  required?: boolean;
};

/** Presentation for the integrations page (not in legacy). */
export type IntegrationMeta = { icon: string; powers: string[]; fallback: string; docs?: [string, string] };

/** Bucket names (3 to 63 lowercase letters, digits and dashes). */
const BUCKET = '[a-z0-9][a-z0-9\\-]{1,61}[a-z0-9]';

export const PROVIDERS = ['storage', 'sms', 'whatsapp', 'firebase', 'payments', 'ai'] as const;
export type ProviderKey = (typeof PROVIDERS)[number];

export const INTEGRATIONS: Record<ProviderKey, { title: string; blurb: string; fields: IntegrationField[]; test?: string; meta: IntegrationMeta }> = {
  storage: {
    title: 'Storage (Cloudflare R2 or AWS S3)',
    blurb: 'Where uploads and lesson files are kept. Uploads need it.',
    fields: [
      { name: 'account_id', label: 'Account ID', maxLength: 64, pattern: '[A-Za-z0-9]+', hint: 'Cloudflare R2: set this, leave Region empty' },
      { name: 'region', label: 'Region', maxLength: 32, pattern: '[a-z0-9\\-]+', placeholder: 'ap-south-1', hint: 'AWS S3: set this, leave Account ID empty' },
      { name: 'endpoint', label: 'Endpoint', kind: 'url', maxLength: 190, hint: 'Optional: another S3-compatible server, e.g. MinIO (http://localhost:9000) for local development' },
      { name: 'access_key_id', required: true, label: 'Access key ID', maxLength: 190 },
      { name: 'secret_access_key', required: true, label: 'Secret access key', kind: 'secret', maxLength: 500 },
      { name: 'bucket', required: true, label: 'Bucket', maxLength: 63, pattern: BUCKET },
      { name: 'public_url', required: true, label: 'Public URL', kind: 'url', maxLength: 190 },
      { name: 'private_bucket', required: true, label: 'Private bucket', maxLength: 63, pattern: BUCKET, hint: 'Signed links only: submissions, photos, invoices, lesson files' },
      { name: 'video_bucket', label: 'Video bucket', maxLength: 63, pattern: BUCKET, hint: 'Optional, private: lesson videos waiting to be transcoded (else the private bucket)' },
    ],
    test: 'Test connection',
    meta: { icon: '☁️', powers: ['Lesson files and videos', 'Uploads and photos', 'Invoices'], fallback: 'Uploads are refused (503) until storage is configured.', docs: ['Cloudflare R2 dashboard', 'https://dash.cloudflare.com/?to=/:account/r2/overview'] },
  },
  sms: {
    title: 'SMS (MSG91)',
    blurb: 'One-time codes and notifications by SMS.',
    fields: [
      { name: 'enabled', label: 'SMS enabled', kind: 'bool', required: true },
      { name: 'auth_key', required: true, label: 'Auth key', kind: 'secret', maxLength: 200 },
      { name: 'sender_id', label: 'Sender ID', maxLength: 11, pattern: '[A-Za-z0-9]+', hint: 'Up to 11 letters and digits' },
      { name: 'template_id', required: true, label: 'Template ID', maxLength: 64, pattern: '[A-Za-z0-9]+', hint: 'Required when SMS is enabled' },
    ],
    test: 'Send test SMS',
    meta: { icon: '📱', powers: ['Test SMS only (phone sign-in codes go out on WhatsApp since 2026-12-06)'], fallback: 'Nothing depends on it.', docs: ['MSG91 control panel', 'https://control.msg91.com/'] },
  },
  // not in legacy (2026-12-05): WhatsApp through CM.com Business Messaging.
  whatsapp: {
    title: 'WhatsApp (CM.com)',
    blurb: 'WhatsApp messages through CM.com Business Messaging.',
    fields: [
      { name: 'enabled', label: 'WhatsApp enabled', kind: 'bool', required: true },
      { name: 'account_id', label: 'Account ID', maxLength: 64, pattern: '[A-Za-z0-9\\-]+', hint: 'Your CM.com account ID (for reference)' },
      { name: 'api_key', required: true, label: 'API key (product token)', kind: 'secret', maxLength: 200 },
      { name: 'namespace', required: true, label: 'Template namespace', maxLength: 64, pattern: '[A-Za-z0-9_\\-]+', hint: 'facebook_namespace_id from CM.com' },
      { name: 'sender', required: true, label: 'WhatsApp Business number', maxLength: 20, placeholder: '+91 91334 56737', hint: 'The number onboarded in CM.com that messages are sent from (CM.com requires it)' },
      // not in legacy (2026-12-06): variables, category and "when" under each template come from the API (WHATSAPP_TEMPLATES), so they can't drift from the code.
      { name: 'test_template', section: 'Templates', label: 'Test template name', maxLength: 100, pattern: '[a-z0-9_]+', hint: 'An approved template with no variables. Empty: a plain text test, which only reaches a number that messaged you in the last 24 hours' },
      { name: 'invite_template', label: 'Invite template name', maxLength: 100, pattern: '[a-z0-9_]+', hint: 'For invites of students, teachers and parents. Empty: invites go by email only' },
      { name: 'invite_app_link', label: 'Invite template has {{4}}, the app link', kind: 'bool', hint: 'Turn on only after CM.com approves an invite template with a 4th body variable: the app install link (Android and iPhone go to the store). Off: the invite has 3 variables' },
      { name: 'verify_template', label: 'Verification code template name', maxLength: 100, pattern: '[a-z0-9_]+', hint: 'An approved AUTHENTICATION template with a copy-code button. Empty: phone verification is unavailable' },
      { name: 'payment_template', label: 'Payment confirmation template name', maxLength: 100, pattern: '[a-z0-9_]+', hint: 'Empty: only the invoice template (if any) is sent' },
      { name: 'invoice_template', label: 'Invoice template name', maxLength: 100, pattern: '[a-z0-9_]+', hint: 'With only one of the payment and invoice templates set, just that one message is sent' },
      { name: 'welcome_template', label: 'Welcome template name', maxLength: 100, pattern: '[a-z0-9_]+', hint: 'Empty: no WhatsApp for this event' },
      { name: 'password_changed_template', label: 'Password changed template name', maxLength: 100, pattern: '[a-z0-9_]+', hint: 'Empty: no WhatsApp for this event' },
      { name: 'account_ready_template', label: 'Account ready template name', maxLength: 100, pattern: '[a-z0-9_]+', hint: 'Empty: no WhatsApp for this event' },
      { name: 'payment_failed_template', label: 'Payment failed template name', maxLength: 100, pattern: '[a-z0-9_]+', hint: 'Empty: no WhatsApp for this event' },
      { name: 'plan_reminder_template', label: 'Plan ending soon template name', maxLength: 100, pattern: '[a-z0-9_]+', hint: 'Empty: no WhatsApp for this event' },
      { name: 'plan_ended_template', label: 'Plan ended template name', maxLength: 100, pattern: '[a-z0-9_]+', hint: 'Empty: no WhatsApp for this event' },
      { name: 'plan_activated_template', label: 'Plan activated template name', maxLength: 100, pattern: '[a-z0-9_]+', hint: 'Empty: no WhatsApp for this event' },
      { name: 'language', label: 'Template language (all templates)', maxLength: 10, pattern: '[a-z]{2}(_[A-Z]{2})?', placeholder: 'en' },
    ],
    test: 'Send test WhatsApp',
    meta: { icon: '💬', powers: ['Phone sign-in codes (OTP), sign-up and phone verification codes', 'WhatsApp messages to parents, students and staff'], fallback: 'No WhatsApp messages are sent; phone sign-in is unavailable in production (email sign-in still works).', docs: ['CM.com WhatsApp docs', 'https://docs.cm.com/messaging/whatsapp'] },
  },
  // not in legacy (2026-12-06): push notifications through Firebase Cloud Messaging.
  firebase: {
    title: 'Push notifications (Firebase)',
    blurb: 'Push notifications to the mobile apps through Firebase Cloud Messaging.',
    fields: [
      { name: 'enabled', label: 'Push notifications enabled', kind: 'bool', required: true },
      { name: 'project_id', required: true, label: 'Firebase project ID', maxLength: 40, pattern: '[a-z0-9\\-]{4,40}', hint: 'Filled from the key file when you choose or paste it' },
      { name: 'service_account', required: true, label: 'Service account JSON (Firebase → Project settings → Service accounts → Generate new private key)', kind: 'secret', multiline: true, shows: 'client_email', maxLength: 5000 },
    ],
    test: 'Test service account',
    meta: { icon: '🔔', powers: ['Push notifications on the student, teacher and parent apps'], fallback: 'No push notifications are sent; notifications still appear in the app.', docs: ['Firebase console', 'https://console.firebase.google.com/'] },
  },
  payments: {
    title: 'Payments',
    blurb: 'The gateway that takes subscription payments.',
    fields: [
      {
        name: 'gateway',
        label: 'Gateway',
        kind: 'select',
        options: [['razorpay', 'Razorpay'], ['stripe', 'Stripe'], ['none', 'None']],
      },
      { name: 'razorpay_merchant_id', label: 'Razorpay merchant ID', maxLength: 32, pattern: '[A-Za-z0-9]+', gateway: 'razorpay', hint: 'For reference: Razorpay Dashboard → Account & Settings' },
      { name: 'razorpay_key_id', required: true, label: 'Razorpay key ID', maxLength: 190, pattern: 'rzp_[A-Za-z0-9_]+', gateway: 'razorpay' },
      { name: 'razorpay_key_secret', required: true, label: 'Razorpay key secret', kind: 'secret', maxLength: 500, gateway: 'razorpay' },
      { name: 'razorpay_webhook_secret', label: 'Razorpay webhook secret', kind: 'secret', maxLength: 500, gateway: 'razorpay' },
      { name: 'stripe_secret', required: true, label: 'Stripe secret key', kind: 'secret', maxLength: 500, gateway: 'stripe' },
      { name: 'stripe_webhook_secret', label: 'Stripe webhook secret', kind: 'secret', maxLength: 500, gateway: 'stripe' },
      // not in legacy: production refuses demo checkout (no payment) unless this is on.
      { name: 'allow_demo', label: 'Allow demo checkout in production', kind: 'bool', hint: 'Plans activate without payment while no gateway has keys. Leave off in production.' },
    ],
    test: 'Test gateway',
    meta: { icon: '💳', powers: ['Individual plan checkout', 'Payment webhooks'], fallback: 'Checkout runs in demo mode; production refuses it unless demo checkout is allowed.', docs: ['Razorpay API keys', 'https://dashboard.razorpay.com/app/keys'] },
  },
  ai: {
    title: 'AI tutor (Anthropic)',
    blurb: 'Model and limits for the AI tutor.',
    fields: [
      { name: 'api_key', required: true, label: 'API key', kind: 'secret', maxLength: 500 },
      { name: 'model', label: 'Model', maxLength: 100, pattern: '[A-Za-z0-9._:@\\-]+', placeholder: 'claude-opus-5-5' },
      { name: 'max_tokens', label: 'Max tokens', kind: 'int', min: 1, max: 64000 },
      { name: 'daily_token_limit', label: 'Daily token limit', kind: 'int', min: 1, max: 100000000 },
    ],
    test: 'Test key',
    meta: { icon: '✨', powers: ['AI tutor chat', 'Doubt solver'], fallback: 'The tutor answers with canned replies.', docs: ['Anthropic Console keys', 'https://console.anthropic.com/settings/keys'] },
  },
};
