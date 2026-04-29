// Dispatches in-app notifications and emails to staff/drivers when a new ride is created
import { notificationModel } from '../_models/notificationModel.js';
import { userModel } from '../_models/userModel.js';
import { sendBuggyRequestEmail, sendBuggyRequestEmailToDriver } from './emailService.js';
import logger from '../_utils/logger.js';
import type { RideRequest } from '../_models/rideRequestModel.js';

export async function notifyOnRideCreated(ride: RideRequest): Promise<void> {
  try {
    const allUsers = await userModel.getAll();
    const staffRoles = ['ADMIN', 'SUPERVISOR', 'RECEPTION'];
    const staff = allUsers.filter((u: any) => staffRoles.includes(u.role));
    const onlineDrivers = allUsers.filter(
      (u: any) =>
        u.role === 'DRIVER' &&
        u.updated_at &&
        Date.now() - new Date(u.updated_at).getTime() < 3 * 60 * 1000
    );

    const roomLabel = ride.room_number ? `Room ${ride.room_number}` : 'Walk-in';
    const destLabel = ride.destination === 'TBD' ? 'TBD' : ride.destination;
    const message = `New buggy request: ${roomLabel} (${ride.guest_name}) from ${ride.pickup} to ${destLabel}`;
    const notifs: any[] = [];
    const emailPromises: Promise<unknown>[] = [];

    for (const s of staff) {
      notifs.push({ recipient_id: s.id, title: 'New Buggy Request', message, type: 'INFO', is_read: false });
      if (s.email?.trim()) {
        emailPromises.push(
          sendBuggyRequestEmail(s.email, ride.guest_name, ride.room_number, ride.pickup, ride.destination)
            .catch((e: any) => logger.error({ err: e, userId: s.id, email: s.email }, '[rideNotification] email failed'))
        );
      }
    }

    for (const d of onlineDrivers) {
      notifs.push({ recipient_id: d.id, title: 'New Buggy Request Available', message, type: 'INFO', is_read: false });
      if (d.email?.trim()) {
        emailPromises.push(
          sendBuggyRequestEmailToDriver(d.email, ride.guest_name, ride.room_number, ride.pickup, ride.destination)
            .catch((e: any) => logger.error({ err: e, userId: d.id, email: d.email }, '[rideNotification] driver email failed'))
        );
      }
    }

    // Send emails in parallel instead of sequentially
    await Promise.allSettled(emailPromises);

    if (notifs.length > 0) await notificationModel.createMany(notifs);
    logger.info({ staffCount: staff.length, driverCount: onlineDrivers.length }, '[rideNotification] notifications sent');
  } catch (err) {
    logger.error({ err }, '[rideNotification] failed to send notifications');
  }
}
