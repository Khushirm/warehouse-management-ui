import FiberManualRecord from '@mui/icons-material/FiberManualRecord';
import { Box, Typography } from '@mui/material';
import { useEffect, useState } from 'react';

import { formatRelativeSeconds } from '../lib/format';

interface LiveIndicatorProps {
  updatedAt: number;
  isError: boolean;
}

/** Shows freshness of polled data and warns when refreshing fails. */
export default function LiveIndicator({ updatedAt, isError }: LiveIndicatorProps) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const stale = isError || (updatedAt > 0 && now - updatedAt > 15_000);
  return (
    <Box
      sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
      data-testid="live-indicator"
      data-stale={stale}
    >
      <FiberManualRecord sx={{ fontSize: 12, color: stale ? 'warning.main' : 'success.main' }} aria-hidden />
      <Typography variant="caption" color={stale ? 'warning.dark' : 'text.secondary'}>
        {stale
          ? `Live updates interrupted, retrying (last update ${updatedAt ? formatRelativeSeconds(updatedAt, now) : 'never'})`
          : `Live · updated ${formatRelativeSeconds(updatedAt, now)}`}
      </Typography>
    </Box>
  );
}
