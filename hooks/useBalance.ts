import { useState, useEffect, useCallback } from 'react';
import db from '../services/database';

export interface CurrencyBalance {
  code: string;
  symbol: string;
  subtotal: number;
  subtotalUSD: number; // 👈 NUEVO CAMPO AÑADIDO
}

export interface TransactionRecord {
  id: number;
  amount: number;
  description: string;
  category_name: string;
  type: string;
  currency_code: string;
  currency_symbol: string;
}

export const useBalance = () => {
  const [totalUSD, setTotalUSD] = useState(0);
  const [balances, setBalances] = useState<CurrencyBalance[]>([]);

  const [recentActivity, setRecentActivity] = useState<TransactionRecord[]>([]);

  const fetchBalance = useCallback(() => {
    // 1. Calcular el BALANCE GLOBAL EN USD
    // Suma los ingresos y resta los gastos, convirtiendo todo según la tasa de cada moneda
    const globalResult = db.getFirstSync<{ total: number }>(`
      SELECT SUM(
        CASE 
          WHEN cat.type = 'income' THEN t.amount 
          ELSE -t.amount 
        END / cur.exchange_rate
      ) as total
      FROM transactions t
      JOIN categories cat ON t.category_id = cat.id
      JOIN currencies cur ON t.currency_id = cur.id
    `);
    
    setTotalUSD(globalResult?.total || 0);

    // 2. Calcular los SALDOS POR MONEDA (Los "Bolsillos")
    // Suma y resta agrupadamente sin hacer conversión
    // 2. Actualizamos la consulta de los saldos por moneda
    const balancesResult = db.getAllSync<CurrencyBalance>(`
      SELECT 
        cur.code, 
        cur.symbol,
        SUM(
          CASE 
            WHEN cat.type = 'income' THEN t.amount 
            ELSE -t.amount 
          END
        ) as subtotal,
        -- 👇 Calculamos el equivalente en USD directamente en la base de datos 👇
        SUM(
          CASE 
            WHEN cat.type = 'income' THEN t.amount 
            ELSE -t.amount 
          END
        ) / cur.exchange_rate as subtotalUSD
      FROM transactions t
      JOIN categories cat ON t.category_id = cat.id
      JOIN currencies cur ON t.currency_id = cur.id
      GROUP BY cur.code, cur.symbol, cur.exchange_rate
    `);

    setBalances(balancesResult || []);

    const activityResult = db.getAllSync<TransactionRecord>(`
        SELECT 
          t.id, t.amount, t.description, 
          cat.name as category_name, cat.type, 
          cur.code as currency_code, cur.symbol as currency_symbol
        FROM transactions t
        JOIN categories cat ON t.category_id = cat.id
        JOIN currencies cur ON t.currency_id = cur.id
        ORDER BY t.id DESC 
        LIMIT 5
      `);
      setRecentActivity(activityResult || []);
  }, []);


  useEffect(() => {
    fetchBalance();
  }, [fetchBalance]);

  return { totalUSD, balances, recentActivity, refresh: fetchBalance };
};