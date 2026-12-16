import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";

interface interfaceCreateBooking {
  event_id: number;
  tickets_booked: number;
}

const createBookingIntoDB = async (
  attendeeId: number,
  payload: interfaceCreateBooking,
) => {
  const { event_id, tickets_booked } = payload;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const currentEvent = await client.query(
      `
      SELECT id, organizer_id, date, available_seats, price
      FROM events
      WHERE id = $1
      FOR UPDATE
      `,
      [event_id],
    );

    if (currentEvent.rowCount === 0) {
      throw new AppError(404, "Event not found");
    }

    const event = currentEvent.rows[0];

    if (event.organizer_id === attendeeId) {
      throw new AppError(403, "Organizers cannot book their own events");
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "Event has already passed");
    }

    if (event.available_seats < tickets_booked) {
      throw new AppError(400, "Insufficient seats available");
    }

    const totalPrice = Number(event.price) * tickets_booked;

    await client.query(
      `
      UPDATE events
      SET available_seats = available_seats - $1,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      `,
      [tickets_booked, event_id],
    );

    const bookingResult = await client.query(
      `
      INSERT INTO bookings (
        event_id,
        attendee_id,
        tickets_booked,
        total_price,
        status
      )
      VALUES ($1, $2, $3, $4, 'confirmed')
      RETURNING *;
      `,
      [event_id, attendeeId, tickets_booked, totalPrice],
    );

    await client.query("COMMIT");
    return bookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const getUserBookingsFromDB = async (userId: number) => {
  const result = await pool.query(
    `
    SELECT
      b.id,
      b.tickets_booked,
      b.total_price,
      b.status,
      b.created_at,
      e.id AS event_id,
      e.title AS event_title,
      e.date AS event_date,
      e.location AS event_location
    FROM bookings b
    JOIN events e ON b.event_id = e.id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC
    `,
    [userId],
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const cancelBookingIntoDB = async (bookingId: number, userId: number) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const bookingResult = await client.query(
      `
      SELECT
        b.id,
        b.event_id,
        b.attendee_id,
        b.tickets_booked,
        b.status,
        e.date AS event_date
      FROM bookings b
      JOIN events e ON b.event_id = e.id
      WHERE b.id = $1
      FOR UPDATE OF b, e
      `,
      [bookingId],
    );

    if (bookingResult.rowCount === 0) {
      throw new AppError(404, "Booking not found");
    }

    const booking = bookingResult.rows[0];

    if (booking.attendee_id !== userId) {
      throw new AppError(403, "You are not authorized to cancel this booking");
    }

    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }

    if (new Date(booking.event_date).getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot cancel booking after the event has started",
      );
    }

    const updatedBookingResult = await client.query(
      `
      UPDATE bookings
      SET status = 'cancelled',
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *;
      `,
      [bookingId],
    );

    await client.query(
      `
      UPDATE events
      SET available_seats = available_seats + $1,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      `,
      [booking.tickets_booked, booking.event_id],
    );

    await client.query("COMMIT");
    return updatedBookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const bookingService = {
  createBookingIntoDB,
  getUserBookingsFromDB,
  cancelBookingIntoDB,
};
