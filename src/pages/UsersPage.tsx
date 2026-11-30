import BlockOutlined from '@mui/icons-material/BlockOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import LockResetOutlined from '@mui/icons-material/LockResetOutlined';
import PersonAddAltOutlined from '@mui/icons-material/PersonAddAltOutlined';
import RestoreOutlined from '@mui/icons-material/RestoreOutlined';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  IconButton,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState } from 'react';

import { errorMessage } from '../api/client';
import { useUsers } from '../api/hooks';
import type { User } from '../api/types';
import { ROLE_LABELS } from '../auth/permissions';
import { useNotify } from '../components/Notifier';
import PageHeader from '../components/PageHeader';
import { AccessDialog, CreateUserDialog, EditUserDialog, ResetPasswordDialog } from '../components/users/UserDialogs';
import { formatDateTime } from '../lib/format';

export default function UsersPage() {
  const users = useUsers();
  const notify = useNotify();
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [resetting, setResetting] = useState<User | null>(null);
  const [toggling, setToggling] = useState<User | null>(null);

  return (
    <>
      <PageHeader
        title="User management"
        subtitle="Create users, assign auditor or technician roles, reset passwords and remove access. Admin accounts are provisioned by the operator and cannot be changed here."
        actions={
          <Button variant="contained" startIcon={<PersonAddAltOutlined />} onClick={() => setCreateOpen(true)}>
            Create user
          </Button>
        }
      />

      {users.isError && <Alert severity="error">{errorMessage(users.error)}</Alert>}
      {users.isPending && <Skeleton variant="rounded" height={320} />}

      {users.data && (
        <Card>
          <TableContainer sx={{ overflowX: 'auto' }}>
            <Table data-testid="users-table" sx={{ minWidth: 640 }}>
              <TableHead>
                <TableRow>
                  <TableCell>User</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Access</TableCell>
                  <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>Last sign-in</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.data.map((user) => (
                  <TableRow key={user.id} data-testid={`user-row-${user.username}`} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {user.username}
                      </Typography>
                      {user.display_name !== user.username && (
                        <Typography variant="caption" color="text.secondary">
                          {user.display_name}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip size="small" label={ROLE_LABELS[user.role]} variant={user.role === 'admin' ? 'filled' : 'outlined'} data-testid="user-role" />
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={user.is_active ? 'Active' : 'Access removed'}
                        color={user.is_active ? 'success' : 'default'}
                        data-testid="user-access"
                      />
                    </TableCell>
                    <TableCell sx={{ display: { xs: 'none', md: 'table-cell' }, whiteSpace: 'nowrap' }}>
                      {formatDateTime(user.last_login)}
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      {user.managed_by_api ? (
                        <Box sx={{ display: 'inline-flex' }}>
                          <Tooltip title="Edit name and role">
                            <IconButton aria-label={`Edit ${user.username}`} onClick={() => setEditing(user)}>
                              <EditOutlined />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Reset password">
                            <IconButton aria-label={`Reset password for ${user.username}`} onClick={() => setResetting(user)}>
                              <LockResetOutlined />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title={user.is_active ? 'Remove access' : 'Restore access'}>
                            <IconButton
                              aria-label={`${user.is_active ? 'Remove access for' : 'Restore access for'} ${user.username}`}
                              onClick={() => setToggling(user)}
                              color={user.is_active ? 'error' : 'primary'}
                            >
                              {user.is_active ? <BlockOutlined /> : <RestoreOutlined />}
                            </IconButton>
                          </Tooltip>
                        </Box>
                      ) : (
                        <Typography variant="caption" color="text.secondary">
                          Managed by operator
                        </Typography>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      <CreateUserDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(user) => {
          setCreateOpen(false);
          notify(`User ${user.username} created as ${ROLE_LABELS[user.role].toLowerCase()}.`);
        }}
      />
      <EditUserDialog
        user={editing}
        onClose={() => setEditing(null)}
        onSaved={(user) => {
          setEditing(null);
          notify(`${user.username} updated.`);
        }}
      />
      <ResetPasswordDialog
        user={resetting}
        onClose={() => setResetting(null)}
        onDone={(user) => {
          setResetting(null);
          notify(`Password reset for ${user.username}.`);
        }}
      />
      <AccessDialog
        user={toggling}
        onClose={() => setToggling(null)}
        onDone={(user) => {
          setToggling(null);
          notify(user.is_active ? `Access restored for ${user.username}.` : `Access removed for ${user.username}.`);
        }}
      />
    </>
  );
}
