import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import { useEffect } from 'react';

import { errorMessage } from '../../api/client';
import { useUnloadPallet } from '../../api/hooks';
import type { Pallet } from '../../api/types';

interface UnloadDialogProps {
  /** Snapshot of the location when Unload was chosen; the API rejects it if it changed since. */
  target: { code: string; pallet: Pallet } | null;
  onClose: () => void;
  onUnloaded: (pallet: Pallet) => void;
}

export default function UnloadDialog({ target, onClose, onUnloaded }: UnloadDialogProps) {
  const mutation = useUnloadPallet();

  useEffect(() => {
    if (target) mutation.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  const confirm = async () => {
    if (!target) return;
    try {
      const pallet = await mutation.mutateAsync({ location: target.code, pallet_id: target.pallet.id });
      onUnloaded(pallet);
    } catch {
      // Error shown inline from mutation.error.
    }
  };

  return (
    <Dialog
      open={target !== null}
      onClose={mutation.isPending ? undefined : onClose}
      aria-labelledby="unload-dialog-title"
      fullWidth
      maxWidth="xs"
    >
      <DialogTitle id="unload-dialog-title">Unload {target?.code}?</DialogTitle>
      <DialogContent>
        {mutation.isError && (
          <Alert severity="error" sx={{ mb: 2 }} data-testid="unload-error">
            {errorMessage(mutation.error)}
          </Alert>
        )}
        <DialogContentText>
          The shuttle returns pallet <strong>{target?.pallet.pallet_number}</strong> ({target?.pallet.product_name},{' '}
          qty {target?.pallet.quantity}) to transfer point A1 and it leaves warehouse stock. {target?.code} becomes free.
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={mutation.isPending}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color="error"
          onClick={confirm}
          disabled={mutation.isPending}
          startIcon={mutation.isPending ? <CircularProgress size={16} color="inherit" /> : undefined}
        >
          {mutation.isPending ? 'Unloading…' : 'Confirm unload'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
