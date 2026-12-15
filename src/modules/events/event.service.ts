import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";

interface interfaceCreateEvent {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
  available_seats: number;
  organizer_id: number;
}

interface IUpdateEventPayload {
  title?: string;
  description?: string;
  category?: string;
  date?: string;
  location?: string;
  total_seats?: number;
  price?: number;
}

const getAllEventsFromDB = async (search?: string) => {
  const searchText = search?.trim();

  if (searchText) {
    const result = await pool.query(
      `
      SELECT * FROM events
      WHERE title ILIKE $1 OR description ILIKE $1
      ORDER BY created_at DESC
      `,
      [`%${searchText}%`],
    );
    return result;
  }

  const result = await pool.query(`
    SELECT * FROM events
    ORDER BY created_at DESC
  `);
  return result;
};

const createEventIntoDB = async (eventData: interfaceCreateEvent) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    available_seats,
    price,
    organizer_id,
  } = eventData;

  const result = await pool.query(
    `
    INSERT INTO events (
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *;
    `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats ?? total_seats,
      price,
      organizer_id,
    ],
  );

  return result.rows[0];
};

const getSingleEventFromDB = async (id: any) => {
  const eventId = Number(id);
  if (!id || !Number.isInteger(eventId) || eventId <= 0) {
    throw new AppError(
      400,
      "Invalid event id provided. Please provide a valid positive integer.",
    );
  }

  const result = await pool.query(
    `
    SELECT
      e.id,
      e.title,
      e.description,
      e.category,
      e.date,
      e.location,
      e.total_seats,
      e.available_seats,
      e.price,
      e.organizer_id,
      e.created_at,
      e.updated_at,
      u.id AS organizer_user_id,
      u.name AS organizer_name,
      u.email AS organizer_email
    FROM events e
    JOIN users u ON e.organizer_id = u.id
    WHERE e.id = $1
    `,
    [id],
  );

  if (result.rowCount === 0) {
    throw new AppError(404, "Event not exist in the database!!");
  }

  const row = result.rows[0];

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_user_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

const updateEventIntoDB = async (
  eventId: number,
  organizerId: number,
  payload: IUpdateEventPayload,
) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventObj = await client.query(
      `SELECT id, organizer_id, total_seats, available_seats FROM events WHERE id = $1 FOR UPDATE`,
      [eventId],
    );
    if (eventObj.rowCount === 0) {
      throw new AppError(404, "Event not found");
    }
    const currentEvent = eventObj.rows[0];
    if (currentEvent.organizer_id !== organizerId) {
      throw new AppError(403, "You are not authorized to update this event");
    }
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;
    const directFields = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "price",
    ] as const;
    for (const field of directFields) {
      if (payload[field] !== undefined) {
        const val =
          typeof payload[field] === "string"
            ? payload[field].trim()
            : payload[field];
        updates.push(`${field} = $${paramIndex++}`);
        values.push(val);
      }
    }
    if (payload.total_seats !== undefined) {
      const soldResult = await client.query(
        `
        SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
        FROM bookings
        WHERE event_id = $1 AND status = 'confirmed'
        `,
        [eventId],
      );
      const sold: number = soldResult.rows[0].sold;
      const newAvailableSeats = payload.total_seats - sold;
      if (newAvailableSeats < 0) {
        throw new AppError(
          400,
          `total_seats (${payload.total_seats}) cannot be lower than confirmed tickets already sold (${sold})`,
        );
      }
      updates.push(`total_seats = $${paramIndex++}`);
      values.push(payload.total_seats);
      updates.push(`available_seats = $${paramIndex++}`);
      values.push(newAvailableSeats);
    }
    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(eventId);
    const updateQuery = `
      UPDATE events
      SET ${updates.join(", ")}
      WHERE id = $${paramIndex}
      RETURNING *;
    `;
    const updatedResult = await client.query(updateQuery, values);
    await client.query("COMMIT");
    return updatedResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};



const deleteEventFromDB = async (eventId: number, organizerId: number) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const currentEvent = await client.query(
      `SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE`,
      [eventId],
    );

    if (currentEvent.rowCount === 0) {
      throw new AppError(404, "Event not found");
    }

    if (currentEvent.rows[0].organizer_id !== organizerId) {
      throw new AppError(403, "You are not authorized to delete this event");
    }

    const confirmedBookingsList = await client.query(
      `
      SELECT 1
      FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'
      LIMIT 1
      `,
      [eventId],
    );

    if (confirmedBookingsList.rowCount && confirmedBookingsList.rowCount > 0) {
      throw new AppError(
        400,
        "Event has confirmed bookings ",
      );
    }

    // Cancelled bookings are removed automatically via ON DELETE CASCADE
    await client.query(`DELETE FROM events WHERE id = $1`, [eventId]);

    await client.query("COMMIT");
    return null;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};





export const eventService = {
  getAllEventsFromDB,
  createEventIntoDB,
  getSingleEventFromDB,
  updateEventIntoDB,
  deleteEventFromDB,
};
