import { supabase } from '../lib/supabaseClient';

export const profileService = {
  async getProfile(userId) {
    const { data, error } = await supabase
      .from('profile')
      .select('*')
      .eq('user_id', userId)
      .single();
    if (error) throw error;
    return data;
  },

  async updateProfile(userId, { skills, short_bio, sample_work_links }) {
    const { data, error } = await supabase
      .from('profile')
      .update({ skills, short_bio, sample_work_links })
      .eq('user_id', userId)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
};