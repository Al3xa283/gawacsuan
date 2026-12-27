import { supabase } from '../lib/supabaseClient';

export const notificationService = {
  async getForUser(userId) {
    const { data, error } = await supabase
      .from('notification')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  },

  async create(user_id, type, message_text) {
    const { error } = await supabase
      .from('notification')
      .insert([{ user_id, type, message_text }]);
    if (error) throw error;
  },

  async markAsRead(notificationId) {
    const { error } = await supabase
      .from('notification')
      .update({ read_status: true })
      .eq('notification_id', notificationId);
    if (error) throw error;
  }
};