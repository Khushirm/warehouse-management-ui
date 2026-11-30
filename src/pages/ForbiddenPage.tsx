import { Alert, Button, Stack } from '@mui/material';
import { Link } from 'react-router';

export default function ForbiddenPage() {
  return (
    <Stack spacing={2} alignItems="flex-start" data-testid="forbidden">
      <Alert severity="warning">Your role does not have access to this page.</Alert>
      <Button component={Link} to="/warehouse" variant="outlined">
        Go to the warehouse map
      </Button>
    </Stack>
  );
}
