export type UserRole = 'student' | 'admin';
export type AccountStatus = 'active' | 'suspended' | 'deleted';
export type ListingStatus = 'active' | 'removed';
export type CommissionStatus = 'Pending' | 'In Progress' | 'Completed';
export type ReportStatus = 'open' | 'resolved' | 'dismissed';
export type NotificationType = 'message' | 'status';

export interface UserAccount {
  user_id: string;
  student_id: string;
  name: string;
  csu_email: string;
  password_hash?: string;
  role: UserRole;
  status: AccountStatus;
}

export interface Profile {
  profile_id: string;
  user_id: string;
  skills: string | null;
  short_bio: string | null;
  sample_work_links: string | null;
  aggregate_rating: number;
}

export interface ServiceListing {
  listing_id: string;
  provider_id: string;
  category: string;
  title: string;
  description: string;
  price: number;
  status: ListingStatus;
  created_at?: string;
}

export interface CommissionRequest {
  commission_id: string;
  seeker_id: string;
  provider_id: string | null;
  listing_id: string | null;
  title: string;
  category: string;
  description: string;
  requirements: string;
  deadline: string;
  budget_min: number;
  budget_max: number;
  agreed_price: number | null;
  status: CommissionStatus;
  created_at?: string;
}

export interface Message {
  message_id: string;
  commission_id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  sent_at: string;
}

export interface RatingFeedback {
  rating_id: string;
  commission_id: string;
  rater_id: string;
  rating_value: number;
  comment: string | null;
}

export interface Report {
  report_id: string;
  reporter_id: string;
  reported_user_id: string | null;
  reported_listing_id: string | null;
  reason: string;
  status: ReportStatus;
}

export interface Notification {
  notification_id: string;
  user_id: string;
  type: NotificationType;
  message_text: string;
  read_status: boolean;
  created_at: string;
}
