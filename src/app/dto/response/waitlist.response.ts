export type WaitlistStatus = 'waiting' | 'notified' | 'purchased' | 'expired' | 'left';

export interface WaitlistEntryDTO {
  waitlist_id: string;
  showtime_id: string;
  movie_id: string;
  status: WaitlistStatus;
  position: number;
  expires_at: string | null;
  movie_title: string;
  starts_at: string;
}

export interface WaitlistCountDTO {
  showtime_id: string;
  movie_title: string;
  starts_at: string;
  queue_size: number;
}
