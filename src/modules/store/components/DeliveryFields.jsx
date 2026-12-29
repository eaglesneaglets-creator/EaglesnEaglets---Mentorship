import PropTypes from 'prop-types';

const FIELDS = [
  { name: 'phone', label: 'Phone number', autoComplete: 'tel', required: true },
  { name: 'street', label: 'Street address or landmark', autoComplete: 'street-address', required: true },
  { name: 'city', label: 'Town or city', autoComplete: 'address-level2', required: true },
  { name: 'region', label: 'Region', autoComplete: 'address-level1' },
];

/** Uncontrolled inputs: the surrounding form reads them with FormData on submit. */
const DeliveryFields = ({ className = '' }) => (
  <fieldset className={`space-y-3 ${className}`}>
    <legend className="font-semibold text-slate-900 text-sm mb-2">Delivery details</legend>
    {FIELDS.map(({ name, label, ...input }) => (
      <label key={name} className="block text-xs font-medium text-slate-600">
        {label}{!input.required && ' (optional)'}
        <input
          name={name}
          maxLength={name === 'phone' ? 30 : 100}
          {...input}
          className="mt-1 w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
        />
      </label>
    ))}
  </fieldset>
);

DeliveryFields.propTypes = { className: PropTypes.string };

export default DeliveryFields;
