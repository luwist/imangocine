import { TestBed } from '@angular/core/testing';
import { Supabase } from '../supabase';
import { Role } from './role';

describe('Role', () => {
  let rpc: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    rpc = vi.fn();

    TestBed.configureTestingModule({}).overrideProvider(Supabase, {
      useValue: { client: { rpc } },
    });
  });

  it('assigns a role through the security definer rpc', async () => {
    rpc.mockResolvedValue({ data: null, error: null });

    await TestBed.inject(Role).assignToUser('user-1', 'role-1');

    expect(rpc).toHaveBeenCalledWith('assign_role', {
      p_user_id: 'user-1',
      p_role_id: 'role-1',
    });
  });

  it('throws the rpc error', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'not allowed' } });

    await expect(TestBed.inject(Role).assignToUser('user-1', null)).rejects.toThrow(
      'Failed to assign role: not allowed',
    );
  });
});
