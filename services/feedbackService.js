import { supabase } from '../lib/supabaseClient';

export const feedbackService = {
  async submitRating({ commission_id, rater_id, rating_value, comment }) {
    const { data, error } = await supabase
      .from('rating_feedback')
      .insert([{ commission_id, rater_id, rating_value, comment }])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async submitReport({ reporter_id, reported_user_id = null, reported_listing_id = null, reason }) {
    const { data, error } = await supabase
      .from('report')
      .insert([{ reporter_id, reported_user_id, reported_listing_id, reason }])
      .select()
      .single();
    if (error) throw error;
    return data;
  }
};