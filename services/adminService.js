import { supabase } from '../lib/supabaseClient';

export const adminService = {
  async getOpenReports() {
    const { data, error } = await supabase
      .from('report')
      .select('*')
      .eq('status', 'open')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  },

  async resolveReport(reportId, status = 'resolved') {
    const { error } = await supabase
      .from('report')
      .update({ status })
      .eq('report_id', reportId);
    if (error) throw error;
  },

  async suspendUser(userId) {
    const { error } = await supabase
      .from('user_account')
      .update({ status: 'suspended' })
      .eq('user_id', userId);
    if (error) throw error;
  },

  async removeListing(listingId) {
    const { error } = await supabase
      .from('service_listing')
      .update({ status: 'removed' })
      .eq('listing_id', listingId);
    if (error) throw error;
  }
};