import { Card, CardContent, Typography } from '@mui/material';

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  testId?: string;
  accent?: string;
}

export default function StatCard({ label, value, hint, testId, accent }: StatCardProps) {
  return (
    <Card sx={{ height: '100%', borderTop: accent ? `4px solid ${accent}` : undefined }}>
      <CardContent>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="h4" component="p" fontWeight={600} data-testid={testId}>
          {value}
        </Typography>
        {hint && (
          <Typography variant="caption" color="text.secondary">
            {hint}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}
