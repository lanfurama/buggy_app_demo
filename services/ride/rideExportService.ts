// Exports ride data to CSV file via browser download
import { RideRequest } from '../../types';

export const exportRidesToCSV = (rides: RideRequest[], filename = 'ride-reports.csv'): void => {
  const headers = [
    'ID', 'Guest Name', 'Room Number', 'Pickup Location', 'Destination',
    'Status', 'Request Time', 'Assigned Time', 'Pickup Time', 'Completed Time',
    'Driver ID', 'Guest Count', 'Rating', 'Feedback', 'Notes',
  ];

  const rows = rides.map(ride => [
    ride.id,
    ride.guestName || '',
    ride.roomNumber || '',
    ride.pickup || '',
    ride.destination || '',
    ride.status || '',
    ride.timestamp ? new Date(ride.timestamp).toLocaleString() : '',
    ride.confirmedAt ? new Date(ride.confirmedAt).toLocaleString() : '',
    ride.pickedUpAt ? new Date(ride.pickedUpAt).toLocaleString() : '',
    ride.completedAt ? new Date(ride.completedAt).toLocaleString() : '',
    ride.driverId || '',
    (ride.guestCount || 1).toString(),
    ride.rating ? ride.rating.toString() : '',
    (ride.feedback || '').replace(/"/g, '""'),
    (ride.notes || '').replace(/"/g, '""'),
  ]);

  const csvContent = [
    headers.map(h => `"${h}"`).join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
