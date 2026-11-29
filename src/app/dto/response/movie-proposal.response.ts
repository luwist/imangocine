export type MovieProposalStatus = 'pending' | 'accepted' | 'rejected';

export type MovieProposalReviewStatus = Extract<MovieProposalStatus, 'accepted' | 'rejected'>;

export interface MovieProposalUser {
  id: string;
  email?: string;
  first_name?: string;
  last_name?: string;
}

export interface MovieProposalDTO {
  id: string;
  user_id: string;
  title: string;
  descripcion: string;
  reason: string;
  status: MovieProposalStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  user?: MovieProposalUser | null;
}
