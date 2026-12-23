import { supabase } from '../lib/supabaseClient';
import { notificationService } from './notificationService';

export const messagingService = {
  async getThread(commissionId) {
    const { data, error } = await supabase
      .from('message')
      .select('*, sender:user_account!sender_id(name)')
      .eq('commission_id', commissionId)
      .order('sent_at', { ascending: true });
    if (error) throw error;
    return data;
  },

  async sendMessage({ commission_id, sender_id, receiver_id, content }) {
    const { data, error } = await supabase
      .from('message')
      .insert([{ commission_id, sender_id, receiver_id, content }])
      .select()
      .single();
    if (error) throw error;

    await notificationService.create(
      receiver_id,
      'message',
      'You received a new message on your commission.'
    );
    return data;
  }
};