import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';

import { ApiError, errorMessage } from '../../api/client';
import { useLoadPallet } from '../../api/hooks';
import type { Pallet } from '../../api/types';

// Mirrors the API's validation so most mistakes are caught before submitting.
const schema = z.object({
  pallet_number: z
    .string()
    .trim()
    .min(1, 'Enter the pallet number.')
    .max(32, 'At most 32 characters.')
    .regex(/^[A-Za-z0-9][A-Za-z0-9-]*$/, 'Use letters, digits or hyphens, starting with a letter or digit.'),
  barcode: z
    .string()
    .trim()
    .min(1, 'Enter or scan the barcode.')
    .regex(/^[A-Za-z0-9-]{4,64}$/, 'Barcode must be 4-64 letters, digits or hyphens.'),
  product_name: z.string().trim().min(1, 'Enter the item or product name.').max(120, 'At most 120 characters.'),
  quantity: z
    .string()
    .trim()
    .regex(/^\d+$/, 'Enter a whole number.')
    .refine((value) => Number(value) >= 1 && Number(value) <= 100_000, 'Quantity must be between 1 and 100,000.'),
  location: z.string().min(1, 'Choose a destination.'),
});

type FormValues = z.infer<typeof schema>;
const FIELDS = ['pallet_number', 'barcode', 'product_name', 'quantity', 'location'] as const;

interface LoadPalletDialogProps {
  open: boolean;
  onClose: () => void;
  freeLocations: string[];
  initialLocation?: string | null;
  onLoaded: (pallet: Pallet) => void;
}

export default function LoadPalletDialog({ open, onClose, freeLocations, initialLocation, onLoaded }: LoadPalletDialogProps) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const mutation = useLoadPallet();
  const [formError, setFormError] = useState<string | null>(null);

  const { control, handleSubmit, reset, setError, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { pallet_number: '', barcode: '', product_name: '', quantity: '', location: '' },
  });

  // Fresh form each time the dialog opens, pre-selecting the chosen free cell.
  useEffect(() => {
    if (!open) return;
    const preset = initialLocation && freeLocations.includes(initialLocation) ? initialLocation : '';
    reset({ pallet_number: '', barcode: '', product_name: '', quantity: '', location: preset });
    setFormError(null);
    mutation.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    if (!freeLocations.includes(values.location)) {
      setError('location', { message: `${values.location} is no longer free. Choose another location.` });
      return;
    }
    try {
      const pallet = await mutation.mutateAsync({
        pallet_number: values.pallet_number.toUpperCase(),
        barcode: values.barcode,
        product_name: values.product_name,
        quantity: Number(values.quantity),
        location: values.location,
      });
      onLoaded(pallet);
    } catch (error) {
      if (error instanceof ApiError) {
        let mapped = false;
        for (const field of FIELDS) {
          const messages = error.fieldErrors[field];
          if (messages?.length) {
            setError(field, { message: messages.join(' ') });
            mapped = true;
          }
        }
        if (!mapped || error.status === 409) setFormError(error.message);
      } else {
        setFormError(errorMessage(error));
      }
    }
  });

  const busy = formState.isSubmitting || mutation.isPending;
  const warehouseFull = freeLocations.length === 0;

  return (
    <Dialog
      open={open}
      onClose={busy ? undefined : onClose}
      fullScreen={fullScreen}
      fullWidth
      maxWidth="sm"
      aria-labelledby="load-dialog-title"
    >
      <form onSubmit={onSubmit} noValidate>
        <DialogTitle id="load-dialog-title">Load pallet</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            The pallet is palletised at transfer point A1 and the shuttle moves it to the destination you choose.
          </DialogContentText>
          {warehouseFull && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              All 24 storage locations are occupied. Unload a pallet before loading another.
            </Alert>
          )}
          {formError && (
            <Alert severity="error" sx={{ mb: 2 }} data-testid="load-error">
              {formError}
            </Alert>
          )}
          <Stack spacing={2}>
            <Controller
              name="pallet_number"
              control={control}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label="Pallet number"
                  required
                  autoFocus
                  autoComplete="off"
                  inputProps={{ maxLength: 32, autoCapitalize: 'characters' }}
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message ?? 'Letters, digits and hyphens, e.g. PLT-20001'}
                />
              )}
            />
            <Controller
              name="barcode"
              control={control}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label="Barcode"
                  required
                  autoComplete="off"
                  inputProps={{ maxLength: 64 }}
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message ?? 'Scan or type the pallet barcode'}
                />
              )}
            />
            <Controller
              name="product_name"
              control={control}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label="Item / product name"
                  required
                  inputProps={{ maxLength: 120 }}
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                />
              )}
            />
            <Controller
              name="quantity"
              control={control}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label="Quantity"
                  required
                  type="number"
                  inputProps={{ min: 1, max: 100000, step: 1, inputMode: 'numeric' }}
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message ?? 'Units on the pallet (1-100,000)'}
                />
              )}
            />
            <Controller
              name="location"
              control={control}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  select
                  label="Destination storage location"
                  required
                  disabled={warehouseFull}
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message ?? `${freeLocations.length} free locations`}
                  SelectProps={{ MenuProps: { slotProps: { paper: { sx: { maxHeight: 320 } } } } }}
                >
                  {freeLocations.map((code) => (
                    <MenuItem key={code} value={code}>
                      {code}
                    </MenuItem>
                  ))}
                  {field.value && !freeLocations.includes(field.value) && (
                    <MenuItem value={field.value} disabled>
                      {field.value} (no longer free)
                    </MenuItem>
                  )}
                </TextField>
              )}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={busy || warehouseFull}
            startIcon={busy ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            {busy ? 'Loading…' : 'Load pallet'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
