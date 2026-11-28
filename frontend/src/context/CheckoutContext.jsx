import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

const CheckoutContext = createContext(null);

const emptyAddress = {
  line1: "",
  line2: "",
  line3: "",
  city: "",
  state: "",
  pincode: "",
};

export const CheckoutProvider = ({ children }) => {
  const [checkoutItems, setCheckoutItems] = useState([]);
  const [checkoutTotal, setCheckoutTotal] = useState(0);
  const [checkoutItemCount, setCheckoutItemCount] = useState(0);
  const [address, setAddress] = useState(emptyAddress);

  const startCheckout = useCallback(
    ({ items = [], totalPrice = 0, itemCount = 0 } = {}) => {
      setCheckoutItems(items);
      setCheckoutTotal(totalPrice);
      setCheckoutItemCount(
        itemCount || items.reduce((sum, i) => sum + (i.quantity || 0), 0)
      );
    },
    []
  );

  const clearCheckout = useCallback(() => {
    setCheckoutItems([]);
    setCheckoutTotal(0);
    setCheckoutItemCount(0);
  }, []);

  const updateAddressField = useCallback((name, value) => {
    setAddress((prev) => ({ ...prev, [name]: value }));
  }, []);

  const setAddressFromUser = useCallback((userAddress) => {
    setAddress({
      ...emptyAddress,
      ...(userAddress || {}),
    });
  }, []);

  const value = useMemo(
    () => ({
      checkoutItems,
      checkoutTotal,
      checkoutItemCount,
      address,
      emptyAddress,
      startCheckout,
      clearCheckout,
      setAddress,
      updateAddressField,
      setAddressFromUser,
    }),
    [
      checkoutItems,
      checkoutTotal,
      checkoutItemCount,
      address,
      startCheckout,
      clearCheckout,
      updateAddressField,
      setAddressFromUser,
    ]
  );

  return (
    <CheckoutContext.Provider value={value}>{children}</CheckoutContext.Provider>
  );
};

export const useCheckout = () => {
  const ctx = useContext(CheckoutContext);
  if (!ctx) {
    throw new Error("useCheckout must be used within CheckoutProvider");
  }
  return ctx;
};
