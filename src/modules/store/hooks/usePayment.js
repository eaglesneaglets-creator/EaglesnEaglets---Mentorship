import { useEffect, useState } from 'react';
import StoreService from '../services/store-service';

/**
 * usePayment sends the customer to Paystack's hosted payment page.
 *
 * The backend creates the transaction, so the page must open the URL Paystack
 * returned. Passing the same reference to the inline popup would create it a
 * second time, which Paystack rejects as "Duplicate Transaction Reference".
 *
 * After paying, Paystack returns the customer to /store/orders/<id>?verify=1.
 */
export function usePayment(order) {
    const [isInitializing, setIsInitializing] = useState(false);
    const [error, setError] = useState(null);

    // Browsers can restore this page as it was when the customer presses Back.
    useEffect(() => {
        const reset = (event) => { if (event.persisted) setIsInitializing(false); };
        window.addEventListener('pageshow', reset);
        return () => window.removeEventListener('pageshow', reset);
    }, []);

    const startPayment = async () => {
        setIsInitializing(true);
        setError(null);
        try {
            const res = await StoreService.initializePayment(order.id);
            window.location.assign(res.data.authorization_url);
        } catch (err) {
            setError(err.message || 'Could not start the payment. Please try again.');
            setIsInitializing(false);
        }
    };

    return { startPayment, isInitializing, error };
}
