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
      throw new AppError(400, "Invalid event id provided. Please provide a valid positive integer.");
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

export const eventService = {
  getAllEventsFromDB,
  createEventIntoDB,
  getSingleEventFromDB,
};
