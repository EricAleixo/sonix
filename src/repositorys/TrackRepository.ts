import { eq, ilike, desc, sql } from "drizzle-orm";
import { db } from "../db";
import { tracks } from "../db/schema";

export type NewTrack = typeof tracks.$inferInsert;
export type Track    = typeof tracks.$inferSelect;

export class TrackRepository {

  // ── CREATE ────────────────────────────────────────────────────────────────

  async create(data: NewTrack): Promise<Track> {
    const [track] = await db.insert(tracks).values(data).returning();
    return track;
  }

  // ── FIND ALL ──────────────────────────────────────────────────────────────

  async findAll(): Promise<Track[]> {
    return db.select().from(tracks).orderBy(desc(tracks.id));
  }

  // ── FIND BY ID ────────────────────────────────────────────────────────────

  async findById(id: number): Promise<Track | null> {
    const [track] = await db.select().from(tracks).where(eq(tracks.id, id));
    return track ?? null;
  }

  // ── SEARCH ────────────────────────────────────────────────────────────────

  async search(query: string): Promise<Track[]> {
    return db
      .select()
      .from(tracks)
      .where(ilike(tracks.title, `%${query}%`))
      .orderBy(desc(tracks.plays));
  }

  // ── LIKE / UNLIKE ─────────────────────────────────────────────────────────

  async toggleLike(id: number): Promise<Track | null> {
    const track = await this.findById(id);
    if (!track) return null;
    const [updated] = await db
      .update(tracks)
      .set({ liked: !track.liked })
      .where(eq(tracks.id, id))
      .returning();
    return updated ?? null;
  }

  // Define o valor de "liked" explicitamente, em vez de inverter o atual.
  // Útil quando o client já sabe o estado alvo (ex: atualização otimista)
  // e queremos que o servidor apenas confirme, sem depender de round-trip.
  async setLiked(id: number, liked: boolean): Promise<Track | null> {
    const [updated] = await db
      .update(tracks)
      .set({ liked })
      .where(eq(tracks.id, id))
      .returning();
    return updated ?? null;
  }

  // ── INCREMENT PLAYS ───────────────────────────────────────────────────────

  async incrementPlays(id: number): Promise<void> {
    await db
      .update(tracks)
      .set({ plays: sql`${tracks.plays} + 1` })
      .where(eq(tracks.id, id));
  }

  // ── UPDATE LRC PATH ───────────────────────────────────────────────────────

  async updateLrcPath(id: number, lrcPath: string): Promise<void> {
    await db.update(tracks).set({ lrcPath }).where(eq(tracks.id, id));
  }

  // ── DELETE ────────────────────────────────────────────────────────────────

  async delete(id: number): Promise<void> {
    await db.delete(tracks).where(eq(tracks.id, id));
  }
}

export const trackRepository = new TrackRepository();