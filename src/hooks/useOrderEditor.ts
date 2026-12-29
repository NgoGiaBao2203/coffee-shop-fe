import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/toast/useToast';
import { useSearchValidation } from '@/hooks/useSearchValidation';
import { RESPONSE_CODE } from '@/constants/messages';
import { getDrinkDetailApi, getDrinksApi } from '@/pages/drinks/api/drinksAPI';
import { isDrinkActive } from '@/pages/drinks/constants';
import type { DrinkItem, DrinkVariantItem } from '@/pages/drinks/types';
import { getTablesApi } from '@/pages/tables/api/tablesApi';
import { TABLE_STATUS, type TableItem } from '@/pages/tables/types';
import type { OrderCartLine, OrderInitialValues, OrderPayload } from '@/types/order';
import { getApiErrorCode, getApiErrorMessage } from '@/utils/apiError';
import { getOrderItemErrors } from '@/utils/orderItemErrors';
import { getResponseMessage } from '@/utils/getResponseMessage';

// Max quantity of one line (items[].quantity in POST /invoice/create, PUT /invoice/edit)
const ORDER_MAX_QUANTITY = 100;

// Tables that can take an order (same check as the backend)
const ORDER_TABLE_STATUSES = [TABLE_STATUS.AVAILABLE, TABLE_STATUS.RESERVED];

// Load free and reserved tables of the shop, sorted by number.
// The API takes one status, so there is one call for each status.
async function fetchOrderTables(shopId: string): Promise<TableItem[]> {
  const responses = await Promise.all(
    ORDER_TABLE_STATUSES.map((status) => getTablesApi({ page: 1, size: 100, shopId, status })),
  );

  return responses
    .flatMap((response) => response.items ?? [])
    .sort((a, b) => a.tableNumber - b.tableNumber);
}

// Sellable drinks of the shop via POST /drinks (search runs on the backend).
// shopId is empty for non-OWNER roles, the backend resolves their shop.
// The list API does not return variants, sizes are loaded per drink on demand.
async function fetchSellableDrinks(shopId: string, search: string): Promise<DrinkItem[]> {
  const response = await getDrinksApi({
    page: 1,
    size: 100,
    shopId,
    search,
    sortBy: 'drinkName',
    sortDirection: 'ASC',
  });

  return (response.items ?? []).filter((drink) => isDrinkActive(drink.status));
}

// Convert a price that may be formatted with commas into a number
function toNumber(value: number | string): number {
  return Number(String(value).replaceAll(',', ''));
}

// Shared state of the order forms: menu, tables, cart and the payload sent to the invoice APIs
export function useOrderEditor(open: boolean, shopId: string, initialOrder?: OrderInitialValues) {
  const toast = useToast();
  const { t } = useTranslation();
  const validateSearch = useSearchValidation();

  const [drinks, setDrinks] = useState<DrinkItem[]>([]);
  const [tables, setTables] = useState<TableItem[]>([]);
  const [cart, setCart] = useState<OrderCartLine[]>(() => initialOrder?.lines ?? []);
  const [variantsByDrink, setVariantsByDrink] = useState<Record<string, DrinkVariantItem[]>>({});
  const [variantLoadingIds, setVariantLoadingIds] = useState<string[]>([]);
  const [orderShopId, setOrderShopId] = useState('');
  const [tableId, setTableId] = useState<string | undefined>(initialOrder?.tableId);
  const [loading, setLoading] = useState(false);
  // Drink search sent to the backend and its own loading flag (the table picker keeps its data)
  const [drinkSearch, setDrinkSearch] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  // Quantity errors returned by the backend, keyed by drinkDetailId
  const [serverItemErrors, setServerItemErrors] = useState<Record<string, string>>({});

  // Load sellable drinks via the drinks API, then free and reserved tables of that drink's shop
  useEffect(() => {
    if (!open) return;

    let isMounted = true;

    const loadData = async () => {
      setLoading(true);

      let targetShopId = shopId;

      // 1. Menu
      try {
        const sellableDrinks = await fetchSellableDrinks(shopId, '');

        targetShopId = shopId || sellableDrinks[0]?.shopId || '';

        if (!isMounted) return;

        setDrinks(sellableDrinks);
        setDrinkSearch('');
        setOrderShopId(targetShopId);
      } catch (error) {
        console.error('Failed to load order drinks:', error);
        if (isMounted) toast.error(t('order.loadError'));
      }

      // 2. Free and reserved tables of the shop (a failure here must not hide the menu)
      try {
        const orderTables = targetShopId ? await fetchOrderTables(targetShopId) : [];

        if (isMounted) setTables(orderTables);
      } catch (error) {
        console.error('Failed to load order tables:', error);
        if (isMounted) toast.error(t('order.loadError'));
      }

      if (isMounted) setLoading(false);
    };

    void loadData();

    return () => {
      isMounted = false;
    };
  }, [open, shopId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Table options; the table of an edited order is busy, so it is added back to the list
  const tableOptions = useMemo(() => {
    const options = tables.map(({ tableId: value, tableNumber, status }) => ({
      value,
      label: `${t('order.table')} ${tableNumber}`,
      isReserved: status === TABLE_STATUS.RESERVED,
    }));

    if (initialOrder && !tables.some((table) => table.tableId === initialOrder.tableId)) {
      options.unshift({
        value: initialOrder.tableId,
        label: `${t('order.table')} ${initialOrder.tableNumber ?? ''}`.trim(),
        isReserved: false,
      });
    }

    return options;
  }, [tables, initialOrder, t]);

  // Search drinks on the backend (POST /drinks with search); the interceptor shows API errors
  const handleDrinkSearch = async (keyword: string) => {
    if (!validateSearch(keyword)) return;

    const search = keyword.trim();

    setDrinkSearch(search);
    setSearchLoading(true);

    try {
      setDrinks(await fetchSellableDrinks(shopId, search));
    } catch (error) {
      console.error('Failed to search order drinks:', error);
    } finally {
      setSearchLoading(false);
    }
  };

  const totalAmount = useMemo(
    () => cart.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0),
    [cart],
  );

  // Quantity error per cart line: backend error first, otherwise the max check
  // (an old invoice may still hold more than the max and must be reduced before saving)
  const itemErrors = useMemo(() => {
    const errors: Record<string, string> = {};

    cart.forEach(({ drinkDetailId, quantity }) => {
      const error =
        serverItemErrors[drinkDetailId] ??
        (quantity > ORDER_MAX_QUANTITY
          ? t('order.quantityMax', { max: ORDER_MAX_QUANTITY })
          : undefined);

      if (error) errors[drinkDetailId] = error;
    });

    return errors;
  }, [cart, serverItemErrors, t]);

  const clearServerItemError = (drinkDetailId: string) => {
    setServerItemErrors((prev) => {
      if (!(drinkDetailId in prev)) return prev;

      const next = { ...prev };
      delete next[drinkDetailId];
      return next;
    });
  };

  // Load sizes and prices of a drink via the drink detail API (cached per drink); returns them
  const loadVariants = async (drinkId: string): Promise<DrinkVariantItem[]> => {
    const cached = variantsByDrink[drinkId];

    if (cached) return cached;
    if (variantLoadingIds.includes(drinkId)) return [];

    setVariantLoadingIds((prev) => [...prev, drinkId]);

    try {
      const response = await getDrinkDetailApi(drinkId);
      const variants = response.item?.variants ?? [];

      setVariantsByDrink((prev) => ({ ...prev, [drinkId]: variants }));
      return variants;
    } catch (error) {
      console.error('Failed to load drink variants:', error);
      toast.error(t('order.loadError'));
      return [];
    } finally {
      setVariantLoadingIds((prev) => prev.filter((id) => id !== drinkId));
    }
  };

  // Add one cup of the chosen drink size, or increase its quantity (up to the max per line)
  const handleAddItem = (drink: DrinkItem, variant: DrinkVariantItem) => {
    const existingLine = cart.find((line) => line.drinkDetailId === variant.drinkDetailId);

    if (existingLine && existingLine.quantity >= ORDER_MAX_QUANTITY) {
      handleQuantityOverMax();
      return;
    }

    clearServerItemError(variant.drinkDetailId);

    setCart((prev) => {
      const existing = prev.find((line) => line.drinkDetailId === variant.drinkDetailId);

      if (existing) {
        return prev.map((line) =>
          line.drinkDetailId === variant.drinkDetailId
            ? { ...line, quantity: Math.min(line.quantity + 1, ORDER_MAX_QUANTITY) }
            : line,
        );
      }

      return [
        ...prev,
        {
          drinkDetailId: variant.drinkDetailId,
          drinkName: drink.drinkName,
          size: variant.size,
          unitPrice: toNumber(variant.price),
          quantity: 1,
        },
      ];
    });
  };

  // Update one field of a cart line
  const updateLine = (drinkDetailId: string, changes: Partial<OrderCartLine>) => {
    setCart((prev) =>
      prev.map((line) => (line.drinkDetailId === drinkDetailId ? { ...line, ...changes } : line)),
    );
  };

  const handleQuantityChange = (drinkDetailId: string, quantity: number) => {
    clearServerItemError(drinkDetailId);
    updateLine(drinkDetailId, { quantity });
  };

  const handleQuantityOverMax = () =>
    toast.warning(t('order.quantityMax', { max: ORDER_MAX_QUANTITY }), { key: 'quantityMax' });

  const handleNoteChange = (drinkDetailId: string, note: string) =>
    updateLine(drinkDetailId, { note });

  const handleRemoveItem = (drinkDetailId: string) => {
    clearServerItemError(drinkDetailId);
    setCart((prev) => prev.filter((line) => line.drinkDetailId !== drinkDetailId));
  };

  const reset = () => {
    setCart(initialOrder?.lines ?? []);
    setTableId(initialOrder?.tableId);
    setServerItemErrors({});
  };

  // Show an ER008 of the invoice create/edit APIs (suppressed in the interceptor):
  // items[i].quantity errors on their cart lines, any other rule (table, price...) as a toast
  const handleOrderError = (error: unknown) => {
    if (getApiErrorCode(error) !== RESPONSE_CODE.INVALID_REQUEST) return;

    const errors = getOrderItemErrors(error);

    if (errors.length === 0) {
      toast.error(getApiErrorMessage(error));
      return;
    }

    const next: Record<string, string> = {};

    errors.forEach(({ index, code }) => {
      const line = cart[index];

      if (!line) return;

      next[line.drinkDetailId] =
        code === RESPONSE_CODE.SIZE_MAX
          ? t('order.quantityMax', { max: ORDER_MAX_QUANTITY })
          : getResponseMessage(code);
    });

    setServerItemErrors(next);
    toast.error(t('order.itemsInvalid'));
  };

  // Validate the form and build the invoice payload; returns null (with a warning) when invalid
  const buildOrderPayload = (): OrderPayload | null => {
    if (!tableId) {
      toast.warning(t('order.tableRequired'));
      return null;
    }

    if (cart.length === 0 || !orderShopId) {
      toast.warning(t('order.itemsRequired'));
      return null;
    }

    if (Object.keys(itemErrors).length > 0) {
      toast.warning(t('order.itemsInvalid'));
      return null;
    }

    return {
      shopId: orderShopId,
      tableId,
      items: cart.map(({ drinkDetailId, quantity, unitPrice, note }) => ({
        drinkDetailId,
        quantity,
        unitPrice,
        note: note?.trim() || undefined,
      })),
    };
  };

  // Why the order cannot be submitted (undefined = it can)
  const getSubmitDisabledReason = (): string | undefined => {
    if (cart.length === 0) return t('order.itemsRequired');
    if (!tableId) return t('order.tableRequired');
    return undefined;
  };

  return {
    drinks,
    variantsByDrink,
    variantLoadingIds,
    tableOptions,
    cart,
    tableId,
    loading,
    drinkSearch,
    searchLoading,
    totalAmount,
    itemErrors,
    // Order can be submitted once it has a table and at least one item
    canSubmit: cart.length > 0 && !!tableId,
    // Shown as the tooltip of the disabled submit button
    submitDisabledReason: getSubmitDisabledReason(),
    setTableId,
    loadVariants,
    handleDrinkSearch,
    handleAddItem,
    handleQuantityChange,
    handleQuantityOverMax,
    handleNoteChange,
    handleRemoveItem,
    reset,
    buildOrderPayload,
    handleOrderError,
  };
}

export type OrderEditorState = ReturnType<typeof useOrderEditor>;
