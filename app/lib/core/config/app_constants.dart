const String defaultTimeZone = 'Asia/Kathmandu';
const String defaultCurrency = 'NPR';

const List<String> gatewayProviders = ['esewa', 'khalti', 'fonepay', 'stripe'];

const List<String> settlementMethods = [
  'card_terminal',
  'bank_transfer',
  'esewa',
  'khalti',
  'fonepay',
  'stripe',
];

const Map<String, String> paymentMethodLabels = {
  'cash': 'Cash',
  'card_terminal': 'Card terminal',
  'bank_transfer': 'Bank transfer',
  'esewa': 'eSewa',
  'khalti': 'Khalti',
  'fonepay': 'Fonepay',
  'stripe': 'Stripe',
};
