import { inject, Service } from '@angular/core';
import { MovieProposalDTO, MovieProposalRequestDTO, MovieProposalReviewStatus } from '@app/dto';
import { Supabase } from '../supabase';

@Service()
export class MovieProposal {
  private _tableName = 'movie_proposals';
  private _db = inject(Supabase);

  async getPendingByUserId(userId: string): Promise<MovieProposalDTO | null> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .maybeSingle();

    if (error) throw new Error(error.message || 'No se pudo cargar tu propuesta pendiente.');

    return (data as MovieProposalDTO | null) ?? null;
  }

  async getListByUserId(userId: string): Promise<MovieProposalDTO[]> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message || 'No se pudieron cargar tus propuestas.');

    return (data as MovieProposalDTO[]) ?? [];
  }

  async getList(): Promise<MovieProposalDTO[]> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message || 'No se pudieron cargar las propuestas.');

    const proposals = (data as MovieProposalDTO[]) ?? [];
    const userIds = [...new Set(proposals.map((proposal) => proposal.user_id))];

    if (!userIds.length) return proposals;

    const { data: users } = await this._db.client
      .from('users')
      .select('id, email, first_name, last_name')
      .in('id', userIds);

    const usersById = new Map((users ?? []).map((user: any) => [user.id, user]));

    return proposals.map((proposal) => ({
      ...proposal,
      user: usersById.get(proposal.user_id) ?? null,
    }));
  }

  async getById(id: string): Promise<MovieProposalDTO | null> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(error.message || 'No se pudo cargar la propuesta.');

    return (data as MovieProposalDTO | null) ?? null;
  }

  async add(request: MovieProposalRequestDTO): Promise<MovieProposalDTO> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .insert({ ...request, status: 'pending' })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Ya tenés una propuesta pendiente. Esperá a que la revisemos.');
      }

      throw new Error(error.message || 'No se pudo enviar la propuesta.');
    }

    return data as MovieProposalDTO;
  }

  async review(id: string, status: boolean): Promise<MovieProposalDTO> {
    const { data, error } = await this._db.client.rpc('review_movie_proposal', {
      p_proposal_id: id,
      p_accept: status,
    });

    if (error) throw new Error(error.message || 'No se pudo revisar la propuesta.');

    return (data as MovieProposalDTO | null) ?? (await this.getById(id))!;
  }
}
