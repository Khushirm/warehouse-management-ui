import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';

import type { HistoryPoint } from '../../api/types';
import { formatDayLabel } from '../../lib/format';
import { LOCATION_COLORS } from '../../theme';

interface OccupancyChartProps {
  history: HistoryPoint[];
  capacity: number;
}

export default function OccupancyChart({ history, capacity }: OccupancyChartProps) {
  const dataset = history.map((point) => ({
    label: point.is_today ? `${formatDayLabel(point.date)} (now)` : formatDayLabel(point.date),
    occupied: point.occupied,
    free: point.free,
  }));

  return (
    <Box data-testid="occupancy-chart">
      <Box
        role="img"
        aria-label={`Stacked bar chart of occupied and free storage locations for the last ${history.length} days. ${history
          .map((p) => `${p.date}: ${p.occupied} occupied, ${p.free} free`)
          .join('; ')}.`}
      >
        <BarChart
          dataset={dataset}
          height={300}
          xAxis={[{ scaleType: 'band', dataKey: 'label' }]}
          yAxis={[{ min: 0, max: capacity, label: 'Storage locations', width: 56 }]}
          series={[
            { dataKey: 'occupied', label: 'Occupied', stack: 'capacity', color: LOCATION_COLORS.occupied.main },
            { dataKey: 'free', label: 'Free', stack: 'capacity', color: LOCATION_COLORS.free.main },
          ]}
          margin={{ left: 8, right: 8 }}
        />
      </Box>
      <Accordion disableGutters variant="outlined" sx={{ mt: 1 }}>
        <AccordionSummary expandIcon={<ExpandMoreIcon />} aria-controls="chart-data" id="chart-data-header">
          <Typography variant="body2">Chart data table</Typography>
        </AccordionSummary>
        <AccordionDetails id="chart-data" sx={{ overflowX: 'auto' }}>
          <Table size="small" data-testid="history-table">
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell align="right">Occupied</TableCell>
                <TableCell align="right">Free</TableCell>
                <TableCell align="right">Loads</TableCell>
                <TableCell align="right">Unloads</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {history.map((point) => (
                <TableRow key={point.date}>
                  <TableCell>
                    {point.date}
                    {point.is_today ? ' (today, live)' : ''}
                  </TableCell>
                  <TableCell align="right">{point.occupied}</TableCell>
                  <TableCell align="right">{point.free}</TableCell>
                  <TableCell align="right">{point.loads}</TableCell>
                  <TableCell align="right">{point.unloads}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </AccordionDetails>
      </Accordion>
    </Box>
  );
}
