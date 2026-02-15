
import { Transaction, MovementType, CustomerSummary, BasketBalance } from './types';
import { BASKET_LIST } from './constants';

export const formatPersianDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleString('fa-IR');
};

export const calculateCustomerSummary = (
  customerName: string,
  customerId: string,
  transactions: Transaction[]
): CustomerSummary => {
  const customerTx = transactions.filter(t => t.customerId === customerId);
  
  const dynamicBasketTypes = new Set<string>(BASKET_LIST);
  customerTx.forEach(tx => {
    Object.keys(tx.quantities).forEach(k => {
      if (tx.quantities[k] > 0) dynamicBasketTypes.add(k);
    });
  });

  const balances: BasketBalance[] = Array.from(dynamicBasketTypes).map(bt => {
    let outCount = 0;
    let inCount = 0;
    
    customerTx.forEach(tx => {
      const qty = tx.quantities[bt] || 0;
      if (tx.type === MovementType.OUT) outCount += qty;
      else inCount += qty;
    });
    
    return {
      basketType: bt,
      out: outCount,
      in: inCount,
      remaining: outCount - inCount
    };
  });

  balances.sort((a, b) => {
    const aIndex = BASKET_LIST.indexOf(a.basketType as any);
    const bIndex = BASKET_LIST.indexOf(b.basketType as any);
    if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
    if (aIndex !== -1) return -1;
    if (bIndex !== -1) return 1;
    return a.basketType.localeCompare(b.basketType);
  });

  const totalOut = balances.reduce((acc, curr) => acc + curr.out, 0);
  const totalIn = balances.reduce((acc, curr) => acc + curr.in, 0);

  return {
    customerName,
    totalOut,
    totalIn,
    totalRemaining: totalOut - totalIn,
    balances
  };
};
