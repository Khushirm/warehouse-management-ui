import { Alert, Button, Stack } from '@mui/material';
import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <Stack spacing={2} alignItems="flex-start">
      <Alert severity="info">This page does not exist.</Alert>
      <Button component={Link} to="/warehouse" variant="outlined">
        Go to the warehouse map
      </Button>
    </Stack>
  );
}
