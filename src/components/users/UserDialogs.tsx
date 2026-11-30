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
import { useEffect, useState, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';

import { errorMessage } from '../../api/client';
import { useCreateUser, useSetUserPassword, useUpdateUser } from '../../api/hooks';
import type { User } from '../../api/types';
import { applyServerErrors, passwordSchema } from '../../lib/forms';

const ASSIGNABLE_ROLES = [
  { value: 'technician', label: 'Technician: loads and unloads pallets' },
  { value: 'auditor', label: 'Auditor: read-only, dashboard access' },
] as const;

const roleSchema = z.enum(['technician', 'auditor']);

function FormDialog({
  open,
  title,
  onClose,
  busy,
  onSubmit,
  submitLabel,
  children,
  testId,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  busy: boolean;
  onSubmit: () => void;
  submitLabel: string;
  children: ReactNode;
  testId: string;
}) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  return (
    <Dialog
      open={open}
      onClose={busy ? undefined : onClose}
      fullScreen={fullScreen}
      fullWidth
      maxWidth="sm"
      aria-labelledby={`${testId}-title`}
      data-testid={testId}
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <DialogTitle id={`${testId}-title`}>{title}</DialogTitle>
        <DialogContent>{children}</DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={busy}
            startIcon={busy ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            {submitLabel}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

// ---------------------------------------------------------------- create user

const createSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(1, 'Enter a username.')
      .max(150, 'At most 150 characters.')
      .regex(/^[\w.@+-]+$/, 'Letters, digits and @ . + - _ only.'),
    first_name: z.string().trim().max(150),
    last_name: z.string().trim().max(150),
    role: roleSchema,
    password: passwordSchema,
    confirm: z.string(),
  })
  .refine((values) => values.password === values.confirm, { path: ['confirm'], message: 'Passwords do not match.' });

type CreateValues = z.infer<typeof createSchema>;

export function CreateUserDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (user: User) => void }) {
  const mutation = useCreateUser();
  const [formError, setFormError] = useState<string | null>(null);
  const { control, handleSubmit, reset, setError, formState } = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { username: '', first_name: '', last_name: '', role: 'technician', password: '', confirm: '' },
  });

  useEffect(() => {
    if (open) {
      reset();
      setFormError(null);
    }
  }, [open, reset]);

  const submit = handleSubmit(async ({ confirm: _confirm, ...values }) => {
    void _confirm;
    setFormError(null);
    try {
      onCreated(await mutation.mutateAsync(values));
    } catch (error) {
      setFormError(applyServerErrors(error, setError, ['username', 'first_name', 'last_name', 'role', 'password']));
    }
  });

  return (
    <FormDialog
      open={open}
      title="Create user"
      onClose={onClose}
      busy={formState.isSubmitting}
      onSubmit={submit}
      submitLabel="Create user"
      testId="create-user-dialog"
    >
      {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}
      <Stack spacing={2} sx={{ pt: 1 }}>
        <Controller
          name="username"
          control={control}
          render={({ field, fieldState }) => (
            <TextField {...field} label="Username" required autoFocus autoComplete="off" error={!!fieldState.error} helperText={fieldState.error?.message} />
          )}
        />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Controller
            name="first_name"
            control={control}
            render={({ field, fieldState }) => (
              <TextField {...field} label="First name" fullWidth error={!!fieldState.error} helperText={fieldState.error?.message} />
            )}
          />
          <Controller
            name="last_name"
            control={control}
            render={({ field, fieldState }) => (
              <TextField {...field} label="Last name" fullWidth error={!!fieldState.error} helperText={fieldState.error?.message} />
            )}
          />
        </Stack>
        <Controller
          name="role"
          control={control}
          render={({ field, fieldState }) => (
            <TextField {...field} select label="Role" required error={!!fieldState.error} helperText={fieldState.error?.message}>
              {ASSIGNABLE_ROLES.map((role) => (
                <MenuItem key={role.value} value={role.value}>
                  {role.label}
                </MenuItem>
              ))}
            </TextField>
          )}
        />
        <Controller
          name="password"
          control={control}
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              type="password"
              label="Initial password"
              required
              autoComplete="new-password"
              error={!!fieldState.error}
              helperText={fieldState.error?.message ?? '12-128 characters, no spaces, not a common password'}
            />
          )}
        />
        <Controller
          name="confirm"
          control={control}
          render={({ field, fieldState }) => (
            <TextField {...field} type="password" label="Confirm password" required autoComplete="new-password" error={!!fieldState.error} helperText={fieldState.error?.message} />
          )}
        />
      </Stack>
    </FormDialog>
  );
}

// ------------------------------------------------------------------ edit user

const editSchema = z.object({
  first_name: z.string().trim().max(150),
  last_name: z.string().trim().max(150),
  role: roleSchema,
});
type EditValues = z.infer<typeof editSchema>;

export function EditUserDialog({ user, onClose, onSaved }: { user: User | null; onClose: () => void; onSaved: (user: User) => void }) {
  const mutation = useUpdateUser();
  const [formError, setFormError] = useState<string | null>(null);
  const { control, handleSubmit, reset, setError, formState } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { first_name: '', last_name: '', role: 'technician' },
  });

  useEffect(() => {
    if (user && user.role !== 'admin') {
      reset({ first_name: user.first_name, last_name: user.last_name, role: user.role });
      setFormError(null);
    }
  }, [user, reset]);

  const submit = handleSubmit(async (values) => {
    if (!user) return;
    setFormError(null);
    try {
      onSaved(await mutation.mutateAsync({ id: user.id, ...values }));
    } catch (error) {
      setFormError(applyServerErrors(error, setError, ['first_name', 'last_name', 'role']));
    }
  });

  return (
    <FormDialog
      open={user !== null}
      title={`Edit ${user?.username ?? ''}`}
      onClose={onClose}
      busy={formState.isSubmitting}
      onSubmit={submit}
      submitLabel="Save changes"
      testId="edit-user-dialog"
    >
      {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}
      <Stack spacing={2} sx={{ pt: 1 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Controller
            name="first_name"
            control={control}
            render={({ field, fieldState }) => (
              <TextField {...field} label="First name" fullWidth error={!!fieldState.error} helperText={fieldState.error?.message} />
            )}
          />
          <Controller
            name="last_name"
            control={control}
            render={({ field, fieldState }) => (
              <TextField {...field} label="Last name" fullWidth error={!!fieldState.error} helperText={fieldState.error?.message} />
            )}
          />
        </Stack>
        <Controller
          name="role"
          control={control}
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              select
              label="Role"
              error={!!fieldState.error}
              helperText={fieldState.error?.message ?? 'Role changes apply to the user’s next request.'}
            >
              {ASSIGNABLE_ROLES.map((role) => (
                <MenuItem key={role.value} value={role.value}>
                  {role.label}
                </MenuItem>
              ))}
            </TextField>
          )}
        />
      </Stack>
    </FormDialog>
  );
}

// ------------------------------------------------------------- reset password

const resetSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((values) => values.password === values.confirm, { path: ['confirm'], message: 'Passwords do not match.' });
type ResetValues = z.infer<typeof resetSchema>;

export function ResetPasswordDialog({ user, onClose, onDone }: { user: User | null; onClose: () => void; onDone: (user: User) => void }) {
  const mutation = useSetUserPassword();
  const [formError, setFormError] = useState<string | null>(null);
  const { control, handleSubmit, reset, setError, formState } = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: '', confirm: '' },
  });

  useEffect(() => {
    if (user) {
      reset({ password: '', confirm: '' });
      setFormError(null);
    }
  }, [user, reset]);

  const submit = handleSubmit(async ({ password }) => {
    if (!user) return;
    setFormError(null);
    try {
      await mutation.mutateAsync({ id: user.id, password });
      onDone(user);
    } catch (error) {
      setFormError(applyServerErrors(error, setError, ['password']));
    }
  });

  return (
    <FormDialog
      open={user !== null}
      title={`Reset password for ${user?.username ?? ''}`}
      onClose={onClose}
      busy={formState.isSubmitting}
      onSubmit={submit}
      submitLabel="Set password"
      testId="reset-password-dialog"
    >
      <DialogContentText sx={{ mb: 2 }}>
        The user is signed out of all sessions and must sign in with the new password.
      </DialogContentText>
      {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}
      <Stack spacing={2}>
        <Controller
          name="password"
          control={control}
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              type="password"
              label="New password"
              required
              autoFocus
              autoComplete="new-password"
              error={!!fieldState.error}
              helperText={fieldState.error?.message ?? '12-128 characters, no spaces'}
            />
          )}
        />
        <Controller
          name="confirm"
          control={control}
          render={({ field, fieldState }) => (
            <TextField {...field} type="password" label="Confirm new password" required autoComplete="new-password" error={!!fieldState.error} helperText={fieldState.error?.message} />
          )}
        />
      </Stack>
    </FormDialog>
  );
}

// ------------------------------------------------------------- access toggle

export function AccessDialog({ user, onClose, onDone }: { user: User | null; onClose: () => void; onDone: (user: User) => void }) {
  const mutation = useUpdateUser();
  const removing = user?.is_active ?? false;

  useEffect(() => {
    if (user) mutation.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const confirm = async () => {
    if (!user) return;
    try {
      onDone(await mutation.mutateAsync({ id: user.id, is_active: !user.is_active }));
    } catch {
      // shown inline
    }
  };

  return (
    <Dialog open={user !== null} onClose={mutation.isPending ? undefined : onClose} maxWidth="xs" fullWidth aria-labelledby="access-dialog-title">
      <DialogTitle id="access-dialog-title">
        {removing ? 'Remove access' : 'Restore access'} for {user?.username}?
      </DialogTitle>
      <DialogContent>
        {mutation.isError && <Alert severity="error" sx={{ mb: 2 }}>{errorMessage(mutation.error)}</Alert>}
        <DialogContentText>
          {removing
            ? 'The user is signed out immediately and can no longer sign in. Their past stock movements remain in the audit trail. You can restore access later.'
            : 'The user will be able to sign in again with their existing password.'}
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={mutation.isPending}>
          Cancel
        </Button>
        <Button variant="contained" color={removing ? 'error' : 'primary'} onClick={confirm} disabled={mutation.isPending}>
          {removing ? 'Remove access' : 'Restore access'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
