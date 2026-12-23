import { supabase } from '../lib/supabaseClient';
import { notificationService } from './notificationService';

export const commissionService = {
  async getOpenCommissions() {
    const { data, error } = await supabase
      .from('commission_request')
      .select('*, seeker:user_account!seeker_id(name)')
      .eq('status', 'Pending')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  },

  async createCommission(payload) {
    const { data, error } = await supabase
      .from('commission_request')
      .insert([payload])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async acceptCommission(commissionId, providerId, agreedPrice) {
    const { data: current } = await supabase
      .from('commission_request')
      .select('seeker_id, status, title')
      .eq('commission_id', commissionId)
      .single();

    if (!current || current.status !== 'Pending') {
      throw new Error('This commission is no longer available.');
    }
    if (current.seeker_id === providerId) {
      throw new Error('You cannot accept your own commission request.');
    }

    const { data, error } = await supabase
      .from('commission_request')
      .update({ provider_id: providerId, agreed_price: agreedPrice, status: 'In Progress' })
      .eq('commission_id', commissionId)
      .select()
      .single();
    if (error) throw error;

    await notificationService.create(
      current.seeker_id,
      'status',
      `Your commission "${current.title}" was accepted (In Progress).`
    );
    return data;
  },

  async markCompleted(commissionId) {
    const { data, error } = await supabase
      .from('commission_request')
      .update({ status: 'Completed' })
      .eq('commission_id', commissionId)
      .select()
      .single();
    if (error) throw error;

    await notificationService.create(
      data.seeker_id,
      'status',
      `Commission "${data.title}" is now Completed.`
    );
    if (data.provider_id) {
      await notificationService.create(
        data.provider_id,
        'status',
        `Commission "${data.title}" is now Completed.`
      );
    }
    return data;
  }
};