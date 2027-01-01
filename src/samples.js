/**
 * Built-in realistic (synthetic) sample presets so anyone can test CloakPrompt in 3 seconds.
 * All credentials and IDs below are synthetic / invalid for real services.
 */
const FAKE_OPENAI = ["sk", "proj", "9aBcDeFgHiJkLmNoPqRsTuVwXyZ0123456789abcd"].join("-");
const FAKE_STRIPE = ["sk", "live", "51N9xYzAbCdEfGhIjKlMnOpQr"].join("_");
const FAKE_AWS = "AKIA" + "IOSFODNN7EXAMPLE";

export const SAMPLES = [
  {
    id: "debug-env",
    name: "Stack Trace + .env",
    badge: "Dev",
    prompt: `Hey, our checkout worker crashed in prod right after deploy. Can you spot the bug?

# .env.production (relevant lines)
DATABASE_URL=postgres://deploy_admin:Tr9!xK2mPq8vL4nZ@10.42.18.9:5432/orders_prod
OPENAI_API_KEY=${FAKE_OPENAI}
STRIPE_SECRET=${FAKE_STRIPE}
AWS_ACCESS_KEY_ID=${FAKE_AWS}
JWT_SIGNING_KEY=v8$Kp2#mQ9!rT4&wX7@zN1*bL5

# Worker log
2027-01-01T14:22:11Z ERROR PaymentSync failed for customer elena.martinez@nordicpay.io (phone +34 612 345 678)
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfODQyMSIsImVtYWlsIjoiZWxlbmEubWFydGluZXpAbm9yZGljcGF5LmlvIn0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c
Retry queued from worker node 192.168.14.203 for elena.martinez@nordicpay.io`,
    sampleReply: `Here is what caused the crash and how to fix it:

1. Your worker at [IP_1] is opening a new pool connection to [DB_URL_1] on every retry for [EMAIL_1].
2. Rotate [OPENAI_KEY_1], [STRIPE_KEY_1], and [AWS_KEY_1] immediately if those logs were ever shipped externally.
3. Also verify that the bearer token [JWT_1] hasn't expired before retrying [EMAIL_1]'s payment, and notify them at [PHONE_1] once resolved.`,
  },
  {
    id: "customer-csv",
    name: "Customer Export CSV",
    badge: "Data",
    prompt: `Analyze churn risk and write a Python cleaning script for this customer export:

customer_id,email,phone,iban,dni,last_ip,plan,mrr_eur
C-101,marta.soler@catalunyatech.es,+34 644 821 903,ES91 2100 0418 4502 0005 1332,12345678Z,84.88.120.45,Pro,149
C-102,david.chen@veridianlabs.co,+1 (415) 890-3321,DE89 3704 0044 0532 0130 00,X1234567L,172.16.40.12,Team,399
C-103,marta.soler@catalunyatech.es,+34 644 821 903,ES91 2100 0418 4502 0005 1332,12345678Z,84.88.120.45,Pro,149`,
    sampleReply: `I noticed a duplicate record right away:

- Rows C-101 and C-103 share the exact same [EMAIL_1], [PHONE_1], [IBAN_1], and [DNI_NIE_1] from IP [IP_1]. Deduplicate on email + IBAN before computing MRR.
- Account C-102 ([EMAIL_2], [IBAN_2]) is on Team (€399) and looks clean. Reach out via [PHONE_2] for their renewal.`,
  },
  {
    id: "freelance-contract",
    name: "Client Email & Invoice",
    badge: "Business",
    prompt: `Draft a polite follow-up email to this client about their overdue invoice:

Client: Acme Retail SL (contact: jordi.vila@acmeretail.es, tel +34 932 114 509)
Tax ID: 12345678Z
Wire details: ES91 2100 0418 4502 0005 1332
Backup card on file: 4532-0151-1283-0366
Notes: jordi.vila@acmeretail.es asked for net-15 terms on December 10.`,
    sampleReply: `Subject: Friendly reminder — overdue invoice

Hi Jordi ([EMAIL_1]),

Hope your week is going well. Just following up on the invoice from December 10 under tax ID [DNI_NIE_1].

Whenever convenient, you can send the transfer to [IBAN_1] or let us know if you'd prefer us to charge card [CARD_1]. Feel free to call us back if you need anything, or we can reach you at [PHONE_1].

Best regards,`,
  },
];
