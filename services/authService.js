import { supabase } from '../lib/supabaseClient';

export const authService = {
  async register({ name, studentId, email, password }) {
    if (!email.endsWith('@carsu.edu.ph')) {
      throw new Error('Please use your official @carsu.edu.ph email address.');
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name, student_id: studentId } }
    });
    if (error) {
      if (/database error/i.test(error.message)) throw new Error('Could not register. Check that your student ID is not already used.');
      throw error;
    }
    return data;
  },

  async login(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  },

  async logout() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  async getCurrentUser() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data: account } = await supabase
      .from('user_account')
      .select('*')
      .eq('user_id', user.id)
      .single();
    return account;
  }
};

// Standalone named exports for direct imports in LoginPage, RegisterPage, and App.tsx
export const signUpStudent = (name, studentId, email, password) =>
  authService.register({ name, studentId, email, password });

export const signInStudent = (email, password) =>
  authService.login(email, password);

export const signOutStudent = () =>
  authService.logout();