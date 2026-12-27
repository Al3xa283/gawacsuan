import { supabase } from '../lib/supabaseClient';

export const marketplaceService = {
  async listActive({ keyword = '', category = 'All', maxPrice = null } = {}) {
    let query = supabase
      .from('service_listing')
      .select('*, provider:user_account(name, student_id)')
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (category !== 'All') query = query.eq('category', category);
    if (maxPrice !== null) query = query.lte('price', maxPrice);
    if (keyword.trim()) {
      query = query.or(`title.ilike.%${keyword}%,description.ilike.%${keyword}%`);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  async createListing({ provider_id, category, title, description, price }) {
    const { data, error } = await supabase
      .from('service_listing')
      .insert([{ provider_id, category, title, description, price }])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async removeListing(listingId) {
    const { error } = await supabase
      .from('service_listing')
      .update({ status: 'removed' })
      .eq('listing_id', listingId);
    if (error) throw error;
  }
};