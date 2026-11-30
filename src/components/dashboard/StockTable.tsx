import SearchIcon from '@mui/icons-material/Search';
import {
  Box,
  InputAdornment,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  TextField,
  Typography,
} from '@mui/material';
import { useMemo, useState } from 'react';

import type { Pallet } from '../../api/types';
import { formatDateTime, formatNumber } from '../../lib/format';

type SortKey = 'location' | 'pallet_number' | 'product_name' | 'quantity' | 'loaded_at';

const COLUMNS: { key: SortKey; label: string; align?: 'right' }[] = [
  { key: 'location', label: 'Location' },
  { key: 'pallet_number', label: 'Pallet' },
  { key: 'product_name', label: 'Product' },
  { key: 'quantity', label: 'Qty', align: 'right' },
  { key: 'loaded_at', label: 'Loaded' },
];

export default function StockTable({ pallets }: { pallets: Pallet[] }) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('location');
  const [direction, setDirection] = useState<'asc' | 'desc'>('asc');

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = needle
      ? pallets.filter((p) =>
          [p.location, p.pallet_number, p.barcode, p.product_name].some((v) => v.toLowerCase().includes(needle)),
        )
      : pallets;
    const sorted = [...filtered].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const result = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
      return direction === 'asc' ? result : -result;
    });
    return sorted;
  }, [pallets, query, sortKey, direction]);

  const toggleSort = (key: SortKey) => {
    if (key === sortKey) setDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setDirection('asc');
    }
  };

  return (
    <Box>
      <TextField
        size="small"
        placeholder="Search location, pallet, barcode or product"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        sx={{ mb: 2, width: { xs: '100%', sm: 360 } }}
        slotProps={{
          htmlInput: { 'aria-label': 'Search pallets in stock' },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          },
        }}
      />
      <TableContainer sx={{ overflowX: 'auto' }}>
        <Table size="small" data-testid="stock-table" sx={{ minWidth: 560 }}>
          <TableHead>
            <TableRow>
              {COLUMNS.map((column) => (
                <TableCell
                  key={column.key}
                  align={column.align}
                  sortDirection={sortKey === column.key ? direction : false}
                >
                  <TableSortLabel
                    active={sortKey === column.key}
                    direction={sortKey === column.key ? direction : 'asc'}
                    onClick={() => toggleSort(column.key)}
                  >
                    {column.label}
                  </TableSortLabel>
                </TableCell>
              ))}
              <TableCell>Barcode</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((pallet) => (
              <TableRow key={pallet.id} hover>
                <TableCell sx={{ fontWeight: 600 }}>{pallet.location}</TableCell>
                <TableCell>{pallet.pallet_number}</TableCell>
                <TableCell>{pallet.product_name}</TableCell>
                <TableCell align="right">{formatNumber(pallet.quantity)}</TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDateTime(pallet.loaded_at)}</TableCell>
                <TableCell sx={{ fontFamily: 'monospace' }}>{pallet.barcode}</TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6}>
                  <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                    {pallets.length === 0 ? 'The warehouse is empty.' : 'No pallets match your search.'}
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
